/**
 * Pedidos › "Exportar CSV" (Penpot: "Pedidos — Lista").
 *   GET /api/requests/export?where[type][equals]=quote&sort=-createdAt
 * Usa os mesmos filtros da lista (o botão manda o endereço atual) e as permissões de quem pede.
 * Ficheiro para o Excel em português: separador ";", BOM UTF-8 e linhas CRLF.
 * Células que começam por = + - @ levam um apóstrofo à frente (para o Excel não as correr como fórmulas).
 */
import type { Endpoint, Where } from 'payload'
import { parse } from 'qs-esm'
import { REQUEST_TYPES, STATUS } from '../components/admin/requestMeta'

const TYPE = Object.fromEntries(REQUEST_TYPES.map((t) => [t.value, t.legend]))
const name = (v: unknown) => (v && typeof v === 'object' ? String((v as { name?: unknown }).name ?? '') : '')
const pad = (n: number) => String(n).padStart(2, '0')
// hora de Portugal (o servidor corre em UTC)
const FMT = new Intl.DateTimeFormat('pt-PT', { timeZone: 'Europe/Lisbon', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
const date = (iso: unknown) => {
  const d = new Date(String(iso))
  if (Number.isNaN(d.getTime())) return ''
  const p = Object.fromEntries(FMT.formatToParts(d).map((x) => [x.type, x.value]))
  return `${p.day}.${p.month}.${p.year} ${p.hour}:${p.minute}`
}
const cell = (v: unknown) => {
  let s = v == null ? '' : String(v)
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s
  return /[";\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

const COLUMNS: [string, (d: Record<string, unknown>) => unknown][] = [
  ['Data', (d) => date(d.createdAt)],
  ['Tipo', (d) => TYPE[String(d.type)] ?? d.type],
  ['Estado', (d) => STATUS[String(d.status)]?.label ?? d.status],
  ['Idioma', (d) => d.language],
  ['Nome', (d) => d.name],
  ['Email', (d) => d.email],
  ['Telefone', (d) => d.phone],
  ['Empresa', (d) => d.company],
  ['Produto', (d) => name(d.product) || d.productText],
  ['Categoria', (d) => name(d.category)],
  ['Mensagem', (d) => d.message],
  ['Consentimento', (d) => (d.consent ? 'sim' : 'não')],
  ['Página de origem', (d) => d.sourceUrl],
  ['Anexos', (d) => ((d.attachments as { file?: { filename?: string } }[] | undefined) ?? []).map((a) => a.file?.filename ?? '').filter(Boolean).join(', ')],
  ['Notas internas', (d) => d.notes],
]

export const exportRequests: Endpoint = {
  path: '/export',
  method: 'get',
  handler: async (req) => {
    if (!req.user) return Response.json({ error: 'Entre no backoffice primeiro.' }, { status: 401 })
    const q = parse(new URL(req.url ?? '', 'http://x').search.slice(1), { depth: 10 }) as { where?: Where; sort?: string; search?: string }
    const filters: Where[] = q.where && typeof q.where === 'object' ? [q.where] : []
    // caixa "Procurar" da lista (?search=) procura no nome, como na lista
    if (typeof q.search === 'string' && q.search.trim()) filters.push({ name: { like: q.search.trim() } })
    const where: Where = filters.length ? { and: filters } : {}
    const sort = typeof q.sort === 'string' && /^-?[a-zA-Z_.]+$/.test(q.sort) ? q.sort : '-createdAt'
    try {
      const { docs } = await req.payload.find({
        collection: 'requests', where, sort, depth: 1, pagination: false, user: req.user, overrideAccess: false, req,
      })
      const lines = [COLUMNS.map(([h]) => cell(h)).join(';')]
      for (const d of docs as unknown as Record<string, unknown>[]) lines.push(COLUMNS.map(([, f]) => cell(f(d))).join(';'))
      const now = new Date()
      const file = `pedidos-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.csv`
      return new Response('﻿' + lines.join('\r\n') + '\r\n', {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="${file}"`,
          'Cache-Control': 'no-store',
        },
      })
    } catch (ex) {
      const forbidden = (ex as { status?: number }).status === 403
      return Response.json({ error: forbidden ? 'Esta conta não pode ver os pedidos.' : 'Filtro inválido.' }, { status: forbidden ? 403 : 400 })
    }
  },
}
