import { driveAction } from './drive.js'
import {
  road,
  physicsVersion,
  liftWarning,
  flipBonus,
  advanceDrive,
  startDrive,
  cars,
  tracks,
  upgrades,
  replayDrive,
} from '../src/drive.js'
import { foodGroups, menu, foods, prices } from '../src/food.js'
import { clothes, furnishings, interior } from '../src/catalog.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync, readdirSync } from 'node:fs'
import worker from './worker.js'
import { stages, targetAt, validRun, stageAt, unlockedRounds } from '../src/balance.js'
import { fresh, place } from '../src/puzzle.js'

import { prompts } from './prompts.js'
import { schedule } from './daily.js'
import { needs, anniversary, today, add, maxPlump, plumpLevel, digestMs } from '../src/model.js'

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
  assert.equal(link.daily.canAdd, false)
  assert.equal(link.daily.next, undefined)
  await call('couple', { type: 'dailyAdd', title: '예약 시도', editor: b.code }, b.cookie, 403)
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
  assert.equal(custom.daily.canAdd, true)
  assert.equal(custom.daily.next, add(next, 1))
  assert.deepEqual(custom.daily.queued, [])
  assert.ok(!JSON.stringify(custom).includes('나중에 여는 질문'))
  assert.ok(!JSON.stringify(await call('couple', null, a.cookie)).includes('나중에 여는 질문'))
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
  const buy = { type: 'stock', item: '푸딩', price: 3 }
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

test('new quizzes support editing, multiple answers, alternate wording and OX, preserving old memories', async () => {
  const { sql, register, call } = local()
  const a = await register('choice1'),
    b = await register('choice2')
  const room = JSON.parse(sql.prepare('SELECT data FROM love_rooms WHERE owner=?').get(a.code).data)
  const memory = { id: 'old-record', title: '예전 문제', answer: '추억', time: 23 }
  room.users[a.code].questions.push(memory)
  sql.prepare('UPDATE love_rooms SET data=? WHERE owner=?').run(JSON.stringify(room), a.code)
  await call('couple', { type: 'connect', code: a.code }, b.cookie)
  const create = {
    type: 'question',
    kind: 'choice',
    title: '두 가지를 골라요',
    options: ['참외', '수박', '귤'],
    correctIds: [2, 0],
  }
  const question = (r) => r.users[a.code].questions.at(-1)
  await call('couple', { ...create, correctIds: [] }, a.cookie, 400)
  await call('couple', { ...create, options: ['수박', '수박'] }, a.cookie, 400)
  await call('couple', { ...create, type: 'revise', id: 'old-record' }, a.cookie, 409)
  const first = question(await call('couple', create, a.cookie))
  const edit = {
    ...create,
    id: first.id,
    revision: first.revision,
    type: 'revise',
    title: '수정된 문제',
  }
  await call('couple', edit, b.cookie, 409)
  const edited = question(await call('couple', edit, a.cookie))
  assert.equal(edited.revision, 2)
  const hidden = question(await call('couple', null, b.cookie))
  assert.equal(hidden.title, edit.title)
  assert.equal(hidden.correctIds, undefined)
  assert.equal(hidden.answer, undefined)
  const attempt = { type: 'submitAnswer', id: edited.id, ids: [0, 2] }
  await call('couple', attempt, b.cookie, 409)
  await call('couple', { ...attempt, revision: 2, ids: [2, 2] }, b.cookie, 400)
  const solved = question(await call('couple', { ...attempt, revision: 2 }, b.cookie))
  assert.equal(solved.submission.correct, true)
  await call('couple', { ...edit, revision: 2 }, a.cookie, 409)
  const ox = question(await call('couple', { ...create, kind: 'ox', correctIds: [1] }, a.cookie))
  await call('couple', { type: 'submitAnswer', id: ox.id, ids: [0, 1] }, b.cookie, 400)
  const marked = question(
    await call('couple', { type: 'submitAnswer', id: ox.id, ids: [0] }, b.cookie),
  )
  assert.equal(marked.answer, 'X')
  assert.equal(marked.submission.text, 'O')
  assert.equal(marked.submission.correct, false)
  const essay = question(
    await call(
      'couple',
      { type: 'question', kind: 'essay', title: '별명', answer: '하트', alternatives: ['heart'] },
      a.cookie,
    ),
  )
  assert.equal(question(await call('couple', null, b.cookie)).alternatives, undefined)
  const result = await call(
    'couple',
    { type: 'submitAnswer', id: essay.id, text: 'Hea rt' },
    b.cookie,
  )
  assert.ok(question(result).submission.correct)
  assert.deepEqual((await call('couple', null, a.cookie)).users[a.code].questions[0], memory)
})

