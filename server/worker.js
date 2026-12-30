import { api } from './api.js'

const cookie = '__Host-mongdol'
const json = (body, status = 200, headers = {}) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } })
const encoder = new TextEncoder()
async function identify(key, env) {
  if (!/^[A-Za-z0-9_-]{32}$/.test(key)) return null
  const keys = env.MONGDOL_KEYS?.split(',') || []
  if (keys.length !== 2 || keys[0] === keys[1]) return null
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(key)))
  const hex = Array.from(digest, (b) => b.toString(16).padStart(2, '0')).join('')
  const index = keys.indexOf(hex)
  return index === -1 ? null : 'member-' + index
}
const setSession = (key, age) => ({
  'Set-Cookie':
    cookie + '=' + key + '; Path=/; Max-Age=' + age + '; Secure; HttpOnly; SameSite=Strict',
})
export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request)
    if (
      request.method === 'POST' &&
      (request.headers.get('origin') !== url.origin || request.headers.get('x-mongdol') !== '1')
    )
      return json({ error: '앱에서 다시 시도해 주세요.' }, 403)
    if (url.pathname === '/api/logout' && request.method === 'POST')
      return json({ ok: true }, 200, setSession('', 0))
    if (url.pathname === '/api/login' && request.method === 'POST') {
      if (Number(request.headers.get('content-length')) > 256)
        return json({ error: '개인 키를 확인해 주세요.' }, 400)
      const key = (await request.text()).trim()
      if (!(await identify(key, env))) return json({ error: '개인 키를 확인해 주세요.' }, 401)
      return json({ ok: true }, 200, setSession(key, 60 * 60 * 24 * 90))
    }
    if (url.pathname !== '/api/couple') return json({ error: '요청을 확인해 주세요.' }, 404)
    const value = (request.headers.get('cookie') || '')
      .split(';')
      .map((s) => s.trim())
      .find((s) => s.startsWith(cookie + '='))
    const id = await identify(value?.slice(cookie.length + 1) || '', env)
    if (!id) return json({ error: '로그인해 주세요.' }, 401)
    return api(request, env, id)
  },
}
