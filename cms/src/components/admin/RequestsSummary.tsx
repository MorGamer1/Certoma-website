/**
 * Topo da lista de Pedidos (Penpot: "Pedidos — Lista"): um cartão por tipo com os pedidos desta semana.
 * "Exportar CSV" está desenhado mas ainda não funciona (aviso).
 */
import type { ServerProps } from 'payload'
import React from 'react'
import { OnlyList } from './OnlyList'
import { Aviso } from './Aviso'
import { Icon } from './Icon'
import { REQUEST_TYPES } from './requestMeta'

export async function RequestsSummary(props: ServerProps) {
  const { payload, user } = props
  const admin = payload.config.routes.admin
  const now = Date.now()
  const w0 = new Date(now - 7 * 86400000).toISOString()
  const w1 = new Date(now - 14 * 86400000).toISOString()
  const c = async (where: object) => {
    try {
      return (await payload.count({ collection: 'requests', where: where as never, user, overrideAccess: false })).totalDocs
    } catch {
      return 0
    }
  }
  const rows = await Promise.all(
    REQUEST_TYPES.map(async (t) => {
      const [cur, prev] = await Promise.all([
        c({ and: [{ type: { equals: t.value } }, { createdAt: { greater_than_equal: w0 } }] }),
        c({ and: [{ type: { equals: t.value } }, { createdAt: { greater_than_equal: w1 } }, { createdAt: { less_than: w0 } }] }),
      ])
      return { ...t, cur, diff: cur - prev }
    }),
  )
  return (
    <OnlyList>
    <div className="c-req-summary">
      <p className="c-sub">Tudo o que chega pelos formulários do site. Só a equipa vê esta caixa.</p>
      <div className="c-typecards">
        {rows.map((t) => (
          <a className="c-card c-typecard" href={`${admin}/collections/requests?where[type][equals]=${t.value}`} key={t.value}>
            <span className={`c-typecard__head c-bg--${t.tone}`}>{t.long}</span>
            <span className="c-typecard__body">
              <strong>{t.cur}</strong>
              <span className="c-typecard__meta">
                <span className={`c-delta ${t.diff >= 0 ? 'c-delta--up' : 'c-delta--down'}`}>
                  {t.diff >= 0 ? '↑ +' : '↓ '}
                  {t.diff}
                </span>
                <small>vs. semana passada</small>
              </span>
            </span>
          </a>
        ))}
      </div>
      <div className="c-req-tools">
        <span className="c-muted">Para marcar vários como tratados: selecione-os na lista e use <strong>Editar</strong> › Estado.</span>
        <span className="c-req-tools__right">
          <span className="c-pill-btn c-pill-btn--white is-disabled" title="Exportar CSV: por implementar">
            <Icon name="export" /> Exportar CSV
          </span>
          <Aviso inline title="Exportar os pedidos para CSV ainda não existe no CMS." />
        </span>
      </div>
    </div>
    </OnlyList>
  )
}

export default RequestsSummary
