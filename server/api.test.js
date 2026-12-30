import { test } from 'node:test'
import { DatabaseSync } from 'node:sqlite'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { api } from './api.js'

function local() {
  const db = new DatabaseSync(':memory:')
  db.exec(readFileSync('drizzle/0000_mongdol.sql', 'utf8'))
  const env = {
    DB: {
      prepare(sql) {
        const query = db.prepare(sql)
        return {
          first: async () => query.get(),
          bind: (...params) => ({ run: async () => ({ meta: query.run(...params) }) }),
        }
      },
    },
  }
  return async (id, command, expected = 200, fn = api) => {
    const headers = { 'content-type': 'application/json', 'x-mongdol': '1' }
    const res = await fn(
      new Request('https://example.org/api/couple', {
        headers,
        method: command ? 'POST' : 'GET',
        body: command ? JSON.stringify(command) : undefined,
      }),
      env,
      id,
    )
    const result = await res.json()
    assert.equal(res.status, expected, result.error)
    return result
  }
}
test('등록과 코드 연결, 로그인 검증, 권한 검사', async () => {
  const call = local()
  await call(null, null, 401)
  assert.equal((await call('account1')).join, 'first')
  await call('account1', { type: 'join', name: '나', start: '2025-02-30' }, 400)
  const first = await call('account1', { type: 'join', name: '나', start: '2024-02-29' })
  assert.equal((await call('account2')).users, undefined)
  await call('account2', { type: 'join', code: '000000', name: '너' }, 400)
  const second = await call('account2', { type: 'join', code: first.current, name: '너' })
  const me = (await call('account1')).users[first.current]
  assert.equal(me.partner, second.current)
  assert.equal(second.users[second.current].start, '2024-02-29')
  assert.ok(!JSON.stringify(second).includes('account1'))
  await call('account3', null, 403)
  await call('account3', { type: 'join', name: '기타', code: first.current }, 403)
  await call('account1', { type: 'edit', patch: { partner: 'hidden' } }, 400)
})
test('양쪽 동시 수정, 문제 추가, 기념일과 돌보기 동기화', async () => {
  const call = local()
  const { current: a } = await call('A', { type: 'join', name: '나', start: '2024-01-01' })
  const { current: b } = await call('B', { type: 'join', code: a, name: '너' })
  await Promise.all([
    call('A', {
      type: 'edit',
      patch: { start: '2024-05-07', activity: '공부 중', home: '집', school: '학교' },
    }),
    call('B', { type: 'edit', patch: { mood: '보고 싶어' } }),
    call('A', { type: 'question', title: '좋아하는 색?', answer: '청록' }),
    call('B', { type: 'question', title: '좋아하는 과일?', answer: '사과' }),
  ])
  const left = await call('A'),
    right = await call('B')
  assert.deepEqual(left.users, right.users)
  assert.equal(left.users[b].mood, '보고 싶어')
  assert.equal(right.users[b].start, '2024-05-07')
  assert.equal(right.users[a].activity, '공부 중')
  assert.equal(right.users[a].questions.length, 1)
  assert.equal(left.users[b].questions.length, 1)
  await call('A', { type: 'care', target: b, kind: '딸기' })
  const state = await call('B')
  assert.equal(state.event.target, b)
  assert.equal(state.users[a].foods[0], 1)
})
