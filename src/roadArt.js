import { road } from './drive.js'

const ink = '#3e435a'
const circle = (c, x, y, r, color, edge) => {
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  fill(c, color, edge)
}
function fill(c, color, edge) {
  if (color) {
    c.fillStyle = color
    c.fill()
  }
  if (edge) {
    c.strokeStyle = edge
    c.stroke()
  }
}
function rect(c, x, y, w, h, r, color, edge) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  fill(c, color, edge)
}
const paths = new Map()
function art(c, d, color, edge) {
  if (!paths.has(d)) paths.set(d, new Path2D(d))
  const path = paths.get(d)
  if (color) {
    c.fillStyle = color
    c.fill(path)
  }
  if (edge) {
    c.strokeStyle = edge
    c.stroke(path)
  }
}
function spark(c, x, y, r, color) {
  c.save()
  c.translate(x, y)
  c.scale(r / 10, r / 10)
  art(c, 'M0-12 Q1-1 10 0 Q1 1 0 12 Q-1 1-10 0 Q-1-1 0-12', color)
  c.restore()
}
function cloud(c, x, y, k) {
  c.save()
  c.translate(x, y)
  c.scale(k, k)
  art(c, 'M-60 0Q-69-21-40-21Q-33-42-12-35C4-66 42-41 38-21Q77-27 64 0Z', '#ffffffdf')
  c.restore()
}
export function drawCar(c, car, spin = 0, braking = false) {
  c.save()
  c.lineWidth = 2.8
  c.lineJoin = 'round'
  c.lineCap = 'round'
  const van = car.id === 'van',
    speed = car.id === 'sport',
    rover = car.id === 'rover'
  const body = car.paint
  if (rover) {
    art(c, 'M-9-25v-38h11', null, ink)
    circle(c, 1, -64, 5, '#ff768c', ink)
    rect(c, -19, -34, 20, 26, 5, '#a4a6c5', ink)
  }
  if (speed) art(c, 'M-15-24l-7-12h23l5 12', ink, ink)
  if (van) {
    rect(c, -13, -66, 54, 12, 4, '#ffca88', ink)
    art(c, 'M-1-66v11m25-11v11', null, ink)
  }
  const roof = van
    ? 'M-19-20V-50Q-19-58-9-58H54Q65-58 76-22Z'
    : speed
      ? 'M-9-19Q9-52 33-47Q47-46 63-20Z'
      : 'M-10-21Q-5-55 20-55H36Q56-56 66-20Z'
  art(c, roof, van ? '#fff8dc' : body, ink)
  if (van) rect(c, -12, -50, 29, 25, 4, '#97dbe7', ink)
  const wind = van
    ? 'M24-24v-26h29q6 0 14 26z'
    : speed
      ? 'M6-21q18-36 47 0z'
      : 'M2-22Q7-49 23-49H34Q47-49 56-22Z'
  c.save()
  art(c, wind, '#a5e2f1', ink)
  c.clip(paths.get(wind))
  c.translate(van ? 43 : 29, speed ? -28 : -33)
  // A small stone at the wheel, with its own leaf and rosy cheeks.
  art(c, 'M-14 9 Q-18-9 0-10Q15-9 14 9Z', '#fff0d5', ink)
  art(c, 'M-1-9q-12-1-10-7q9-1 10 7q0-8 9-8q1 5-9 8', '#8ac68e', '#567054')
  circle(c, 1, 0, 1.8, ink)
  circle(c, 10, 0, 1.8, ink)
  circle(c, -5, 3, 2.6, '#ffa59e')
  c.restore()
  art(
    c,
    speed
      ? 'M-20-24Q70-28 84-15L88-4H-20Z'
      : van
        ? 'M-19-26H75L83-6Q82 0 76 0H-19Z'
        : 'M-20-9Q-20-24 0-25H66Q84-24 84-5L76 1H-13Z',
    body,
    ink,
  )
  art(c, 'M-16-6H81', null, '#3b304e55')
  art(c, 'M10-18H51', null, '#fff8de')
  rect(c, -20, -19, 9, 9, 3, braking ? '#ff343d' : '#fa866d', ink)
  rect(c, 73, -18, 10, 10, 4, '#ffffb2', ink)
  rect(c, 75, -6, 12, 6, 3, 'white', ink)
  if (braking) circle(c, -19, -15, 11, '#ff633e55')
  circle(c, 31, -13, 8, '#fffbeb')
  art(c, 'M31-8Q21-17 27-17Q30-18 31-15Q34-20 37-16Q39-14 31-8', '#ef6483')
  for (const x of [0, 62]) {
    c.save()
    c.translate(x, 0)
    c.rotate(spin)
    circle(c, 0, 0, 14, '#48465e', '#302f48')
    circle(c, 0, 0, 9, '#eae9ff', ink)
    art(c, 'M0-7v14M-7 0H7', null, '#a3aaca')
    circle(c, 0, 0, 3, body, ink)
    c.restore()
  }
  c.restore()
}
const colors = {
  sky: ['#67cafa', '#f2f8cf', '#a1dbb3', '#69bb8c', '#77c56a', '#bae97f', '#edb37b', '#ffe0a6'],
  beach: ['#fc8b90', '#ffdc96', '#df8c85', '#599fbd', '#eeae62', '#fff1bd', '#c88063', '#eaac81'],
  space: ['#222350', '#9665b5', '#7269b8', '#594e91', '#ab9bf9', '#ebc8ff', '#4d477a', '#73659e'],
}
function backdrop(c, x, track) {
  const p = colors[track.id],
    night = track.id === 'space',
    beach = track.id === 'beach'
  const grad = c.createLinearGradient(0, 0, 0, 330)
  grad.addColorStop(0, p[0])
  grad.addColorStop(1, p[1])
  c.fillStyle = grad
  c.fillRect(0, 0, 640, 460)
  if (night) {
    for (let i = 0; i < 58; i++)
      spark(c, (i * 137 + 600 - x * 0.23) % 660, ((i * 79) % 258) + 11, (i % 4) + 2, '#ffefb8')
    c.save()
    c.translate(495, 137)
    c.rotate(-0.34)
    circle(c, 0, 0, 52, '#ffac83')
    art(c, 'M-52-3C-139 15 149 32 52-3', null, '#ffedb0')
    art(c, 'M-44-26h88M-50-9h98', null, '#ffcf93')
    c.restore()
  } else {
    circle(c, 500, beach ? 208 : 118, beach ? 66 : 42, '#fff5b3')
    circle(c, 500, beach ? 208 : 118, beach ? 78 : 53, '#fffad743')
    for (let i = 0; i < 5; i++)
      cloud(c, ((i * 195 + 1020 - x * 1.6) % 975) - 80, 70 + ((i * 55) % 135), 0.57 + i * 0.15)
  }
  for (let layer = 0; layer < 2; layer++) {
    c.beginPath()
    for (let i = 0; i <= 640; i += 8) {
      const u = i + x * (layer ? 3 : 1)
      c.lineTo(i, 255 + layer * 43 + Math.sin(u / 62) * 26 + Math.sin(u / 39) * 13)
    }
    c.lineTo(650, 460)
    c.lineTo(0, 460)
    fill(c, p[layer + 2])
  }
  if (beach) {
    c.fillStyle = '#63bdd3'
    c.fillRect(0, 276, 640, 185)
    for (let i = 0; i < 22; i++)
      rect(c, ((i * 107 + 13000 - x * 3) % 690) - 40, 286 + ((i * 31) % 96), 38, 3, 2, '#fff5b9ac')
  } else if (!night) {
    c.save()
    c.translate(((28000 + 330 - x * 6) % 700) - 36, 152)
    c.lineWidth = 3
    art(c, 'M-13 10l7 20H6l7-20', null, '#955651')
    rect(c, -9, 28, 18, 13, 3, '#bd754d')
    art(c, 'M-10 16C-55-40 55-40 10 16Z', '#ff7991')
    art(c, 'M-4 16C-21-39 21-39 4 16Z', '#fffae0')
    c.restore()
  }
}
function pickup(c, type) {
  c.lineWidth = 4
  circle(c, 0, 0, 30, '#fffce070')
  if (type === 'gem') {
    art(c, 'M-23-6L-13-18H13L23-6L0 21Z', '#ff628c', '#fffbf2')
    art(c, 'M-22-6H22M-13-17L-7-6L0 17L8-6L13-17M-7-6L0-16L8-6', null, '#ffbdc5')
  } else {
    circle(c, 0, 0, 23, '#3bb2a0', 'white')
    circle(c, 0, 0, 17, '#fcffee')
    art(c, 'M0-12V0L8 6', null, '#397885')
    c.fillStyle = '#228476'
    c.font = 'bold 23px sans-serif'
    c.textAlign = 'center'
    c.strokeStyle = 'white'
    c.strokeText('+5s', 0, -32)
    c.fillText('+5s', 0, -32)
  }
  spark(c, 22, -19, 8, '#ffffbe')
}
export function drawRoad(
  canvas,
  state,
  x = state.x,
  lift = state.lift,
  braking = false,
  tumble = 0,
) {
  const c = canvas.getContext('2d')
  c.setTransform(canvas.width / 640, 0, 0, canvas.height / 460, 0, 0)
  const { track, vehicle } = state,
    p = colors[track.id]
  const h = road(x, track)
  const yAt = (u) => 323 + h * 15 - 20.66 * road(x + (u - 151) / 20.66, track)
  c.lineWidth = 5
  backdrop(c, x, track)
  const ground = new Path2D()
  for (let i = -5; i < 651; i += 5) ground.lineTo(i, yAt(i))
  ground.lineTo(650, 600)
  ground.lineTo(-5, 600)
  ground.closePath()
  c.fillStyle = p[6]
  c.fill(ground)
  c.save()
  c.clip(ground)
  for (let i = -1; i < 26; i++) {
    const u = i * 31 - ((x * 20.66) % 31)
    for (let j = 0; j < 6; j++) rect(c, u, yAt(u) + 35 + 34 * j, 14, 7, 4, p[7])
  }
  c.strokeStyle = p[4]
  c.lineWidth = 35
  c.stroke(ground)
  c.strokeStyle = p[5]
  c.lineWidth = 14
  c.stroke(ground)
  c.restore()
  for (let i = Math.max(0, Math.floor(x / 10) - 1); i <= x / 10 + 3; i++) {
    const u = 151 + (i * 10 - x) * 20.66,
      v = yAt(u)
    if (i && !(i % 5)) {
      rect(c, u, v - 64, 6, 64, 3, '#966646')
      rect(c, u - 32, v - 68, 70, 30, 9, '#fffbdf')
      c.textAlign = 'center'
      c.fillStyle = '#985430'
      c.font = 'bold 18px sans-serif'
      c.fillText(i * 10 + 'm', u + 3, v - 47)
    } else {
      spark(c, u, v - 17, 10, '#ffda72')
      spark(c, u + 16, v - 11, 7, 'white')
    }
  }
  const item = state.items[state.next]
  if (item && item.x < x + 27) {
    const u = 151 + (item.x - x) * 20.66
    c.save()
    c.translate(u, yAt(u) - 62 + Math.sin(x * 0.55) * 4)
    pickup(c, item.type)
    c.restore()
  }
  const slope = Math.atan2(yAt(213) - yAt(151), 62)
  if (state.v > 3)
    for (let j = 0; j < 5; j++) {
      const t = (x * 0.42 + j / 5) % 1
      circle(c, 132 - 80 * t, yAt(132 - 80 * t) - 14 - 10 * t, 4 + t * 9, '#fff6d685')
    }
  c.save()
  const pivot = 151 - 24 * tumble
  const roof =
    vehicle.id === 'van' ? 67 : vehicle.id === 'rover' ? 64 : vehicle.id === 'sport' ? 47 : 55
  c.translate(pivot, yAt(pivot) - 14 - (roof - 14) * Math.sin((tumble * Math.PI) / 2) ** 2)
  c.rotate(slope - lift)
  drawCar(c, vehicle, x * 1.47, braking)
  c.restore()
}
