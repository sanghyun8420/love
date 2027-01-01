import { test } from 'node:test'
import assert from 'node:assert/strict'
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
