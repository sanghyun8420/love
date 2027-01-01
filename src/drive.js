// The client and server run the same 50 ms pedal samples. Distance is measured
// at the centre of mass. Reversing never rewinds the high-water mark or pickups.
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
  { id: 'sky', name: '구름 언덕', height: 5.5, gravity: 20 },
  { id: 'beach', name: '노을 해변', height: 6.4, gravity: 21 },
  { id: 'space', name: '별빛 행성', height: 7.2, gravity: 17 },
]
export const garageStart = () => ({ selected: cars[0].id, levels: { [cars[0].id]: 0 } })
export function specs(car, level) {
  const balance = car.balance + level * 0.16
  return {
    top: car.top * 1.6 + level * 0.95,
    power: car.power * 2 + level * 0.55,
    balance,
    balanceTime: 1.5 + (balance - 4.4) * 0.12,
  }
}
export const physicsVersion = 3
export const liftWarning = 0.58
export const stepMs = 50
export const maxSamples = 2000
const seconds = 25

// Each consecutive pair of knots is a smooth climb or descent. The longer
// run-ups let fast cars clear a valley and meet the following slope.
const hills = [
  [0, 0],
  [7, 0],
  [24, 1],
  [46, -0.32],
  [57, -0.32],
  [76, 1.13],
  [101, -0.48],
  [120, 0.14],
  [137, 1.46],
  [171, -0.55],
  [193, 0.6],
  [209, -0.1],
  [228, 1.16],
  [253, -0.6],
  [280, 0.42],
  [302, -0.4],
  [326, 1.48],
  [359, -0.56],
  [384, 0],
]
const period = hills.at(-1)[0]
export function road(x, track) {
  // Leave a level starting straight for learning throttle control.
  x -= track.runUp ?? 12
  if (x <= 0) return 0
  const u = x % period
  let i = 1
  while (hills[i][0] < u) i++
  const [x0, a] = hills[i - 1],
    [x1, b] = hills[i]
  const t = (u - x0) / (x1 - x0)
  return (a + (b - a) * t * t * (3 - 2 * t)) * track.height
}

export const halfAxle = 1.5
export const hubDrop = 0.84
const radius = 0.68
const turn = 2 * Math.PI
export const flipBonus = 50
export function wrapAngle(a) {
  return a - Math.round(a / turn) * turn
}
function gradient(x, track) {
  return (road(x + halfAxle, track) - road(x - halfAxle, track)) / (2 * halfAxle)
}
export function roadPitch(x, track) {
  return Math.atan(gradient(x, track))
}

// Position the two tyre patches, bumpers and roof in world space. Use the
// highest contact constraint, including when the roof gets there first.
export function contactHeight(x, angle, track, vehicle) {
  const cos = Math.cos(angle),
    sin = Math.sin(angle)
  const axleX = x + hubDrop * sin
  const back = road(axleX - halfAxle * cos, track) + halfAxle * sin
  const front = road(axleX + halfAxle * cos, track) - halfAxle * sin
  const wheels = Math.max(back, front) + radius + hubDrop * cos
  if (cos > 0.7) return wheels
  const roof = vehicle.id === 'van' ? 2.35 : vehicle.id === 'sport' ? 1.4 : 1.83
  function corner(dx, dy) {
    return road(x + dx * cos - dy * sin, track) - dx * sin - dy * cos
  }
  return Math.max(wheels, corner(-1, roof), corner(1, roof), corner(-2.37, 0), corner(2.47, 0))
}
export function startDrive({ id, track, car, level, physics = physicsVersion }) {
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
  const route = tracks.find((t) => t.id === track)
  return {
    physics,
    track: physics === 2 ? { ...route, runUp: 0 } : route,
    vehicle,
    ...specs(vehicle, level),
    items,
    x: 0,
    v: 0,
    y: radius + hubDrop,
    vy: 0,
    angle: 0,
    spin: 0,
    air: 0,
    startAngle: 0,
    flightX: 0,
    jumps: 0,
    flips: 0,
    distance: 0,
    landing: null,
    crash: null,
    recovery: 0,
    lift: 0,
    stress: 0,
    ticks: (seconds * 1000) / stepMs,
    score: 0,
    gems: 0,
    next: 0,
    over: null,
  }
}

