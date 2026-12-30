import { add, delta } from '../src/model.js'
import { check, label } from './common.js'
import { prompts } from './prompts.js'

// Custom questions take the next free day, shifting the built-in sequence by one.
export function schedule(daily, now) {
  const entries = []
  let i = 0
  const custom = new Map(daily.custom.map((q) => [q.date, q.title]))
  const elapsed = delta(now, daily.start)
  for (let d = 0; d <= elapsed && i < prompts.length; d++) {
    const date = add(daily.start, d)
    entries.push({ date, title: custom.get(date) ?? prompts[i++] })
  }
  for (const q of daily.custom) {
    if (q.date <= now && q.date > entries.at(-1)?.date)
      entries.push({ date: q.date, title: q.title })
  }
  return entries
}

export function dailyView(daily, me, now) {
  if (!daily) return null
  const entries = schedule(daily, now).map(({ date, title }) => {
    const replies = daily.answers[date] || {}
    const mine = replies[me.code]
    return {
      date,
      title,
      mine,
      replied: !!replies[me.partner],
      theirs: mine ? replies[me.partner] : undefined,
    }
  })
  const pending = daily.custom.filter((q) => q.date > now)
  return {
    entries,
    next: add(pending.at(-1)?.date || now, 1),
    queued: pending.filter((q) => q.author === me.code).map(({ title, date }) => ({ title, date })),
  }
}
export function dailyAction(daily, me, command, now) {
  check(me.partner && daily, '먼저 짝꿍과 연결해 주세요.')
  if (command.type === 'dailyAdd') {
    const last = daily.custom.at(-1)?.date
    const date = add(last > now ? last : now, 1)
    daily.custom.push({ date, title: label(command.title, 180), author: me.code })
  } else {
    const { date } = command
    check(
      schedule(daily, now).some((entry) => entry.date === date),
      '아직 열리지 않은 질문이에요.',
    )
    const replies = (daily.answers[date] ??= {})
    check(!replies[me.code], '이미 답한 질문이에요.', 409)
    replies[me.code] = label(command.text, 500)
  }
}
