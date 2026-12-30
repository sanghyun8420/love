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
  start: today(),
  birth: '',
  school: '',
  gender: '',
  home: '',
  theme: '초록 들판',
  foods: [2, 2, 2, 1, 1, 1],
  questions: [],
  notices: [],
  unread: false,
})
export const foods = ['딸기', '주먹밥', '푸딩', '사과', '도넛', '피자']
export const hats = ['새싹', '꽃핀', '베레모', '왕관', '목도리', '없음']
export const themes = ['초록 들판', '노을 들판', '포근한 방']
export const moods = ['기분 좋아', '보고 싶어', '설레', '피곤해', '속상해', '화났어']
export const activities = ['공부 중', '학원에 있어', '외출 중', '바빠', '쉬는 중', '자는 중']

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
      ? '새 문제를 만들었어요.'
      : 'mood' in patch || 'activity' in patch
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
