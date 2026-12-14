'use client'
/** Cartões "Começar a partir de um modelo": escolhe-se um modelo, escreve-se o título e cria-se a página em rascunho. */
import { useConfig } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import React, { useState } from 'react'
import { Icon } from './Icon'

type T = { key: string; name: string; sub: string; thumb: string }

const Mini: React.FC<{ kind: string }> = ({ kind }) => (
  <span aria-hidden="true" className={`c-mini c-mini--${kind}`}>
    {Array.from({ length: 12 }, (_, i) => (
      <i key={i} />
    ))}
  </span>
)

export const TemplatePicker: React.FC<{ templates: T[]; canCreate: boolean }> = ({ templates, canCreate }) => {
  const { config } = useConfig()
  const router = useRouter()
  const admin = config.routes.admin
  const api = config.routes.api
  const [picked, setPicked] = useState<T | null>(null)
  const [title, setTitle] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const create = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!picked) return
    setBusy(true)
    setError('')
    try {
      const r = await fetch(`${api}/pages/from-template`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ template: picked.key, title }),
      })
      const j = (await r.json().catch(() => ({}))) as { id?: string | number; error?: string }
      if (!r.ok || !j.id) throw new Error(j.error || 'Não foi possível criar a página.')
      router.push(`${admin}/collections/pages/${j.id}`)
    } catch (ex) {
      setError((ex as Error).message)
      setBusy(false)
    }
  }

  return (
    <>
      <div className="c-templates__grid">
        <a className="c-card c-template" href={`${admin}/collections/pages/create`}>
          <span className="c-template__thumb c-template__thumb--blank">
            <span className="c-template__plus"><Icon name="plus" size={24} /></span>
          </span>
          <strong>Em branco</strong>
          <small>Sem blocos</small>
        </a>
        {templates.map((t) => (
          <button
            aria-pressed={picked?.key === t.key}
            className={`c-card c-template${picked?.key === t.key ? ' is-picked' : ''}`}
            disabled={!canCreate}
            key={t.key}
            onClick={() => {
              setPicked(t)
              setError('')
            }}
            type="button"
          >
            <span className="c-template__thumb"><Mini kind={t.thumb} /></span>
            <strong>{t.name}</strong>
            <small>{t.sub}</small>
            {picked?.key === t.key ? <span className="c-template__use">Usar</span> : null}
          </button>
        ))}
      </div>
      {picked ? (
        <form className="c-card c-template-form" onSubmit={create}>
          <label className="c-label" htmlFor="c-tpl-title">
            Título da nova página ({picked.name})
          </label>
          <div className="c-template-form__row">
            <input
              autoFocus
              className="c-input c-input--field"
              id="c-tpl-title"
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Assistência técnica"
              required
              value={title}
            />
            <button className="c-pill-btn c-pill-btn--white" disabled={busy || !title.trim()} type="submit">
              {busy ? 'A criar…' : 'Criar página'}
            </button>
            <button className="c-pill-btn" onClick={() => setPicked(null)} type="button">
              Cancelar
            </button>
          </div>
          <small className="c-muted">Fica em rascunho, fora do menu, com os blocos do modelo. Os textos entre [ ] são para trocar.</small>
          {error ? <p className="c-text-danger" role="alert">{error}</p> : null}
        </form>
      ) : null}
    </>
  )
}
