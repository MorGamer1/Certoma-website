'use client'
/**
 * Editor de documentos (Penpot: "Editar página — Início" › Separadores): "Versões" fica na mesma barra que
 * Conteúdo / SEO (em baixo, centrada), em vez de no topo ao lado do título. A barra do topo (Editar / Versões / API)
 * esconde-se enquanto este componente está no ecrã; no ecrã das versões volta a aparecer (para voltar a "Editar").
 */
import { useConfig, useDocumentInfo } from '@payloadcms/ui'
import Link from 'next/link'
import React, { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

export const MergedTabs: React.FC = () => {
  const { config } = useConfig()
  const { id, collectionSlug, versionCount } = useDocumentInfo()
  const [host, setHost] = useState<HTMLElement | null>(null)
  const hasVersions = Boolean(collectionSlug && config.collections.find((c) => c.slug === collectionSlug)?.versions)

  useEffect(() => {
    if (!id || !hasVersions) return
    let el: HTMLElement | null = null
    let tries = 0
    const attach = () => {
      const bar = document.querySelector<HTMLElement>('.document-fields .tabs-field__tabs')
      if (!bar) {
        if (tries++ < 40) timer = window.setTimeout(attach, 100)
        return
      }
      el = document.createElement('span')
      el.className = 'c-merged-tabs'
      bar.appendChild(el)
      document.documentElement.dataset.mergedTabs = '1'
      setHost(el)
    }
    let timer = window.setTimeout(attach, 0)
    return () => {
      window.clearTimeout(timer)
      el?.remove()
      delete document.documentElement.dataset.mergedTabs
      setHost(null)
    }
  }, [id, hasVersions])

  if (!host || !id || !collectionSlug) return null
  return createPortal(
    <Link className="tabs-field__tab-button c-merged-tab" href={`${config.routes.admin}/collections/${collectionSlug}/${id}/versions`} prefetch={false}>
      Versões{versionCount ? <span className="pill-version-count">{versionCount}</span> : null}
    </Link>,
    host,
  )
}

export default MergedTabs
