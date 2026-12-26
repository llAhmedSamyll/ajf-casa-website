'use client'

import { useEffect, useSyncExternalStore } from 'react'

/**
 * Who is signed in, shared by every part of the site that shows it (header button, drawer, forms).
 *
 * The header lives in the layout and stays mounted across client navigations, so a one-time check on
 * mount went stale after signing in or out. This store is refreshed by the login / logout / register
 * code itself the moment they succeed, when the tab becomes visible again or is restored from the
 * back/forward cache (returning from the dashboard or another step), and from other tabs through a
 * storage event — no page reload. Pages stay cacheable: nothing here is rendered on the server.
 */
export type Session =
  | { kind: 'volunteer'; name: string; member: boolean; inMembership: boolean }
  | { kind: 'staff'; name: string; role: string }
  | null

type State = { ready: boolean; session: Session }

const SERVER: State = { ready: false, session: null }
const BROADCAST = 'ajf-auth'
const MEMBER_HINT = 'ajf-member'
let state: State = SERVER
let started = false
let inflight: Promise<Session> | null = null
const listeners = new Set<() => void>()

const emit = () => listeners.forEach((fn) => fn())
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn) } }
const set = (session: Session) => {
  state = { ready: true, session }
  // Remembered on this device only to avoid a flash of "become a member" before the server answers. No personal data.
  try {
    if (session?.kind === 'volunteer' && session.member) localStorage.setItem(MEMBER_HINT, '1')
    else localStorage.removeItem(MEMBER_HINT)
  } catch { /* private mode */ }
  emit()
}
const announce = () => { try { localStorage.setItem(BROADCAST, String(Date.now())) } catch { /* private mode */ } }

const nameOf = (u: Record<string, unknown>) =>
  String(u.firstName || u.fullName || u.name || (typeof u.email === 'string' ? u.email.split('@')[0] : '') || '').trim()

async function read(url: string) {
  const r = await fetch(url, { credentials: 'include', cache: 'no-store' }).catch(() => null)
  if (!r?.ok) return null
  const body = (await r.json().catch(() => null)) as { user?: Record<string, unknown> | null } | null
  return body?.user ?? null
}

/** Asks the server again (volunteer session first, then a team session). */
export function refreshAuth(): Promise<Session> {
  if (inflight) return inflight
  inflight = (async () => {
    const v = await read('/api/volunteers/me')
    if (v) {
      const status = String(v.memberStatus ?? 'applicant')
      return { kind: 'volunteer' as const, name: nameOf(v), member: status === 'member', inMembership: status !== 'applicant' }
    }
    const s = await read('/api/users/me')
    if (s) return { kind: 'staff' as const, name: nameOf(s), role: String(s.role ?? '') }
    return null
  })()
    .catch(() => null)
    .then((session) => { set(session); return session })
    .finally(() => { inflight = null })
  return inflight
}

/** Call right after a successful sign-in: updates every listener now and tells other tabs. */
export async function signedIn() {
  const s = await refreshAuth()
  announce()
  return s
}

/** Signs out whichever session is open and updates the header at once. */
export async function signOut() {
  const kind = state.session?.kind
  const url = kind === 'staff' ? '/api/users/logout' : '/api/volunteers/logout'
  await fetch(url, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: '{}' }).catch(() => null)
  set(null)
  announce()
}

/** Marks the session as gone (e.g. after deleting the account) without another request. */
export function signedOut() { set(null); announce() }

function start() {
  if (started) return
  started = true
  void refreshAuth()
  window.addEventListener('pageshow', (e) => { if ((e as PageTransitionEvent).persisted) void refreshAuth() })
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void refreshAuth() })
  window.addEventListener('storage', (e) => { if (e.key === BROADCAST) void refreshAuth() })
}

const readHint = () => { try { return localStorage.getItem(MEMBER_HINT) === '1' } catch { return false } }
/** Was the last session on this device a member's? Only for what to show while the real answer is loading. */
export const useMemberHint = () => useSyncExternalStore(subscribe, readHint, () => false)

export function useAuth(): State {
  const snap = useSyncExternalStore(subscribe, () => state, () => SERVER)
  useEffect(start, [])
  return snap
}
