import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

/**
 * Field encryption at rest (AES-256-GCM) for the national ID number.
 * Key: FIELD_ENCRYPTION_KEY = 32 random bytes, base64 (`openssl rand -base64 32`), kept only in the
 * hosting provider's variables. Without a valid key the national ID is neither collected nor stored.
 * Losing the key makes stored numbers unreadable: keep a copy in the association's password manager.
 */
const PREFIX = 'enc:v1:'

function key() {
  const raw = process.env.FIELD_ENCRYPTION_KEY?.trim()
  if (!raw) return null
  const buf = Buffer.from(raw, 'base64')
  return buf.length === 32 ? buf : null
}

export const encryptionAvailable = () => key() !== null
export const isEncrypted = (v: unknown) => typeof v === 'string' && v.startsWith(PREFIX)

export function encrypt(plain: string) {
  const k = key()
  if (!k) throw new Error('FIELD_ENCRYPTION_KEY is missing or invalid')
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', k, iv)
  const data = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()])
  return `${PREFIX}${iv.toString('base64')}:${cipher.getAuthTag().toString('base64')}:${data.toString('base64')}`
}

export function decrypt(value: string) {
  const k = key()
  if (!k || !isEncrypted(value)) return null
  const [iv, tag, data] = value.slice(PREFIX.length).split(':')
  try {
    const decipher = createDecipheriv('aes-256-gcm', k, Buffer.from(iv!, 'base64'))
    decipher.setAuthTag(Buffer.from(tag!, 'base64'))
    return Buffer.concat([decipher.update(Buffer.from(data!, 'base64')), decipher.final()]).toString('utf8')
  } catch {
    return null
  }
}

export const mask = (v: string) => (v.length <= 3 ? '•••' : `${'•'.repeat(Math.max(3, v.length - 3))}${v.slice(-3)}`)

/** Signed short tokens (attendance QR): HMAC with a key derived from PAYLOAD_SECRET. */
const hmacKey = () => createHmac('sha256', process.env.PAYLOAD_SECRET || '').update('ajf-attendance-v1').digest()
export const sign = (data: string) => createHmac('sha256', hmacKey()).update(data).digest('base64url').slice(0, 16)
export function verifySigned(data: string, signature: string) {
  const expected = Buffer.from(sign(data))
  const got = Buffer.from(signature)
  return expected.length === got.length && timingSafeEqual(expected, got)
}

/** Unambiguous random codes (no 0/O/1/I) for references and certificates. */
export function randomCode(length: number) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = randomBytes(length)
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('')
}
