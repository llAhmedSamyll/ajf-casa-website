import Link from 'next/link'

import type { SiteSetting } from '../../payload-types.ts'
import { t } from '../dictionary.ts'
import { href, otherLang, type Lang } from '../i18n.ts'
import { whatsappLink } from '../data.ts'
import { mapLink } from '../location.ts'
import { AccountLink } from './account.tsx'
import { LangSwitch, MobileMenu, NavLinks, ThemeToggle, type NavItem } from './client.tsx'
import { Icon, PlatformIcon, platforms, type Platform } from './Icons.tsx'

/** Domains come from Site settings; one without a title in this language is not listed. */
export function domainLinks(lang: Lang, settings?: SiteSetting) {
  return (settings?.domains ?? [])
    .filter((x) => x.title?.trim())
    .map((x) => ({ href: `${href(lang, 'domains')}#${x.key}`, label: x.title, icon: x.key }))
}

export function navItems(lang: Lang, settings?: SiteSetting): NavItem[] {
  const d = t(lang).nav
  const domains = domainLinks(lang, settings)
  return [
    { href: href(lang, 'about'), label: d.about, icon: 'building' },
    {
      href: href(lang, 'domains'), label: d.domains, icon: 'globe',
      ...(domains.length ? { children: [{ href: href(lang, 'domains'), label: t(lang).nav.allDomains, exact: true }, ...domains] } : {}),
    },
    { href: href(lang, 'projects'), label: d.projects, icon: 'box' },
    { href: href(lang, 'volunteer'), label: d.volunteer, icon: 'hand' },
    { href: href(lang, 'news'), label: d.news, icon: 'calendar' },
    { href: href(lang, 'contact'), label: d.contact, icon: 'mail' },
  ]
}

export function Brand({ lang, settings, compact }: { lang: Lang; settings: SiteSetting; compact?: boolean }) {
  const name = settings.siteName || (lang === 'ar' ? 'جمعية شباب المستقبل' : 'Association Jeunesse de Futur')
  return (
    <Link href={href(lang)} className={`brand${compact ? ' brand-compact' : ''}`} aria-label={name}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/mark.webp" alt="" width={480} height={352} className="brand-mark" />
      <span className="brand-text">
        <span className="brand-name">{name}</span>
        <span className="brand-sub">AJF CASA</span>
      </span>
    </Link>
  )
}

export function Header({ lang, settings }: { lang: Lang; settings: SiteSetting }) {
  const d = t(lang)
  const items = navItems(lang, settings)
  const to = otherLang(lang)
  return (
    <header className="site-header">
      <div className="container header-row">
        <Brand lang={lang} settings={settings} />
        <nav aria-label={d.menu} className="main-nav">
          <NavLinks items={items} className="nav-links" subLabel={d.submenu} />
        </nav>
        <div className="header-actions">
          <LangSwitch to={to} label={d.switchTo} title={d.switchLabel} />
          <span className="hide-xs"><ThemeToggle labels={d.theme} /></span>
          <span className="hide-xs"><AccountLink lang={lang} className="icon-btn" compact /></span>
          <Link href={href(lang, 'donate')} className="btn btn-accent btn-sm">
            <Icon name="heart" size={18} />
            <span>{d.nav.donate}</span>
          </Link>
          <MobileMenu items={[{ href: href(lang), label: d.nav.home, exact: true, icon: 'home' }, ...items, { href: href(lang, 'partners'), label: d.nav.partners, icon: 'users' }]} labels={{ open: d.menu, close: d.close, sub: d.submenu }} head={<Brand lang={lang} settings={settings} />}>
            <div className="drawer-prefs"><ThemeToggle labels={d.theme} /></div>
            <AccountLink lang={lang} className="btn btn-ghost" />
            <Link href={href(lang, 'volunteer')} className="btn btn-primary">{d.cta.volunteer}</Link>
            <Link href={href(lang, 'donate')} className="btn btn-accent">{d.nav.donate}</Link>
          </MobileMenu>
        </div>
      </div>
    </header>
  )
}

