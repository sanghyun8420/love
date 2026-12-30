import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
const html = readFileSync('dist/index.html', 'utf8')
assert.ok(html.includes('id="root"'))
assert.match(html, /<meta name="mongdol-release" content="[0-9a-f-]{36}"/)
const paths = Array.from(html.matchAll(/(?:src|href)="(\/[^"]+)"/g), (match) => match[1])
assert.ok(paths.some((path) => path.endsWith('.js')))
for (const path of [
  ...paths,
  '/assets/field.png',
  '/assets/mobile.png',
  '/assets/room.svg',
  '/_headers',
  '/sw.js',
]) {
  assert.ok(statSync('dist' + path).size > 0)
}
console.log('홈 화면과 필요한 앱 파일 확인 완료')
