/**
 * Painel (Penpot: "Painel — Dashboard"). Tudo o que aparece vem da base de dados, com as permissões da conta.
 * O período escolhe-se no topo (?periodo=): este mês, mês anterior, últimos 3, 6 ou 12 meses.
 */
import type { Payload, ServerProps, TypedUser } from 'payload'
import React from 'react'
import { Aviso } from './Aviso'
import { Icon } from './Icon'
import { PeriodSelect } from './PeriodSelect'
import { REQUEST_TYPES, STATUS, periodRange, relTime, typeMeta } from './requestMeta'

type Doc = Record<string, unknown> & { id: number | string }

const startOfMonth = (d = new Date(), add = 0) => new Date(d.getFullYear(), d.getMonth() + add, 1)
const isoWeek = (d: Date) => {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  const day = t.getUTCDay() || 7
  t.setUTCDate(t.getUTCDate() + 4 - day)
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1))
  return Math.ceil(((t.getTime() - y0.getTime()) / 86400000 + 1) / 7)
}

async function safeCount(payload: Payload, user: TypedUser | null | undefined, collection: string, where?: object) {
  try {
    return (await payload.count({ collection: collection as never, where: where as never, user, overrideAccess: false })).totalDocs
  } catch {
    return null
  }
}
async function safeFind(payload: Payload, user: TypedUser | null | undefined, collection: string, args: Record<string, unknown>) {
  try {
    return (await payload.find({ collection: collection as never, user, overrideAccess: false, depth: 0, ...args } as never)).docs as unknown as Doc[]
  } catch {
    return [] as Doc[]
  }
}

const Delta: React.FC<{ value: number | null; suffix?: string }> = ({ value, suffix = '' }) => {
  if (value === null || !Number.isFinite(value)) return null
  const up = value >= 0
  return (
    <span className={`c-delta ${up ? 'c-delta--up' : 'c-delta--down'}`}>
      {up ? '↑' : '↓'} {up ? '+' : ''}
      {suffix === '%' ? value.toFixed(1).replace('.', ',') : value}
      {suffix}
    </span>
  )
}

