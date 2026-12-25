import { faIcons, type FaName } from './faIcons.ts'

/** One Font Awesome icon as inline SVG in the text colour (no icon font or outside request). Decorative: the words beside it carry the meaning. */
export function Fa({ name, size = 18, className }: { name: FaName; size?: number; className?: string }) {
  const [w, h, path] = faIcons[name]
  return (
    <svg className={`fa${className ? ` ${className}` : ''}`} viewBox={`0 0 ${w} ${h}`} width={size} height={size} fill="currentColor" aria-hidden="true" focusable="false">
      <path d={path} />
    </svg>
  )
}
export type { FaName }
