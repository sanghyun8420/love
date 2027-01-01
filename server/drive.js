import { check } from './common.js'
import { advanceLegacy } from './legacyDrive.js'
import { physicsVersion, cars, garageStart, replayDrive, tracks, upgrades } from '../src/drive.js'

export function garageAction(me, cmd) {
  const garage = (me.garage ??= garageStart())
  const car = cars.find((c) => c.id === cmd.car)
  check(car, '차량을 다시 선택해 주세요.')
  const level = garage.levels[car.id]
  let price = 0
  if (cmd.mode === 'buy') {
    check(level === undefined, '이미 보유한 차량이에요.', 409)
    price = car.price
    garage.levels[car.id] = 0
  } else {
    check(level !== undefined, '먼저 차량을 구매해 주세요.')
    if (cmd.mode === 'upgrade') {
      check(level < upgrades.length && cmd.level === level, '강화 단계를 다시 확인해 주세요.', 409)
      price = upgrades[level]
      garage.levels[car.id]++
    } else check(cmd.mode === 'select', '차고에서 다시 선택해 주세요.')
  }
  if (price) {
    check(price === cmd.price, '가격을 다시 확인해 주세요.', 409)
    check((me.gems ?? 0) >= price, '보석하트가 부족해요.')
    me.gems -= price
  }
  garage.selected = car.id
}

export function driveAction(me, cmd) {
  const now = Date.now()
  if (cmd.type === 'startDrive') {
    check(
      tracks.some((t) => t.id === cmd.track),
      '코스를 선택해 주세요.',
    )
    check(cmd.physics === physicsVersion, '드라이브가 업데이트됐어요. 앱을 다시 열어 주세요.', 409)
    const { selected, levels } = me.garage ?? garageStart()
    me.ride = {
      id: crypto.randomUUID(),
      started: now,
      physics: physicsVersion,
      track: cmd.track,
      car: selected,
      level: levels[selected],
    }
    return 0
  }
  const ride = me.ride
  check(ride && ride.id === cmd.id, '이미 끝났거나 다른 기기에서 시작한 주행이에요.', 409)
  const state = replayDrive(
    ride,
    cmd.inputs,
    now - ride.started,
    ride.physics == null ? advanceLegacy : undefined,
  )
  check(state && (state.over || cmd.stop === true), '주행 기록을 확인할 수 없어요.')
  me.drive = { score: state.score, best: Math.max(state.score, me.drive?.best ?? 0) }
  delete me.ride
  return state.gems
}
