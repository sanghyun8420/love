import { check } from './common.js'
import { clothes, furnishings, homeState, isOwned, interior, roomSlot } from '../src/catalog.js'
import { validRun, rounds, unlockedRounds } from '../src/balance.js'
import { plumpLevel, addDirt, dirtPerRound } from '../src/model.js'

export function customize(data, me, cmd) {
  const shared = cmd.type === 'furnish'
  const record = (shared ? [...furnishings, ...interior] : clothes).find(
    ([name]) => name === cmd.item,
  )
  check(record, '상점에서 물건을 다시 골라 주세요.')
  const [name, , price] = record
  const slot = roomSlot(record, cmd.room)
  check(slot, '이 방에 사용할 수 없는 물건이에요.')
  const house = shared ? (data.house ??= homeState()) : null
  const owned = shared ? house.owned : (me.wardrobe ??= [])
  const display = shared ? house.placed : me
  if (cmd.mode === 'remove') {
    check(shared && display[slot] === name, '이미 배치가 바뀌었어요.', 409)
    delete display[slot]
    return
  }
  if (cmd.mode === 'buy') {
    check(!isOwned(record, owned), '이미 보유한 물건이에요.', 409)
    // Never charge a newly raised price from an old preview on an installed client.
    check(cmd.price === price, '가격이 바뀌었어요. 앱을 다시 열고 확인해 주세요.', 409)
    check((me.gems ?? 0) >= price, '보석하트가 부족해요.')
    me.gems -= price
    owned.push(name)
  } else check(cmd.mode === 'equip' && isOwned(record, owned), '먼저 구매해 주세요.')
  display[slot] = name
}

export function exercise(me, cmd) {
  const now = Date.now()
  if (cmd.type === 'startRun') {
    const wins = me.runWins ?? 0
    const goal = cmd.goal ?? rounds
    check(
      Number.isInteger(goal) && goal >= rounds && goal <= unlockedRounds(wins),
      '운동 횟수를 확인해 주세요.',
    )
    me.workout = { id: crypto.randomUUID(), start: now, goal, wins }
    return
  }
  const run = me.workout
  check(run && cmd.id === run.id, '새 운동을 시작해 주세요.', 409)
  check(
    validRun(run.id, cmd.holds, now - run.start, run.goal, run.wins),
    '운동 기록을 확인할 수 없어요. 다시 시작해 주세요.',
  )
  const loss = Math.min(plumpLevel(me, now), Math.floor(cmd.holds.length / rounds))
  if (loss) me.plump -= loss
  addDirt(me, cmd.holds.length * dirtPerRound)
  me.runWins = (me.runWins ?? 0) + 1
  delete me.workout
}
