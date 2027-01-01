// The client and server run the same 50 ms pedal samples. Distance is measured
// at the rear axle. Reversing never rewinds the high-water mark or pickups.
export const cars = [
  { id: 'peach', name: '복숭아 미니', price: 0, paint: '#ff817e', top: 17, power: 7, balance: 4.4 },
  { id: 'van', name: '민트 캠퍼', price: 3000, paint: '#59c6ac', top: 19, power: 8, balance: 5.8 },
  {
    id: 'sport',
    name: '레몬 스프린터',
    price: 4200,
    paint: '#ffbf43',
    top: 24,
    power: 11,
    balance: 4.7,
  },
  {
    id: 'rover',
    name: '달빛 로버',
    price: 5600,
    paint: '#9996ed',
    top: 23,
    power: 10,
    balance: 6.3,
  },
]
export const upgrades = [100, 200, 300, 400, 600, 800, 900, 1000, 1200, 1500]
export const tracks = [
  { id: 'sky', name: '구름 언덕', height: 2.4 },
  { id: 'beach', name: '노을 해변', height: 3.2 },
  { id: 'space', name: '별빛 행성', height: 4.2 },
]
export const garageStart = () => ({ selected: cars[0].id, levels: { [cars[0].id]: 0 } })
export function specs(car, level) {
  return {
    top: car.top + level * 0.7,
    power: car.power + level * 0.42,
    balance: car.balance + level * 0.16,
  }
}
export const stepMs = 50
export const maxSamples = 2000
const seconds = 25
const heights = [
  0, 0.65, -0.25, 0.9, 0.2, -0.9, 0.2, -0.3, 1, 0.1, -0.35, 0.65, -0.75, -0.5, 0.1, 0.85, -0.6,
  0.35,
]
export function road(x, track) {
  if (x <= 5) return 0
  const i = (x - 5) / 16,
    n = Math.floor(i),
    u = i - n
  const a = heights[n % heights.length],
    b = heights[(n + 1) % heights.length]
  return (a + (b - a) * u * u * (3 - 2 * u)) * track.height
}

export function startDrive({ id, track, car, level }) {
  let seed = parseInt(id.slice(0, 8), 16)
  const roll = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const items = []
  let line = 0
  for (let i = 0; i < 15; i++) {
    const gap = 86 + 18 * i + Math.floor(roll() * 16)
    // Every section offers time, only some sections have a jewel.
    if (i === 0 || roll() < 0.74)
      items.push({ x: line + Math.round(gap * (0.5 + roll() * 0.24)), type: 'gem' })
    line += gap
    items.push({ x: line, type: 'clock' })
  }
  const vehicle = cars.find((v) => v.id === car)
  return {
    track: tracks.find((t) => t.id === track),
    vehicle,
    ...specs(vehicle, level),
    items,
    x: 0,
    v: 0,
    lift: 0,
    stress: 0,
    ticks: (seconds * 1000) / stepMs,
    score: 0,
    gems: 0,
    next: 0,
    over: null,
  }
}
export function advanceDrive(s, pedal) {
  if (s.over) return
  const dt = stepMs / 1000
  const grade = (road(s.x + 3, s.track) - road(s.x, s.track)) / 3
  const gas = pedal === '1',
    brake = pedal === '2'
  if (gas) s.v = Math.min(s.top, s.v + (s.power - 6 * grade) * dt)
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
  s.ticks--
  const item = s.items[s.next]
  let pickup
  if (item && s.x >= item.x) {
    s.next++
    pickup = item.type
    if (pickup === 'gem') s.gems++
    else s.ticks += 5000 / stepMs
  }
  if (s.lift + Math.atan(grade) > 1.62) s.over = 'flip'
  else if (s.ticks <= 0) s.over = 'time'
  return pickup
}

export function replayDrive(ride, inputs, elapsed) {
  if (
    typeof inputs !== 'string' ||
    !inputs.length ||
    inputs.length > maxSamples ||
    /[^012]/.test(inputs) ||
    inputs.length * stepMs > elapsed + 200
  )
    return null
  const state = startDrive(ride)
  for (const pedal of inputs) {
    if (state.over) return null
    advanceDrive(state, pedal)
  }
  return state
}
