/**
 * Topo da lista de Páginas (Penpot: "Páginas — Modelos e lista"): "Começar a partir de um modelo".
 * Os modelos estão em lib/pageTemplates.ts; criar a partir de um faz uma página nova em rascunho.
 */
import type { ServerProps } from 'payload'
import React from 'react'
import { PAGE_TEMPLATES } from '../../lib/pageTemplates'
import { OnlyList } from './OnlyList'
import { TemplatePicker } from './TemplatePicker'

export async function PageTemplates(props: ServerProps) {
  const { payload, user } = props
  const admin = payload.config.routes.admin
  // modelos feitos no backoffice (Gerir modelos), pela ordem da lista
  let custom: { key: string; name: string; sub: string; thumb: string }[] = []
  let canManage = false
  try {
    const r = await payload.find({ collection: 'page-templates', depth: 0, limit: 50, sort: '_order', user, overrideAccess: false })
    custom = (r.docs as { id: number | string; name: string; description?: string | null; thumb?: string | null }[]).map((d) => ({
      key: `db:${d.id}`, name: d.name, sub: d.description || 'Modelo do backoffice', thumb: d.thumb || 'service',
    }))
    canManage = true
  } catch {
    /* a conta não vê os modelos do backoffice */
  }
  // o servidor volta a verificar a permissão ao criar (POST /api/pages/from-template)
  const perms = props.permissions as { collections?: Record<string, { create?: boolean | { permission?: boolean } }> } | undefined
  const c = perms?.collections?.pages?.create
  const canCreate = c === undefined ? true : typeof c === 'object' ? c.permission !== false : Boolean(c)
  return (
    <OnlyList>
      <section className="c-templates">
        <p className="c-sub">Uma página é um título e uma lista de blocos por ordem. O menu do site é a árvore de páginas.</p>
        <div className="c-section-head">
          <div>
            <h2>Começar a partir de um modelo</h2>
            <p className="c-muted">Um modelo é uma lista de blocos já arrumada. Depois de criada, a página muda-se à vontade.</p>
          </div>
          {canManage ? (
            <a className="c-link" href={`${admin}/collections/page-templates`}>
              Gerir modelos →
            </a>
          ) : null}
        </div>
        <TemplatePicker
          canCreate={canCreate}
          templates={[...PAGE_TEMPLATES.map(({ key, name, sub, thumb }) => ({ key, name, sub, thumb: thumb ?? key })), ...custom]}
        />
        <h2 className="c-list-title">Todas as páginas</h2>
      </section>
    </OnlyList>
  )
}

export default PageTemplates
