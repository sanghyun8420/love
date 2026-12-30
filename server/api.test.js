import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync, readdirSync } from 'node:fs'
import worker from './worker.js'

function local() {
  const sql = new DatabaseSync(':memory:')
  for (const name of readdirSync('drizzle')
    .filter((n) => n.endsWith('.sql'))
    .sort()) {
    sql.exec(readFileSync('drizzle/' + name, 'utf8'))
  }
  const DB = {
    prepare(query) {
      const statement = sql.prepare(query)
      return {
        bind(...args) {
          return {
            first: async () => statement.get(...args),
            run: () => ({ meta: statement.run(...args) }),
          }
        },
      }
    },
    async batch(queries) {
      sql.exec('BEGIN')
      try {
        const out = queries.map((q) => q.run())
        sql.exec('COMMIT')
        return out
      } catch (e) {
        sql.exec('ROLLBACK')
        throw e
      }
    },
  }
  const origin = 'https://example.org'
  async function call(path, body, cookie = '', expect = 200, extra = {}) {
    const headers = {
      cookie,
      origin,
      'x-mongdol': '1',
      'content-type': 'application/json',
      ...extra,
    }
    const response = await worker.fetch(
      new Request(origin + '/api/' + path, {
        headers,
        method: body ? 'POST' : 'GET',
        body: body ? JSON.stringify(body) : undefined,
      }),
      { DB },
    )
    const data = response.status === 204 ? {} : await response.json()
    assert.equal(response.status, expect, data.error)
    return { ...data, cookie: response.headers.get('set-cookie')?.split(';')[0] }
  }
  const register = (username, opts = {}) =>
    call('register', {
      username,
      password: crypto.randomUUID(),
      name: '몽돌',
      start: '2024-01-02',
      ...opts,
    })
  return { sql, call, register }
}

test('아이디 가입, 중복 방지, 비밀번호 확인, 로그아웃과 세션 만료', async () => {
  const { sql, call, register } = local()
  const username = 'monday',
    password = crypto.randomUUID()
  await call('couple', null, '', 401)
  await call('login', { username, password }, '', 403, { origin: 'https://example.net' })
  await call('register', { username, password: 'test' }, '', 400)
  await call('register', { username, password, start: '2024-02-30', name: '하루' }, '', 400)
  const first = await register(username, { password })
  assert.match(first.code, /^[A-Z0-9]{6}$/)
  assert.match(first.cookie, /^__Host-mongdol-session=/)
  assert.ok(!JSON.stringify(sql.prepare('SELECT * FROM love_accounts').get()).includes(password))
  await call('register', { username: 'MONDAY', password }, '', 409)
  await call('login', { username, password: 'notmysample' }, '', 401)
  const login = await call('login', { username, password })
  assert.equal(login.code, first.code)
  assert.notEqual(login.cookie, first.cookie)
  await call('logout', {}, login.cookie)
  await call('couple', null, login.cookie, 401)
  await call('couple', null, first.cookie)
  sql.exec('UPDATE love_sessions SET expires = 0')
  await call('couple', null, first.cookie, 401)
})

test('초대 전 정보 격리, 한 번만 연결, 동시 수정 및 다른 계정 차단', async () => {
  const { call, register } = local()
  const a = await register('alpha1', { name: '하나', school: '학교', start: '2024-02-29' })
  const b = await register('bravo2', { name: '둘' })
  const c = await register('charlie3')
  const before = await call('couple', null, b.cookie)
  assert.equal(before.users[a.code], undefined)
  await call('couple', { type: 'connect', code: a.code }, a.cookie, 400)
  await call('couple', { type: 'question', title: '문제', answer: '정답' }, b.cookie)
  const pair = await call('couple', { type: 'connect', code: a.code.toLowerCase() }, b.cookie)
  assert.equal(pair.users[b.code].start, '2024-02-29')
  assert.equal(pair.users[a.code].school, '학교')
  assert.equal(pair.users[b.code].questions.length, 1)
  await call('couple', { type: 'connect', code: a.code }, c.cookie, 400)
  await call('couple', { type: 'connect', code: b.code }, c.cookie, 400)
  await call('couple', { type: 'edit', patch: { partner: c.code } }, a.cookie, 400)
  await call('couple', { type: 'care', target: b.code, kind: 'pat' }, c.cookie, 400)
  await Promise.all([
    call('couple', { type: 'edit', patch: { activity: '공부 중' } }, a.cookie),
    call('couple', { type: 'edit', patch: { mood: '설레' } }, b.cookie),
    call('couple', { type: 'care', target: b.code, kind: '딸기' }, a.cookie),
  ])
  const after = await call('couple', null, b.cookie)
  assert.equal(after.users[a.code].activity, '공부 중')
  assert.equal(after.users[b.code].mood, '설레')
  assert.equal(after.event.target, b.code)
  assert.equal(after.users[a.code].foods[0], 1)
  assert.ok(!JSON.stringify(after).includes('alpha1'))
  assert.deepEqual(Object.keys((await call('couple', null, c.cookie)).users), [c.code])
  await call('couple?v=' + after.version, null, b.cookie, 204, { 'x-mongdol-me': b.code })
})

test('초대가 동시에 들어와도 한 커플로만 연결', async () => {
  const { call, register, sql } = local()
  const a = await register('first1'),
    b = await register('second2'),
    c = await register('third3')
  const results = await Promise.allSettled(
    [b, c].map((user) => call('couple', { type: 'connect', code: a.code }, user.cookie)),
  )
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1)
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM love_rooms').get().n, 2)
})
