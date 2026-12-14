'use client'
import { Link, useNav } from '@payloadcms/ui'
import { usePathname } from 'next/navigation'
import React from 'react'
import { Icon, type IconName } from './Icon'

export type NavItemData = {
  label: string
  icon: IconName
  href: string
  exact?: boolean
  badge?: number
  badgeAccent?: boolean
  aviso?: boolean
  children?: { label: string; href: string }[]
  matchPrefixes?: string[]
}
export type NavGroupData = { label: string | null; items: NavItemData[] }

const isActive = (pathname: string, href: string, exact?: boolean) =>
  exact ? pathname === href || pathname === `${href}/` : pathname === href || pathname.startsWith(`${href}/`)

export const NavClient: React.FC<{
  groups: NavGroupData[]
  user: { name: string; initials: string; role: string }
  logoutHref: string
  accountHref: string
  siteHref?: string
}> = ({ groups, user, logoutHref, accountHref, siteHref }) => {
  const pathname = usePathname() ?? ''
  const { navOpen, navRef, hydrated, shouldAnimate } = useNav()
  // Em ecrãs largos o menu está sempre visível; "recolher" passa-o a uma barra só de ícones (guardado neste browser).
  const [rail, setRail] = React.useState(false)
  const [desktop, setDesktop] = React.useState(true)
  React.useEffect(() => {
    const mq = window.matchMedia('(min-width: 1025px)')
    const upd = () => setDesktop(mq.matches)
    upd()
    mq.addEventListener('change', upd)
    let r = false
    try {
      r = window.localStorage.getItem('certoma-cms-nav') === 'rail'
    } catch {}
    setRail(r)
    document.documentElement.dataset.nav = r ? 'rail' : 'full'
    return () => mq.removeEventListener('change', upd)
  }, [])
  const toggleRail = () => {
    const r = !rail
    setRail(r)
    document.documentElement.dataset.nav = r ? 'rail' : 'full'
    try {
      window.localStorage.setItem('certoma-cms-nav', r ? 'rail' : 'full')
    } catch {}
  }
  const cls = ['nav', 'c-nav', navOpen && 'nav--nav-open', shouldAnimate && 'nav--nav-animate', hydrated && 'nav--nav-hydrated']
    .filter(Boolean)
    .join(' ')

  return (
    <aside className={cls} inert={!navOpen && !desktop ? true : undefined}>
      <div className="nav__scroll c-nav__scroll" ref={navRef}>
        <div className="c-nav__brand">
          <span className="c-nav__logo" aria-hidden="true">C</span>
          <span className="c-nav__brand-text">
            <strong>certoma</strong>
            <small>Backoffice</small>
          </span>
          <button aria-label={rail ? 'Expandir menu' : 'Recolher menu'} className="c-nav__collapse" onClick={toggleRail} type="button">
            <Icon name={rail ? 'chevr' : 'chevl'} size={16} />
          </button>
        </div>

        <nav className="c-nav__groups" aria-label="Menu do backoffice">
          {groups.map((g, gi) => (
            <div className="c-nav__group" key={gi}>
              {g.label ? <div className="c-nav__group-label">{g.label}</div> : null}
              {g.items.map((it) => {
                const active =
                  isActive(pathname, it.href, it.exact) || Boolean(it.matchPrefixes?.some((p) => isActive(pathname, p)))
                return (
                  <React.Fragment key={it.href}>
                    <Link
                      aria-current={active ? 'page' : undefined}
                      className={`c-nav__link${active ? ' c-nav__link--active' : ''}`}
                      href={it.href}
                      prefetch={false}
                      title={it.label}
                    >
                      <Icon name={it.icon} />
                      <span className="c-nav__label">{it.label}</span>
                      {typeof it.badge === 'number' && (!it.badgeAccent || it.badge > 0) ? (
                        <span className={`c-nav__badge${it.badgeAccent ? ' c-nav__badge--accent' : ''}`}>{it.badge}</span>
                      ) : null}
                      {it.aviso ? <span className="c-nav__soon" title="Desenhado; ainda não funciona no CMS">!</span> : null}
                    </Link>
                    {active && it.children?.length ? (
                      <div className="c-nav__sub">
                        {it.children.map((c) => (
                          <Link
                            className={`c-nav__sublink${isActive(pathname, c.href) ? ' c-nav__sublink--active' : ''}`}
                            href={c.href}
                            key={c.href}
                            prefetch={false}
                          >
                            {c.label}
                          </Link>
                        ))}
                      </div>
                    ) : null}
                  </React.Fragment>
                )
              })}
            </div>
          ))}
        </nav>

        <div className="c-nav__user">
          <Link className="c-nav__account" href={accountHref} prefetch={false}>
            <span className="c-avatar">{user.initials}</span>
            <span className="c-nav__user-text">
              <strong>{user.name}</strong>
              <small>{user.role}</small>
            </span>
          </Link>
          {siteHref ? (
            // no telemóvel o "Ver site" sai do topo e fica aqui
            <a aria-label="Ver site" className="c-icon-btn c-icon-btn--sm c-nav__site" href={siteHref} rel="noreferrer" target="_blank">
              <Icon name="globe" size={18} />
            </a>
          ) : null}
          <Link aria-label="Sair" className="c-icon-btn c-icon-btn--sm" href={logoutHref} prefetch={false}>
            <Icon name="logout" size={18} />
          </Link>
        </div>
      </div>
    </aside>
  )
}