// Subdivide recorded pedal samples so a fast car cannot tunnel through a
// crest. No wall-clock or display-frame timing enters the server replay.
const substeps = 6
const dt = stepMs / 1000 / substeps
function groundStep(s, gas, brake) {
  const { track, x } = s
  const grade = gradient(x, track)
  const slopeForce = (track.gravity * grade) / (1 + grade * grade)
  if (gas) s.v = Math.min(s.top, s.v + (s.power - slopeForce) * dt)
  else if (brake) s.v = Math.max(-8, s.v - ((s.v > 0 ? 24 : 6) + slopeForce * 0.4) * dt)
  else s.v = Math.sign(s.v) * Math.max(0, Math.abs(s.v) - (3 + Math.sign(s.v) * slopeForce) * dt)
  s.x = Math.max(0, x + s.v * dt)
  if (!s.x && s.v < 0) s.v = 0
  s.recovery = Math.max(0, s.recovery - dt)
  if (s.physics === 2) {
    // Reproduce the previous steering for rides already in progress at release.
    s.stress = Math.max(
      0,
      s.stress + dt * (gas ? (1 + grade * 0.6) / s.balance : brake ? -1.5 : -0.82),
    )
    const target = Math.max(0, s.stress - 0.48) * 3.2
    s.lift += (target - s.lift) * (gas ? 0.07 : 0.13)
  } else {
    const load =
      gas && s.v > 0 ? (1 + Math.max(-0.5, grade * 1.35)) / s.balanceTime : brake ? -2.8 : -1.8
    s.stress = Math.max(0, s.stress + load * dt)
    // Torque progressively unloads the front axle. Releasing the pedal
    // lowers the nose, and braking transfers weight forward more quickly.
    const lean = Math.max(0, (s.stress - 0.4) / 0.6)
    const target = lean * Math.sqrt(lean) * 1.58
    s.lift = target >= s.lift ? target : s.lift + (target - s.lift) * (brake ? 0.15 : 0.09)
  }

  const nextGrade = gradient(s.x, track)
  const pitch = Math.atan(nextGrade)
  const angle = pitch + s.lift
  // Once the nose passes vertical the car tips over, even at a crest.
  const tip = s.physics !== 2 && angle >= Math.PI / 2
  // The road can push the tyres up, but cannot pull them over a crest.
  // Detach when the curvature requires more downward force than gravity.
  const curvature = (nextGrade - grade) / (s.x - x || 1)
  if (
    !tip &&
    s.v > 11 &&
    grade > 0.035 &&
    s.v * grade < 14.2 &&
    !s.recovery &&
    -curvature * s.v * s.v > track.gravity * 1.15
  ) {
    s.air = dt
    s.jumps++
    s.startAngle = s.angle
    s.flightX = s.x
    // Suspension unwind gives a short impulse along the launch ramp.
    s.vy = Math.min(17.5, s.v * grade + 3.6 + s.v * 0.05)
    s.spin = Math.min(1.8, s.lift * 2 + (gas ? 0.16 : 0))
    s.y += s.vy * dt
    return
  }
  s.angle = angle
  s.y = contactHeight(s.x, angle, track, s.vehicle)
  if (tip || (s.physics === 2 && angle > 1.58)) {
    s.over = 'flip'
    s.crash = 'wheelie'
  }
}

function airStep(s, gas, brake) {
  const { track } = s
  s.air += dt
  s.vy -= track.gravity * dt
  s.y += s.vy * dt
  s.x += s.v * dt
  // Reaction torque from the wheels. Releasing lets the nose fall gently.
  // Ease in steering on lift-off so the player has time to release the pedal.
  const torque = (gas ? 10.8 : brake ? -12 : -1.95) * Math.min(1, s.air / 0.28)
  s.spin += (torque - s.spin * (gas || brake ? 0.62 : 3.5)) * dt
  s.spin = Math.max(-8.4, Math.min(8.4, s.spin))
  s.angle += s.spin * dt
  const floor = contactHeight(s.x, s.angle, track, s.vehicle)
  if (s.y > floor) return
  s.y = floor
  const pitch = roadPitch(s.x, track)
  const delta = wrapAngle(s.angle - pitch)
  const impact = Math.max(0, s.v * Math.sin(pitch) - s.vy * Math.cos(pitch))
  const tolerance = 0.99 + 0.035 * (s.balance - 4.4) - Math.min(0.28, impact * 0.007)
  if (Math.abs(delta) > tolerance) {
    s.over = 'flip'
    s.crash = Math.abs(delta) > 2.15 ? 'roof' : delta < 0 ? 'nose' : 'tail'
    return
  }
  const spins = Math.abs(Math.round((s.angle - s.startAngle) / turn))
  const perfect = Math.abs(delta) < 0.24
  const metres = s.x - s.flightX
  // Landing on terrain already covered in reverse doesn't earn another trick.
  const flips = s.x > s.distance && metres > 4 ? spins : 0
  s.flips += flips
  s.landing = { flips, backward: s.angle > s.startAngle, perfect, metres, impact, time: s.air }
  s.v *= perfect ? 1 : 1 - Math.min(0.36, Math.abs(delta) * 0.24 + impact * 0.002)
  s.angle = pitch
  s.y = contactHeight(s.x, pitch, track, s.vehicle)
  s.recovery = 0.1
  s.air = s.spin = s.vy = s.lift = 0
  s.stress *= 0.25
}
export function advanceDrive(s, pedal) {
  if (s.over) return
  s.landing = null
  for (let i = 0; i < substeps && !s.over; i++) {
    if (s.air) airStep(s, pedal === '1', pedal === '2')
    else groundStep(s, pedal === '1', pedal === '2')
    s.distance = Math.max(s.distance, s.x)
  }
  s.score = Math.floor(s.distance) + s.flips * flipBonus
  const pickup = collect(s)
  if (!s.over && s.ticks <= 0) s.over = 'time'
  return pickup
}

export function collect(s) {
  s.ticks--
  const item = s.items[s.next]
  let pickup
  if (item && s.x >= item.x) {
    s.next++
    pickup = item.type
    if (pickup === 'gem') s.gems++
    else s.ticks += 5000 / stepMs
  }
  return pickup
}

export function replayDrive(ride, inputs, elapsed, advance = advanceDrive) {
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
    advance(state, pedal, ride)
  }
  return state
}
