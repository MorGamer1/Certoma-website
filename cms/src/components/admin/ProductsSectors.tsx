/** Topo da lista de Produtos (Penpot: "Produtos — Lista"): separadores por setor, com o número de produtos de cada um. */
import type { ServerProps } from 'payload'
import React from 'react'
import { OnlyList } from './OnlyList'

type Cat = { id: number | string; name?: string; parent?: number | string | { id: number | string } | null }

export async function ProductsSectors(props: ServerProps) {
  const { payload, user, searchParams } = props
  const admin = payload.config.routes.admin
  let cats: Cat[] = []
  try {
    cats = (await payload.find({ collection: 'categories', depth: 0, limit: 500, pagination: false, user, overrideAccess: false, select: { name: true, parent: true } as never })).docs as Cat[]
  } catch {
    return null
  }
  const pid = (c: Cat) => (c.parent && typeof c.parent === 'object' ? c.parent.id : c.parent)
  const sectors = cats.filter((c) => !pid(c))
  const count = async (where?: object) => {
    try {
      return (await payload.count({ collection: 'products', where: where as never, user, overrideAccess: false })).totalDocs
    } catch {
      return 0
    }
  }
  const total = await count()
  const tabs = await Promise.all(
    sectors.map(async (s) => {
      const ids = [s.id, ...cats.filter((c) => String(pid(c)) === String(s.id)).map((c) => c.id)]
      const qs = ids.map((id, i) => `where[categories][in][${i}]=${id}`).join('&')
      return { label: s.name ?? '', n: await count({ categories: { in: ids } }), href: `${admin}/collections/products?${qs}`, first: String(ids[0]) }
    }),
  )
  const sp = (searchParams ?? {}) as Record<string, unknown>
  const raw = JSON.stringify(sp)
  const activeIdx = tabs.findIndex((t) => raw.includes(`"${t.first}"`) && raw.includes('categories'))
  return (
    <OnlyList>
    <>
    <p className="c-sub">{total} produtos em {sectors.length} setores. A ordem nas listas do site muda-se em Categorias.</p>
    <div className="c-tabs" role="tablist" aria-label="Setores">
      <a className={`c-tab${activeIdx < 0 ? ' is-on' : ''}`} href={`${admin}/collections/products`} role="tab" aria-selected={activeIdx < 0}>
        Todos <b>{total}</b>
      </a>
      {tabs.map((t, i) => (
        <a className={`c-tab${i === activeIdx ? ' is-on' : ''}`} href={t.href} key={t.href} role="tab" aria-selected={i === activeIdx}>
          {t.label} <b>{t.n}</b>
        </a>
      ))}
    </div>
    </>
    </OnlyList>
  )
}

export default ProductsSectors
