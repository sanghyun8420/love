// Prices are shared by the preview and the authoritative room transaction.
export const clothes = [
  ['새싹', 'accessory', 0],
  ['꽃핀', 'accessory', 0],
  ['베레모', 'accessory', 0],
  ['왕관', 'accessory', 0],
  ['목도리', 'accessory', 0],
  ['없음', 'accessory', 0],
  ['토끼 귀', 'accessory', 3],
  ['곰돌이 귀', 'accessory', 3],
  ['체리 리본', 'accessory', 2],
  ['헤드폰', 'accessory', 4],
  ['아기 오리', 'accessory', 4],
  ['별밤 모자', 'accessory', 3],
  ['세일러복', 'outfit', 3],
  ['딸기 앞치마', 'outfit', 3],
  ['꿀벌 옷', 'outfit', 4],
  ['나비넥타이', 'outfit', 2],
  ['민트 니트', 'outfit', 3],
  ['기본 몸통', 'outfit', 0],
]
export const furnishings = [
  ['살구 소파', 'sofa', 0],
  ['민트 소파', 'sofa', 4],
  ['딸기 소파', 'sofa', 5],
  ['와이드 TV', 'tv', 5],
  ['레트로 TV', 'tv', 4],
  ['게임 콘솔', 'console', 4],
  ['작은 화분', 'plant', 0],
  ['귤나무', 'plant', 3],
  ['꽃 스탠드', 'lamp', 3],
  ['구름 조명', 'lamp', 4],
  ['우정 액자', 'art', 2],
  ['별빛 시계', 'art', 3],
  ['크림 러그', 'rug', 0],
  ['하트 러그', 'rug', 3],
  ['바다 러그', 'rug', 3],
]
export function homeState() {
  return { owned: [], placed: { sofa: '살구 소파', plant: '작은 화분', rug: '크림 러그' } }
}
export const isOwned = (record, owned) => record[2] === 0 || owned.includes(record[0])
export const rounds = 5
export const holdMs = 650
export const balanceRadius = 12
// The target moves within one lane. Successive lanes never overlap.
export function targetAt(round, elapsed) {
  return [26, 74, 32, 70, 24][round] + 5 * Math.sin(elapsed / 600)
}
