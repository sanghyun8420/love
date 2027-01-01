import { garageAction, driveAction } from './drive.js'
import { homeState } from '../src/catalog.js'
import { customize, exercise } from './living.js'
import { placeLabel } from '../src/road.js'
import { orchard, turn } from '../src/melon/round.js'
import { buildQuestion, solveQuestion, pollAction } from './questions.js'
import { fresh, place } from '../src/puzzle.js'
import { initializePets, remind, deliver } from './care.js'
import { dailyView, dailyAction } from './daily.js'
import { updateCalendar } from './calendar.js'
import { pushSummon } from './push.js'
import {
  editProfile,
  maxPlump,
  plumpLevel,
  foods,
  inventory,
  moods,
  activityLimit,
  themes,
  hats,
  today,
  prices,
  rewardRules,
  addDirt,
  dirtPerMeal,
  gameGoals,
  stoneColors,
} from '../src/model.js'
import { Problem, check, label, day, json } from './common.js'
import { limit } from './auth.js'

// Older questions are append-only and predate explicit IDs.
function questionId(author, question, index) {
  return question.id ?? `legacy-${author.code}-${index}`
}

function roomResponse(current, version, data, now, earned = 0) {
  const users = {}
  for (const [code, user] of Object.entries(data.users)) {
    const questions = user.questions.map((question, index) => {
      const { title, time, answer, submission, kind, options, revision, correctIds, alternatives } =
        question
      const brief = { id: questionId(user, question, index), title, time, kind, options, revision }
      if (code !== current && !submission) return brief
      return { ...brief, answer, submission, correctIds, alternatives }
    })
    const game = user.game || fresh()
    const melon = user.melon || orchard()
    users[code] = {
      gems: 0,
      message: '',
      place: '',
      ...user,
      ride: code === current ? user.ride : undefined,
      garage: code === current ? user.garage : undefined,
      drive: user.drive ?? { score: 0, best: 0 },
      workout: code === current ? user.workout : undefined,
      melon: code === current ? melon : { score: melon.score, best: melon.best },
      questions,
      foods: inventory(user.foods),
      game: code === current ? game : { score: game.score, best: game.best },
    }
  }
  return json({
    current,
    polls: data.polls ?? [],
    house: data.house ?? homeState(),
    version,
    users,
    event: data.event,
    now,
    earned,
    calendar: data.calendar ?? [],
    daily: dailyView(data.daily, users[current], now),
  })
}

function notice(person, message) {
  person.notices = [message, ...person.notices.filter((n) => n !== message)].slice(0, 12)
  person.unread = true
}

function award(me, kind, now, times = 1) {
  // Only confirmed moves count. Carry unfinished progress across games and days.
  if (kind === 'fruit' || kind === 'blocks') {
    const progress = (me.gameProgress ??= {})
    const steps = (progress[kind] ?? 0) + times
    progress[kind] = steps % gameGoals[kind]
    times = Math.floor(steps / gameGoals[kind])
    if (!times) return 0
  }
  const [, value, limit = Infinity] = rewardRules[kind]
  if (me.rewards?.date !== now) me.rewards = { date: now }
  const count = me.rewards[kind] || 0
  const credited = Math.max(0, Math.min(times, limit - count))
  if (!credited) return 0
  me.rewards[kind] = count + credited
  me.gems = (me.gems ?? 0) + credited * value
  return credited * value
}

