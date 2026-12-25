import { Fa, type FaName } from '../../components/Fa.tsx'
import { faIcons } from '../../components/faIcons.ts'

/** Platform marks (Font Awesome Brands), drawn in currentColor so they keep contrast in both themes. */
export const platforms = {
  facebook: { name: 'Facebook', hex: '#0866FF' },
  instagram: { name: 'Instagram', hex: '#FF0069' },
  tiktok: { name: 'TikTok', hex: '#25F4EE' },
  youtube: { name: 'YouTube', hex: '#FF0000' },
  whatsapp: { name: 'WhatsApp', hex: '#25D366' },
} as const
export type Platform = keyof typeof platforms

export function PlatformIcon({ platform, size = 20 }: { platform: Platform; size?: number }) {
  return <Fa name={platform} size={size} />
}

export type IconName = FaName

/** Icon by name (Font Awesome Free). Solid shapes read larger than the old outlines, so they are drawn a little smaller. */
export function Icon({ name, size = 20, className }: { name: string; size?: number; className?: string }) {
  return <Fa name={(name in faIcons ? name : 'heart') as FaName} size={Math.round(size * 0.84)} className={className} />
}
