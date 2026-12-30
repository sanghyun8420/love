import { makeUser } from '../src/model.js'
import { check, label, day, json, Problem } from './common.js'

const cookieName = '__Host-mongdol-session'
const lifespan = 60 * 60 * 24 * 30
const encode = (text) => new TextEncoder().encode(text)
const random = (n) => crypto.getRandomValues(new Uint8Array(n))
const base64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)))
const bytes = (str) => Uint8Array.from(atob(str), (c) => c.charCodeAt(0))
const digest = async (text) => base64(await crypto.subtle.digest('SHA-256', encode(text)))
const cookie = (value, age) =>
  cookieName + '=' + value + '; Path=/; Max-Age=' + age + '; Secure; HttpOnly; SameSite=Strict'
const invite = () =>
  Array.from(random(6), (b) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('')

// Web Crypto on Workers caps PBKDF2 at 100,000 iterations. Verify the
// derived key via HMAC so password comparison stays in the native API.
async function passwordKey(password, salt) {
  const material = await crypto.subtle.importKey('raw', encode(password), 'PBKDF2', false, [
    'deriveKey',
  ])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', iterations: 100000, salt: bytes(salt) },
    material,
    { name: 'HMAC', hash: 'SHA-256', length: 256 },
    false,
    ['sign', 'verify'],
  )
}
const checkText = encode('mongdol/password/v1')

export async function limit(db, action, subject, max) {
  const now = Date.now()
  const key = await digest(action + ':' + subject)
  const attempt = await db
    .prepare(
      `INSERT INTO love_limits(bucket,attempts,expires) VALUES (?,1,?)
 ON CONFLICT(bucket) DO UPDATE SET
 attempts=CASE WHEN expires<=? THEN 1 ELSE attempts+1 END,
 expires=CASE WHEN expires<=? THEN excluded.expires ELSE expires END
 RETURNING attempts`,
    )
    .bind(key, now + 600000, now, now)
    .first()
  check(attempt.attempts <= max, '시도가 너무 많아요. 10분 뒤 다시 시도해 주세요.', 429)
}
function profile(input, code) {
  const person = makeUser(label(input.name, 8), code)
  person.start = day(input.start)
  person.birth = input.birth ? day(input.birth) : ''
  person.home = label(input.home ?? '', 80, true)
  person.school = label(input.school ?? '', 80, true)
  person.gender = input.gender ?? ''
  check(['', '여성', '남성', '기타'].includes(person.gender))
  return person
}

export async function authenticate(db, action, input, ip) {
  await limit(db, action, ip, action === 'register' ? 12 : 40)
  const username = label(input.username, 24).toLowerCase()
  check(/^[a-z0-9_]{4,24}$/.test(username), '아이디는 영문, 숫자, 밑줄로 4~24자까지 입력해 주세요.')
  check(
    typeof input.password === 'string' &&
      input.password.length >= 8 &&
      input.password.length <= 128 &&
      input.password.trim().length > 0,
    '비밀번호는 8~128자로 입력해 주세요.',
  )
  const account = await db
    .prepare('SELECT code,salt,verifier FROM love_accounts WHERE username=?')
    .bind(username)
    .first()
  const token = base64(random(32)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
  const hash = await digest(token)
  const session = (code) =>
    db
      .prepare('INSERT INTO love_sessions (digest, account, expires) VALUES (?,?,?)')
      .bind(hash, code, Date.now() + lifespan * 1000)
  const cleanup = [
    db.prepare('DELETE FROM love_sessions WHERE expires<=?').bind(Date.now()),
    db.prepare('DELETE FROM love_limits WHERE expires<=?').bind(Date.now()),
  ]
  let code
  if (action === 'register') {
    check(!account, '이미 사용 중인 아이디예요. 다른 아이디를 선택해 주세요.', 409)
    const salt = base64(random(16))
    const key = await passwordKey(input.password, salt)
    const verifier = base64(await crypto.subtle.sign('HMAC', key, checkText))
    for (let n = 0; n < 5; n++) {
      code = invite()
      const person = profile(input, code)
      try {
        await db.batch([
          db
            .prepare('INSERT INTO love_accounts(username,code,salt,verifier) VALUES(?,?,?,?)')
            .bind(username, code, salt, verifier),
          db
            .prepare('INSERT INTO love_rooms(owner,version,data) VALUES(?,1,?)')
            .bind(code, JSON.stringify({ users: { [code]: person } })),
          session(code),
          ...cleanup,
        ])
        break
      } catch (err) {
        if (String(err).includes('love_accounts.username'))
          throw new Problem('이미 사용 중인 아이디예요.', 409)
        if (n === 4 || !String(err).includes('love_accounts.code')) throw err
      }
    }
  } else {
    await limit(db, 'password', username, 15)
    const key = await passwordKey(input.password, account?.salt || base64(random(16)))
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      account ? bytes(account.verifier) : random(32),
      checkText,
    )
    check(valid && account, '아이디 또는 비밀번호가 맞지 않아요.', 401)
    code = account.code
    await db.batch([
      session(code),
      ...cleanup,
      db
        .prepare('DELETE FROM love_limits WHERE bucket=?')
        .bind(await digest('password:' + username)),
    ])
  }
  return json({ code }, 200, { 'Set-Cookie': cookie(token, lifespan) })
}
export async function sessionId(request) {
  const part = (request.headers.get('cookie') || '')
    .split(';')
    .map((s) => s.trim())
    .find((s) => s.startsWith(cookieName + '='))
  const token = part?.slice(cookieName.length + 1)
  return token && /^[a-zA-Z0-9_-]{43}$/.test(token) ? digest(token) : null
}
export async function logout(db, id) {
  if (id) await db.prepare('DELETE FROM love_sessions WHERE digest=?').bind(id).run()
  return json({ ok: true }, 200, { 'Set-Cookie': cookie('', 0) })
}
