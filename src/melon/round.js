import { gameRandom } from '../gameRandom.js'
import { FruitWorld } from './physics.js'
import { FRUITS } from './fruits.js'
export function orchard(last) {
  return {
    turn: (last?.turn ?? -1) + 1,
    score: 0,
    best: last?.best ?? 0,
    current: 0,
    next: 0,
    state: null,
    shakes: 2,
  }
}
export function restore(game, onMerge) {
  const world = new FruitWorld({ fruits: FRUITS, onMerge, random: () => 1 })
  if (game.state && !world.restore(game.state)) return null
  return world
}
export function startTurn(world, game, action, x) {
  if (action === 'shake') return game.shakes > 0 && world.shake()
  return (
    action === 'drop' &&
    Number.isFinite(x) &&
    x >= 0 &&
    x <= world.width &&
    world.drop(game.current, x)
  )
}
export function advance(world, frame) {
  world.update(1 / 60)
  return world.state === 'playing' && (frame < 78 || (frame < 270 && world.danger > 0))
}
export function turn(game, action, x) {
  const world = restore(game)
  if (!world || !startTurn(world, game, action, x)) return null
  let frames = 0
  while (advance(world, ++frames)) {}
  return finishTurn(game, world, action)
}
export function finishTurn(game, world, action) {
  return {
    ...game,
    state: world.serialize(),
    turn: game.turn + 1,
    score: world.score,
    best: Math.max(game.best, world.score),
    ...(action === 'shake'
      ? { shakes: game.shakes - 1 }
      : { current: game.next, next: Math.floor(gameRandom(game.turn)() * 5) }),
  }
}
