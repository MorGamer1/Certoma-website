/**
 * Ações do topo (Penpot: "Topbar"): ver o site, alternar Cor / Preto e branco, notificações (por implementar), conta.
 * A escolha de PT/EN é o seletor de idioma do próprio Payload (fica à esquerda destas ações).
 */
import type { ServerProps } from 'payload'
import React from 'react'
import { Icon } from './Icon'
import { LocaleSwitch } from './LocaleSwitch'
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
      <a className="c-pill-btn" href={siteUrl()} rel="noreferrer" target="_blank">
        <Icon name="globe" />
        <span>Ver site</span>
      </a>
      <a aria-label="Definições" className="c-icon-btn" href={`${admin}/globals/site-settings`}>
        <Icon name="gear" />
      </a>
      <span aria-label="Notificações (por implementar)" className="c-icon-btn c-icon-btn--soon" role="img" title="Notificações: desenhado, ainda não funciona no CMS">
        <Icon name="bell" />
        <i className="c-dot" />
      </span>
      {initials ? (
        <a aria-label="A minha conta" className="c-avatar c-avatar--lg" href={`${admin}/account`}>
          {initials}
        </a>
      ) : null}
    </div>
  )
}

export default HeaderActions