test('polls stay in the room and a first vote, including choice zero, cannot be replaced', async () => {
  const { call, register } = local()
  const a = await register('poll1'),
    b = await register('poll2'),
    c = await register('poll3')
  const poll = { type: 'poll', title: '데이트', options: ['산책', '영화', '도서관'] }
  await call('couple', poll, a.cookie, 400)
  await call('couple', { type: 'connect', code: a.code }, b.cookie)
  const state = await call('couple', poll, a.cookie)
  const v = { type: 'vote', id: state.polls[0].id, choice: 0 }
  await call('couple', v, c.cookie, 400)
  await call('couple', { ...v, choice: 3 }, a.cookie, 400)
  await Promise.all([a, b].map((u) => call('couple', v, u.cookie)))
  const before = await call('couple', null, a.cookie)
  await call('couple', { ...v, choice: 2 }, a.cookie, 409)
  await call('couple', v, b.cookie, 409)
  const after = await call('couple', null, a.cookie)
  assert.equal(after.version, before.version)
  assert.deepEqual(after.polls[0].votes, { [a.code]: 0, [b.code]: 0 })
  const next = await call('couple', poll, b.cookie)
  const vote = { ...v, id: next.polls[0].id }
  const results = await Promise.allSettled(
    [1, 2].map((choice) => call('couple', { ...vote, choice }, a.cookie)),
  )
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1)
  assert.match(results.find((r) => r.status === 'rejected').reason.message, /이미 투표/)
  const stored = await call('couple', null, b.cookie)
  assert.deepEqual(
    stored.polls[0].votes,
    results.find((r) => r.status === 'fulfilled').value.polls[0].votes,
  )
  assert.deepEqual(stored.polls[1].votes, before.polls[0].votes)
  assert.deepEqual((await call('couple', null, c.cookie)).polls, [])
})
test('only partner can wash or feed, old inventory is extended, status and rough area can be cleared', async (t) => {
  const { call, register, sql } = local()
  const base = Date.parse('2027-01-01T02:00:00Z')
  const clock = t.mock.method(Date, 'now', () => base)
  const a = await register('bath1'),
    b = await register('bath2')
  const room = JSON.parse(sql.prepare('SELECT data FROM love_rooms WHERE owner=?').get(a.code).data)
  room.users[a.code].foods = [2, 1, 0, 0, 1, 2]
  sql.prepare('UPDATE love_rooms SET data=? WHERE owner=?').run(JSON.stringify(room), a.code)
  await call('couple', { type: 'connect', code: a.code }, b.cookie)
  await call(
    'couple',
    {
      type: 'edit',
      patch: { activity: '학교 가는 중', message: '곧 연락할게', place: '서울 근처' },
    },
    a.cookie,
  )
  const state = await call('couple', null, b.cookie)
  assert.equal(state.users[a.code].place, '서울 근처')
  assert.equal(state.users[a.code].message, '곧 연락할게')
  assert.equal(state.users[a.code].activity, '학교 가는 중')
  await call('couple', { type: 'edit', patch: { place: '세종대로 123' } }, a.cookie, 400)
  await call('couple', { type: 'edit', patch: { place: '세종대로16길' } }, a.cookie)
  assert.equal((await call('couple', null, b.cookie)).users[a.code].place, '세종대로16길 근처')
  await call('couple', { type: 'edit', patch: { place: '', message: '' } }, a.cookie)
  assert.equal((await call('couple', null, b.cookie)).users[a.code].place, '')
  await call('couple', { type: 'edit', patch: { fedAt: 0 } }, a.cookie, 400)
  for (const kind of ['딸기', 'wash'])
    await call('couple', { type: 'care', target: a.code, kind }, a.cookie, 400)
  clock.mock.mockImplementation(() => base + 24 * 3600000)
  const hungry = await call('couple', null, a.cookie)
  assert.match(hungry.users[a.code].notices[0], /밥과 샤워/)
  const wash = await call('couple', { type: 'care', target: b.code, kind: 'wash' }, a.cookie)
  assert.equal(wash.users[b.code].washedAt, Date.now())
  assert.equal(wash.users[b.code].fedAt, base)
  for (let i = 0; i < 3; i++)
    await call('couple', { type: 'care', target: b.code, kind: 'pat' }, a.cookie)
  const stock = await call('couple', { type: 'stock', item: '엽떡', price: 4 }, a.cookie)
  assert.deepEqual(stock.users[a.code].foods.slice(0, 7), [2, 1, 0, 0, 1, 2, 1])
  const fed = await call('couple', { type: 'care', target: b.code, kind: '엽떡' }, a.cookie)
  assert.equal(fed.users[b.code].fedAt, Date.now())
  assert.equal(fed.users[a.code].foods[6], 0)
  for (const remaining of [1, 0]) {
    const next = await call('couple', { type: 'care', target: b.code, kind: '딸기' }, a.cookie)
    assert.equal(next.users[a.code].foods[0], remaining)
    assert.equal(next.users[b.code].fedAt, Date.now())
  }
  await call('couple', { type: 'care', target: b.code, kind: '딸기' }, a.cookie, 400)
  await call('couple', { type: 'care', target: b.code, kind: '엽떡' }, a.cookie, 400)
})

test('two games validate moves, calculate best and current scores and save both boards', async () => {
  const { call, register } = local()
  const a = await register('gamea'),
    b = await register('gameb')
  await call('couple', { type: 'connect', code: a.code }, b.cookie)
  const move = { type: 'move', turn: 0, slot: 0, index: 0, score: 999 }
  const first = await call('couple', move, a.cookie)
  assert.equal(first.users[a.code].game.score, 15)
  await call('couple', move, a.cookie, 409)
  await call('couple', { ...move, slot: 1, turn: 1 }, a.cookie, 400)
  const second = await call('couple', { ...move, slot: 1, turn: 1, index: 23 }, a.cookie)
  assert.equal(second.users[a.code].game.score, 55)
  for (let turn = 0; turn < 2; turn++)
    await call('couple', { type: 'melon', action: 'drop', x: 300, turn, score: 999 }, a.cookie)
  const resumed = (await call('couple', null, a.cookie)).users[a.code]
  assert.equal(resumed.melon.state.bodies.length, 1)
  assert.equal(resumed.melon.score, 3)
  const partner = (await call('couple', null, b.cookie)).users[a.code]
  assert.deepEqual(partner.game, { score: 55, best: 55 })
  assert.deepEqual(partner.melon, { score: 3, best: 3 })
  const restarted = await call('couple', { type: 'melon', action: 'restart', turn: 2 }, a.cookie)
  assert.equal(restarted.users[a.code].melon.score, 0)
  assert.equal(restarted.users[a.code].melon.best, 3)
  assert.equal(restarted.users[a.code].game.score, 55)
})

test('별돌 정원의 가로·세로 동시 삭제와 콤보, 새 판 기록', () => {
  const game = fresh()
  for (let i = 3; i < 7; i++) game.board[i] = 1
  for (let i = 1; i < 7; i++) game.board[i * 7] = 2
  const next = place(game, 1, 0)
  assert.equal(next.cleared.length, 13)
  assert.ok(next.board.every((v) => !v))
  assert.equal(next.combo, 1)
  assert.equal(next.score, 115)
  assert.equal(place(next, 1, 0), null)
  assert.equal(fresh(next).best, next.score)
})

