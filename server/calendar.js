import { iso, anniversary } from '../src/model.js'
import { check, label } from './common.js'

export function updateCalendar(data, me, cmd) {
  check(me.partner, '먼저 짝꿍과 연결해 주세요.')
  const calendar = (data.calendar ??= [])
  const id = cmd.id ?? crypto.randomUUID()
  check(typeof id === 'string')
  const index = calendar.findIndex((e) => e.id === id)
  const auto = anniversary(me.start, id)
  const prev = calendar[index] || auto
  if (cmd.id != null || cmd.type === 'removeEvent') {
    check(
      prev && !prev.hidden && prev.revision === cmd.revision,
      '일정이 바뀌었어요. 다시 열어 주세요.',
      409,
    )
  }
  const revision = crypto.randomUUID()
  if (cmd.type === 'removeEvent') {
    if (auto) {
      const hidden = { id, hidden: true, revision }
      if (index < 0) calendar.push(hidden)
      else calendar[index] = hidden
    } else calendar.splice(index, 1)
    return
  }
  const { date, time = '', annual = false } = cmd
  check(
    typeof date === 'string' &&
      /^\d{4}-\d\d-\d\d$/.test(date) &&
      date >= '1900-01-01' &&
      date <= '2200-12-31' &&
      Number.isFinite(Date.parse(date)) &&
      iso(new Date(date)) === date,
    '날짜를 확인해 주세요.',
  )
  check(typeof time === 'string' && (!time || /^([01]\d|2[0-3]):[0-5]\d$/.test(time)))
  check(typeof annual === 'boolean')
  const event = {
    id,
    date,
    title: label(cmd.title, 60),
    memo: label(cmd.memo ?? '', 240, true),
    time,
    annual,
    revision,
  }
  if (index < 0) calendar.push(event)
  else calendar[index] = event
}
