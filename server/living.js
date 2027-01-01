import { check } from './common.js'
import {
  clothes,
  furnishings,
  homeState,
  isOwned,
  rounds,
  holdMs,
  targetAt,
  balanceRadius,
} from '../src/catalog.js'
import { plumpLevel } from '../src/model.js'

export function customize(data, me, cmd) {
  const shared = cmd.type === 'furnish'
  const record = (shared ? furnishings : clothes).find(([name]) => name === cmd.item)
  check(record, '상점에서 물건을 다시 골라 주세요.')
  const [name, slot, price] = record
  const house = shared ? (data.house ??= homeState()) : null
  const owned = shared ? house.owned : (me.wardrobe ??= [])
  const display = shared ? house.placed : me
  if (cmd.mode === 'remove') {
    check(shared && display[slot] === name, '이미 가구 배치가 바뀌었어요.', 409)
    delete display[slot]
    return
  }
  if (cmd.mode === 'buy') {
    check(!isOwned(record, owned), '이미 보유한 물건이에요.', 409)
    check((me.gems ?? 0) >= price, '보석하트가 부족해요.')
    me.gems -= price
    owned.push(name)
  } else check(cmd.mode === 'equip' && isOwned(record, owned), '먼저 구매해 주세요.')
  display[slot] = name
}

export function exercise(me, cmd) {
  const now = Date.now()
  if (cmd.type === 'startRun') {
    me.workout = { id: crypto.randomUUID(), start: now }
    return
  }
  const run = me.workout
  check(run && cmd.id === run.id, '새 운동을 시작해 주세요.', 409)
  const duration = now - run.start
  check(duration >= rounds * holdMs && duration <= 30 * 60000, '운동 시간을 확인해 주세요.')
  check(Array.isArray(cmd.holds) && cmd.holds.length === rounds)
  let end = 0
  for (const [i, pair] of cmd.holds.entries()) {
    check(Array.isArray(pair) && pair.length === 2)
    const [t, x] = pair
    check(
      Number.isInteger(t) &&
        t >= end + holdMs &&
        t <= duration + 250 &&
        Number.isFinite(x) &&
        Math.abs(targetAt(i, t) - x) <= balanceRadius + 0.1,
      '균형을 다시 맞춰 주세요.',
    )
    end = t
  }
  if (plumpLevel(me, now) > 0) me.plump--
  delete me.workout
}