test('돌봄 알림은 낮에 동의한 기기에만 하루에 한 번 전송', async (t) => {
  const { register, call } = local()
  let clock = Date.parse('2027-01-01T02:00:00Z')
  t.mock.method(Date, 'now', () => clock)
  const post = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 201 }))
  const a = await register('buddy1'),
    b = await register('buddy2')
  await call('couple', { type: 'connect', code: a.code }, b.cookie)
  await call('push', null, a.cookie)
  const pair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, [
    'deriveBits',
  ])
  const p256dh = Buffer.from(await crypto.subtle.exportKey('raw', pair.publicKey)).toString(
    'base64url',
  )
  const auth = Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString('base64url')
  const endpoint = 'https://fcm.googleapis.com/fcm/send/test_only'
  await call('push', { enabled: true, endpoint, care: { auth, p256dh } }, a.cookie)
  await call('push', { enabled: true, endpoint: endpoint + '2' }, b.cookie)
  assert.equal((await call('push', null, a.cookie)).care, true)
  clock += 14 * 3600000
  await call('care-check', {}, '', 204)
  assert.equal(post.mock.callCount(), 0)
  clock += 10 * 3600000
  await call('care-check', {}, '', 204)
  assert.equal(post.mock.callCount(), 1)
  const [url, request] = post.mock.calls[0].arguments
  assert.equal(url, endpoint)
  assert.ok(request.body.byteLength > 4)
  const live = await call('couple', null, a.cookie)
  assert.match(live.users[a.code].notices[0], /샤워/)
  clock += 3600000
  await call('care-check', {}, '', 204)
  assert.equal(post.mock.callCount(), 1)
  await call('push', { enabled: true, endpoint }, a.cookie)
  assert.equal((await call('push', null, a.cookie)).care, false)
  clock += 86400000
  await call('care-check', {}, '', 204)
  await call('couple', null, a.cookie)
  assert.equal(post.mock.callCount(), 1)
})

test('블록 12개와 과일 5쌍마다 한 번 지급하며 새 판에서도 게임별 진척도를 유지한다', async () => {
  const { call, register, sql } = local()
  const a = await register('gamer111')
  const b = await register('gamer222')
  await call('couple', { type: 'connect', code: a.code }, b.cookie)
  sql
    .prepare(
      "UPDATE love_rooms SET data=json_set(data,'$.users.' || owner || '.gameProgress',json(?)) WHERE owner=?",
    )
    .run(JSON.stringify({ blocks: 9, fruit: 4 }), a.code)
  let data = await call('couple', null, a.cookie)
  let board = data.users[a.code].game
  const change = async (cmd, expect = 200) => {
    const result = await call('couple', cmd, a.cookie, expect, {
      'x-mongdol-game': a.code + '/' + data.version + '/' + data.now,
    })
    if (expect === 200) data.version = result.version
    return result
  }
  for (const [slot, index] of [
    [0, 0],
    [1, 23],
    [2, 40],
  ]) {
    const action = { type: 'move', turn: board.turn, slot, index, earned: 500, gems: 500 }
    board = place(board, slot, index)
    const saved = await change(action)
    assert.deepEqual(saved.gamePatch.game, board)
    assert.equal(saved.gamePatch.gameProgress.blocks, (10 + slot) % 12)
    assert.equal(saved.earned, slot === 2 ? 1 : 0)
    assert.equal(saved.gamePatch.gems, slot === 2 ? 1 : 0)
    assert.equal(saved.users, undefined)
    await change(action, 409)
  }
  const dropped = await change({ type: 'melon', action: 'drop', turn: 0, x: 300 })
  assert.equal(dropped.earned, 0)
  const merged = await change({ type: 'melon', action: 'drop', turn: 1, x: 300 })
  assert.equal(merged.earned, 1)
  assert.deepEqual(merged.gamePatch.gameProgress, { blocks: 0, fruit: 0 })
  assert.equal(merged.gamePatch.gems, 2)
  assert.equal(merged.gamePatch.rewards.fruit, 1)
  assert.equal(merged.gamePatch.rewards.blocks, 1)
  await change({ type: 'melon', action: 'drop', turn: 1, x: 300 }, 409)
  const reset = await change({ type: 'melon', action: 'restart', turn: 2 })
  assert.equal(reset.earned, 0)
  assert.equal(reset.gamePatch.gems, 2)
  const bought = await call('couple', { type: 'stock', item: '주먹밥', price: 2 }, a.cookie)
  assert.equal(bought.users[a.code].gems, 0)
  assert.equal(bought.users[b.code].gems, 0)
  assert.deepEqual(bought.users[a.code].game, board)
})

test('서버보다 뒤처진 게임 화면에는 짝꿍의 변경 사항까지 전송한다', async () => {
  const { call, register } = local()
  const a = await register('player1')
  const b = await register('player2')
  await call('couple', { type: 'connect', code: a.code }, b.cookie)
  const initial = await call('couple', null, a.cookie)
  await call('couple', { type: 'edit', patch: { message: '나도 게임 중!' } }, b.cookie)
  const updated = await call(
    'couple',
    { type: 'move', slot: 0, index: 0, turn: 0 },
    a.cookie,
    200,
    { 'x-mongdol-game': a.code + '/' + initial.version + '/' + initial.now },
  )
  assert.equal(updated.users[b.code].message, '나도 게임 중!')
  assert.equal(updated.gamePatch, undefined)
})

test('수박정원에서 연쇄 합치기로 5쌍을 넘기면 남는 횟수를 다음 목표로 이월한다', async () => {
  const { call, register, sql } = local()
  const a = await register('combo11')
  const fromDb = () =>
    JSON.parse(sql.prepare('SELECT data FROM love_rooms WHERE owner=?').get(a.code).data)
  // Two cherries become a strawberry, then the two strawberries merge.
  const first = await call('couple', { type: 'melon', action: 'drop', turn: 0, x: 300 }, a.cookie)
  assert.equal(first.earned, 0)
  const snapshot = fromDb()
  snapshot.users[a.code].gameProgress = { fruit: 4 }
  const game = snapshot.users[a.code].melon
  const state = game.state
  const base = state.bodies[0]
  state.bodies = [
    { ...base, level: 1, y: 690, vy: 0 },
    { ...base, id: 2, y: 652, vy: 0 },
  ]
  state.nextId = 3
  game.current = 0
  sql.prepare('UPDATE love_rooms SET data=? WHERE owner=?').run(JSON.stringify(snapshot), a.code)
  const after = await call('couple', { type: 'melon', action: 'drop', turn: 1, x: 300 }, a.cookie)
  assert.equal(after.users[a.code].melon.state.bodies.length, 1)
  assert.equal(after.earned, 1)
  assert.equal(after.users[a.code].gems, 1)
  assert.equal(after.users[a.code].gameProgress.fruit, 1)
  const reset = await call('couple', { type: 'melon', action: 'restart', turn: 2 }, a.cookie)
  assert.equal(reset.users[a.code].gameProgress.fruit, 1)
  assert.equal(reset.earned, 0)
})

