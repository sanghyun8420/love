import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync, readdirSync } from 'node:fs'
import worker from './worker.js'

import { prompts } from './prompts.js'
import { schedule } from './daily.js'
import { anniversary, today, add } from '../src/model.js'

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
            all: async () => ({ results: statement.all(...args) }),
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

test('제출 전 정답 비공개, 파트너만 한 번 제출하고 오답과 정답을 함께 보관', async () => {
  const { call, register } = local()
  const author = await register('maker')
  const partner = await register('solver')
  const make = { type: 'question', title: '제일 좋아하는 과일은?', answer: '블루베리' }
  const created = await call('couple', make, author.cookie)
  const q = created.users[author.code].questions[0]
  assert.equal(q.answer, make.answer)
  const submit = { type: 'submitAnswer', id: q.id, text: '포도' }
  await call('couple', submit, author.cookie, 404)
  const joined = await call('couple', { type: 'connect', code: author.code }, partner.cookie)
  const view = (state) => state.users[author.code].questions[0]
  for (const state of [
    joined,
    await call('couple', null, partner.cookie),
    await call('couple', { type: 'edit', patch: { activity: '공부 중' } }, partner.cookie),
  ]) {
    assert.equal(view(state).id, q.id)
    assert.ok(!Object.hasOwn(view(state), 'answer'))
    assert.ok(!JSON.stringify(state).includes(make.answer))
  }
  await call('couple', submit, author.cookie, 404)
  await call('couple', { ...submit, text: '   ' }, partner.cookie, 400)
  const result = await call('couple', { ...submit, correct: true }, partner.cookie)
  assert.equal(view(result).submission.correct, false)
  assert.equal(view(result).submission.text, '포도')
  assert.equal(view(result).answer, make.answer)
  await call('couple', { ...submit, text: make.answer }, partner.cookie, 409)
  for (const person of [author, partner]) {
    assert.deepEqual(view(await call('couple', null, person.cookie)), view(result))
  }
})

test('기존 문제도 풀 수 있고 띄어쓰기와 영문 대소문자 차이는 허용', async () => {
  const { call, register, sql } = local()
  const a = await register('alpha4'),
    b = await register('bravo4')
  const room = JSON.parse(sql.prepare('SELECT data FROM love_rooms WHERE owner=?').get(a.code).data)
  room.users[a.code].questions.push({ title: '별명은?', answer: 'My 몽돌', time: 1000 })
  sql.prepare('UPDATE love_rooms SET data=? WHERE owner=?').run(JSON.stringify(room), a.code)
  const connected = await call('couple', { type: 'connect', code: b.code }, a.cookie)
  const legacy = connected.users[a.code].questions[0]
  await call('couple', { type: 'question', title: '좋아하는 색?', answer: '보라' }, a.cookie)
  const result = await call(
    'couple',
    { type: 'submitAnswer', id: legacy.id, text: 'my몽돌' },
    b.cookie,
  )
  const [first, second] = result.users[a.code].questions
  assert.equal(first.submission.correct, true)
  assert.equal(first.answer, 'My 몽돌')
  assert.equal(second.answer, undefined)
  assert.equal(first.id, legacy.id)
})

test('두 기기가 동시에 답해도 처음 제출한 답 하나만 저장', async () => {
  const { call, register } = local()
  const a = await register('alpha5'),
    b = await register('bravo5')
  await call('couple', { type: 'connect', code: a.code }, b.cookie)
  const created = await call(
    'couple',
    { type: 'question', title: '요일은?', answer: '금요일' },
    a.cookie,
  )
  const { id } = created.users[a.code].questions[0]
  const replies = await Promise.allSettled(
    ['금요일', '토요일'].map((text) =>
      call('couple', { type: 'submitAnswer', id, text }, b.cookie),
    ),
  )
  assert.equal(replies.filter((r) => r.status === 'fulfilled').length, 1)
  const stored = await call('couple', null, b.cookie)
  assert.deepEqual(
    stored.users[a.code].questions,
    replies.find((r) => r.status === 'fulfilled').value.users[a.code].questions,
  )
})

