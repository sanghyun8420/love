import { today } from '../src/model.js'
export class Problem extends Error {
  constructor(message, status = 400) {
    super(message)
    this.status = status
  }
}
export const check = (condition, message = '입력 내용을 확인해 주세요.', status) => {
  if (!condition) throw new Problem(message, status)
}
export function label(str, max, optional = false) {
  check(typeof str === 'string' && str.trim().length <= max && (optional || str.trim()))
  return str.trim()
}
export function day(str) {
  check(
    typeof str === 'string' &&
      /^\d{4}-\d\d-\d\d$/.test(str) &&
      str >= '1900-01-01' &&
      str <= today() &&
      Number.isFinite(Date.parse(str)) &&
      new Date(str).toISOString().startsWith(str),
    '날짜를 확인해 주세요.',
  )
  return str
}
export const json = (value, status = 200, headers = {}) =>
  Response.json(value, { status, headers: { 'Cache-Control': 'private, no-store', ...headers } })
