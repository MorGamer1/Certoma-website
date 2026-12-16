/**
 * Pedidos › doc da lead e reenvio para o CRM (só quem está autenticado).
 *   GET  /api/requests/:id/doc         o doc Markdown exatamente como o CRM o recebe
 *   GET  /api/requests/:id/crm         estado atual (crmStatus, crmSentAt, crmError) para o painel do pedido
 *   POST /api/requests/:id/crm-resend  volta a enviar para o CRM (uma tentativa; precisa de poder editar pedidos)
 */
import type { Endpoint } from 'payload'
import { effectiveGrant } from '../access'
import { crmConfig, pushLead } from '../lib/crm-push'
import { buildLeadDoc, isLeadType } from '../lib/lead-doc.mjs'

const noStore = { 'Cache-Control': 'no-store' }
const idOf = (req: { routeParams?: Record<string, unknown> }) => String(req.routeParams?.id ?? '')
// os ids são números: qualquer outra coisa no endereço (aspas, ponto e vírgula, "../") nem chega à base de dados
const validId = (id: string) => /^\d{1,12}$/.test(id)
const notFound = () => Response.json({ error: 'Pedido não encontrado.' }, { status: 404 })

export const leadDoc: Endpoint = {
  path: '/:id/doc',
  method: 'get',
  handler: async (req) => {
    if (!req.user) return Response.json({ error: 'Entre no backoffice primeiro.' }, { status: 401 })
    const id = idOf(req)
    if (!validId(id)) return notFound()
    try {
      const doc = await req.payload.findByID({ collection: 'requests', id, depth: 1, user: req.user, overrideAccess: false, req })
      return new Response(buildLeadDoc(doc as unknown as Record<string, unknown>), {
        headers: { 'Content-Type': 'text/markdown; charset=utf-8', 'Content-Disposition': `attachment; filename="lead-${id}.md"`, ...noStore },
      })
    } catch (ex) {
      const s = (ex as { status?: number }).status
      return Response.json({ error: s === 403 ? 'Esta conta não pode ver os pedidos.' : 'Pedido não encontrado.' }, { status: s === 403 ? 403 : 404 })
    }
  },
}

export const leadCrmStatus: Endpoint = {
  path: '/:id/crm',
  method: 'get',
  handler: async (req) => {
    if (!req.user) return Response.json({ error: 'Entre no backoffice primeiro.' }, { status: 401 })
    if (!validId(idOf(req))) return notFound()
    try {
      const d = (await req.payload.findByID({ collection: 'requests', id: idOf(req), depth: 0, user: req.user, overrideAccess: false, req })) as unknown as Record<string, unknown>
      const cfg = crmConfig()
      return Response.json(
        { status: d.crmStatus ?? 'off', sentAt: d.crmSentAt ?? null, error: d.crmError ?? null, configured: Boolean(cfg.url), eligible: isLeadType(d.type) },
        { headers: noStore },
      )
    } catch (ex) {
      const s = (ex as { status?: number }).status
      return Response.json({ error: s === 403 ? 'Esta conta não pode ver os pedidos.' : 'Pedido não encontrado.' }, { status: s === 403 ? 403 : 404 })
    }
  },
}

export const leadCrmResend: Endpoint = {
  path: '/:id/crm-resend',
  method: 'post',
  handler: async (req) => {
    if (!req.user) return Response.json({ error: 'Entre no backoffice primeiro.' }, { status: 401 })
    if (!(await effectiveGrant(req, 'requests')).update) return Response.json({ error: 'Esta conta não pode alterar pedidos.' }, { status: 403 })
    if (!validId(idOf(req))) return notFound()
    const r = await pushLead(req.payload, idOf(req), { retries: false, event: 'lead.resent' })
    if (r.error === 'Pedido não encontrado.') return notFound()
    return Response.json(r, { headers: noStore })
  },
}
