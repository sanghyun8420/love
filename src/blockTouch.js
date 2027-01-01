import { size, shapes } from './puzzle.js'

// Use the actual occupied square under the pointer. The extra space in the
// tray button is a generous hit target for the middle of the piece.
export function grip(piece, rect, x, y) {
  const cells = shapes[piece]
  const w = 1 + Math.max(...cells.map((c) => c[0])),
    h = 1 + Math.max(...cells.map((c) => c[1]))
  const inside = x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom
  const px = (inside ? (x - rect.left) / rect.width : 0.5) * w - 0.5
  const py = (inside ? (y - rect.top) / rect.height : 0.5) * h - 0.5
  let closest = Infinity,
    anchor
  for (const [dx, dy] of cells) {
    const dist = (px - dx) ** 2 + (py - dy) ** 2
    if (dist < closest - 0.0001) {
      closest = dist
      anchor = { dx, dy, w, h }
    }
  }
  return anchor
}

// Use the same snap calculation for both preview and release. Keep the last
// square through small amounts of finger jitter at the boundary.
export function snap({ left, top, pitch, cell }, anchor, x, y, last) {
  const axis = (value, offset, span, prev) => {
    const p = (value - cell / 2) / pitch
    if (p < -0.7 || p > size - 0.3) return null
    const raw = p - offset
    if (prev != null && Math.abs(raw - prev) < 0.59) return prev
    return Math.max(0, Math.min(size - span, Math.round(raw)))
  }
  const col = axis(x - left, anchor.dx, anchor.w, last == null ? null : last % size)
  const row = axis(y - top, anchor.dy, anchor.h, last == null ? null : Math.floor(last / size))
  return col === null || row === null ? null : row * size + col
}
