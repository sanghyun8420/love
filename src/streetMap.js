import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { roadName } from './road.js'

const source = 'https://tiles.openfreemap.org/planet'
const zoom = 14
const count = 2 ** zoom

export function tileAt(latitude, longitude) {
  const lat = (latitude * Math.PI) / 180
  const x = (longitude / 360 + 0.5) * count
  const y = ((1 - Math.asinh(Math.tan(lat)) / Math.PI) / 2) * count
  return {
    column: Math.floor(x),
    row: Math.floor(y),
    u: x % 1,
    v: y % 1,
    metres: (40075017 * Math.cos(lat)) / count,
  }
}
function distance(point, a, b) {
  const dx = b.x - a.x,
    dy = b.y - a.y
  const t = Math.min(
    1,
    Math.max(0, ((point.x - a.x) * dx + (point.y - a.y) * dy) / (dx * dx + dy * dy || 1)),
  )
  return Math.hypot(a.x + t * dx - point.x, a.y + t * dy - point.y)
}

export function nearbyRoads(layer, tile) {
  if (!layer) return []
  const point = { x: tile.u * layer.extent, y: tile.v * layer.extent }
  const nearest = new Map()
  for (let i = 0; i < layer.length; i++) {
    const f = layer.feature(i),
      p = f.properties
    const name = roadName(p['name:ko'] || p.name)
    if (!name || f.type !== 2 || /rail|transit|construction/.test(p.class)) continue
    for (const line of f.loadGeometry()) {
      for (let j = 1; j < line.length; j++) {
        const metres = (distance(point, line[j - 1], line[j]) * tile.metres) / layer.extent
        if (metres < 150 && metres < (nearest.get(name) ?? Infinity)) nearest.set(name, metres)
      }
    }
  }
  return [...nearest]
    .sort((a, b) => a[1] - b[1])
    .slice(0, 3)
    .map(([name]) => name)
}

export async function lookupRoads({ latitude, longitude }, signal) {
  const tile = tileAt(latitude, longitude)
  // Only the ~2 km map tile is requested. Fractional offsets are kept on-device.
  const options = { credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error', signal }
  const info = await fetch(source, options)
  if (!info.ok) throw Error('No tile provider')
  const template = (await info.json()).tiles[0]
  if (!template.startsWith(source + '/') || !template.endsWith('/{z}/{x}/{y}.pbf'))
    throw Error('Unknown tile source')
  const url = template.replace('{z}', zoom).replace('{x}', tile.column).replace('{y}', tile.row)
  const res = await fetch(url, options)
  if (!res.ok) throw Error('No tile')
  const data = new VectorTile(new Pbf(new Uint8Array(await res.arrayBuffer())))
  return nearbyRoads(data.layers.transportation_name, tile)
}
