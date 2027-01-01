// Convert local calendar days to UTC day numbers so DST does not affect anniversaries.
export const iso = (d) => d.toISOString().slice(0, 10)
export const today = () => {
  return iso(new Date(Date.now() + 9 * 3600000))
}
export const delta = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 86400000)
export const add = (date, n) => iso(new Date(Date.parse(date) + n * 86400000))
export const displayDate = (date) => date.replaceAll('-', '. ')
export const countdown = (n) => (n === 0 ? 'D-Day' : n > 0 ? 'D-' + n : 'D+' + -n)

export const makeUser = (name, code) => ({
  name,
  code,
  partner: '',
  pet: '몽이',
  color: '구름',
  accessory: '새싹',
  mood: '기분 좋아',
  activity: '',
  message: '',
  place: '',
  start: today(),
  birth: '',
  school: '',
  gender: '',
  home: '',
  theme: '포근한 방',
  gems: 0,
  foods: inventory([2, 2, 2, 1, 1, 1]),
  questions: [],
  notices: [],
  unread: false,
})
export const foods = [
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
]
export const hats = ['새싹', '꽃핀', '베레모', '왕관', '목도리', '없음']
export const themes = ['초록 들판', '노을 들판', '포근한 방']
export const moods = ['기분 좋아', '보고 싶어', '설레', '피곤해', '속상해', '화났어']
export const activities = [
  '공부 중',
  '학원에 있어',
  '외출 중',
  '바빠',
  '쉬는 중',
  '자는 중',
  '게임 중',
  '밥 먹는 중',
]
export const activityLimit = 20

// Only the start date and room are shared settings.
export function editProfile(db, patch) {
  const me = db.users[db.current]
  const other = db.users[me.partner]
  const users = { ...db.users, [me.code]: { ...me, ...patch } }
  if (other) {
    const partner = { ...other }
    if (patch.start) partner.start = patch.start
    if (patch.theme) partner.theme = patch.theme
    const event = patch.questions
      ? patch.questions.length === me.questions.length
        ? '문제를 수정했어요.'
        : '새 문제를 만들었어요.'
      : 'mood' in patch || 'activity' in patch || 'message' in patch
        ? '상태를 바꿨어요.'
        : null
    if (event) {
      const message = me.name + ' 님이 ' + event
      partner.notices = [message, ...partner.notices.filter((n) => n !== message)].slice(0, 12)
      partner.unread = true
    }
    users[partner.code] = partner
  }
  return { ...db, users }
}

export const prices = [1, 2, 3, 1, 2, 4, 4, 5, 4, 5, 2, 3, 5, 4, 4, 2, 4, 2]
export const stoneColors = ['구름', '크림', '딸기', '민트', '포도', '레몬', '모카', '하늘']
export const gameGoals = { blocks: 12, fruit: 5 }
export const dirtPerMeal = 5
export const dirtPerRound = 3
export function addDirt(person, points) {
  person.dirtExtra = Math.min(100, (person.dirtExtra ?? 0) + points)
}

export const rewardRules = {
  pat: ['쓰다듬기', 1, 3],
  wash: ['샤워', 1, 3],
  feed: ['밥 먹이기', 1, 3],
  question: ['문제 만들기', 2, 3],
  submitAnswer: ['문제 풀기', 2, 3],
  dailyAnswer: ['하루 퀴즈 답하기', 3, 1],
  blocks: ['별돌 정원 · 조각 ' + gameGoals.blocks + '개 놓기', 1],
  fruit: ['수박정원 · 과일 ' + gameGoals.fruit + '쌍 합치기', 1],
}

export function annualDate(date, year) {
  const candidate = year + date.slice(4)
  return iso(new Date(candidate)) === candidate ? candidate : year + '-02-28'
}
export const specials = [
  22, 50, 111, 222, 333, 444, 486, 520, 555, 666, 777, 888, 999, 1004, 1111, 2004,
]
export function anniversary(start, id) {
  const [, kind, value] = /^(day|year)-([1-9]\d{0,4})$/.exec(id) || []
  const n = Number(value)
  if (kind === 'year' && n <= 200)
    return { id, date: annualDate(start, Number(start.slice(0, 4)) + n), title: n + '주년' }
  if (kind === 'day' && (specials.includes(n) || n % 100 === 0))
    return { id, date: add(start, n - 1), title: n + '일' }
}

export function inventory(stock) {
  return foods.map((_, i) => stock[i] ?? 0)
}
export function needs(person, now = Date.now()) {
  const decay = (time, hours) =>
    Math.min(100, Math.max(0, Math.floor((100 * (now - (time ?? now))) / (3600000 * hours))))
  return {
    hunger: decay(person.fedAt, 12),
    dirt: Math.min(100, decay(person.washedAt, 36) + (person.dirtExtra ?? 0)),
  }
}
export const needsCare = (p) => p.hunger >= 66 || p.dirt >= 66

// Size is independent of hunger. Save it only when a meal is consumed.
export const maxPlump = 6
export const digestMs = 4 * 3600000
export function plumpLevel({ plump = 0, fedAt }, now = Date.now()) {
  if (!fedAt) return 0
  const digested = Math.max(0, Math.floor((now - fedAt) / digestMs))
  return Math.max(0, Math.min(maxPlump, plump) - digested)
}
