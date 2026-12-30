import { editProfile, foods, moods, activities, themes, hats } from '../src/model.js'
import { Problem, check, label, day, json } from './common.js'
import { limit } from './auth.js'

// Older questions are append-only and predate explicit IDs.
function questionId(author, question, index) {
  return question.id ?? `legacy-${author.code}-${index}`
}

function roomResponse(current, version, data) {
  const users = {}
  for (const [code, user] of Object.entries(data.users)) {
    const questions = user.questions.map((question, index) => {
      const { title, time, answer, submission } = question
      const brief = { id: questionId(user, question, index), title, time }
      if (code !== current && !submission) return brief
      return { ...brief, answer, submission }
    })
    users[code] = { ...user, questions }
  }
  return json({ current, version, users, event: data.event })
}

function comparable(text) {
  return text.normalize('NFC').replace(/\s+/gu, '').toLowerCase()
}

function apply(data, current, command) {
  const { users } = data
  const me = users[current]
  const patch = {}
  if (command.type === 'edit') {
    const input = command.patch
    check(input && typeof input === 'object')
    const options = {
      accessory: hats,
      theme: themes,
      activity: ['', ...activities],
      mood: moods,
      color: ['구름', '크림', '딸기', '민트'],
      gender: ['', '여성', '남성', '기타'],
      unread: [false],
    }
    for (const [k, v] of Object.entries(input)) {
      if (Object.hasOwn(options, k)) {
        check(options[k].includes(v))
        patch[k] = v
      } else if (k === 'start' || k === 'birth') patch[k] = k === 'birth' && v === '' ? '' : day(v)
      else if (k === 'school' || k === 'home') patch[k] = label(v, 80, true)
      else if (k === 'pet' || k === 'name') patch[k] = label(v, k === 'name' ? 8 : 6)
      else throw new Problem('수정할 수 없는 항목이에요.')
    }
  } else if (command.type === 'question') {
    patch.questions = [
      ...me.questions,
      {
        id: crypto.randomUUID(),
        title: label(command.title, 180),
        answer: label(command.answer, 100),
        time: Date.now(),
      },
    ]
  } else if (command.type === 'submitAnswer') {
    const author = users[me.partner]
    const question = author?.questions.find(
      (q, index) => questionId(author, q, index) === command.id,
    )
    check(question, '짝꿍이 만든 문제만 풀 수 있어요.', 404)
    check(!question.submission, '이미 답을 제출한 문제예요.', 409)
    const text = label(command.text, 100)
    question.submission = {
      text,
      correct: comparable(text) === comparable(question.answer),
      time: Date.now(),
    }
    const message = me.name + ' 님이 문제에 답했어요.'
    author.notices = [message, ...author.notices.filter((n) => n !== message)].slice(0, 12)
    author.unread = true
    return
  } else if (command.type === 'stock') {
    check(foods.includes(command.item))
    patch.foods = [...me.foods]
    patch.foods[foods.indexOf(command.item)]++
  } else if (command.type === 'care') {
    const { target, kind } = command
    check(target === current || (me.partner && target === me.partner))
    if (foods.includes(kind)) {
      const n = foods.indexOf(kind)
      check(me.foods[n] > 0, '간식이 다 떨어졌어요.')
      patch.foods = [...me.foods]
      patch.foods[n]--
    } else check(kind === 'pat' || kind === 'wash')
    data.event = { target, kind, key: crypto.randomUUID(), time: Date.now() }
  } else throw new Problem('지원하지 않는 요청이에요.')
  data.users = editProfile({ current, users }, patch).users
}

function serialize(data) {
  const result = JSON.stringify(data)
  check(new TextEncoder().encode(result).length < 1000000, '저장 공간이 가득 찼어요.')
  return result
}
async function connect(db, room, current, command) {
  const code = label(command.code, 6).toUpperCase()
  check(code !== current, '내 초대코드예요. 짝꿍의 코드를 입력해 주세요.')
  check(!room.partner, '이미 짝꿍과 연결되어 있어요.', 409)
  const target = await db
    .prepare('SELECT * FROM love_rooms WHERE owner=? AND partner IS NULL')
    .bind(code)
    .first()
  check(target, '코드가 올바르지 않거나 이미 사용됐어요.')
  const me = JSON.parse(room.data).users[current]
  const other = JSON.parse(target.data).users[code]
  me.partner = code
  other.partner = current
  me.start = other.start
  me.theme = other.theme
  if (me.pet === '몽이' && other.pet === '몽이') me.pet = '돌이'
  if (me.color === '구름' && other.color === '구름') me.color = '크림'
  if (me.accessory === '새싹' && other.accessory === '새싹') me.accessory = '꽃핀'
  other.notices.unshift(me.name + ' 님과 연결됐어요.')
  other.unread = true
  const users = { [current]: me, [code]: other }
  const version = Math.max(target.version, room.version) + 1
  // Both snapshots must still be solo rooms at the observed revisions.
  // D1 runs the update and retirement of the second room atomically.
  const [result] = await db.batch([
    db
      .prepare(
        `UPDATE love_rooms SET partner=?,version=?,data=? WHERE owner=? AND partner IS NULL AND version=?
     AND EXISTS(SELECT 1 FROM love_rooms WHERE owner=? AND partner IS NULL AND version=?)`,
      )
      .bind(current, version, serialize({ users }), code, target.version, current, room.version),
    db
      .prepare(
        `DELETE FROM love_rooms WHERE owner=? AND partner IS NULL
      AND EXISTS(SELECT 1 FROM love_rooms WHERE owner=? AND partner=?)`,
      )
      .bind(current, code, current),
  ])
  check(result.meta.changes === 1, '연결 상태가 바뀌었어요. 다시 확인해 주세요.', 409)
  return roomResponse(current, version, { users })
}

export async function api(request, db, session, command) {
  check(session, '로그인이 필요해요.', 401)
  const url = new URL(request.url)
  for (let n = 0; n < 5; n++) {
    const room = await db
      .prepare(
        `SELECT s.account AS current,r.owner,r.partner,r.version,r.data
       FROM love_sessions s JOIN love_rooms r ON (s.account=r.owner OR s.account=r.partner)
       WHERE s.digest=? AND s.expires>?`,
      )
      .bind(session, Date.now())
      .first()
    check(room, '다시 로그인해 주세요.', 401)
    const { current, version } = room
    if (!command) {
      if (
        url.searchParams.get('v') === String(version) &&
        request.headers.get('x-mongdol-me') === current
      )
        return new Response(null, {
          status: 204,
          headers: { 'Cache-Control': 'private, no-store' },
        })
      return roomResponse(current, version, JSON.parse(room.data))
    }
    if (command.type === 'connect') {
      await limit(db, 'connect', current, 10)
      return connect(db, room, current, command)
    }
    const data = JSON.parse(room.data)
    apply(data, current, command)
    const result = await db
      .prepare('UPDATE love_rooms SET data=?,version=version+1 WHERE owner=? AND version=?')
      .bind(serialize(data), room.owner, version)
      .run()
    if (result.meta.changes === 1) return roomResponse(current, version + 1, data)
  }
  throw new Problem('동시에 바뀐 내용이 있어요. 다시 시도해 주세요.', 409)
}
