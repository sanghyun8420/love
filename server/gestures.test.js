import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHaptics } from '../src/haptics.js'
import { grip, snap } from '../src/blockTouch.js'
import { nearbyRoads, tileAt } from '../src/streetMap.js'
import { roadName, placeLabel } from '../src/road.js'
import { shapes, squares } from '../src/puzzle.js'

test('조각의 어느 칸을 잡아도 같은 칸이 손끝을 따라간다', () => {
  for (const [piece, shape] of shapes.entries()) {
    const width = (Math.max(...shape.map((p) => p[0])) + 1) * 15
    const height = (Math.max(...shape.map((p) => p[1])) + 1) * 15
    const rect = { left: 0, top: 0, right: width, bottom: height, width, height }
    const box = { left: 13, top: 150, pitch: 46.5, cell: 43 }
    for (const [x, y] of shape) {
      const h = grip(piece, rect, 15 * x + 7.5, 15 * y + 7.5)
      assert.deepEqual([h.dx, h.dy], [x, y])
      const pos = snap(box, h, 13 + 21.5 + (2 + x) * 46.5, 150 + 21.5 + (2 + y) * 46.5)
      assert.equal(pos, 16)
      const border = snap(box, h, 13 + 21.5 + 6 * 46.5, 150 + 21.5 + 6 * 46.5)
      assert.ok(squares(Array(49).fill(0), piece, border))
    }
  }
})
test('손떨림과 판 밖 이동을 구분하고 모서리는 안쪽으로 맞춘다', () => {
  const box = { left: 0, top: 0, pitch: 40, cell: 36 }
  const h = { w: 3, h: 1, dx: 1, dy: 0 }
  assert.equal(snap(box, h, 98, 18), 1)
  assert.equal(snap(box, h, 120, 18, 1), 1)
  assert.equal(snap(box, h, 123, 18, 1), 2)
  assert.equal(snap(box, h, 0, 18), 0)
  assert.equal(snap(box, h, 260, 18), 4)
  assert.equal(snap(box, h, 310, 18), null)
  assert.equal(snap(box, h, 110, 370), null)
})
test('지도 선분에서 가장 가까운 도로명만 골라 중복과 건물번호를 제외한다', () => {
  const tile = tileAt(37.566, 126.978)
  assert.equal(tile.column, 13970)
  assert.equal(tile.row, 6344)
  const roads = [
    ['가로수길', 20],
    ['세종대로16길', 11],
    ['세종대로16길', 9],
    ['을지로', 160],
    ['무교로 123', 2],
    ['세종대로', 1],
  ]
  const layer = {
    length: roads.length,
    extent: 1000,
    feature: (i) => ({
      type: 2,
      properties: { name: roads[i][0] },
      loadGeometry: () => [
        [
          { x: 0, y: 500 + roads[i][1] },
          { x: 1000, y: 500 + roads[i][1] },
        ],
      ],
    }),
  }
  assert.deepEqual(nearbyRoads(layer, { u: 0.5, v: 0.5, metres: 1000 }), [
    '세종대로',
    '세종대로16길',
    '가로수길',
  ])
  assert.equal(roadName('세종대로 128번지'), '')
  assert.equal(placeLabel('세종대로16길 근처'), '세종대로16길 근처')
  assert.equal(placeLabel('  '), '')
})

test('게임 진동은 켜짐이 기본이고, 진행 중인 진동을 끄면 다음 게임에서도 꺼져 있다', () => {
  const settings = new Map()
  const calls = []
  const device = {
    navigator: { vibrate: (pattern) => Boolean(calls.push(pattern)) },
    document: { hidden: false },
    localStorage: {
      getItem: (key) => settings.get(key),
      setItem: (key, value) => settings.set(key, value),
    },
  }
  const haptics = createHaptics(device)
  assert.equal(haptics.enabled, true)
  haptics.pulse('combo')
  haptics.pulse('land')
  assert.equal(calls.length, 1)
  assert.ok(Array.isArray(calls[0]))
  assert.equal(haptics.toggle(), false)
  assert.equal(calls[1], 0)
  haptics.pulse('merge')
  const reloaded = createHaptics(device)
  assert.equal(reloaded.enabled, false)
  reloaded.pulse('star')
  assert.equal(calls.length, 2)
  assert.equal(reloaded.toggle(), true)
  assert.equal(createHaptics(device).enabled, true)
  assert.ok(calls[2] > 0)
})

test('진동이 없거나 차단된 브라우저와 보이지 않는 탭에서도 게임을 진행할 수 있다', () => {
  const device = { navigator: {}, document: { hidden: true } }
  const unsupported = createHaptics(device)
  assert.equal(unsupported.supported, false)
  assert.equal(unsupported.toggle(), false)
  unsupported.pulse('line')
  let calls = 0
  device.navigator.vibrate = () => {
    calls++
    throw Error('blocked')
  }
  const haptics = createHaptics(device)
  haptics.pulse('release')
  assert.equal(calls, 0)
  device.document.hidden = false
  haptics.pulse('merge')
  assert.equal(calls, 1)
  assert.equal(haptics.toggle(), false)
})
