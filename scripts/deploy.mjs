import { execFileSync } from 'node:child_process'
import { writeFileSync, readFileSync, rmSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const {
  CLOUDFLARE_ACCOUNT_ID: account,
  CLOUDFLARE_API_TOKEN: token,
  MONGDOL_KEYS: keys,
  GITHUB_REPOSITORY_ID: repo,
} = process.env
if (
  !/^[a-f0-9]{32}$/i.test(account || '') ||
  !token ||
  !/^\d+$/.test(repo || '') ||
  !/^([a-f0-9]{64}),([a-f0-9]{64})$/.test(keys || '')
)
  throw Error(
    'GitHub Actions에 저장된 Cloudflare 계정 ID, API 토큰과 MONGDOL_KEYS 설정을 확인해 주세요.',
  )
const config = JSON.parse(readFileSync('wrangler.json'))
const path = 'wrangler.production.json'
const name = 'mongdol-' + repo
async function database(create = false) {
  const url = 'https://api.cloudflare.com/client/v4/accounts/' + account + '/d1/database'
  const res = await fetch(create ? url : url + '?name=' + name, {
    method: create ? 'POST' : 'GET',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: create ? JSON.stringify({ name }) : undefined,
  })
  if (!res.ok)
    throw Error(
      'D1 ' +
        (create ? '생성' : '조회') +
        ' 실패 (' +
        res.status +
        '). Cloudflare API 토큰 권한을 확인하세요.',
    )
  const result = await res.json()
  if (!result.success) throw Error('D1 설정 실패')
  return create ? result.result : result.result.find((row) => row.name === name)
}
const db = (await database()) || (await database(true))
if (!db?.uuid || db.name !== name) throw Error('D1 데이터베이스를 확인하지 못했어요.')
config.name = name
Object.assign(config.d1_databases[0], { database_name: name, database_id: db.uuid })
const dir = mkdtempSync(join(tmpdir(), 'mongdol-'))
const secrets = join(dir, 'secrets.json')
function wrangler(...args) {
  execFileSync(
    process.execPath,
    ['node_modules/wrangler/bin/wrangler.js', ...args, '--config', path],
    { stdio: 'inherit' },
  )
}
try {
  writeFileSync(path, JSON.stringify(config))
  writeFileSync(secrets, JSON.stringify({ MONGDOL_KEYS: keys }), { mode: 0o600 })
  wrangler('d1', 'migrations', 'apply', 'DB', '--remote')
  wrangler('deploy', '--secrets-file', secrets)
} finally {
  rmSync(dir, { force: true, recursive: true })
  rmSync(path, { force: true })
}
