/**
 * Moroccan phone helpers.
 * Accepts 06XXXXXXXX, 07XXXXXXXX, 05XXXXXXXX, +2126XXXXXXXX, 002126XXXXXXXX, 2126XXXXXXXX.
 */
const MA_LOCAL = /^0([5-7]\d{8})$/
const MA_INTL = /^(?:\+|00)?212([5-7]\d{8})$/

export function normalizeMoroccanPhone(raw: string): string | null {
  const compact = raw.replace(/[\s.\-()]/g, '')
  const local = MA_LOCAL.exec(compact)
  if (local) return `+212${local[1]}`
  const intl = MA_INTL.exec(compact)
  if (intl) return `+212${intl[1]}`
  return null
}

export function isValidMoroccanPhone(raw: string): boolean {
  return normalizeMoroccanPhone(raw) !== null
}

/** "+212620022213" → "06 20 02 22 13" */
export function formatMoroccanPhone(e164: string): string {
  const m = /^\+212(\d{9})$/.exec(e164)
  if (!m) return e164
  const local = `0${m[1]}`
  return local.replace(/(\d{2})(?=\d)/g, '$1 ')
}

/** wa.me expects digits only (country code included, no "+"). */
export function toWhatsAppDigits(e164: string): string {
  return e164.replace(/\D/g, '')
}

export function telHref(e164: string): string {
  return `tel:${e164}`
}
