// Only for finishing rides started before hill jumps were released. The app
// defers a pending update until the current run is saved, even across pauses.
import { stepMs, collect } from '../src/drive.js'
const amplitudes = { sky: 2.4, beach: 3.2, space: 4.2 }
const heights = [
  0, 0.65, -0.25, 0.9, 0.2, -0.9, 0.2, -0.3, 1, 0.1, -0.35, 0.65, -0.75, -0.5, 0.1, 0.85, -0.6,
  0.35,
]
function road(x, track) {
  if (x <= 5) return 0
  const i = (x - 5) / 16,
    n = Math.floor(i),
    u = i - n
  const a = heights[n % heights.length],
    b = heights[(n + 1) % heights.length]
  return (a + (b - a) * u * u * (3 - 2 * u)) * amplitudes[track.id]
}

export function advanceLegacy(s, pedal, ride) {
  if (s.over) return
  const dt = stepMs / 1000
  const grade = (road(s.x + 3, s.track) - road(s.x, s.track)) / 3
  const gas = pedal === '1',
    brake = pedal === '2'
  if (gas)
    s.v = Math.min(
      s.vehicle.top + 0.7 * ride.level,
      s.v + (s.vehicle.power + 0.42 * ride.level - 6 * grade) * dt,
    )
  else if (brake) s.v = Math.max(-6, s.v - (s.v > 0 ? 16 : 5) * dt)
  else s.v = Math.sign(s.v) * Math.max(0, Math.abs(s.v) - (3.2 + Math.sign(s.v) * grade * 5) * dt)
  s.x = Math.max(0, s.x + dt * s.v)
  if (!s.x && s.v < 0) s.v = 0
  // Under sustained torque the nose rises about the rear axle. Backing off
  // or braking brings it down. Steeper hills make balancing harder.
  s.stress = Math.max(
    0,
    s.stress + dt * (gas ? (1 + grade * 0.5) / s.balance : brake ? -1.2 : -0.68),
  )
  const target = Math.max(0, s.stress - 0.46) * 2.95
  s.lift += (target - s.lift) * (gas ? 0.2 : 0.34)
  s.score = Math.max(s.score, Math.floor(s.x))
  collect(s)
  if (s.lift + Math.atan(grade) > 1.62) s.over = 'flip'
  else if (s.ticks <= 0) s.over = 'time'
}
