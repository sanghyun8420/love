// Prices are shared by the preview and the authoritative room transaction.
export const clothes = [
  ['새싹', 'accessory', 0],
  ['꽃핀', 'accessory', 0],
  ['베레모', 'accessory', 0],
  ['왕관', 'accessory', 0],
  ['목도리', 'accessory', 0],
  ['없음', 'accessory', 0],
  ['토끼 귀', 'accessory', 60],
  ['곰돌이 귀', 'accessory', 60],
  ['체리 리본', 'accessory', 40],
  ['헤드폰', 'accessory', 80],
  ['아기 오리', 'accessory', 80],
  ['별밤 모자', 'accessory', 60],
  ['세일러복', 'outfit', 60],
  ['딸기 앞치마', 'outfit', 60],
  ['꿀벌 옷', 'outfit', 80],
  ['나비넥타이', 'outfit', 40],
  ['민트 니트', 'outfit', 60],
  ['기본 몸통', 'outfit', 0],
]
export const additions = [
  ['낮잠 침대', 'sofa', 144],
  ['열대어 수조', 'tv', 128],
  ['딸기 케이크상', 'table', 88],
  ['별빛 피아노', 'sofa', 192],
  ['미니 책장', 'plant', 104],
  ['레코드 플레이어', 'console', 112],
  ['버섯 조명', 'lamp', 72],
  ['다과 테이블', 'table', 96],
  ['뻐꾸기시계', 'art', 80],
  ['고양이 타워', 'plant', 120],
  ['빈티지 오디오', 'tv', 136],
  ['꽃밭 러그', 'rug', 72],
]
export const furnishings = [
  ...additions,
  ['살구 소파', 'sofa', 0],
  ['민트 소파', 'sofa', 96],
  ['딸기 소파', 'sofa', 120],
  ['와이드 TV', 'tv', 120],
  ['레트로 TV', 'tv', 96],
  ['게임 콘솔', 'console', 96],
  ['작은 화분', 'plant', 0],
  ['귤나무', 'plant', 72],
  ['꽃 스탠드', 'lamp', 72],
  ['구름 조명', 'lamp', 96],
  ['우정 액자', 'art', 48],
  ['별빛 시계', 'art', 72],
  ['크림 러그', 'rug', 0],
  ['하트 러그', 'rug', 72],
  ['바다 러그', 'rug', 72],
]
export function homeState() {
  return { owned: [], placed: { sofa: '살구 소파', plant: '작은 화분', rug: '크림 러그' } }
}
export const isOwned = (record, owned) => record[2] === 0 || owned.includes(record[0])

// Wallpaper and flooring can be reused across rooms. Each room keeps its own selection.
export const rooms = { living: '거실', kitchen: '주방', bath: '샤워실' }
export const surfaces = [
  ['민트 줄무늬', 'wall', 0, 'mint'],
  ['벚꽃 정원', 'wall', 36, 'blossom'],
  ['구름 하늘', 'wall', 44, 'sky'],
  ['레몬 체크', 'wall', 32, 'lemon'],
  ['자작나무', 'floor', 0, 'birch'],
  ['모카 마루', 'floor', 40, 'mocha'],
  ['복숭아 타일', 'floor', 32, 'peach'],
  ['바다 타일', 'floor', 36, 'lagoon'],
]
export const accents = [
  ['딸기 식탁', 'kitchenTop', 72, 'berry'],
  ['푸른 식탁', 'kitchenTop', 64, 'bistro'],
  ['디저트 선반', 'kitchenShelf', 56, 'bakery'],
  ['커피 선반', 'kitchenShelf', 60, 'cafe'],
  ['조개 욕조', 'bathTub', 96, 'pearl'],
  ['연꽃 욕조', 'bathTub', 88, 'pond'],
  ['바다 선반', 'bathShelf', 52, 'sea'],
  ['온천 선반', 'bathShelf', 64, 'spa'],
]
export const interior = [...surfaces, ...accents]
export function roomSlot(record, room) {
  const slot = record[1]
  if (!interior.includes(record)) return slot
  if (typeof room !== 'string' || !Object.hasOwn(rooms, room)) return null
  if (surfaces.includes(record)) return room + (slot === 'wall' ? 'Wall' : 'Floor')
  return slot.startsWith(room) ? slot : null
}