function apply(data, current, command, now) {
  const { users } = data
  const me = users[current]
  const patch = {}
  let reward,
    times = 1
  const partner = users[me.partner]
  if (command.type === 'edit') {
    const input = command.patch
    check(input && typeof input === 'object')
    const options = {
      accessory: hats,
      theme: themes,
      mood: moods,
      color: stoneColors,
      gender: ['', '여성', '남성', '기타'],
      unread: [false],
    }
    for (const [k, v] of Object.entries(input)) {
      if (Object.hasOwn(options, k)) {
        check(options[k].includes(v))
        patch[k] = v
        if (k === 'unread' && me.summoned) patch.summoned = { ...me.summoned, seen: true }
      } else if (k === 'activity') {
        const activity = v === '' ? '' : label(v, activityLimit)
        check(!/[\u0000-\u001f\u007f\u2028\u2029]/u.test(activity), '활동은 한 줄로 입력해 주세요.')
        patch.activity = activity
      } else if (k === 'message' || k === 'place') {
        const value = label(v, k === 'message' ? 40 : 33, true)
        check(!/[\r\n]/.test(value))
        if (k === 'place' && value) {
          // Existing clients can still post an approximate city.
          const street = placeLabel(value)
          check(street || /^[가-힣]{2,10} 근처$/.test(value), '건물번호 없이 도로명만 적어 주세요.')
          patch[k] = street || value
        } else patch[k] = value
      } else if (k === 'start' || k === 'birth') patch[k] = k === 'birth' && v === '' ? '' : day(v)
      else if (k === 'school' || k === 'home') patch[k] = label(v, 80, true)
      else if (k === 'pet' || k === 'name') patch[k] = label(v, k === 'name' ? 8 : 6)
      else throw new Problem('수정할 수 없는 항목이에요.')
    }
  } else if (command.type === 'question') {
    reward = 'question'
    patch.questions = [...me.questions, buildQuestion(command)]
  } else if (command.type === 'revise') {
    const index = me.questions.findIndex((q) => q.id === command.id)
    const old = me.questions[index]
    check(old?.kind && !old.submission, '기존 추억과 답변이 있는 문제는 수정할 수 없어요.', 409)
    check(command.revision === old.revision, '다른 곳에서 수정했어요. 다시 열어 주세요.', 409)
    patch.questions = [...me.questions]
    patch.questions[index] = buildQuestion(command, old)
  } else if (command.type === 'poll' || command.type === 'vote') {
    pollAction(data, me, command)
    notice(
      partner,
      me.name + (command.type === 'poll' ? ' 님이 투표를 만들었어요.' : ' 님이 투표했어요.'),
    )
  } else if (command.type === 'garage') {
    garageAction(me, command)
  } else if (command.type === 'startDrive' || command.type === 'finishDrive') {
    times = driveAction(me, command)
    if (times) reward = 'drive'
  } else if (command.type === 'melon') {
    const previous = me.melon || orchard()
    check(command.turn === previous.turn, '게임이 다른 기기에서 바뀌었어요.', 409)
    patch.melon =
      command.action === 'restart' ? orchard(previous) : turn(previous, command.action, command.x)
    check(patch.melon, '이 과일을 놓을 수 없어요.')
    if (command.action !== 'restart') {
      // Every merge replaces two bodies with one, including chain reactions.
      times =
        (previous.state?.bodies.length ?? 0) +
        (command.action === 'drop' ? 1 : 0) -
        patch.melon.state.bodies.length
      if (times > 0) reward = 'fruit'
    }
  } else if (command.type === 'move' || command.type === 'restart') {
    const game = me.game || fresh()
    check(command.turn === game.turn, '게임판이 바뀌었어요. 다시 확인해 주세요.', 409)
    patch.game = command.type === 'restart' ? fresh(game) : place(game, command.slot, command.index)
    check(patch.game, '여기에는 놓을 수 없어요.')
    if (command.type === 'move') reward = 'blocks'
  } else if (command.type === 'submitAnswer') {
    const author = users[me.partner]
    const question = author?.questions.find(
      (q, index) => questionId(author, q, index) === command.id,
    )
    check(question, '짝꿍이 만든 문제만 풀 수 있어요.', 404)
    question.submission = solveQuestion(question, command)
    const message = me.name + ' 님이 문제에 답했어요.'
    notice(author, message)
    reward = 'submitAnswer'
  } else if (command.type === 'summon') {
    check(partner, '먼저 짝꿍과 연결해 주세요.')
    const previous = partner.summoned
    const count = previous && !previous.seen && partner.unread ? (previous.count ?? 1) + 1 : 1
    const message = me.name + ' 님이 소환했어요!' + (count > 1 ? ' × ' + count : '')
    if (previous?.message) partner.notices = partner.notices.filter((n) => n !== previous.message)
    partner.summoned = { key: crypto.randomUUID(), time: Date.now(), count, message, seen: false }
    notice(partner, message)
  } else if (command.type === 'saveEvent' || command.type === 'removeEvent') {
    updateCalendar(data, me, command)
    notice(
      partner,
      me.name +
        (command.type === 'removeEvent'
          ? ' 님이 일정을 삭제했어요.'
          : ' 님이 달력에 일정을 저장했어요.'),
    )
  } else if (command.type === 'dailyAdd' || command.type === 'dailyAnswer') {
    dailyAction(data.daily, me, command, now)
    if (command.type === 'dailyAnswer') {
      reward = 'dailyAnswer'
      notice(partner, me.name + ' 님이 하루 퀴즈에 답했어요.')
    }
  } else if (command.type === 'furnish' || command.type === 'dress') {
    customize(data, me, command)
  } else if (command.type === 'startRun' || command.type === 'finishRun') {
    check(!command.target || command.target === current, '내 돌멩이만 운동할 수 있어요.')
    exercise(me, command)
  } else if (command.type === 'stock') {
    check(foods.includes(command.item))
    const price = prices[foods.indexOf(command.item)]
    check(command.price === price, '가격이 바뀌었어요. 상점을 다시 열어 주세요.', 409)
    check((me.gems ?? 0) >= price, '보석하트가 부족해요. 돌멩이를 돌봐 주세요.')
    patch.gems = me.gems - price
    patch.foods = inventory(me.foods)
    patch.foods[foods.indexOf(command.item)]++
  } else if (command.type === 'care') {
    const { target, kind } = command
    check(target === current || (me.partner && target === me.partner))
    if (kind !== 'pat')
      check(partner && target === partner.code, '짝꿍 돌멩이만 씻기고 먹일 수 있어요.')
    if (foods.includes(kind)) {
      const n = foods.indexOf(kind)
      check(me.foods[n] > 0, '간식이 다 떨어졌어요.')
      const fedAt = Date.now()
      partner.plump = Math.min(maxPlump, plumpLevel(partner, fedAt) + 1)
      partner.fedAt = fedAt
      addDirt(partner, dirtPerMeal)
      patch.foods = inventory(me.foods)
      patch.foods[n]--
    } else check(kind === 'pat' || kind === 'wash')
    if (kind === 'wash') {
      partner.washedAt = Date.now()
      partner.dirtExtra = 0
    }
    reward = foods.includes(kind) ? 'feed' : kind
    data.event = { target, kind, key: crypto.randomUUID(), time: Date.now() }
  } else throw new Problem('지원하지 않는 요청이에요.')
  data.users = editProfile({ current, users }, patch).users
  return reward ? award(data.users[current], reward, now, times) : 0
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
  const source = JSON.parse(room.data)
  const destination = JSON.parse(target.data)
  const me = source.users[current]
  const other = destination.users[code]
  // Keep purchases from both solo rooms. The inviting room wins placement conflicts.
  const house = destination.house ?? source.house ?? homeState()
  if (destination.house && source.house) {
    house.owned = [...new Set([...house.owned, ...source.house.owned])]
    house.placed = { ...source.house.placed, ...house.placed }
  }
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
  initializePets(users)
  const now = today()
  const data = { users, house, daily: { start: now, editor: code, answers: {}, custom: [] } }
  const version = Math.max(target.version, room.version) + 1
  // Both snapshots must still be solo rooms at the observed revisions.
  // D1 runs the update and retirement of the second room atomically.
  const [result] = await db.batch([
    db
      .prepare(
        `UPDATE love_rooms SET partner=?,version=?,data=? WHERE owner=? AND partner IS NULL AND version=?
     AND EXISTS(SELECT 1 FROM love_rooms WHERE owner=? AND partner IS NULL AND version=?)`,
      )
      .bind(current, version, serialize(data), code, target.version, current, room.version),
    db
      .prepare(
        `DELETE FROM love_rooms WHERE owner=? AND partner IS NULL
      AND EXISTS(SELECT 1 FROM love_rooms WHERE owner=? AND partner=?)`,
      )
      .bind(current, code, current),
  ])
  check(result.meta.changes === 1, '연결 상태가 바뀌었어요. 다시 확인해 주세요.', 409)
  return roomResponse(current, version, data, now)
}

