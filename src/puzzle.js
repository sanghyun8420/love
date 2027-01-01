import { gameRandom } from './gameRandom.js'
// Star garden. Coordinates are relative to the first occupied square (the white bud).
export const size = 7
export const shapes = [
  [
    [0, 0],
    [1, 0],
    [2, 0],
  ],
  [
    [0, 0],
    [0, 1],
    [1, 1],
  ],
  [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ],
  [
    [0, 0],
    [1, 0],
  ],
  [
    [0, 0],
    [0, 1],
    [0, 2],
  ],
  [
    [0, 0],
    [1, 0],
    [1, 1],
  ],
  [
    [0, 0],
    [1, 0],
    [2, 0],
    [1, 1],
  ],
  [
    [0, 0],
    [0, 1],
    [0, 2],
    [1, 2],
  ],
  [
    [0, 0],
    [0, 1],
  ],
  [
    [0, 0],
    [1, 0],
    [2, 0],
    [3, 0],
  ],
  [
    [0, 0],
    [1, 0],
    [1, 1],
    [2, 1],
  ],
  [[0, 0]],
  [
    [0, 0],
    [0, 1],
    [0, 2],
    [0, 3],
  ],
  [
    [0, 0],
    [1, 0],
    [0, 1],
  ],
  [
    [0, 0],
    [1, 1],
    [2, 2],
  ],
]
export function fresh(last) {
  return {
    board: Array(size * size).fill(0),
    tray: [1, 0, 2],
    star: 24,
    score: 0,
    best: last?.best ?? 0,
    turn: (last?.turn ?? -1) + 1,
    combo: 0,
    over: false,
  }
}
export function squares(board, piece, index) {
  if (!Number.isInteger(index) || index < 0 || index >= board.length || !shapes[piece]) return null
  const points = []
  for (const [x, y] of shapes[piece]) {
    const k = index + x + y * size
    if ((index % size) + x >= size || k >= board.length || board[k]) return null
    points.push(k)
  }
  return points
}
function stillFits(board, piece) {
  return piece !== null && board.some((_, i) => squares(board, piece, i))
}
export function place(game, slot, index, random = gameRandom(game.turn)) {
  if (game.over || !Number.isInteger(slot) || slot < 0 || slot >= 3) return null
  const piece = game.tray[slot]
  const cells = squares(game.board, piece, index)
  if (!cells) return null
  const board = [...game.board],
    tray = [...game.tray]
  cells.forEach((i) => (board[i] = 1 + (piece % 6)))
  tray[slot] = null
  const hits = new Set()
  let lines = 0
  for (let i = 0; i < size; i++) {
    const row = [],
      column = []
    for (let j = 0; j < size; j++) {
      row.push(i * size + j)
      column.push(j * size + i)
    }
    for (const line of [row, column])
      if (line.every((k) => board[k])) {
        lines++
        line.forEach((k) => hits.add(k))
      }
  }
  hits.forEach((k) => (board[k] = 0))
  const combo = lines ? game.combo + 1 : 0
  const picked = cells.includes(game.star)
  const score = game.score + cells.length * 5 + lines * (40 + 10 * combo) + (picked ? 25 : 0)
  const one = (list) => list[Math.floor(random() * list.length)]
  const star = picked ? (one(board.flatMap((v, i) => (v ? [] : [i]))) ?? -1) : game.star
  if (tray.every((v) => v === null)) {
    const pool = shapes.map((_, i) => i)
    for (let i = 0; i < 3; i++) tray[i] = one(pool)
  }
  const over = !tray.some((p) => stillFits(board, p))
  return {
    board,
    tray,
    score,
    best: Math.max(score, game.best),
    star,
    combo,
    over,
    turn: game.turn + 1,
    cleared: [...hits],
    picked,
  }
}
