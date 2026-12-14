'use client'
/** "Exportar CSV" na lista de Pedidos: leva os filtros e a pesquisa da lista (o endereço atual) para /api/requests/export. */
import { useConfig } from '@payloadcms/ui'
import { useSearchParams } from 'next/navigation'
import React from 'react'
import { Icon } from './Icon'

export const ExportCsvButton: React.FC = () => {
  const { config } = useConfig()
  const params = useSearchParams()
  const q = new URLSearchParams(params?.toString())
  for (const k of ['page', 'limit', 'columns', 'preset']) q.delete(k)
  const qs = q.toString()
  const filtered = [...q.keys()].some((k) => k.startsWith('where') || k === 'search')
  return (
    <a
      className="c-pill-btn c-pill-btn--white"
      download
      href={`${config.routes.api}/requests/export${qs ? `?${qs}` : ''}`}
      title={filtered ? 'Exporta só os pedidos que a lista está a mostrar (filtros e pesquisa)' : 'Exporta todos os pedidos'}
    >
      <Icon name="export" /> {filtered ? 'Exportar CSV (filtrados)' : 'Exportar CSV'}
    </a>
  )
}