test('365 different prompts, one per KST day, custom questions defer rather than replace originals', async (t) => {
  assert.equal(prompts.length, 365)
  assert.equal(new Set(prompts).size, 365)
  const start = '2027-01-10'
  assert.equal(schedule({ start, custom: [] }, add(start, 500)).length, 365)
  const { register, call } = local()
  const time = Date.parse(start + 'T14:59:59Z')
  const clock = t.mock.method(Date, 'now', () => time)
  const a = await register('today1'),
    b = await register('today2')
  await call('couple', { type: 'dailyAdd', title: '미리' }, a.cookie, 400)
  const link = await call('couple', { type: 'connect', code: a.code }, b.cookie)
  const answer = { type: 'dailyAnswer', date: start, text: '비밀 답변' }
  assert.equal(link.daily.entries.length, 1)
  assert.equal(link.daily.entries[0].title, prompts[0])
  assert.ok(!JSON.stringify(link).includes(prompts[1]))
  const saved = await call('couple', answer, a.cookie)
  assert.equal(saved.earned, 3)
  await call('couple', answer, a.cookie, 409)
  await call('couple', { ...answer, date: add(start, 1) }, b.cookie, 400)
  const hidden = await call('couple', null, b.cookie)
  assert.equal(hidden.daily.entries[0].replied, true)
  assert.ok(!JSON.stringify(hidden).includes(answer.text))
  const shown = await call('couple', { ...answer, text: '다른 답' }, b.cookie)
  assert.equal(shown.daily.entries[0].theirs, answer.text)
  const custom = await call('couple', { type: 'dailyAdd', title: '나중에 여는 질문' }, a.cookie)
  const next = add(start, 1)
  assert.equal(custom.daily.queued[0].date, next)
  assert.equal(custom.daily.entries[0].theirs, '다른 답')
  assert.ok(!JSON.stringify(await call('couple', null, b.cookie)).includes('나중에 여는 질문'))
  const url = 'couple?v=' + custom.version + '&day=' + start
  const h = { 'x-mongdol-me': a.code }
  await call(url, null, a.cookie, 204, h)
  clock.mock.mockImplementation(() => time + 1000)
  assert.equal(today(), next)
  const tomorrow = await call(url, null, a.cookie, 200, h)
  assert.equal(tomorrow.daily.entries.length, 2)
  assert.equal(tomorrow.daily.entries[1].title, '나중에 여는 질문')
  assert.equal(tomorrow.daily.entries[0].mine, answer.text)
  clock.mock.mockImplementation(() => time + 86401000)
  assert.equal((await call('couple', null, b.cookie)).daily.entries[2].title, prompts[1])
})

test('anniversaries, shared calendar edits, conflict checks and isolated rooms', async () => {
  assert.equal(anniversary('2024-02-29', 'year-1').date, '2025-02-28')
  assert.equal(anniversary('2023-04-20', 'year-1').date, '2024-04-20')
  assert.equal(anniversary('2026-11-30', 'day-486').date, add('2026-11-30', 485))
  const { register, call } = local()
  const a = await register('cal1'),
    b = await register('cal2'),
    c = await register('cal3')
  const event = {
    type: 'saveEvent',
    title: '생일 파티',
    date: '2028-02-29',
    annual: true,
    time: '13:20',
    memo: '케이크',
  }
  await call('couple', event, a.cookie, 400)
  await call('couple', { type: 'connect', code: a.code }, b.cookie)
  await call('couple', { ...event, time: '32:00' }, a.cookie, 400)
  await call('couple', { ...event, date: '2027-02-29' }, a.cookie, 400)
  const added = (await call('couple', event, a.cookie)).calendar[0]
  assert.equal(added.time, event.time)
  assert.equal((await call('couple', null, b.cookie)).calendar[0].memo, event.memo)
  assert.deepEqual((await call('couple', null, c.cookie)).calendar, [])
  const edited = { ...added, type: 'saveEvent', title: '생일 저녁' }
  const changed = (await call('couple', edited, b.cookie)).calendar[0]
  assert.equal(changed.title, edited.title)
  await call('couple', edited, a.cookie, 409)
  const deleted = await call('couple', { ...changed, type: 'removeEvent' }, a.cookie)
  assert.deepEqual(deleted.calendar, [])
  await call('couple', { ...event, id: 'day-486' }, b.cookie)
  assert.equal((await call('couple', null, a.cookie)).calendar[0].id, 'day-486')
})

test('hearts are earned on the server, with daily limits and atomic purchases', async () => {
  const { call, register } = local()
  const a = await register('earn1'),
    b = await register('earn2')
  await call('couple', { type: 'connect', code: a.code }, b.cookie)
  await call('couple', { type: 'edit', patch: { gems: 1000 } }, a.cookie, 400)
  const buy = { type: 'stock', item: '푸딩' }
  await call('couple', buy, a.cookie, 400)
  const wash = { type: 'care', kind: 'wash', target: b.code }
  for (let i = 1; i <= 4; i++) {
    const state = await call('couple', wash, a.cookie)
    assert.equal(state.earned, i <= 3 ? 1 : 0)
    assert.equal(state.users[a.code].gems, Math.min(i, 3))
  }
  const results = await Promise.allSettled([1, 2].map(() => call('couple', buy, a.cookie)))
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1)
  const state = await call('couple', null, a.cookie)
  assert.equal(state.users[a.code].foods[2], 3)
  assert.equal(state.users[a.code].gems, 0)
  const created = await call(
    'couple',
    { type: 'question', title: '내 별명', answer: '캔디' },
    a.cookie,
  )
  assert.equal(created.earned, 2)
  const id = created.users[a.code].questions[0].id
  assert.equal(
    (await call('couple', { type: 'submitAnswer', id, text: '캔디' }, b.cookie)).earned,
    2,
  )
})

