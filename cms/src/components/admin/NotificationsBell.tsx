'use client'
/**
 * Sino no topo (Penpot: "Topbar" › notifications): pedidos novos, subscrições da newsletter e alterações feitas por
 * outras pessoas ou por chaves de acesso. Atualiza a cada minuto; "Marcar tudo como visto" vale para a conta toda.
 */
import { useConfig } from '@payloadcms/ui'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Icon } from './Icon'
import { relTime } from './requestMeta'

type Notice = { id: string; kind: 'request' | 'newsletter' | 'change'; tone: string; title: string; text: string; href: string; at: string; isNew: boolean }

const ICON = { request: 'inbox', newsletter: 'mail', change: 'page' } as const

export const NotificationsBell: React.FC = () => {
  const { config } = useConfig()
  const api = config.routes.api
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<Notice[]>([])
  const [unseen, setUnseen] = useState(0)
  const [loaded, setLoaded] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  const load = useCallback(async () => {
    try {
      const r = await fetch(`${api}/users/notifications`, { credentials: 'include', cache: 'no-store' })
      if (!r.ok) return
      const j = (await r.json()) as { unseen: number; items: Notice[] }
      setItems(j.items)
      setUnseen(j.unseen)
      setLoaded(true)
    } catch {
      /* sem rede: tenta no minuto seguinte */
    }
  }, [api])

  useEffect(() => {
    load()
    const t = window.setInterval(() => {
      if (document.visibilityState === 'visible') load()
    }, 60_000)
    return () => window.clearInterval(t)
  }, [load])

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', close)
    }
  }, [open])

  const markSeen = async () => {
    setUnseen(0)
    setItems((list) => list.map((i) => ({ ...i, isNew: false })))
    await fetch(`${api}/users/notifications/seen`, { method: 'POST', credentials: 'include' }).catch(() => undefined)
  }

  const label = unseen ? `Notificações: ${unseen} novas` : 'Notificações'
  return (
    <div className="c-notif" ref={box}>
      <button
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={label}
        className={`c-icon-btn${open ? ' is-on' : ''}`}
        onClick={() => {
          setOpen((o) => !o)
          if (!open) load()
        }}
        title={label}
        type="button"
      >
        <Icon name="bell" />
        {unseen ? <i className="c-dot" /> : null}
      </button>
      {open ? (
        <div aria-label="Notificações" className="c-card c-notif__panel" role="dialog">
          <div className="c-notif__head">
            <h2>Notificações</h2>
            {unseen ? <span className="c-notif__count">{unseen} novas</span> : null}
            <button className="c-notif__seen" disabled={!unseen} onClick={markSeen} type="button">
              <Icon name="check" size={16} /> Marcar tudo como visto
            </button>
          </div>
          {!loaded ? (
            <p className="c-notif__empty">A carregar…</p>
          ) : items.length ? (
            <ul className="c-notif__list">
              {items.map((n) => (
                <li key={n.id}>
                  <a className={`c-notif__item${n.isNew ? ' is-new' : ''}`} href={n.href}>
                    <span className={`c-notif__ic c-bg--${n.tone}`}>
                      <Icon name={ICON[n.kind]} size={16} />
                    </span>
                    <span className="c-notif__txt">
                      <strong>{n.title}</strong>
                      <small>{n.text}</small>
                    </span>
                    <time dateTime={n.at}>{relTime(n.at)}</time>
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="c-notif__empty">Nada de novo nos últimos 14 dias.</p>
          )}
          <a className="c-notif__all" href={`${config.routes.admin}/collections/requests?where[status][equals]=new`}>
            Ver pedidos por tratar <Icon name="arrow" size={16} />
          </a>
        </div>
      ) : null}
    </div>
  )
}
