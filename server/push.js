import { vapidHeaders, buildPushPayload } from '@block65/webcrypto-web-push'
import { check, json } from './common.js'
import { limit } from './auth.js'

async function keys(db) {
  const query = () =>
    db
      .prepare(
        'SELECT public_key AS publicKey, private_key AS privateKey FROM love_push_key WHERE id=?',
      )
      .bind(1)
      .first()
  const existing = await query()
  if (existing) return existing
  const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, [
    'sign',
    'verify',
  ])
  const raw = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey))
  const { d } = await crypto.subtle.exportKey('jwk', kp.privateKey)
  const publicKey = btoa(String.fromCharCode(...raw))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '')
  await db
    .prepare('INSERT OR IGNORE INTO love_push_key(id,public_key,private_key) VALUES(1,?,?)')
    .bind(publicKey, d)
    .run()
  return query()
}

function provider(endpoint) {
  if (typeof endpoint !== 'string' || endpoint.length > 2048 || !URL.canParse(endpoint))
    return false
  const u = new URL(endpoint)
  if (u.protocol !== 'https:' || u.port || u.username || u.password || u.hash || u.search)
    return false
  if (u.hostname === 'fcm.googleapis.com')
    return /^\/((fcm\/send)|(wp\/[^/]+))\/[\w:-]+$/.test(u.pathname)
  if (u.hostname === 'web.push.apple.com') return /^\/[\w-]+$/.test(u.pathname)
  if (u.hostname === 'updates.push.services.mozilla.com')
    return /^\/wpush\/v\d+\/[\w=-]+$/.test(u.pathname)
  return false
}

export async function pushSettings(db, session, input) {
  const account =
    session &&
    (await db
      .prepare('SELECT account FROM love_sessions WHERE digest=? AND expires>?')
      .bind(session, Date.now())
      .first())
  check(account, '로그인이 필요해요.', 401)
  if (!input) {
    const { publicKey } = await keys(db)
    const device = await db
      .prepare('SELECT care FROM love_devices WHERE session=?')
      .bind(session)
      .first()
    return json({ publicKey, enabled: !!device, care: !!device?.care })
  }
  await limit(db, 'push', account.account, 20)
  if (input.enabled === false) {
    await db.prepare('DELETE FROM love_devices WHERE session=?').bind(session).run()
  } else {
    check(provider(input.endpoint), '이 브라우저는 소환 알림을 지원하지 않아요.')
    let care = null
    if (input.care) {
      const { p256dh, auth } = input.care
      check(
        typeof p256dh === 'string' &&
          typeof auth === 'string' &&
          /^[\w-]{87}$/.test(p256dh) &&
          /^[\w-]{22}$/.test(auth),
        '기기 알림을 다시 켜 주세요.',
      )
      care = JSON.stringify({ p256dh, auth })
    }
    await db
      .prepare('INSERT OR REPLACE INTO love_devices(session,endpoint,care) VALUES (?,?,?)')
      .bind(session, input.endpoint, care)
      .run()
  }
  return json({ enabled: input.enabled !== false })
}

export const pushCare = (db, code, subject) => pushSummon(db, code, subject, true)
export async function pushSummon(db, code, subject, careOnly = false) {
  const { results } = await db
    .prepare(
      'SELECT d.endpoint,d.session,d.care FROM love_devices d JOIN love_sessions s ON d.session=s.digest WHERE s.account=? AND s.expires>? ORDER BY s.expires DESC LIMIT 5',
    )
    .bind(code, Date.now())
    .all()
  if (!results.length) return
  const vapid = { ...(await keys(db)), subject }
  await Promise.allSettled(
    results.map(async ({ endpoint, session, care }) => {
      if (!provider(endpoint)) return
      if (careOnly && !care) return
      const payload = careOnly
        ? await buildPushPayload(
            { data: 'care', options: { ttl: 1800 } },
            { endpoint, keys: JSON.parse(care) },
            vapid,
          )
        : {
            method: 'POST',
            headers: {
              ...(await vapidHeaders({ endpoint }, vapid)).headers,
              TTL: '300',
              Urgency: 'high',
            },
          }
      const response = await fetch(endpoint, {
        ...payload,
        redirect: 'error',
        signal: AbortSignal.timeout(8000),
      })
      if ([404, 410].includes(response.status))
        await db
          .prepare('DELETE FROM love_devices WHERE session=? AND endpoint=?')
          .bind(session, endpoint)
          .run()
    }),
  )
}
