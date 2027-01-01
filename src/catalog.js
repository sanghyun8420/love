// Prices are shared by the preview and the authoritative room transaction.
export const clothes = [
  ['새싹', 'accessory', 0],
  ['꽃핀', 'accessory', 0],
  ['베레모', 'accessory', 0],
  ['왕관', 'accessory', 0],
  ['목도리', 'accessory', 0],
  ['없음', 'accessory', 0],
  ['토끼 귀', 'accessory', 67],
  ['곰돌이 귀', 'accessory', 67],
  ['체리 리본', 'accessory', 45],
  ['헤드폰', 'accessory', 90],
  ['아기 오리', 'accessory', 90],
  ['별밤 모자', 'accessory', 67],
  ['세일러복', 'outfit', 67],
  ['딸기 앞치마', 'outfit', 67],
  ['꿀벌 옷', 'outfit', 90],
  ['나비넥타이', 'outfit', 45],
  ['민트 니트', 'outfit', 67],
  ['기본 몸통', 'outfit', 0],
  ['우주 안테나', 'accessory', 110, null, 'space'],
  ['토성 모자', 'accessory', 95, null, 'space'],
  ['우주복', 'outfit', 135, null, 'space'],
  ['은하 망토', 'outfit', 105, null, 'space'],
  ['비행 고글', 'accessory', 99, null, 'sky'],
  ['구름 왕관', 'accessory', 90, null, 'sky'],
  ['하늘 멜빵', 'outfit', 105, null, 'sky'],
  ['무지개 니트', 'outfit', 92, null, 'sky'],
]
export const additions = [
  ['낮잠 침대', 'sofa', 161],
  ['열대어 수조', 'tv', 143],
  ['딸기 케이크상', 'table', 99],
  ['별빛 피아노', 'sofa', 215],
  ['미니 책장', 'plant', 116],
  ['레코드 플레이어', 'console', 125],
  ['버섯 조명', 'lamp', 81],
  ['다과 테이블', 'table', 108],
  ['뻐꾸기시계', 'art', 90],
  ['고양이 타워', 'plant', 134],
  ['빈티지 오디오', 'tv', 152],
  ['꽃밭 러그', 'rug', 81],
]
export const themedFurniture = [
  ['은하수 소파', 'sofa', 580, null, 'space'],
  ['행성 TV', 'tv', 600, null, 'space'],
  ['우주 게임기', 'console', 550, null, 'space'],
  ['달빛 로켓', 'plant', 175, null, 'space'],
  ['토성 램프', 'lamp', 146, null, 'space'],
  ['별자리 액자', 'art', 98, null, 'space'],
  ['달빛 러그', 'rug', 120, null, 'space'],
  ['행성 테이블', 'table', 160, null, 'space'],
  ['구름 소파', 'sofa', 470, null, 'sky'],
  ['무지개 TV', 'tv', 520, null, 'sky'],
  ['하늘 게임기', 'console', 380, null, 'sky'],
  ['열기구', 'plant', 155, null, 'sky'],
  ['햇살 조명', 'lamp', 125, null, 'sky'],
  ['종이비행기 액자', 'art', 95, null, 'sky'],
  ['무지개 러그', 'rug', 124, null, 'sky'],
  ['구름 테이블', 'table', 150, null, 'sky'],
]
export const furnishings = [
  ...themedFurniture,
  ...additions,
  ['살구 소파', 'sofa', 0],
  ['민트 소파', 'sofa', 320],
  ['딸기 소파', 'sofa', 380],
  ['와이드 TV', 'tv', 480],
  ['레트로 TV', 'tv', 350],
  ['게임 콘솔', 'console', 450],
  ['작은 화분', 'plant', 0],
  ['귤나무', 'plant', 81],
  ['꽃 스탠드', 'lamp', 81],
  ['구름 조명', 'lamp', 108],
  ['우정 액자', 'art', 54],
  ['별빛 시계', 'art', 81],
  ['크림 러그', 'rug', 0],
  ['하트 러그', 'rug', 81],
  ['바다 러그', 'rug', 81],
]
export function homeState() {
  return { owned: [], placed: { sofa: '살구 소파', plant: '작은 화분', rug: '크림 러그' } }
}
export const isOwned = (record, owned) => record[2] === 0 || owned.includes(record[0])

// Wallpaper and flooring can be reused across rooms. Each room keeps its own selection.
export const rooms = { living: '거실', kitchen: '주방', bath: '샤워실' }
export const surfaces = [
  ['은하수 밤', 'wall', 85, 'cosmos', 'space'],
  ['보랏빛 오로라', 'wall', 74, 'aurora', 'space'],
  ['노을 하늘', 'wall', 70, 'sunset', 'sky'],
  ['무지개 뜨는 날', 'wall', 64, 'rainbow', 'sky'],
  ['민트 줄무늬', 'wall', 0, 'mint'],
  ['벚꽃 정원', 'wall', 40, 'blossom'],
  ['구름 하늘', 'wall', 49, 'sky', 'sky'],
  ['레몬 체크', 'wall', 36, 'lemon'],
  ['별빛 타일', 'floor', 84, 'stars', 'space'],
  ['달의 돌길', 'floor', 68, 'moon', 'space'],
  ['구름 타일', 'floor', 65, 'clouds', 'sky'],
  ['파스텔 마루', 'floor', 62, 'pastel', 'sky'],
  ['자작나무', 'floor', 0, 'birch'],
  ['모카 마루', 'floor', 45, 'mocha'],
  ['복숭아 타일', 'floor', 36, 'peach'],
  ['바다 타일', 'floor', 40, 'lagoon'],
]
export const accents = [
  ['우주선 욕조', 'bathTub', 600, 'orbit', 'space'],
  ['구름 욕조', 'bathTub', 510, 'foam', 'sky'],
  ['은하 식탁', 'kitchenTop', 130, 'galaxy', 'space'],
  ['무지개 식탁', 'kitchenTop', 117, 'sunny', 'sky'],
  ['우주 간식 선반', 'kitchenShelf', 88, 'spacecake', 'space'],
  ['하늘 찻잔 선반', 'kitchenShelf', 89, 'tea', 'sky'],
  ['별비누 선반', 'bathShelf', 90, 'starsoap', 'space'],
  ['구름 거품 선반', 'bathShelf', 82, 'bubbles', 'sky'],
  ['딸기 식탁', 'kitchenTop', 81, 'berry'],
  ['푸른 식탁', 'kitchenTop', 72, 'bistro'],
  ['디저트 선반', 'kitchenShelf', 63, 'bakery'],
  ['커피 선반', 'kitchenShelf', 67, 'cafe'],
  ['조개 욕조', 'bathTub', 420, 'pearl'],
  ['연꽃 욕조', 'bathTub', 360, 'pond'],
  ['바다 선반', 'bathShelf', 58, 'sea'],
  ['온천 선반', 'bathShelf', 72, 'spa'],
]
export const interior = [...surfaces, ...accents]
export function roomSlot(record, room) {
  const slot = record[1]
  if (!interior.includes(record)) return slot
  if (typeof room !== 'string' || !Object.hasOwn(rooms, room)) return null
  if (surfaces.includes(record)) return room + (slot === 'wall' ? 'Wall' : 'Floor')
  return slot.startsWith(room) ? slot : null
}
