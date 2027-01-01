import { checkCare } from './care.js'
import { pushSettings } from './push.js'
import { api } from './api.js'
import { authenticate, logout, sessionId } from './auth.js'
import { Problem, check, json } from './common.js'
async function handle(request, env, ctx) {
  const url = new URL(request.url)
  const path = url.pathname
  if (!path.startsWith('/api/')) return env.ASSETS.fetch(request)
  const db = env.DB
  if (path === '/api/care-check' && request.method === 'POST') {
    await checkCare(db, url.origin)
    return new Response(null, { status: 204 })
  }
  let input = null
  if (request.method === 'POST') {
    check(
      request.headers.get('origin') === url.origin && request.headers.get('x-mongdol') === '1',
      '앱에서 다시 시도해 주세요.',
      403,
    )
    if (path === '/api/logout') return logout(db, await sessionId(request))
    check(request.headers.get('content-type') === 'application/json')
    const body = await request.text()
    check(body.length <= 4096)
    try {
      input = JSON.parse(body)
    } catch {
      throw new Problem('잘못된 요청이에요.')
    }
    check(input && typeof input === 'object' && !Array.isArray(input))
    if (path === '/api/login' || path === '/api/register')
      return authenticate(
        db,
        path.slice(5),
        input,
        request.headers.get('CF-Connecting-IP') || 'unknown',
      )
  } else check(request.method === 'GET', '잘못된 요청이에요.', 405)
  if (path === '/api/push') return pushSettings(db, await sessionId(request), input)
  check(path === '/api/couple', '페이지를 찾을 수 없어요.', 404)
  return api(request, db, await sessionId(request), input, ctx)
}
export default {
  async fetch(request, env, ctx) {
    try {
      return await handle(request, env, ctx)
    } catch (error) {
      if (error instanceof Problem) return json({ error: error.message }, error.status)
      return json({ error: '저장소와 연결하지 못했어요. 잠시 후 다시 시도해 주세요.' }, 503)
    }
  },
}
