import { needs, needsCare, today } from '../src/model.js'
import { pushCare } from './push.js'

export function initializePets(users) {
  for (const pet of Object.values(users)) {
    pet.fedAt ??= Date.now()
    pet.washedAt ??= Date.now()
  }
}
export function careMessage(target) {
  const { hunger, dirt } = needs(target)
  return (
    target.pet +
    (hunger >= 66 && dirt >= 66
      ? '에게 밥과 샤워가 필요해요.'
      : hunger >= 66
        ? '에게 밥을 주세요.'
        : '에게 샤워가 필요해요.')
  )
}
export function remind(data) {
  const hour = new Date(Date.now() + 9 * 3600000).getUTCHours()
  if (hour < 8 || hour >= 22) return []
  const due = []
  for (const me of Object.values(data.users)) {
    const target = data.users[me.partner]
    if (!target || me.reminded === today() || !needsCare(needs(target))) continue
    const msg = careMessage(target)
    me.reminded = today()
    me.notices = [msg, ...me.notices.filter((n) => n !== msg)].slice(0, 12)
    me.unread = true
    due.push(me.code)
  }
  return due
}
export async function deliver(db, codes, origin) {
  await Promise.allSettled(codes.map((code) => pushCare(db, code, origin)))
}

// A clock tick has no caller-supplied recipients or message. Only subscribed
// rooms are scanned and a conditional write claims the day's reminder.
export async function checkCare(db, origin) {
  const now = Date.now()
  const claim = await db
    .prepare(
      `INSERT INTO love_limits(bucket,attempts,expires) VALUES('care-clock',1,?)
 ON CONFLICT(bucket) DO UPDATE SET expires=excluded.expires WHERE expires<=?`,
    )
    .bind(now + 1200000, now)
    .run()
  if (!claim.meta.changes) return
  const { results } = await db
    .prepare(
      `SELECT DISTINCT r.owner,r.version,r.data FROM love_rooms r
 JOIN love_sessions s ON s.account IN(r.owner,r.partner) JOIN love_devices d ON d.session=s.digest
 WHERE r.partner IS NOT NULL AND d.care IS NOT NULL AND s.expires>?
 ORDER BY r.owner LIMIT 100`,
    )
    .bind(now)
    .all()
  for (const row of results) {
    const data = JSON.parse(row.data)
    const due = remind(data)
    if (!due.length) continue
    const saved = await db
      .prepare('UPDATE love_rooms SET data=?,version=version+1 WHERE owner=? AND version=?')
      .bind(JSON.stringify(data), row.owner, row.version)
      .run()
    if (saved.meta.changes) await deliver(db, due, origin)
  }
}
