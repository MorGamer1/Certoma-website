/**
 * Notificações (sino no topo do admin).
 *   GET  /api/users/notifications       -> { unseen, seenAt, items[] }   (últimos 14 dias, no máximo 25)
 *   POST /api/users/notifications/seen  -> marca tudo como visto (guarda a data na conta: vale em qualquer computador)
 *
 * O que entra (só o que a conta pode ver, com as permissões dela):
 *   - pedidos novos dos formulários (estado "novo");
 *   - subscrições novas da newsletter;
 *   - conteúdo alterado por OUTRAS pessoas ou por chaves de acesso (campos de autor, lib/audit.ts).
 */
import type { CollectionSlug, Endpoint, PayloadRequest, Where } from 'payload'
import { REQUEST_TYPES } from '../components/admin/requestMeta'

export type Notice = { id: string; kind: 'request' | 'newsletter' | 'change'; tone: string; title: string; text: string; href: string; at: string; isNew: boolean }

const DAYS = 14
const MAX = 25
const TYPE = Object.fromEntries(REQUEST_TYPES.map((t) => [t.value, t]))

// conteúdo cujas alterações por outras pessoas se mostram (nome do campo de título, género para o texto)
const CHANGES: { slug: CollectionSlug; title: string; noun: string }[] = [
  { slug: 'pages', title: 'title', noun: 'a página' },
  { slug: 'products', title: 'name', noun: 'o produto' },
  { slug: 'news', title: 'title', noun: 'a notícia' },
  { slug: 'categories', title: 'name', noun: 'a categoria' },
  { slug: 'catalogs', title: 'name', noun: 'o catálogo' },
  { slug: 'jobs', title: 'title', noun: 'a oferta de emprego' },
  { slug: 'faqs', title: 'question', noun: 'a pergunta frequente' },
  { slug: 'redirects', title: 'from', noun: 'o redirecionamento' },
]

type Doc = Record<string, unknown> & { id: number | string }
const userOf = (req: PayloadRequest) => req.user as (Doc & { collection?: string; notificationsSeenAt?: string | null }) | null

async function safeFind(req: PayloadRequest, collection: CollectionSlug, where: Where, depth = 0, draft = false): Promise<Doc[]> {
  try {
    // draft: páginas e produtos guardados em rascunho também contam (a versão mais recente)
    const r = await req.payload.find({ collection, where, depth, limit: MAX, sort: '-updatedAt', user: req.user, overrideAccess: false, req, draft })
    return r.docs as unknown as Doc[]
  } catch {
    return [] // a conta não pode ver esta coleção
  }
}

export async function listNotices(req: PayloadRequest): Promise<{ unseen: number; seenAt: string | null; items: Notice[] }> {
  const me = userOf(req)
  if (!me || me.collection !== 'users') return { unseen: 0, seenAt: null, items: [] }
  const admin = req.payload.config.routes.admin
  const since = new Date(Date.now() - DAYS * 86400000).toISOString()
  const seenAt = me.notificationsSeenAt ?? null
  const isNew = (at: string) => !seenAt || at > seenAt
  const items: Notice[] = []

  const reqs = await safeFind(req, 'requests', { and: [{ status: { equals: 'new' } }, { createdAt: { greater_than_equal: since } }] })
  for (const d of reqs) {
    const t = TYPE[String(d.type)]
    const at = String(d.createdAt)
    items.push({
      id: `requests:${d.id}`, kind: 'request', tone: t?.tone ?? 'blue', title: t?.legend ?? 'Pedido',
      text: [d.name, d.company].filter(Boolean).join(' · '), href: `${admin}/collections/requests/${d.id}`, at, isNew: isNew(at),
    })
  }

  const subs = await safeFind(req, 'newsletter-subscribers', { createdAt: { greater_than_equal: since } })
  for (const d of subs) {
    const at = String(d.createdAt)
    items.push({
      id: `newsletter:${d.id}`, kind: 'newsletter', tone: 'green', title: 'Nova subscrição da newsletter',
      text: String(d.email ?? ''), href: `${admin}/collections/newsletter-subscribers/${d.id}`, at, isNew: isNew(at),
    })
  }

  const changed = await Promise.all(
    CHANGES.map(async (c) => {
      const docs = await safeFind(
        req,
        c.slug,
        { and: [{ updatedAt: { greater_than_equal: since } }, { or: [{ updatedBy: { not_equals: me.id } }, { updatedVia: { not_equals: 'admin' } }] }, { updatedBy: { exists: true } }] },
        1,
        Boolean(req.payload.collections[c.slug]?.config.versions?.drafts),
      )
      return docs.map((d) => ({ c, d }))
    }),
  )
  for (const { c, d } of changed.flat()) {
    const by = d.updatedBy && typeof d.updatedBy === 'object' ? (d.updatedBy as { id?: unknown; name?: string; email?: string }) : null
    // as minhas alterações feitas no admin não contam; feitas com uma chave (REST/MCP) contam
    if (by?.id === me.id && d.updatedVia === 'admin') continue
    const via = typeof d.updatedVia === 'string' && d.updatedVia !== 'admin' ? ` · ${d.updatedVia}` : ''
    const at = String(d.updatedAt)
    items.push({
      id: `${c.slug}:${d.id}:${at}`, kind: 'change', tone: 'navy', title: `${by?.name || by?.email || 'Alguém'} alterou ${c.noun}`,
      text: String(d[c.title] ?? d.id) + via, href: `${admin}/collections/${c.slug}/${d.id}`, at, isNew: isNew(at),
    })
  }

  items.sort((a, b) => (a.at < b.at ? 1 : -1))
  const list = items.slice(0, MAX)
  return { unseen: items.filter((i) => i.isNew).length, seenAt, items: list }
}

export const notificationsEndpoints: Endpoint[] = [
  {
    path: '/notifications',
    method: 'get',
    handler: async (req) => {
      if (!req.user) return Response.json({ error: 'Entre no backoffice primeiro.' }, { status: 401 })
      return Response.json(await listNotices(req), { headers: { 'Cache-Control': 'no-store' } })
    },
  },
  {
    path: '/notifications/seen',
    method: 'post',
    handler: async (req) => {
      const me = userOf(req)
      if (!me || me.collection !== 'users') return Response.json({ error: 'Entre no backoffice primeiro.' }, { status: 401 })
      const now = new Date().toISOString()
      // só este campo, só na própria conta (o campo não se muda pela API normal)
      await req.payload.update({ collection: 'users', id: me.id, data: { notificationsSeenAt: now } as never, overrideAccess: true, req })
      return Response.json({ seenAt: now })
    },
  },
]
