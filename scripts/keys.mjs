import { randomBytes, createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

export function personalKeys(local = false) {
  const dir = local ? '.private/local' : '.private/production'
  mkdirSync(dir, { mode: 0o700, recursive: true })
  const paths = ['me', 'partner'].map((name) => dir + '/' + name + '.txt')
  if (paths.some(existsSync) && !paths.every(existsSync))
    throw Error('개인 키 파일이 한 개만 남아 있어요. 백업에서 복구해 주세요.')
  const hashes = paths.map((path) => {
    if (!existsSync(path))
      writeFileSync(path, randomBytes(24).toString('base64url') + '\n', { mode: 0o600, flag: 'wx' })
    const value = readFileSync(path, 'utf8').trim()
    if (!/^[A-Za-z0-9_-]{32}$/.test(value)) throw Error('개인 키 파일을 확인해 주세요.')
    return createHash('sha256').update(value).digest('hex')
  })
  if (hashes[0] === hashes[1]) throw Error('서로 다른 개인 키가 필요해요.')
  console.log('내 키와 짝꿍 키가 저장된 위치', paths.join(', '))
  return hashes.join(',')
}
if (process.argv.includes('--local')) {
  writeFileSync('.dev.vars', 'MONGDOL_KEYS=' + personalKeys(true) + '\n', {
    mode: 0o600,
    flag: 'wx',
  })
}
