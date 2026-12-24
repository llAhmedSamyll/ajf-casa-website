/**
 * One password rule for volunteers, used by registration, the change-password endpoint, the
 * collection hook and the forms: 8 to 128 characters. Nothing here logs or returns a password.
 */
export const PASSWORD_MIN = 8
export const PASSWORD_MAX = 128

export const passwordLengthOk = (value: unknown): value is string =>
  typeof value === 'string' && value.length >= PASSWORD_MIN && value.length <= PASSWORD_MAX

export type PasswordChangeProblem = 'missing' | 'short' | 'mismatch' | 'same'

/** What is wrong with a change-password request, before the current password is checked. */
export function passwordChangeProblem(input: { current?: unknown; password?: unknown; confirm?: unknown }): PasswordChangeProblem | null {
  const { current, password, confirm } = input
  if (typeof current !== 'string' || !current || current.length > PASSWORD_MAX) return 'missing'
  if (!passwordLengthOk(password)) return 'short'
  if (password !== confirm) return 'mismatch'
  if (password === current) return 'same'
  return null
}