export async function Dashboard(props: ServerProps) {
  const { payload, user } = props
  const admin = payload.config.routes.admin
  const now = new Date()
  const sp = (props.searchParams ?? {}) as Record<string, string | string[] | undefined>
  const per = periodRange(String(sp.periodo ?? 'mes'), now)
  const m0 = per.start.toISOString()
  const m1 = per.end.toISOString()
  const mPrev = per.prevStart.toISOString()
  // gráfico: 8 semanas até ao fim do período (1 mês) ou um ponto por mês (3, 6, 12 meses)
  const chartEnd = per.end.getTime() > now.getTime() ? now : new Date(per.end.getTime() - 1)
  const weeks8 = per.months === 1 ? new Date(chartEnd.getTime() - 7 * 8 * 86400000) : per.start

  const [newReq, monthReq, prevMonthReq, prodOnline, prodNewMonth, subs, subsMonth, draftsProd, draftsPages] = await Promise.all([
    safeCount(payload, user, 'requests', { status: { equals: 'new' } }),
    safeCount(payload, user, 'requests', { and: [{ createdAt: { greater_than_equal: m0 } }, { createdAt: { less_than: m1 } }] }),
    safeCount(payload, user, 'requests', { and: [{ createdAt: { greater_than_equal: mPrev } }, { createdAt: { less_than: m0 } }] }),
    safeCount(payload, user, 'products', { online: { equals: true } }),
    safeCount(payload, user, 'products', { and: [{ createdAt: { greater_than_equal: m0 } }, { createdAt: { less_than: m1 } }] }),
    safeCount(payload, user, 'newsletter-subscribers', { status: { equals: 'subscribed' } }),
    safeCount(payload, user, 'newsletter-subscribers', { and: [{ createdAt: { greater_than_equal: m0 } }, { createdAt: { less_than: m1 } }] }),
    safeCount(payload, user, 'products', { _status: { equals: 'draft' } }),
    safeCount(payload, user, 'pages', { _status: { equals: 'draft' } }),
  ])

  const recentReq = await safeFind(payload, user, 'requests', {
    where: { and: [{ createdAt: { greater_than_equal: (weeks8 < per.start ? weeks8 : per.start).toISOString() } }, { createdAt: { less_than: m1 } }] },
    limit: 2000,
    pagination: false,
    sort: '-createdAt',
    select: { createdAt: true, type: true, status: true },
  })
  const latest = await safeFind(payload, user, 'requests', { limit: 4, sort: '-createdAt', depth: 1 })
  const oldNew = await safeCount(payload, user, 'requests', {
    and: [{ status: { equals: 'new' } }, { type: { equals: 'quote' } }, { createdAt: { less_than: new Date(now.getTime() - 86400000).toISOString() } }],
  })

  // Atividade: últimas alterações em páginas, produtos e notícias, com quem as fez (campos "Alterado por", lib/audit.ts)
  const sel = (t: string) => ({ [t]: true, updatedAt: true, _status: true, updatedBy: true, updatedVia: true })
  const [aPages, aProd, aNews] = await Promise.all([
    safeFind(payload, user, 'pages', { limit: 4, sort: '-updatedAt', select: sel('title'), draft: true, depth: 1 }),
    safeFind(payload, user, 'products', { limit: 4, sort: '-updatedAt', select: sel('name'), draft: true, depth: 1 }),
    safeFind(payload, user, 'news', { limit: 4, sort: '-updatedAt', select: { title: true, updatedAt: true, updatedBy: true, updatedVia: true }, depth: 1 }),
  ])
  const author = (d: Doc) => {
    const u = d.updatedBy && typeof d.updatedBy === 'object' ? (d.updatedBy as { name?: string; email?: string }) : null
    const via = String(d.updatedVia ?? '')
    // sem conta: importação/seed ("sistema") ou dados antigos sem autor
    return { name: u?.name || u?.email || (via === 'sistema' ? 'Sistema' : ''), via: via === 'sistema' ? '' : via }
  }
  const activity = [
    ...aPages.map((d) => ({ kind: 'Página', title: String(d.title ?? ''), at: String(d.updatedAt), href: `${admin}/collections/pages/${d.id}`, status: d._status, ...author(d) })),
    ...aProd.map((d) => ({ kind: 'Produto', title: String(d.name ?? ''), at: String(d.updatedAt), href: `${admin}/collections/products/${d.id}`, status: d._status, ...author(d) })),
    ...aNews.map((d) => ({ kind: 'Notícia', title: String(d.title ?? ''), at: String(d.updatedAt), href: `${admin}/collections/news/${d.id}`, status: 'published', ...author(d) })),
  ]
    .sort((a, b) => (a.at < b.at ? 1 : -1))
    .slice(0, 4)

  // Gráfico: 1 mês -> pedidos por semana (8 semanas até ao fim do período); 3/6/12 meses -> pedidos por mês
  const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
  const weeks: { label: string; key: string; n: number }[] = []
  const keyOf = (d: Date) => (per.months === 1 ? `${d.getFullYear()}-${isoWeek(d)}` : `${d.getFullYear()}-${d.getMonth()}`)
  if (per.months === 1) {
    for (let i = 7; i >= 0; i--) {
      const d = new Date(chartEnd.getTime() - i * 7 * 86400000)
      weeks.push({ label: `S${isoWeek(d)}`, key: keyOf(d), n: 0 })
    }
  } else {
    for (let i = 0; i < per.months; i++) {
      const d = new Date(per.start.getFullYear(), per.start.getMonth() + i, 1)
      weeks.push({ label: MES[d.getMonth()], key: keyOf(d), n: 0 })
    }
  }
  for (const r of recentReq) {
    const w = weeks.find((x) => x.key === keyOf(new Date(String(r.createdAt))))
    if (w) w.n++
  }
  const maxN = Math.max(4, ...weeks.map((w) => w.n))
  const step = Math.ceil(maxN / 4)
  const top = step * 4
  const peak = weeks.reduce((a, w, i) => (w.n > weeks[a].n ? i : a), weeks.length - 1)

  // Donut: pedidos por tipo, no período
  const monthDocs = recentReq.filter((r) => String(r.createdAt) >= m0 && String(r.createdAt) < m1)
  const byType = REQUEST_TYPES.map((t) => ({ ...t, n: monthDocs.filter((r) => r.type === t.value).length }))
  const total = byType.reduce((a, t) => a + t.n, 0)
  const R = 62
  let a0 = -Math.PI / 2
  const arcs = byType
    .filter((t) => t.n > 0)
    .map((t) => {
      const a1 = a0 + (t.n / total) * Math.PI * 2
      const gap = total === t.n ? 0 : 0.035
      const s = a0 + gap
      const e = a1 - gap
      const mid = (a0 + a1) / 2
      a0 = a1
      const large = e - s > Math.PI ? 1 : 0
      const full = total === t.n
      return {
        tone: t.tone,
        d: full
          ? `M 80 ${80 - R} A ${R} ${R} 0 1 1 79.99 ${80 - R}`
          : `M ${80 + R * Math.cos(s)} ${80 + R * Math.sin(s)} A ${R} ${R} 0 ${large} 1 ${80 + R * Math.cos(e)} ${80 + R * Math.sin(e)}`,
        pct: Math.round((t.n / total) * 100),
        x: 80 + R * Math.cos(mid),
        y: 80 + R * Math.sin(mid),
      }
    })

  const name = ((user as { name?: string } | null)?.name || '').split(' ')[0]
  const monthDelta = prevMonthReq ? ((Number(monthReq ?? 0) - prevMonthReq) / prevMonthReq) * 100 : null
  const drafts = (draftsProd ?? 0) + (draftsPages ?? 0)

  return (
    <div className="c-dash">
      <header className="c-page-head">
        <div>
          <h1 className="c-h1">Olá{name ? `, ${name}` : ''}!</h1>
          <p className="c-sub">Isto é o que está a acontecer no site da Certoma {per.short}.</p>
        </div>
        <div className="c-page-head__actions">
          <PeriodSelect value={per.value} />
        </div>
      </header>

      <div className="c-dash__row1">
        <div className="c-kpis">
          <a className="c-card c-kpi c-kpi--hi" href={`${admin}/collections/requests?where[status][equals]=new`}>
            <span className="c-kpi__label">Pedidos novos</span>
            <span className="c-kpi__go"><Icon name="arrow" size={18} /></span>
            <span className="c-kpi__value">{newReq ?? '—'}</span>
            <span className="c-kpi__sub">Por tratar</span>
          </a>
          <a className="c-card c-kpi" href={`${admin}/collections/requests`}>
            <span className="c-kpi__label">{per.months === 1 && per.value === 'mes' ? 'Pedidos este mês' : `Pedidos · ${per.label.toLowerCase()}`}</span>
            <span className="c-kpi__go"><Icon name="arrow" size={18} /></span>
            <span className="c-kpi__value">
              {monthReq ?? '—'} <Delta suffix="%" value={monthDelta} />
            </span>
            <span className="c-kpi__sub">Todos os formulários do site · vs. período anterior</span>
          </a>
          <a className="c-card c-kpi" href={`${admin}/collections/products`}>
            <span className="c-kpi__label">Produtos online</span>
            <span className="c-kpi__go"><Icon name="arrow" size={18} /></span>
            <span className="c-kpi__value">
              {prodOnline ?? '—'} {prodNewMonth ? <Delta value={prodNewMonth} /> : null}
            </span>
            <span className="c-kpi__sub">Visíveis no site · novos {per.short}</span>
          </a>
          <a className="c-card c-kpi" href={`${admin}/collections/newsletter-subscribers`}>
            <span className="c-kpi__label">Subscritores</span>
            <span className="c-kpi__go"><Icon name="arrow" size={18} /></span>
            <span className="c-kpi__value">
              {subs ?? '—'} {subsMonth ? <Delta value={subsMonth} /> : null}
            </span>
            <span className="c-kpi__sub">Newsletter · consentimento guardado</span>
          </a>
        </div>

        <section className="c-card c-chart">
          <div className="c-card__head">
            <h2>Pedidos recebidos</h2>
            <span className="c-muted">{per.months === 1 ? 'Por semana · 8 semanas' : `Por mês · ${per.label.toLowerCase()}`}</span>
            <a className="c-icon-btn c-icon-btn--light" href={`${admin}/collections/requests`} aria-label="Abrir pedidos">
              <Icon name="arrow" size={18} />
            </a>
          </div>
          <div className="c-bars" role="img" aria-label={`Pedidos ${per.months === 1 ? 'por semana' : 'por mês'}: ${weeks.map((w) => `${w.label} ${w.n}`).join(', ')}`}>
            <div className="c-bars__axis">
              {[4, 3, 2, 1, 0].map((k) => (
                <span key={k}>{k * step}</span>
              ))}
            </div>
            <div className="c-bars__plot">
              {[0, 1, 2, 3, 4].map((k) => (
                <i className="c-bars__grid" key={k} style={{ '--k': k } as React.CSSProperties} />
              ))}
              {weeks.map((w, i) => (
                <div className="c-bars__col" key={w.label}>
                  <div className={`c-bars__bar${i === peak ? ' is-peak' : ''}`} style={{ height: `${(w.n / top) * 100}%` }}>
                    {i === peak && w.n > 0 ? <span className="c-tip">{w.n} pedidos</span> : null}
                  </div>
                  <span className="c-bars__x">{w.label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      <div className="c-dash__row2">
        <a className="c-card c-big" href={`${admin}/collections/requests?where[status][equals]=new`}>
          <span className="c-icon-btn c-icon-btn--soft"><Icon name="inbox" /></span>
          <span className="c-big__num">
            {newReq ?? 0}
            <small>pedidos</small>
          </span>
          <span className="c-big__text">
            {oldNew ? (
              <>
                {oldNew} orçamento{oldNew === 1 ? '' : 's'} <em>aguarda{oldNew === 1 ? '' : 'm'} resposta</em> há mais de 24 h.
              </>
            ) : (
              <>Nenhum orçamento à espera há mais de 24 h.</>
            )}
          </span>
        </a>
        <a aria-label="Ver os pedidos por tratar" className="c-connector" href={`${admin}/collections/requests?where[status][equals]=new`} title="Ver os pedidos por tratar">
          <Icon name="arrow" size={18} />
        </a>
        <a className="c-card c-big c-big--deco" href={`${admin}/collections/products?where[_status][equals]=draft`}>
          <span className="c-icon-btn c-icon-btn--soft"><Icon name="page" /></span>
          <span className="c-big__num">
            {drafts}
            <small>rascunhos</small>
          </span>
          <span className="c-big__text">
            {draftsProd ?? 0} produto{draftsProd === 1 ? '' : 's'} e {draftsPages ?? 0} página{draftsPages === 1 ? '' : 's'}{' '}
            <em>em rascunho</em>: ainda não aparecem no site.
          </span>
        </a>

        <section className="c-card c-donut-card">
          <div className="c-card__head">
            <h2>Pedidos por tipo</h2>
            <span className="c-muted">{per.label}</span>
            <a className="c-icon-btn c-icon-btn--light" href={`${admin}/collections/requests`} aria-label="Abrir pedidos">
              <Icon name="arrow" size={18} />
            </a>
          </div>
          <div className="c-donut">
            <svg aria-hidden="true" height="160" viewBox="0 0 160 160" width="160">
              {total === 0 ? <circle cx="80" cy="80" fill="none" r={R} stroke="var(--theme-elevation-150)" strokeWidth="30" /> : null}
              {arcs.map((a, i) => (
                <path className={`c-stroke--${a.tone}`} d={a.d} fill="none" key={i} strokeWidth="30" />
              ))}
              {arcs.map((a, i) =>
                a.pct >= 6 ? (
                  <text className="c-donut__pct" key={`t${i}`} textAnchor="middle" x={a.x} y={a.y + 3.5}>
                    {a.pct}%
                  </text>
                ) : null,
              )}
              <text className="c-donut__total" textAnchor="middle" x="80" y="84">{total}</text>
              <text className="c-donut__unit" textAnchor="middle" x="80" y="101">pedidos</text>
            </svg>
            <ul className="c-legend">
              {byType.map((t) => (
                <li key={t.value}>
                  <i className={`c-dot c-bg--${t.tone}`} />
                  <span>{t.legend}</span>
                  <strong>{t.n}</strong>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      <div className="c-dash__row3">
        <section className="c-card c-latest">
          <div className="c-card__head">
            <h2>Últimos pedidos</h2>
            <a className="c-pill-btn" href={`${admin}/collections/requests`}>Ver todos</a>
          </div>
          {latest.length === 0 ? <p className="c-muted c-empty">Ainda não chegaram pedidos.</p> : null}
          {latest.map((r) => {
            const t = typeMeta(r.type as string)
            const st = STATUS[String(r.status)] ?? STATUS.new
            const product = r.product && typeof r.product === 'object' ? String((r.product as { name?: string }).name ?? '') : String(r.productText ?? '')
            return (
              <a className="c-latest__row" href={`${admin}/collections/requests/${r.id}`} key={String(r.id)}>
                <span className="c-chip"><i className={`c-dot c-bg--${t?.tone ?? 'blue'}`} />{t?.label ?? '—'}</span>
                <span className="c-two">
                  <strong>{String(r.name ?? '')}</strong>
                  <small>{String(r.company ?? r.email ?? '')}</small>
                </span>
                <span className="c-latest__product">{product || '—'}</span>
                <span className="c-muted">{relTime(String(r.createdAt))}</span>
                <span className={`c-status c-status--${st.tone}`}>{st.label}</span>
              </a>
            )
          })}
        </section>

        <section className="c-card c-activity">
          <div className="c-card__head">
            <h2>Atividade recente</h2>
          </div>
          {activity.map((a, i) => (
            <a className="c-activity__row" href={a.href} key={i}>
              <span className={`c-avatar${a.name ? '' : ' c-avatar--soft'}`}>
                {(a.name || a.kind).split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('')}
              </span>
              <span className="c-two">
                <small>
                  {a.name ? `${a.name.split(' ')[0]} ` : ''}
                  {a.name ? (a.status === 'draft' ? 'guardou em rascunho' : 'alterou') : a.status === 'draft' ? 'Guardado em rascunho:' : 'Alterado:'} {a.name ? (a.kind === 'Produto' ? 'o produto' : a.kind === 'Página' ? 'a página' : 'a notícia') : a.kind.toLowerCase()}
                  {a.via && a.via !== 'admin' ? ` · ${a.via}` : ''}
                </small>
                <strong>{a.title}</strong>
              </span>
              <span className="c-muted">{relTime(a.at)}</span>
            </a>
          ))}
        </section>
      </div>
    </div>
  )
}

export default Dashboard
