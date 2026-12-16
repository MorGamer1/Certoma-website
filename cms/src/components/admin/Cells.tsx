'use client'
/** Células das listas no estilo do redesign: tipo e estado dos pedidos, online. */
import type { DefaultCellComponentProps } from 'payload'
import { useConfig } from '@payloadcms/ui'
import React, { useState } from 'react'
import { STATUS, typeMeta } from './requestMeta'

export const RequestTypeCell: React.FC<DefaultCellComponentProps> = ({ cellData }) => {
  const t = typeMeta(cellData as string)
  if (!t) return <span>—</span>
  return (
    <span className="c-chip">
      <i className={`c-dot c-bg--${t.tone}`} />
      {t.label}
    </span>
  )
}

export const RequestStatusCell: React.FC<DefaultCellComponentProps> = ({ cellData }) => {
  const s = STATUS[String(cellData)] ?? STATUS.new
  return <span className={`c-status c-status--${s.tone}`}>{s.label}</span>
}

export const BoolCell: React.FC<DefaultCellComponentProps> = ({ cellData }) =>
  cellData ? (
    <span className="c-yes" role="img" aria-label="Sim">
      <svg aria-hidden="true" fill="none" height="14" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.4" viewBox="0 0 24 24" width="14"><path d="m5 12 5 5 9-10" /></svg>
    </span>
  ) : (
    <span className="c-no" aria-label="Não">—</span>
  )

const ROLES: Record<string, [string, string]> = { owner: ['Proprietário', 'purple'], admin: ['Administrador', 'blue'], editor: ['Editor', 'green'] }
export const RoleCell: React.FC<DefaultCellComponentProps> = ({ cellData }) => {
  const r = ROLES[String(cellData)]
  return r ? <span className={`c-role c-role--${r[1]}`}>{r[0]}</span> : <span>—</span>
}

/**
 * "Online (visível no site)" na lista: o interruptor muda mesmo (antes era só desenho). Grava logo o documento.
 * Nas coleções com rascunhos (produtos), se o documento tiver alterações por publicar o interruptor fica parado:
 * gravar aqui publicava por cima do rascunho. Aí muda-se dentro do documento.
 */
export const OnlineCell: React.FC<DefaultCellComponentProps> = ({ cellData, rowData, collectionSlug }) => {
  const { config } = useConfig()
  const [on, setOn] = useState(Boolean(cellData))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const row = rowData as { id?: number | string; _status?: string } | undefined
  const hasDrafts = Boolean(config.collections.find((c) => c.slug === collectionSlug)?.versions?.drafts)
  const pending = hasDrafts && row?._status === 'draft'
  const label = pending
    ? 'Tem alterações por publicar: abra o documento para mudar'
    : error || (on ? 'Online: clique para esconder do site' : 'Escondido: clique para mostrar no site')

  const toggle = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (busy || pending || row?.id == null) return
    const next = !on
    setOn(next)
    setBusy(true)
    setError('')
    try {
      const r = await fetch(`${config.routes.api}/${collectionSlug}/${row.id}?depth=0`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ online: next }),
      })
      if (!r.ok) throw new Error(r.status === 403 ? 'Sem permissão para mudar' : 'Não foi possível gravar')
    } catch (ex) {
      setOn(!next)
      setError((ex as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <button
      aria-label={label}
      aria-pressed={on}
      className={`c-switch c-switch--btn${on ? ' is-on' : ''}${busy ? ' is-busy' : ''}${error ? ' is-error' : ''}`}
      disabled={pending}
      onClick={toggle}
      title={label}
      type="button"
    >
      <i />
    </button>
  )
}

const FAQ_CATS: Record<string, [string, string]> = {
  geral: ['Geral', 'blue'], orcamentos: ['Orçamentos e compra', 'orange'], aluguer: ['Aluguer (Renting)', 'yellow'],
  assistencia: ['Assistência e peças', 'green'], recrutamento: ['Recrutamento', 'red'],
}
export const FaqCategoryCell: React.FC<DefaultCellComponentProps> = ({ cellData }) => {
  const c = FAQ_CATS[String(cellData)]
  if (!c) return <span>—</span>
  return (
    <span className="c-chip">
      <i className={`c-dot c-bg--${c[1]}`} />
      {c[0]}
    </span>
  )
}
