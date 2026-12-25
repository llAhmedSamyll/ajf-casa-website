type Sortable = { state?: string | null; date?: string | null }

/** Order on the site: ongoing first, then the most recent date; a missing date goes last within its group. */
export function orderProjects<T extends Sortable>(docs: T[]): T[] {
  const time = (p: T) => (p.date ? new Date(p.date).getTime() : -Infinity)
  const rank = (p: T) => (p.state === 'ongoing' ? 0 : 1)
  return [...docs].sort((a, b) => rank(a) - rank(b) || (time(b) > time(a) ? 1 : time(b) < time(a) ? -1 : 0))
}