test('연속 식사는 짝꿍만 통통하게 만들며, 최대 여섯 단계에서 네 시간마다 한 단계씩 줄어든다', async (t) => {
  const { call, register } = local()
  let now = Date.parse('2027-01-01T00:00:00Z')
  t.mock.method(Date, 'now', () => now)
  const me = await register('round11'),
    mate = await register('round22')
  const linked = await call('couple', { type: 'connect', code: me.code }, mate.cookie)
  const feed = (kind, expect = 200) =>
    call('couple', { type: 'care', target: mate.code, kind }, me.cookie, expect)
  const level = async () => plumpLevel((await call('couple', null, mate.cookie)).users[mate.code])
  assert.equal(maxPlump, 6)
  assert.equal(digestMs, 4 * 3600000)
  assert.equal(plumpLevel(linked.users[mate.code]), 0)
  await call('couple', { type: 'edit', patch: { plump: 6 } }, mate.cookie, 400)
  await feed('엽떡', 400)
  assert.equal(await level(), 0)
  let eaten = 0
  for (const item of ['딸기', '딸기', '주먹밥', '주먹밥', '푸딩', '푸딩', '사과']) {
    const r = await feed(item)
    assert.equal(plumpLevel(r.users[me.code]), 0)
    assert.equal(plumpLevel(r.users[mate.code]), Math.min(++eaten, maxPlump))
    assert.equal(r.users[me.code].gems, Math.min(eaten, 3))
    assert.equal(needs(r.users[mate.code]).dirt, eaten * 5)
    assert.equal(needs(r.users[me.code]).dirt, 0)
  }
  now += digestMs - 1
  assert.equal(await level(), 6)
  now += 1
  assert.equal(await level(), 5)
  assert.equal(needs((await feed('wash')).users[mate.code]).dirt, 0)
  await feed('pat')
  now += 2 * digestMs
  assert.equal(await level(), 3)
  await feed('딸기', 400)
  assert.equal(await level(), 3)
  await feed('도넛')
  assert.equal(await level(), 4)
  now += 24 * 3600000
  assert.equal(await level(), 0)
})

test('지정된 한 계정만 하루 질문을 추가하고 두 사람 모두 답한다', async () => {
  const { register, call, sql } = local()
  const a = await register('author11'),
    b = await register('author22')
  await call('couple', { type: 'connect', code: a.code }, b.cookie)
  sql
    .prepare("UPDATE love_rooms SET data=json_remove(data,'$.daily.editor') WHERE owner=?")
    .run(a.code)
  assert.equal((await call('couple', null, a.cookie)).daily.canAdd, true)
  assert.equal((await call('couple', null, b.cookie)).daily.canAdd, false)
  sql
    .prepare("UPDATE love_rooms SET data=json_set(data,'$.daily.editor',partner) WHERE owner=?")
    .run(a.code)
  const q = { type: 'dailyAdd', title: '즐거웠던 여행은?' }
  await call('couple', { type: 'edit', patch: { editor: a.code } }, a.cookie, 400)
  await call('couple', { ...q, editor: a.code }, a.cookie, 403)
  const saved = await call('couple', q, b.cookie)
  assert.equal(saved.daily.canAdd, true)
  assert.equal(saved.daily.next, add(saved.now, 2))
  const hidden = await call('couple', null, a.cookie)
  assert.equal(hidden.daily.canAdd, false)
  assert.equal(hidden.daily.next, undefined)
  assert.ok(!JSON.stringify(hidden).includes(q.title))
  const answer = { type: 'dailyAnswer', date: hidden.now, text: '서울' }
  await call('couple', answer, a.cookie)
  const both = await call('couple', { ...answer, text: '부산' }, b.cookie)
  assert.equal(both.daily.entries[0].theirs, '서울')
})

test('가구는 함께 구매하고 옷은 개인이 보관한다. 동시에 사도 한 번만 차감한다', async () => {
  const { call, register, sql } = local()
  const a = await register('house11'),
    b = await register('house22')
  const sofa = { type: 'furnish', mode: 'buy', item: '민트 소파', price: 320 }
  await call('couple', sofa, a.cookie, 400)
  await call('couple', { ...sofa, price: 0 }, a.cookie, 409)
  await call('couple', { ...sofa, mode: 'equip' }, a.cookie, 400)
  await call('couple', { type: 'edit', patch: { wardrobe: ['토끼 귀'] } }, a.cookie, 400)
  await call('couple', { type: 'edit', patch: { accessory: '토끼 귀' } }, a.cookie, 400)
  sql.exec("UPDATE love_rooms SET data=json_set(data,'$.users.' || owner || '.gems',1500)")
  await call('couple', { ...sofa, price: 96 }, a.cookie, 409)
  await call('couple', { ...sofa, price: undefined }, a.cookie, 409)
  assert.equal((await call('couple', null, a.cookie)).users[a.code].gems, 1500)
  await call('couple', sofa, a.cookie)
  await call('couple', { ...sofa, item: '와이드 TV', price: 480 }, b.cookie)
  const pair = await call('couple', { type: 'connect', code: a.code }, b.cookie)
  assert.equal(pair.house.placed.sofa, sofa.item)
  assert.equal(pair.house.placed.tv, '와이드 TV')
  assert.deepEqual(pair.house.owned.sort(), [sofa.item, '와이드 TV'].sort())
  const wear = { type: 'dress', mode: 'buy', item: '토끼 귀', price: 67 }
  const dressed = await call('couple', wear, a.cookie)
  assert.equal(dressed.users[a.code].gems, 1113)
  assert.equal(dressed.users[a.code].accessory, wear.item)
  await call('couple', { ...wear, mode: 'equip' }, b.cookie, 400)
  await call('couple', wear, a.cookie, 409)
  await call('couple', { ...wear, item: '나비넥타이', price: 45 }, a.cookie)
  const consoleTable = { ...sofa, item: '게임 콘솔', price: 450 }
  const attempts = await Promise.allSettled(
    [a, b].map((u) => call('couple', consoleTable, u.cookie)),
  )
  assert.equal(attempts.filter((r) => r.status === 'fulfilled').length, 1)
  const state = await call('couple', null, b.cookie)
  const u = state.users[a.code],
    v = state.users[b.code]
  assert.equal(u.accessory, wear.item)
  assert.equal(u.outfit, '나비넥타이')
  assert.equal(u.gems + v.gems, 1638)
  assert.equal(state.house.placed.console, '게임 콘솔')
  const removed = await call('couple', { ...consoleTable, mode: 'remove' }, b.cookie)
  assert.equal(removed.house.placed.console, undefined)
  assert.ok(removed.house.owned.includes(consoleTable.item))
  const restored = await call('couple', { ...consoleTable, mode: 'equip' }, a.cookie)
  assert.deepEqual(restored.house, state.house)
  assert.equal(restored.users[a.code].gems, u.gems)
  assert.equal(restored.users[b.code].gems, v.gems)
  await call('couple', { ...sofa, item: '없는 가구' }, a.cookie, 400)
})

