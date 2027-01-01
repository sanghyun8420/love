// The only location written to a couple is a road label. Numbers in a road
// name (e.g. 세종대로16길) matter, but a house or unit number never belongs here.
export function roadName(raw) {
  if (typeof raw !== 'string') return ''
  const text = raw
    .normalize('NFC')
    .trim()
    .replace(/\s+근처$/, '')
  if (text.length > 30 || !/^([가-힣a-zA-Z0-9.·ㆍ-]+)(로|길|거리|고개|대로)$/.test(text)) return ''
  return text
}
export function placeLabel(raw) {
  const name = roadName(raw)
  return name ? name + ' 근처' : ''
}
