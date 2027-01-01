import { check, label } from './common.js'
const comparable = (text) => text.normalize('NFC').replace(/\s+/gu, '').toLowerCase()
export function options(values) {
  check(
    Array.isArray(values) && values.length >= 2 && values.length <= 10,
    '보기는 2~10개로 만들어 주세요.',
  )
  const list = values.map((v) => label(v, 60))
  check(new Set(list.map(comparable)).size === list.length, '서로 다른 보기를 적어 주세요.')
  return list
}
function selection(ids, choices, kind) {
  check(
    Array.isArray(ids) && ids.length > 0 && new Set(ids).size === ids.length,
    '답을 선택해 주세요.',
  )
  check(kind !== 'ox' || ids.length === 1)
  check(ids.every((i) => Number.isInteger(i) && i >= 0 && i < choices.length))
  return [...ids].sort((a, b) => a - b)
}
const describe = (q, indices) => indices.map((i) => q.options[i]).join(' · ')

export function buildQuestion(cmd, existing) {
  const kind = cmd.kind ?? 'essay'
  check(['choice', 'essay', 'ox'].includes(kind))
  const q = {
    id: existing?.id ?? crypto.randomUUID(),
    kind,
    title: label(cmd.title, 180),
    time: existing?.time ?? Date.now(),
    revision: (existing?.revision ?? 0) + 1,
  }
  if (kind === 'essay') {
    q.answer = label(cmd.answer, 300)
    const accepted = cmd.alternatives ?? []
    check(Array.isArray(accepted) && accepted.length <= 4)
    q.alternatives = accepted.map((a) => label(a, 100))
  } else {
    q.options = kind === 'ox' ? ['O', 'X'] : options(cmd.options)
    q.correctIds = selection(cmd.correctIds, q.options, kind)
    q.answer = describe(q, q.correctIds)
  }
  return q
}

export function solveQuestion(q, cmd) {
  check(!q.submission, '이미 답을 제출한 문제예요.', 409)
  check((q.revision ?? 1) === (cmd.revision ?? 1), '문제가 수정되었어요. 다시 확인해 주세요.', 409)
  if (q.options) {
    const ids = selection(cmd.ids, q.options, q.kind)
    return {
      ids,
      text: describe(q, ids),
      correct: ids.join() === q.correctIds.join(),
      time: Date.now(),
    }
  }
  const text = label(cmd.text, q.kind ? 300 : 100)
  return {
    text,
    correct: [q.answer, ...(q.alternatives ?? [])].some(
      (answer) => comparable(text) === comparable(answer),
    ),
    time: Date.now(),
  }
}

export function pollAction(data, me, cmd) {
  check(me.partner, '먼저 짝꿍과 연결해 주세요.')
  const polls = (data.polls ??= [])
  if (cmd.type === 'poll') {
    polls.unshift({
      id: crypto.randomUUID(),
      title: label(cmd.title, 120),
      author: me.code,
      options: options(cmd.options),
      votes: {},
      time: Date.now(),
    })
  } else {
    const poll = polls.find((p) => p.id === cmd.id)
    check(
      poll && Number.isInteger(cmd.choice) && cmd.choice >= 0 && cmd.choice < poll.options.length,
    )
    check(!Object.hasOwn(poll.votes, me.code), '이미 투표했어요. 선택은 바꿀 수 없어요.', 409)
    poll.votes[me.code] = cmd.choice
  }
}
