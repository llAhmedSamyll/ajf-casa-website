'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useEffect } from 'react'

/**
 * "Go to this page, then drop what was cached for the previous session."
 *
 * Calling router.refresh() right after router.push() refreshes a navigation that is still loading. On
 * cached pages of the production build the router then sees two answers that do not match and falls
 * back to loading the whole document again — a visible page reload just after signing up. The refresh is
 * therefore done once the new page has arrived; the page itself never reloads.
 */
type Router = ReturnType<typeof useRouter>
let waiting = false

export function goThenRefresh(router: Router, to: string) {
  waiting = new URL(to, window.location.href).pathname !== window.location.pathname
  router.push(to)
}

/** Mounted once in the site layout, which stays in place while pages change. */
export function ArrivalRefresh() {
  const router = useRouter()
  const pathname = usePathname()
  useEffect(() => {
    if (!waiting) return
    waiting = false
    router.refresh()
  }, [pathname, router])
  return null
}
