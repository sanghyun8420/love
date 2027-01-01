// Positions use the slider's 0–100 scale. Reflect the target at each end so
// the pace stays steady and the ball must keep moving, even near a turn.
export const stages = [
  { radius: 10, speed: 32, hold: 1450 },
  { radius: 9.5, speed: 35, hold: 1550 },
  { radius: 9, speed: 38, hold: 1650 },
  { radius: 8, speed: 41, hold: 1750 },
  { radius: 7, speed: 44, hold: 1850 },
]
export const rounds = stages.length
export const maxRounds = 10
export function unlockedRounds(wins = 0) {
  return Math.min(maxRounds, rounds + wins)
}
export function stageAt(round, wins = 0) {
  const base = stages[Math.min(round, stages.length - 1)]
  const extra = Math.max(0, round - stages.length + 1)
  return {
    ...base,
    speed: base.speed + 3 * extra + Math.min(5, wins) * 2,
    hold: base.hold + extra * 30,
  }
}
export const graceMs = 160
export function targetAt(id, round, elapsed, wins = 0) {
  const offset = parseInt(id.replaceAll('-', '').slice(round, round + 3), 16) % 152
  const phase = (offset + (stageAt(round, wins).speed * elapsed) / 1000) % 152
  return { center: 12 + Math.min(phase, 152 - phase), direction: phase < 76 ? 1 : -1 }
}

export function validRun(id, holds, duration, goal = rounds, wins = 0) {
  if (
    !Array.isArray(holds) ||
    holds.length !== goal ||
    goal < rounds ||
    goal > unlockedRounds(wins) ||
    duration > 30 * 60000
  )
    return false
  let last = -1
  for (const [round, points] of holds.entries()) {
    if (!Array.isArray(points) || !points.length || points.length > 32) return false
    const { radius, hold } = stageAt(round, wins)
    for (const [i, pair] of points.entries()) {
      if (!Array.isArray(pair) || pair.length !== 2) return false
      const [t, x] = pair
      if (!Number.isInteger(t) || t <= last || t > duration + 150 || (i && t - last > graceMs))
        return false
      if (
        !Number.isInteger(x) ||
        x < 0 ||
        x > 100 ||
        Math.abs(targetAt(id, round, t, wins).center - x) > radius + 0.01
      )
        return false
      last = t
    }
    if (last - points[0][0] < hold) return false
  }
  return true
}
