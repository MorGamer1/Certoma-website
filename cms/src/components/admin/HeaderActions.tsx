/**
 * Ações do topo (Penpot: "Topbar"): Escuro / Claro, PT/EN, ver o site, definições, notificações, conta.
 * A escolha de PT/EN é o seletor de idioma do próprio Payload (fica à esquerda destas ações).
 */
import type { ServerProps } from 'payload'
import React from 'react'
import { Icon } from './Icon'
import { LocaleSwitch } from './LocaleSwitch'
import { NotificationsBell } from './NotificationsBell'
import { ToneToggle } from './ToneToggle'

const siteUrl = () => process.env.SITE_URL || process.env.PREVIEW_URL || 'https://certoma.navegamoreira.casa'

export function HeaderActions(props: ServerProps) {
  const u = props.user as { name?: string; email?: string } | null
  const name = u?.name || u?.email || ''
  const initials = name.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('')
  const admin = props.payload?.config.routes.admin ?? '/admin'
  return (
    <div className="c-actions">
      <ToneToggle />
      <LocaleSwitch />
      <a aria-label="Ver site" className="c-pill-btn c-actions__site" href={siteUrl()} rel="noreferrer" target="_blank">
        <Icon name="globe" />
        <span>Ver site</span>
      </a>
      <a aria-label="Definições" className="c-icon-btn c-actions__settings" href={`${admin}/globals/site-settings`}>
        <Icon name="gear" />
      </a>
      <NotificationsBell />
      {initials ? (
        <a aria-label="A minha conta" className="c-avatar c-avatar--lg" href={`${admin}/account`}>
          {initials}
        </a>
      ) : null}
    </div>
  )
}

export default HeaderActions
