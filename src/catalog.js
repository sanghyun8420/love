// Prices are shared by the preview and the authoritative room transaction.
export const clothes = [
  ['새싹', 'accessory', 0],
  ['꽃핀', 'accessory', 0],
  ['베레모', 'accessory', 0],
  ['왕관', 'accessory', 0],
  ['목도리', 'accessory', 0],
  ['없음', 'accessory', 0],
  ['토끼 귀', 'accessory', 15],
  ['곰돌이 귀', 'accessory', 15],
  ['체리 리본', 'accessory', 10],
  ['헤드폰', 'accessory', 20],
  ['아기 오리', 'accessory', 20],
  ['별밤 모자', 'accessory', 15],
  ['세일러복', 'outfit', 15],
  ['딸기 앞치마', 'outfit', 15],
  ['꿀벌 옷', 'outfit', 20],
  ['나비넥타이', 'outfit', 10],
  ['민트 니트', 'outfit', 15],
  ['기본 몸통', 'outfit', 0],
]
export const additions = [
  ['낮잠 침대', 'sofa', 36],
  ['열대어 수조', 'tv', 32],
  ['딸기 케이크상', 'table', 22],
  ['별빛 피아노', 'sofa', 48],
  ['미니 책장', 'plant', 26],
  ['레코드 플레이어', 'console', 28],
  ['버섯 조명', 'lamp', 18],
  ['다과 테이블', 'table', 24],
  ['뻐꾸기시계', 'art', 20],
  ['고양이 타워', 'plant', 30],
  ['빈티지 오디오', 'tv', 34],
  ['꽃밭 러그', 'rug', 18],
]
export const furnishings = [
  ...additions,
  ['살구 소파', 'sofa', 0],
  ['민트 소파', 'sofa', 24],
  ['딸기 소파', 'sofa', 30],
  ['와이드 TV', 'tv', 30],
  ['레트로 TV', 'tv', 24],
  ['게임 콘솔', 'console', 24],
  ['작은 화분', 'plant', 0],
  ['귤나무', 'plant', 18],
  ['꽃 스탠드', 'lamp', 18],
  ['구름 조명', 'lamp', 24],
  ['우정 액자', 'art', 12],
  ['별빛 시계', 'art', 18],
  ['크림 러그', 'rug', 0],
  ['하트 러그', 'rug', 18],
  ['바다 러그', 'rug', 18],
]
export function homeState() {
  return { owned: [], placed: { sofa: '살구 소파', plant: '작은 화분', rug: '크림 러그' } }
}
export const isOwned = (record, owned) => record[2] === 0 || owned.includes(record[0])