test('내 돌만 운동하고 다섯 차례 균형을 맞춰야 한 단계 줄어든다. 같은 기록은 재사용하지 못한다', async (t) => {
  let time = Date.parse('2027-01-10T15:00:00Z')
  t.mock.method(Date, 'now', () => time)
  const { call, register } = local()
  const a = await register('running1'),
    b = await register('running2')
  await call('couple', { type: 'connect', code: a.code }, b.cookie)
  for (let i = 0; i < 2; i++)
    await call('couple', { type: 'care', target: a.code, kind: '딸기' }, b.cookie)
  const start = { type: 'startRun' }
  await call('couple', { ...start, target: b.code }, a.cookie, 400)
  const me = (await call('couple', start, a.cookie)).users[a.code]
  assert.equal(me.plump, 2)
  assert.equal((await call('couple', null, b.cookie)).users[a.code].workout, undefined)
  const holds = trackWorkout(me.workout.id)
  const finish = { type: 'finishRun', id: me.workout.id, holds }
  await call('couple', finish, a.cookie, 400)
  time += 12000
  await call('couple', finish, b.cookie, 409)
  await call('couple', { ...finish, holds: holds.slice(0, 4) }, a.cookie, 400)
  await call(
    'couple',
    { ...finish, holds: holds.map((points) => points.map(([t]) => [t, 50])) },
    a.cookie,
    400,
  )
  const result = await call('couple', finish, a.cookie)
  assert.equal(result.users[a.code].plump, 1)
  assert.equal(result.users[a.code].fedAt, me.fedAt)
  assert.equal(result.users[a.code].washedAt, me.washedAt)
  assert.equal(needs(result.users[a.code]).dirt, 25)
  assert.equal(needs(result.users[b.code]).dirt, 0)
  assert.equal(result.users[a.code].runWins, 1)
  assert.equal(result.users[b.code].plump, undefined)
  await call('couple', finish, a.cookie, 409)
  const practice = (await call('couple', start, b.cookie)).users[b.code]
  time += 12000
  const done = await call(
    'couple',
    { ...finish, id: practice.workout.id, holds: trackWorkout(practice.workout.id) },
    b.cookie,
  )
  assert.equal(plumpLevel(done.users[b.code]), 0)
  assert.equal(done.users[a.code].plump, 1)
})

function trackWorkout(id, goal = 5, wins = 0) {
  let t = 0
  return Array.from({ length: goal }, (_, i) => {
    const { hold } = stageAt(i, wins)
    t += 250
    return Array.from({ length: Math.ceil(hold / 100) + 1 }, () => {
      t += 100
      return [t, Math.round(targetAt(id, i, t, wins).center)]
    })
  })
}

test('운동은 멈춘 공이나 중간 기록이 빠진 채로 성공하지 않는다', () => {
  const id = 'f67a1e5d-8222-4b01-b895-5accba1e36ff'
  const holds = trackWorkout(id)
  assert.ok(validRun(id, holds, 12000))
  assert.equal(
    validRun(
      id,
      holds.map((p) => [p.at(-1)]),
      12000,
    ),
    false,
  )
  assert.equal(
    validRun(
      id,
      holds.map((p) => p.slice(0, 6)),
      12000,
    ),
    false,
  )
  assert.equal(
    validRun(
      id,
      holds.map((p) => p.filter((_, i) => i !== 4)),
      12000,
    ),
    false,
  )
  for (let i = 0; i < stages.length; i++) {
    const { radius, hold, speed } = stages[i]
    // Even around a turn, standing still can't cover the full hold.
    assert.ok(((4 * radius) / speed) * 1000 < hold)
    for (let x = 0; x <= 100; x++) {
      const frozen = holds.map((p, j) => (i === j ? p.map(([t]) => [t, x]) : p))
      assert.equal(validRun(id, frozen, 12000), false)
    }
  }
})

test('이전에 산 물건은 추가 차감 없이 적용하며 새 테이블은 기존 가구와 함께 둔다', async () => {
  const { sql, register, call } = local()
  const a = await register('sofaowner')
  const data = JSON.parse(sql.prepare('SELECT data FROM love_rooms WHERE owner=?').get(a.code).data)
  data.house = { owned: ['민트 소파'], placed: { sofa: '살구 소파' } }
  Object.assign(data.users[a.code], { wardrobe: ['헤드폰'], gems: 99 })
  sql.prepare('UPDATE love_rooms SET data=? WHERE owner=?').run(JSON.stringify(data), a.code)
  await call('couple', { type: 'dress', mode: 'equip', item: '헤드폰' }, a.cookie)
  const worn = await call('couple', { type: 'furnish', mode: 'equip', item: '민트 소파' }, a.cookie)
  assert.equal(worn.users[a.code].accessory, '헤드폰')
  assert.equal(worn.users[a.code].gems, 99)
  const bought = await call(
    'couple',
    { type: 'furnish', mode: 'buy', item: '딸기 케이크상', price: 99 },
    a.cookie,
  )
  assert.deepEqual(bought.house.placed, { sofa: '민트 소파', table: '딸기 케이크상' })
  assert.equal(bought.users[a.code].gems, 0)
})