export async function api(request, db, session, command, ctx) {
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
    const now = today()
    const data = JSON.parse(room.data)
    // Set a shared first quiz day for couples who linked before the feature shipped.
    const initDaily = room.partner && !data.daily
    if (initDaily) data.daily = { start: now, answers: {}, custom: [] }
    // Existing rooms default to the invitation owner unless an editor was assigned.
    if (data.daily) data.daily.editor ??= room.owner
    const initCare = room.partner && Object.values(data.users).some((p) => !p.fedAt || !p.washedAt)
    if (initCare) initializePets(data.users)
    const due = room.partner && !command ? remind(data) : []
    if (!command && !initDaily && !initCare && !due.length) {
      if (
        url.searchParams.get('v') === String(version) &&
        (!url.searchParams.has('day') || url.searchParams.get('day') === now) &&
        request.headers.get('x-mongdol-me') === current
      )
        return new Response(null, {
          status: 204,
          headers: { 'Cache-Control': 'private, no-store' },
        })
      return roomResponse(current, version, data, now)
    }
    if (command?.type === 'connect') {
      await limit(db, 'connect', current, 10)
      return connect(db, room, current, command)
    }
    const earned = command ? apply(data, current, command, now) : 0
    const result = await db
      .prepare('UPDATE love_rooms SET data=?,version=version+1 WHERE owner=? AND version=?')
      .bind(serialize(data), room.owner, version)
      .run()
    if (result.meta.changes === 1) {
      if (due.length) {
        const task = deliver(db, due, url.origin)
        if (ctx?.waitUntil) ctx.waitUntil(task)
        else await task
      }
      if (command?.type === 'summon') {
        const task = pushSummon(db, data.users[current].partner, url.origin).catch(() => {})
        if (ctx?.waitUntil) ctx.waitUntil(task)
        else await task
      }
      // Only send a game delta if the caller has this exact room snapshot.
      // A concurrent partner edit or a new day requires the full view.
      const field = command?.type === 'move' ? 'game' : command?.type === 'melon' ? 'melon' : null
      if (
        field &&
        !initDaily &&
        !initCare &&
        request.headers.get('x-mongdol-game') === current + '/' + version + '/' + now
      ) {
        const user = data.users[current]
        return json({
          current,
          version: version + 1,
          earned,
          gamePatch: {
            [field]: user[field],
            gems: user.gems ?? 0,
            rewards: user.rewards,
            gameProgress: user.gameProgress,
          },
        })
      }
      return roomResponse(current, version + 1, data, now, earned)
    }
  }
  throw new Problem('동시에 바뀐 내용이 있어요. 다시 시도해 주세요.', 409)
}
