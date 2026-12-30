import { execFileSync } from 'node:child_process'
import { personalKeys } from './keys.mjs'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('..', import.meta.url)))
const gh = (...args) => execFileSync('gh', args, { encoding: 'utf8' }).trim()
const repo = gh('repo', 'view', '--json', 'nameWithOwner', '--jq', '.nameWithOwner')
if (
  gh('repo', 'view', repo, '--json', 'viewerPermission', '--jq', '.viewerPermission') !== 'ADMIN'
) {
  throw Error('저장소 관리자가 GitHub CLI로 로그인해 주세요.')
}
if (execFileSync('git', ['ls-files', '.private', '.dev.vars', '.env'], { encoding: 'utf8' }).trim())
  throw Error('비밀 파일이 추적되고 있어 중지했어요.')
const savedKeys = gh('secret', 'list', '--repo', repo, '--json', 'name', '--jq', '.[].name').split(
  '\n',
)
if (!savedKeys.includes('MONGDOL_KEYS')) {
  execFileSync('gh', ['secret', 'set', 'MONGDOL_KEYS', '--repo', repo], { input: personalKeys() })
}
for (const key of ['CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_API_TOKEN']) {
  if (!savedKeys.includes(key)) {
    console.log(key + ' 값을 이 컴퓨터에서 입력해 주세요.')
    execFileSync('gh', ['secret', 'set', key, '--repo', repo], { stdio: 'inherit' })
  }
}
console.log('GitHub Actions에서 수동 실행할 수 있어요.', 'https://github.com/' + repo + '/actions')