test('완주할수록 다음 세트가 빨라지고 목표는 최대 10회까지 선택한다', async (t) => {
  let time = Date.parse('2027-01-10T15:00:00Z')
  t.mock.method(Date, 'now', () => time)
  const { call, register } = local()
  const a = await register('training1')
  const b = await register('training2')
  await call('couple', { type: 'connect', code: a.code }, b.cookie)
  await call('couple', { type: 'edit', patch: { runWins: 99 } }, a.cookie, 400)
  await call('couple', { type: 'startRun', goal: 4 }, a.cookie, 400)
  for (let wins = 0; wins <= 5; wins++) {
    const goal = unlockedRounds(wins)
    assert.equal(goal, 5 + wins)
    await call('couple', { type: 'startRun', goal: goal + 1 }, a.cookie, 400)
    if (wins > 0) assert.ok(stageAt(0, wins).speed > stageAt(0, wins - 1).speed)
    if (goal === 10)
      for (let i = 0; i < 2; i++)
        await call('couple', { type: 'care', target: a.code, kind: '딸기' }, b.cookie)
    const state = await call('couple', { type: 'startRun', goal }, a.cookie)
    const { id } = state.users[a.code].workout
    const holds = trackWorkout(id, goal, wins)
    time += 30000
    const finish = { type: 'finishRun', id, holds }
    await call('couple', { ...finish, holds: holds.slice(1) }, a.cookie, 400)
    const result = await call('couple', finish, a.cookie)
    assert.equal(result.users[a.code].runWins, wins + 1)
    assert.equal(needs(result.users[a.code]).dirt, Math.min(100, (wins + 1) * (10 + wins) * 1.5))
    assert.equal(plumpLevel(result.users[a.code]), 0)
    assert.equal(result.users[b.code].runWins, undefined)
  }
  assert.equal(unlockedRounds(200), 10)
  const shorter = await call('couple', { type: 'startRun', goal: 5 }, a.cookie)
  assert.equal(shorter.users[a.code].workout.goal, 5)
})

test('벽지와 바닥을 두 사람이 모든 방에 다시 쓰고, 다른 방의 소품은 섞이지 않는다', async () => {
  const { call, register, sql } = local()
  const a = await register('studio1')
  const b = await register('studio2')
  await call('couple', { type: 'connect', code: a.code }, b.cookie)
  sql.exec("UPDATE love_rooms SET data=json_set(data,'$.users.' || owner || '.gems',600)")
  const wall = { type: 'furnish', mode: 'buy', item: '벚꽃 정원', price: 40, room: 'living' }
  const tub = { ...wall, item: '조개 욕조', room: 'bath', price: 420 }
  await call('couple', { ...wall, room: '__proto__' }, a.cookie, 400)
  await call('couple', { ...tub, room: 'kitchen' }, a.cookie, 400)
  await call('couple', { ...wall, mode: 'equip' }, b.cookie, 400)
  await call('couple', wall, a.cookie)
  await call('couple', { ...wall, room: 'kitchen' }, a.cookie, 409)
  await call('couple', { ...wall, room: 'kitchen', mode: 'equip' }, b.cookie)
  await call('couple', tub, a.cookie)
  await call('couple', { ...wall, room: 'bath', mode: 'equip' }, b.cookie)
  await call('couple', { ...wall, item: '자작나무', room: 'bath', mode: 'equip' }, b.cookie)
  const result = await call('couple', { ...wall, mode: 'remove' }, b.cookie)
  assert.equal(result.users[a.code].gems, 140)
  assert.equal(result.users[b.code].gems, 0)
  assert.equal(result.house.placed.livingWall, undefined)
  assert.equal(result.house.placed.bathWall, wall.item)
  assert.equal(result.house.placed.kitchenWall, wall.item)
  assert.equal(result.house.placed.bathFloor, '자작나무')
  assert.equal(result.house.placed.bathTub, tub.item)
  assert.equal(result.house.placed.sofa, '살구 소파')
})

test('새 계정은 블록 세 조각과 첫 과일 한 쌍으로 보석을 바로 받지 않는다', async () => {
  const { call, register } = local()
  const a = await register('gardener')
  for (const [turn, index] of [0, 23, 40].entries()) {
    const placed = await call(
      'couple',
      { type: 'move', turn, index, slot: turn, gameProgress: { blocks: 11 } },
      a.cookie,
    )
    assert.equal(placed.earned, 0)
  }
  const reset = await call('couple', { type: 'restart', turn: 3 }, a.cookie)
  assert.equal(reset.users[a.code].gameProgress.blocks, 3)
  for (let turn = 0; turn < 2; turn++) {
    const drop = await call('couple', { type: 'melon', turn, action: 'drop', x: 300 }, a.cookie)
    assert.equal(drop.earned, 0)
  }
  const user = (await call('couple', null, a.cookie)).users[a.code]
  assert.deepEqual(user.gameProgress, { blocks: 3, fruit: 1 })
  assert.equal(user.gems, 0)
})

