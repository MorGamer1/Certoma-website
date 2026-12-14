'use client'
/** Células das listas no estilo do redesign: tipo e estado dos pedidos, online. */
import type { DefaultCellComponentProps } from 'payload'
import React from 'react'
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

export const OnlineCell: React.FC<DefaultCellComponentProps> = ({ cellData }) => (
  <span className={`c-switch${cellData ? ' is-on' : ''}`} role="img" aria-label={cellData ? 'Online' : 'Escondido'}>
    <i />
  </span>
)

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
