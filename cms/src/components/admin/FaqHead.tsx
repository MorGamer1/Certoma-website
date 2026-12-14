/**
 * Topo da lista de Perguntas frequentes (Penpot: "Perguntas frequentes — CMS"): separadores por categoria com o
 * número de perguntas e ligação para a página no site. A ordem do site é a da lista (arrastar).
 */
import type { ServerProps } from 'payload'
import React from 'react'
import { FAQ_CATEGORIES } from '../../collections/Faqs'
import { Icon } from './Icon'
import { OnlyList } from './OnlyList'

const siteUrl = () => (process.env.SITE_URL || process.env.PREVIEW_URL || 'https://certoma.navegamoreira.casa').replace(/\/+$/, '')

export async function FaqHead(props: ServerProps) {
  const { payload, user, searchParams } = props
  const admin = payload.config.routes.admin
  const count = async (where?: object) => {
    try {
      return (await payload.count({ collection: 'faqs', where: where as never, user, overrideAccess: false })).totalDocs
    } catch {
      return 0
    }
  }
  const [total, online, ...perCat] = await Promise.all([
    count(),
    count({ online: { equals: true } }),
    ...FAQ_CATEGORIES.map((c) => count({ category: { equals: c.value } })),
  ])
  const raw = JSON.stringify(searchParams ?? {})
  const active = FAQ_CATEGORIES.findIndex((c) => raw.includes('category') && raw.includes(`"${c.value}"`))
  return (
    <OnlyList>
      <div className="c-faq-head">
        <div className="c-req-tools">
          <p className="c-sub">
            {total} perguntas, {online} online. Aparecem no bloco “Perguntas frequentes” das páginas (ex.: /perguntas-frequentes) e no
            Google como dados estruturados. Arraste na lista para mudar a ordem no site.
          </p>
          <span className="c-req-tools__right">
            <a className="c-pill-btn" href={`${siteUrl()}/perguntas-frequentes`} rel="noreferrer" target="_blank">
              <Icon name="eye" /> Ver página
            </a>
          </span>
        </div>
        <div aria-label="Categorias" className="c-tabs" role="tablist">
          <a aria-selected={active < 0} className={`c-tab${active < 0 ? ' is-on' : ''}`} href={`${admin}/collections/faqs`} role="tab">
            Todas <b>{total}</b>
          </a>
          {FAQ_CATEGORIES.map((c, i) => (
            <a
              aria-selected={i === active}
              className={`c-tab${i === active ? ' is-on' : ''}`}
              href={`${admin}/collections/faqs?where[category][equals]=${c.value}`}
              key={c.value}
              role="tab"
            >
              <i className={`c-dot c-bg--${c.tone}`} /> {c.label} <b>{perCat[i]}</b>
            </a>
          ))}
        </div>
      </div>
    </OnlyList>
  )
}

export default FaqHead