export function socialLinks(settings: SiteSetting) {
  const list: { platform: Platform; url: string }[] = (settings.socials ?? [])
    .filter((s): s is typeof s & { platform: Platform } => Boolean(s.url) && /^https:\/\//i.test(s.url) && s.platform in platforms)
    .map((s) => ({ platform: s.platform, url: s.url }))
  const wa = whatsappLink(settings.contactPhone)
  if (wa) list.push({ platform: 'whatsapp', url: wa })
  return list
}

export function SocialIcons({ settings, className = 'social-icons' }: { settings: SiteSetting; className?: string }) {
  const links = socialLinks(settings)
  if (!links.length) return null
  return (
    <ul className={className}>
      {links.map((s) => (
        <li key={s.platform}>
          <a href={s.url} target="_blank" rel="noopener noreferrer" aria-label={platforms[s.platform].name} title={platforms[s.platform].name}>
            <PlatformIcon platform={s.platform} />
          </a>
        </li>
      ))}
    </ul>
  )
}

export function Footer({ lang, settings, extraLinks }: { lang: Lang; settings: SiteSetting; extraLinks: { href: string; label: string }[] }) {
  const d = t(lang)
  const year = new Date().getFullYear()
  const domains = domainLinks(lang, settings)
  return (
    <>
      <section className="cta-band" aria-labelledby="cta-band-title">
        <div className="container cta-band-inner">
          <div>
            <h2 id="cta-band-title">{d.home.band.title}</h2>
            <p>{d.home.band.text}</p>
          </div>
          <div className="cta-band-actions">
            <Link href={href(lang, 'volunteer')} className="btn btn-on-dark">{d.cta.volunteer}</Link>
            <Link href={href(lang, 'donate')} className="btn btn-accent">{d.cta.donate}</Link>
          </div>
        </div>
      </section>
      <footer className="site-footer">
        <div className="container footer-grid">
          <div className="footer-about">
            <Brand lang={lang} settings={settings} compact />
            {(settings.footerText || settings.slogan) && <p>{settings.footerText || settings.slogan}</p>}
            <SocialIcons settings={settings} />
          </div>
          <nav aria-label={d.footer.quick}>
            <h2>{d.footer.quick}</h2>
            <ul>
              {[...navItems(lang), { href: href(lang, 'partners'), label: d.nav.partners }, { href: href(lang, 'donate'), label: d.nav.donate }, ...extraLinks].map((l) => (
                <li key={l.href}><Link href={l.href}>{l.label}</Link></li>
              ))}
            </ul>
          </nav>
          {domains.length > 0 && (
            <nav aria-label={d.footer.domains}>
              <h2>{d.footer.domains}</h2>
              <ul>
                {domains.map((x) => (
                  <li key={x.href}><Link href={x.href}>{x.label}</Link></li>
                ))}
              </ul>
            </nav>
          )}
          <div>
            <h2>{d.footer.contact}</h2>
            <ul className="footer-contact">
              {(settings.headquarters || mapLink(settings.headquarters)) && (
                <li>
                  <Icon name="pin" size={18} />
                  {mapLink(settings.headquarters) ? (
                    <a href={mapLink(settings.headquarters)!} target="_blank" rel="noopener noreferrer" aria-label={`${settings.headquarters?.trim() || d.location.open} — ${d.location.open} (${d.location.newTab})`}>
                      {settings.headquarters?.trim() || d.location.open}
                    </a>
                  ) : <span>{settings.headquarters}</span>}
                </li>
              )}
              {settings.contactPhone && <li><Icon name="phone" size={18} /><a href={`tel:${settings.contactPhone.replace(/\s/g, '')}`} dir="ltr">{settings.contactPhone}</a></li>}
              {settings.contactEmail && <li><Icon name="mail" size={18} /><a href={`mailto:${settings.contactEmail}`} dir="ltr">{settings.contactEmail}</a></li>}
            </ul>
          </div>
        </div>
        <div className="container footer-legal">
          <p>© {year} {settings.siteName || 'AJF CASA'} · {d.footer.rights}</p>
          <AccountLink lang={lang} className="footer-login" />
        </div>
      </footer>
    </>
  )
}

export function WhatsAppFloat({ lang, settings }: { lang: Lang; settings: SiteSetting }) {
  const link = whatsappLink(settings.contactPhone)
  if (!link) return null
  return (
    <a className="wa-float" href={link} target="_blank" rel="noopener noreferrer" aria-label={t(lang).cta.whatsapp} title={t(lang).cta.whatsapp}>
      <PlatformIcon platform="whatsapp" size={28} />
    </a>
  )
}
