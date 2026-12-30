import {
  makeUser,
  editProfile,
  foods,
  moods,
  activities,
  themes,
  hats,
  today,
} from '../src/model.js'

class Problem extends Error {
  constructor(message, status = 400) {
    super(message)
    this.status = status
  }
}
const check = (condition, message = '입력 내용을 확인해 주세요.', status) => {
  if (!condition) throw new Problem(message, status)
}
function label(str, max, optional = false) {
  check(typeof str === 'string' && str.trim().length <= max && (optional || str.trim()))
  return str.trim()
}
function day(str) {
  check(
    typeof str === 'string' &&
      /^\d{4}-\d\d-\d\d$/.test(str) &&
      str >= '1900-01-01' &&
      str <= today() &&
      Number.isFinite(Date.parse(str)) &&
      new Date(str).toISOString().startsWith(str),
    '날짜를 확인해 주세요.',
  )
  return str
}
function issueCode(users) {
  let code
  do {
    code = Array.from(
      crypto.getRandomValues(new Uint8Array(6)),
      (b) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32],
    ).join('')
  } while (users[code])
  return code
}

function view(data, id, version) {
  const current = data.members.find((m) => m.id === id)?.code
  if (!current) {
    check(
      data.members.length < 2,
      '이미 두 사람이 연결된 공간이에요. 초대받은 계정으로 로그인해 주세요.',
      403,
    )
    return { join: data.members.length ? 'partner' : 'first', version }
  }
  return { current, users: data.users, version, event: data.event }
}

function apply(data, id, command) {
  const { members, users } = data
  const current = members.find((m) => m.id === id)?.code
  if (command.type === 'join') {
    check(!current && members.length < 2, '이미 등록된 계정이거나 두 사람이 연결됐어요.', 409)
    const code = issueCode(users)
    const user = makeUser(label(command.name, 8), code)
    if (members.length) {
      const partner = users[members[0].code]
      check(command.code === partner.code, '짝꿍의 코드를 다시 확인해 주세요.')
      Object.assign(user, {
        partner: partner.code,
        pet: '돌이',
        color: '크림',
        accessory: '꽃핀',
        start: partner.start,
        theme: partner.theme,
      })
      partner.partner = code
      partner.notices.unshift(user.name + ' 님과 연결됐어요.')
      partner.unread = true
    } else {
      check(!command.code, '첫 계정에서 먼저 사귄 날을 등록해 주세요.', 409)
      user.start = day(command.start)
    }
    members.push({ id, code })
    users[code] = user
    return
  }
  check(current, '초대받은 계정으로 먼저 등록해 주세요.', 403)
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
      { title: label(command.title, 180), answer: label(command.answer, 100), time: Date.now() },
    ]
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

const json = (data, status = 200) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } })
export async function api(request, env, id) {
  try {
    check(id, '로그인 후 다시 열어 주세요.', 401)
    const url = new URL(request.url)
    const write = request.method === 'POST'
    check(write || request.method === 'GET', '지원하지 않는 요청이에요.', 405)
    let command
    if (write) {
      check(
        request.headers.get('content-type') === 'application/json' &&
          request.headers.get('x-mongdol') === '1',
        '앱에서 다시 시도해 주세요.',
        403,
      )
      check(
        !request.headers.get('origin') || request.headers.get('origin') === url.origin,
        '앱에서 다시 시도해 주세요.',
        403,
      )
      const body = await request.text()
      check(body.length <= 4096)
      try {
        command = JSON.parse(body)
      } catch {
        throw new Problem('요청을 확인해 주세요.')
      }
      check(command && typeof command.type === 'string')
    }
    // Compare-and-swap ensures two phones can edit different fields at once.
    for (let attempt = 0; attempt < 6; attempt++) {
      const row = await env.DB.prepare('SELECT version, data FROM mongdol WHERE id = 1').first()
      const data = row ? JSON.parse(row.data) : { members: [], users: {} }
      const version = row?.version ?? 0
      const snapshot = view(data, id, version)
      if (!write) {
        if (
          snapshot.current &&
          url.searchParams.get('v') === String(version) &&
          request.headers.get('x-mongdol-me') === snapshot.current
        )
          return new Response(null, {
            status: 204,
            headers: { 'Cache-Control': 'private, no-store' },
          })
        return json(snapshot)
      }
      apply(data, id, command)
      const saved = JSON.stringify(data)
      check(saved.length < 450000, '저장 공간이 가득 찼어요.')
      const result = row
        ? await env.DB.prepare(
            'UPDATE mongdol SET data = ?, version = version + 1 WHERE id = 1 AND version = ?',
          )
            .bind(saved, version)
            .run()
        : await env.DB.prepare('INSERT OR IGNORE INTO mongdol (id, version, data) VALUES (1, 1, ?)')
            .bind(saved)
            .run()
      if (result.meta.changes === 1) return json(view(data, id, version + 1))
    }
    throw new Problem('동시에 바뀐 내용이 있어요. 다시 시도해 주세요.', 409)
  } catch (e) {
    if (e instanceof Problem) return json({ error: e.message }, e.status)
    return json({ error: '저장소와 연결하지 못했어요. 다시 시도해 주세요.' }, 503)
  }
}
