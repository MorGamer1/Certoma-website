'use client'
/** Secções das Definições (Penpot: "Definições do site" › Secções), no topo de cada página de definições. */
import { useAuth, useConfig } from '@payloadcms/ui'
import { usePathname } from 'next/navigation'
import React from 'react'

const SECTIONS = [
  { label: 'Empresa e contactos', path: '/globals/site-settings' },
  { label: 'Rodapé', path: '/globals/footer' },
  { label: 'Textos da interface', path: '/globals/ui-strings' },
  { label: 'Pesquisa', path: '/globals/search-settings' },
  { label: 'Análise e cookies', path: '/globals/analytics', privileged: true },
  { label: 'Redirecionamentos', path: '/collections/redirects' },
]

export const SettingsTabs: React.FC<{ description?: string }> = ({ description }) => {
  const { config } = useConfig()
  const admin = config.routes.admin
  const p = usePathname() ?? ''
  const { user } = useAuth()
  const privileged = Boolean(user && ((user as { role?: string }).role === 'owner' || (user as { role?: string }).role === 'admin'))
  return (
    <div className="c-settings-head">
      {description ? <p className="c-sub">{description}</p> : null}
      <nav aria-label="Secções das definições" className="c-tabs">
        {SECTIONS.filter((s) => privileged || !('privileged' in s)).map((s) => {
          const href = `${admin}${s.path}`
          const on = p === href || p.startsWith(`${href}/`)
          return (
            <a aria-current={on ? 'page' : undefined} className={`c-tab${on ? ' is-on' : ''}`} href={href} key={s.path}>
              {s.label}
            </a>
          )
        })}
      </nav>
    </div>
  )
}