test('only the partner receives summons, device endpoints stay private and expire at logout', async (t) => {
  const { call, register, sql } = local()
  const a = await register('push1'),
    b = await register('push2')
  await call('push', null, '', 401)
  await call('couple', { type: 'summon' }, a.cookie, 400)
  await call('couple', { type: 'connect', code: a.code }, b.cookie)
  const endpoint = 'https://fcm.googleapis.com/fcm/send/test_only'
  const settings = await call('push', null, b.cookie)
  assert.match(settings.publicKey, /^[\w-]{87}$/)
  assert.ok(!settings.privateKey)
  await call('push', { endpoint: 'https://example.org/not-a-push-service' }, b.cookie, 400)
  await call('push', { endpoint }, b.cookie)
  const post = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 201 }))
  const notified = await call('couple', { type: 'summon' }, a.cookie)
  assert.ok(!JSON.stringify(notified).includes(endpoint))
  assert.ok(notified.users[b.code].unread)
  const recipient = await call('couple', null, b.cookie)
  assert.match(recipient.users[b.code].notices[0], /소환/)
  assert.ok(!JSON.stringify(recipient).includes(endpoint))
  assert.equal(post.mock.callCount(), 1)
  const [url, opts] = post.mock.calls[0].arguments
  assert.equal(url, endpoint)
  assert.match(opts.headers.authorization, /^vapid t=/)
  assert.equal(opts.body, undefined)
  const again = await call('couple', { type: 'summon' }, a.cookie)
  assert.equal(post.mock.callCount(), 2)
  assert.notEqual(again.users[b.code].summoned.key, recipient.users[b.code].summoned.key)
  assert.equal(again.users[b.code].summoned.count, 2)
  assert.equal(again.users[b.code].notices.filter((n) => n.includes('소환')).length, 1)
  await call('couple', { type: 'edit', patch: { unread: false } }, b.cookie)
  const fresh = await call('couple', { type: 'summon' }, a.cookie)
  assert.equal(fresh.users[b.code].summoned.count, 1)
  assert.equal(post.mock.callCount(), 3)
  await call('push', { enabled: false }, b.cookie)
  await call('couple', { type: 'summon' }, a.cookie)
  assert.equal(post.mock.callCount(), 3)
  await call('push', { endpoint }, b.cookie)
  await call('logout', {}, b.cookie)
  assert.equal(sql.prepare('SELECT COUNT(*) AS count FROM love_devices').get().count, 0)
  assert.equal((await call('push', null, a.cookie)).enabled, false)
})

test('existing couples get the first daily question without losing their settings', async () => {
  const { call, register, sql } = local()
  const a = await register('oldroom1'),
    b = await register('oldroom2')
  await call('couple', { type: 'connect', code: a.code }, b.cookie)
  const room = JSON.parse(sql.prepare('SELECT data FROM love_rooms WHERE owner=?').get(a.code).data)
  delete room.daily
  delete room.users[a.code].gems
  room.users[b.code].pet = '콩이'
  sql.prepare('UPDATE love_rooms SET data=? WHERE owner=?').run(JSON.stringify(room), a.code)
  const [left, right] = await Promise.all([a, b].map((user) => call('couple', null, user.cookie)))
  assert.equal(left.daily.entries.length, 1)
  assert.equal(left.version, right.version)
  assert.equal(right.users[b.code].pet, '콩이')
  assert.equal(left.users[a.code].gems, 0)
  assert.equal(right.daily.entries[0].title, prompts[0])
})

test('activities can be preset, custom, updated by either partner or cleared', async () => {
  const { call, register } = local()
  const a = await register('play1'),
    b = await register('play2')
  await call('couple', { type: 'connect', code: a.code }, b.cookie)
  const update = (activity, status = 200) =>
    call('couple', { type: 'edit', patch: { activity } }, a.cookie, status)
  for (const activity of [
    '게임 중',
    '밥 먹는 중',
    '  연습실에서 기타 치는 중 🎸  ',
    '가'.repeat(20),
    '',
  ]) {
    await update(activity)
    const partner = await call('couple', null, b.cookie)
    assert.equal(partner.users[a.code].activity, activity.trim())
    assert.equal(partner.users[b.code].activity, '')
  }
  for (const invalid of ['가'.repeat(21), '   ', '둘\n셋', 123, ['게임 중']])
    await update(invalid, 400)
})
