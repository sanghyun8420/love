// Keep the next tray and fruit identical during local play and server replay.
// The turn number continues across restarts and both players get the same sequence.
export function gameRandom(turn) {
  let index = 0
  return () => {
    let x = Math.imul((turn + 1) * 8 + index++, 0x9e3779b1)
    x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
    x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296
  }
}