test('추가한 음식 8개 분류와 두 테마는 기존 냉장고 순서와 구매 기록을 유지한다', async () => {
  assert.deepEqual(foods.slice(0, 18), [
    '딸기',
    '주먹밥',
    '푸딩',
    '사과',
    '도넛',
    '피자',
    '엽떡',
    '불고기',
    '비빔밥',
    '돈까스',
    '김밥',
    '라면',
    '초밥',
    '치킨',
    '햄버거',
    '만두',
    '김치찌개',
    '아이스크림',
  ])
  assert.equal(new Set(foods).size, 65)
  assert.equal(foodGroups.length, 8)
  for (let i = 0; i < 8; i++) assert.ok(menu.filter((row) => row[2] === i).length >= 5)
  for (const records of [clothes, furnishings, interior]) {
    for (const theme of ['space', 'sky']) assert.ok(records.some((r) => r[4] === theme))
    assert.equal(new Set(records.map((r) => r[0])).size, records.length)
    for (const [name, , price] of records)
      if (price && /게임기|게임 콘솔|TV|욕조|소파/.test(name))
        assert.ok(price >= 300 && price <= 600)
  }
  const { call, register, sql } = local()
  const a = await register('foodbuy1'),
    b = await register('foodbuy2')
  await call('couple', { type: 'connect', code: a.code }, b.cookie)
  sql.exec(
    "UPDATE love_rooms SET data=json_set(data,'$.users.' || owner || '.gems',100,'$.users.' || owner || '.foods',json('[1,2,3]'))",
  )
  await call('couple', { type: 'stock', item: '초밥', price: 5 }, a.cookie, 409)
  const item = '탕후루',
    i = foods.indexOf(item)
  const food = await call('couple', { type: 'stock', item, price: prices[i] }, a.cookie)
  assert.equal(food.users[a.code].foods[i], 1)
  const fed = await call('couple', { type: 'care', target: b.code, kind: item }, a.cookie)
  assert.deepEqual(fed.users[a.code].foods.slice(0, 3), [1, 2, 3])
  assert.equal(fed.users[a.code].foods[i], 0)
})
test('차고의 구매와 강화는 본인 잔액만 사용하고 중복 요청과 11단계를 막는다', async () => {
  const { call, register, sql } = local()
  const a = await register('customcar1')
  const buy = { type: 'garage', mode: 'buy', car: 'van', price: 3000 }
  await call('couple', buy, a.cookie, 400)
  await call('couple', { ...buy, mode: 'select' }, a.cookie, 400)
  sql.exec("UPDATE love_rooms SET data=json_set(data,'$.users.' || owner || '.gems',12000)")
  await call('couple', { ...buy, price: 1 }, a.cookie, 409)
  await call('couple', buy, a.cookie)
  await call('couple', buy, a.cookie, 409)
  let left = 9000
  assert.deepEqual(upgrades, [100, 200, 300, 400, 600, 800, 900, 1000, 1200, 1500])
  for (const [level, price] of upgrades.entries()) {
    const cmd = { ...buy, mode: 'upgrade', level, price }
    const state = await call('couple', cmd, a.cookie)
    assert.equal(state.users[a.code].gems, (left -= price))
    assert.equal(state.users[a.code].garage.levels.van, level + 1)
    await call('couple', cmd, a.cookie, 409)
  }
  await call('couple', { ...buy, mode: 'upgrade', level: 10 }, a.cookie, 409)
  const switched = await call('couple', { ...buy, mode: 'select', car: 'peach' }, a.cookie)
  assert.deepEqual(switched.users[a.code].garage, {
    selected: 'peach',
    levels: { van: 10, peach: 0 },
  })
  assert.equal(switched.users[a.code].gems, left)
})
const firstRide = { id: '123456ab', track: 'sky', car: 'peach', level: 0 }
// Feather the throttle so a test intended for airtime reaches the first jump.
function feather(s) {
  return s.stress < liftWarning - 0.02 ? '1' : '0'
}
function approach(s) {
  let inputs = ''
  while (!s.air && !s.over && inputs.length < 120) {
    const pedal = feather(s)
    inputs += pedal
    advanceDrive(s, pedal)
  }
  assert.ok(s.air && !s.over)
  return inputs
}
test('드라이브는 연속 가속 시 앞바퀴가 들리고 점프하기 전에 뒤집힌다', () => {
  for (const track of tracks)
    for (const car of cars)
      for (let level = 0; level <= 10; level++) {
        const ride = { ...firstRide, track: track.id, car: car.id, level }
        const s = startDrive(ride)
        let steps = 0,
          warning,
          raised = false
        while (!s.over && steps < 60) {
          advanceDrive(s, '1')
          steps++
          if (s.stress >= liftWarning) warning ??= steps
          if (!s.over && s.lift > 0.65) raised = true
        }
        assert.ok(raised && steps - warning >= 7)
        assert.equal(s.jumps, 0)
        assert.equal(s.over, 'flip')
        assert.equal(s.crash, 'wheelie')
        assert.ok(s.angle >= Math.PI / 2)
        if (!level && car.id === 'peach') {
          assert.equal(steps, 30)
          assert.equal(road(s.x, s.track), 0)
        }
        assert.deepEqual(replayDrive(ride, '1'.repeat(steps), steps * 50), s)
      }
})
test('평지에서 앞바퀴가 들리면 가속을 놓거나 브레이크를 밟아 회복할 수 있다', () => {
  const s = startDrive(firstRide)
  for (let i = 0; i < 24; i++) advanceDrive(s, '1')
  assert.ok(s.lift > 0.7 && s.stress >= liftWarning && !s.air)
  const braking = structuredClone(s)
  for (let i = 0; i < 5; i++) {
    advanceDrive(s, '0')
    advanceDrive(braking, '2')
  }
  assert.ok(braking.lift < s.lift && s.lift < 0.25)
  assert.ok(braking.v < s.v && s.v > 0)
  assert.ok(!braking.over && !s.over)
  assert.ok(s.stress < liftWarning && braking.stress < liftWarning)
})
test('드라이브는 낮은 속도로 언덕을 넘으면 지면을 따라가며, 고속에서는 공중에서 뒤집혀도 충돌 전까진 달린다', () => {
  const slow = startDrive(firstRide)
  for (let i = 0; i < 180 && slow.x < 50; i++) advanceDrive(slow, slow.v < 10 ? '1' : '0')
  assert.ok(slow.x >= 50)
  assert.equal(slow.jumps, 0)
  for (const car of cars)
    for (const track of tracks)
      for (const level of [0, 10]) {
        const ride = { ...firstRide, car: car.id, track: track.id, level }
        const s = startDrive(ride)
        let peak = 0,
          inverted = false,
          inputs = ''
        for (let i = 0; i < 400 && !s.over; i++) {
          const pedal = s.air ? '1' : feather(s)
          advanceDrive(s, pedal)
          inputs += pedal
          if (s.air && !s.over) {
            peak = Math.max(peak, s.y - road(s.x, s.track))
            if (Math.cos(s.angle) < -0.9) inverted = true
          }
        }
        assert.ok(peak > 4 && inverted && s.jumps > 0)
        assert.equal(s.over, 'flip')
        assert.ok(s.crash)
        assert.deepEqual(replayDrive(ride, inputs, inputs.length * 50), s)
      }
})
test('드라이브는 앞회전과 뒤회전 모두 바퀴로 착지할 때만 보너스를 준다', () => {
  for (const pedal of ['0', '1', '2']) {
    const s = startDrive(firstRide)
    let inputs = approach(s)
    const turning = pedal.repeat(pedal === '2' ? 23 : 20)
    inputs += turning
    for (const p of turning) advanceDrive(s, p)
    assert.ok(s.air > 1)
    assert.equal(s.flips, 0)
    for (let i = 0; i < 20 && s.air && !s.over; i++) {
      advanceDrive(s, '0')
      inputs += '0'
    }
    assert.equal(s.over, null)
    assert.ok(s.landing.time > 1 && s.landing.metres > 25)
    if (pedal !== '0') assert.ok(s.landing.perfect)
    assert.equal(s.flips, pedal === '0' ? 0 : 1)
    if (s.flips) assert.equal(s.landing.backward, pedal === '1')
    assert.equal(s.score, Math.floor(s.x) + s.flips * flipBonus)
    assert.deepEqual(replayDrive(firstRide, inputs, inputs.length * 50), s)
  }
  const crash = startDrive(firstRide)
  approach(crash)
  for (let i = 0; i < 100 && !crash.over; i++) advanceDrive(crash, '1')
  assert.equal(crash.crash, 'roof')
  assert.equal(crash.flips, 0)
  assert.equal(crash.score, Math.floor(crash.x))
})
test('드라이브는 감속 후 후진해도 보석이나 시간, 거리가 중복되지 않는다', () => {
  const s = startDrive(firstRide)
  let inputs = ''
  function step(pedal) {
    inputs += pedal
    advanceDrive(s, pedal)
    assert.ok(!s.over)
  }
  for (let i = 0; i < 220 && s.x < 125; i++) step(s.air ? '0' : feather(s))
  assert.ok(s.x >= 122)
  assert.equal(s.gems, 1)
  assert.equal(s.ticks, 600 - inputs.length)
  for (let i = 0; i < 270; i++) step('2')
  assert.ok(s.v < 0 && s.x < s.items[0].x)
  const { score } = s
  for (let i = 0; i < 440 && s.x < score; i++) step(s.v < 10 ? feather(s) : '0')
  assert.ok(s.x >= score)
  assert.equal(s.score, score)
  assert.equal(s.gems, 1)
  assert.equal(s.ticks, 600 - inputs.length)
  assert.deepEqual(replayDrive(firstRide, inputs, inputs.length * 50), s)
  while (!s.over) advanceDrive(s, '0')
  assert.equal(s.over, 'time')
})
test('업데이트 전에 이미 시작한 드라이브는 원래 규칙으로 마무리한다', () => {
  const me = { ride: { ...firstRide, started: Date.now() - 5000 } }
  assert.equal(
    driveAction(me, { type: 'finishDrive', id: firstRide.id, inputs: '1'.repeat(97) }),
    1,
  )
  assert.deepEqual(me.drive, { score: 61, best: 61 })
  assert.equal(me.ride, undefined)
  const airborne = { ride: { ...firstRide, physics: 2, started: Date.now() - 3500 } }
  assert.equal(
    driveAction(airborne, { type: 'finishDrive', id: firstRide.id, inputs: '1'.repeat(66) }),
    0,
  )
  assert.deepEqual(airborne.drive, { score: 50, best: 50 })
})
test('드라이브는 서버에서 주행을 다시 계산하고 결과를 한 번만 지급한다', async (t) => {
  let time = Date.parse('2027-01-10T15:00:00Z')
  t.mock.method(Date, 'now', () => time)
  const { call, register } = local()
  const a = await register('driver1'),
    b = await register('driver2')
  await call('couple', { type: 'connect', code: a.code }, b.cookie)
  const start = {
    type: 'startDrive',
    track: 'sky',
    level: 10,
    car: 'rover',
    physics: physicsVersion,
  }
  await call('couple', { ...start, physics: 1 }, a.cookie, 409)
  const { ride } = (await call('couple', start, a.cookie)).users[a.code]
  assert.equal(ride.level, 0)
  assert.equal(ride.car, 'peach')
  assert.equal((await call('couple', null, b.cookie)).users[a.code].ride, undefined)
  const state = startDrive(ride)
  let inputs = approach(state)
  while (!state.over) {
    const pedal = state.air && state.air >= 1 ? '0' : '1'
    inputs += pedal
    advanceDrive(state, pedal)
  }
  assert.ok(state.gems > 0)
  assert.equal(state.flips, 1)
  const finish = { type: 'finishDrive', id: ride.id, inputs, gems: 99999, score: 99999 }
  await call('couple', finish, a.cookie, 400)
  time += inputs.length * 50
  await call('couple', { ...finish, inputs: 'x' }, a.cookie, 400)
  await call('couple', { ...finish, inputs: inputs + '1' }, a.cookie, 400)
  await call('couple', finish, b.cookie, 409)
  const result = await call('couple', finish, a.cookie)
  assert.equal(result.earned, state.gems)
  assert.equal(result.users[a.code].gems, state.gems)
  assert.equal(result.users[b.code].gems, 0)
  await call('couple', finish, a.cookie, 409)
  const other = (await call('couple', null, b.cookie)).users[a.code]
  assert.equal(other.drive.score, state.score)
  const again = (await call('couple', start, a.cookie)).users[a.code].ride
  time += 25000
  const end = await call(
    'couple',
    { type: 'finishDrive', id: again.id, inputs: '0'.repeat(500) },
    a.cookie,
  )
  assert.deepEqual(end.users[a.code].drive, { score: 0, best: state.score })
})
