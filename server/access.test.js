import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash, randomBytes } from 'node:crypto'
import worker from './worker.js'

test('서로 다른 개인 키만 로그인 가능, 인증 헤더 위조 및 외부 사이트 요청 차단', async () => {
  const keys = [0, 1].map(() => randomBytes(24).toString('base64url'))
  const env = {
    MONGDOL_KEYS: keys.map((k) => createHash('sha256').update(k).digest('hex')).join(','),
    DB: { prepare: () => ({ first: async () => null }) },
  }
  const url = 'https://example.org'
  const send = (path, body, headers = {}) =>
    worker.fetch(
      new Request(url + path, {
        method: body === undefined ? 'GET' : 'POST',
        body,
        headers: { origin: url, 'x-mongdol': '1', ...headers },
      }),
      env,
    )
  assert.equal(
    (await send('/api/couple', undefined, { 'oai-authenticated-user-id': 'member-0' })).status,
    401,
  )
  assert.equal((await send('/api/login', keys[0], { origin: 'https://example.net' })).status, 403)
  assert.equal((await send('/api/login', randomBytes(24).toString('base64url'))).status, 401)
  for (const key of keys) {
    const result = await send('/api/login', key)
    assert.equal(result.status, 200)
    const set = result.headers.get('set-cookie')
    assert.match(set, /Secure; HttpOnly; SameSite=Strict/)
    const cookie = set.split(';')[0]
    const response = await send('/api/couple', undefined, { cookie })
    assert.equal(response.status, 200)
    assert.equal((await response.json()).join, 'first')
    const end = await send('/api/logout', '', { cookie })
    assert.match(end.headers.get('set-cookie'), /Max-Age=0/)
  }
})
