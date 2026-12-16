/**
 * Envio automático de cada lead para o CRM (o CMS empurra; o CRM não precisa de perguntar nada).
 *
 *   quando uma lead é gravada → gera o doc leve (lead-doc.mjs) → POST para CRM_URL com a chave CRM_API_KEY
 *
 * O CMS é a fonte de verdade: a lead grava-se SEMPRE primeiro; o envio vem depois, fora do pedido do visitante.
 * Estado em cada pedido (campos crm*): off (não aplicável / CRM não ligado) · pending · sent · failed.
 * Falhas de rede ou 5xx tentam de novo (daqui a 10 s e a 60 s); 4xx (chave errada, formato recusado) não repetem.
 * O botão "Reenviar para o CRM" (Pedidos › cada pedido) volta a enviar; o CRM deve ignorar repetidos pelo id
 * (cabeçalho Idempotency-Key).
 *
 * Variáveis de ambiente (nunca no CMS, para a chave não ficar legível por quem lê a base de dados):
 *   CRM_URL             endereço que recebe as leads (POST). Vazio = desligado.
 *   CRM_API_KEY         chave enviada em "Authorization: Bearer …".
 *   CRM_SIGNING_SECRET  (opcional) segredo para assinar o corpo (HMAC-SHA256), para o CRM confirmar quem enviou.
 *   CRM_MAX_PER_HOUR    (opcional, por defeito 120) teto de envios automáticos por hora: se um robô conseguir passar o
 *                       anti-spam do formulário, não inunda o CRM (as leads ficam gravadas e dá para reenviar à mão).
 *
 * Segurança: a chave nunca viaja em http:// para endereços públicos; o corpo é só o doc (limpo em lead-doc.mjs), nenhum
 * texto da lead entra nos cabeçalhos; não segue redirecionamentos (a chave não pode ser levada para outro sítio).
 */
import { createHmac } from 'node:crypto'
import type { Payload } from 'payload'
import { buildLeadDoc, isLeadType } from './lead-doc.mjs'
import { clean } from './lead-sanitize.mjs'

export type CrmStatus = 'off' | 'pending' | 'sent' | 'failed'
export type PushResult = { status: CrmStatus; error?: string }

const RETRY_DELAYS_MS = [0, 10_000, 60_000]
const TIMEOUT_MS = 5_000
const inflight = new Set<string>()

/** http:// só serve em localhost, nomes internos (serviço Docker, .local, .lan) e redes privadas (inclui Tailscale 100.64/10). */
export function cleartextToPublic(u: URL): boolean {
  if (u.protocol !== 'http:') return false
  const h = u.hostname.toLowerCase()
  if (h === 'localhost' || h === '[::1]' || !h.includes('.') || /\.(local|lan|internal|home\.arpa)$/.test(h)) return false
  const m = h.match(/^(\d+)\.(\d+)\.\d+\.\d+$/)
  if (m) {
    const a = +m[1], b = +m[2]
    return !(a === 10 || a === 127 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127))
  }
  return true
}

export function crmConfig() {
  const raw = (process.env.CRM_URL ?? '').trim()
  let url: string | null = null
  let why = ''
  try {
    if (raw) {
      const u = new URL(raw)
      if (u.protocol !== 'http:' && u.protocol !== 'https:') why = 'CRM_URL inválido (tem de começar por http:// ou https://).'
      else if (u.username || u.password) why = 'CRM_URL não pode ter utilizador:palavra-passe (use CRM_API_KEY).'
      else if (cleartextToPublic(u)) why = 'CRM_URL usa http:// num endereço público: use https:// (a chave iria em claro).'
      else url = u.toString()
    }
  } catch {
    why = 'CRM_URL inválido (tem de começar por http:// ou https://).'
  }
  const max = Number(process.env.CRM_MAX_PER_HOUR)
  return {
    url, key: (process.env.CRM_API_KEY ?? '').trim(), secret: (process.env.CRM_SIGNING_SECRET ?? '').trim(),
    invalid: why, maxPerHour: Number.isFinite(max) && max > 0 ? max : 120,
  }
}

// teto global de envios automáticos por hora (memória do processo)
const sent: number[] = []
function overLimit(max: number) {
  const now = Date.now()
  while (sent.length && now - sent[0] > 3600_000) sent.shift()
  if (sent.length >= max) return true
  sent.push(now)
  return false
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const short = (s: unknown) => clean(s, { max: 300 })

async function setStatus(payload: Payload, id: number | string, status: CrmStatus, error?: string) {
  await payload.update({
    collection: 'requests',
    id,
    // sem "req": o pedido original pode já ter acabado (e a transação fechado)
    data: { crmStatus: status, crmError: error ?? null, crmSentAt: status === 'sent' ? new Date().toISOString() : null } as never,
    overrideAccess: true,
    depth: 0,
    context: { crmPush: true },
  })
}

type Attempt = { ok: true } | { ok: false; retry: boolean; error: string }

async function post(url: string, key: string, secret: string, id: number | string, doc: string, event: string): Promise<Attempt> {
  const ts = String(Math.floor(Date.now() / 1000))
  const headers: Record<string, string> = {
    'Content-Type': 'text/markdown; charset=utf-8',
    'Idempotency-Key': `certoma-lead-${id}`,
    'X-Certoma-Event': event,
    'X-Certoma-Timestamp': ts,
    'User-Agent': 'certoma-cms/1',
  }
  if (key) headers.Authorization = `Bearer ${key}`
  if (secret) headers['X-Certoma-Signature'] = 'sha256=' + createHmac('sha256', secret).update(`${ts}.${doc}`).digest('hex')
  const ac = new AbortController()
  const timer = setTimeout(() => ac.abort(), TIMEOUT_MS)
  try {
    const res = await fetch(url, { method: 'POST', headers, body: doc, signal: ac.signal, redirect: 'error' })
    if (res.ok) return { ok: true }
    const txt = short(await res.text().catch(() => ''))
    // 408/425/429 e 5xx passam por tentar de novo; os outros 4xx são recusa definitiva
    const retry = res.status >= 500 || [408, 425, 429].includes(res.status)
    return { ok: false, retry, error: `CRM respondeu ${res.status}${txt ? `: ${txt}` : ''}` }
  } catch (e) {
    const err = e as { name?: string; cause?: { code?: string }; message?: string }
    const why = err.name === 'AbortError' ? 'sem resposta em 5 s' : err.cause?.code || err.message || 'erro de rede'
    return { ok: false, retry: true, error: `Não foi possível contactar o CRM (${why})` }
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Envia uma lead. `retries: false` (botão "Reenviar") faz uma só tentativa e devolve o resultado.
 * Nunca lança: o resultado fica no pedido.
 */
export async function pushLead(payload: Payload, id: number | string, opts: { retries?: boolean; event?: string } = {}): Promise<PushResult> {
  const k = String(id)
  if (inflight.has(k)) return { status: 'pending', error: 'Já está a ser enviada.' }
  inflight.add(k)
  try {
    // a lead acabou de ser criada: pode ainda faltar a transação fechar → pequenas esperas
    let doc: Record<string, unknown> | null = null
    for (let i = 0; i < (opts.retries === false ? 1 : 4) && !doc; i++) {
      doc = (await payload.findByID({ collection: 'requests', id, depth: 1, overrideAccess: true }).catch(() => null)) as Record<string, unknown> | null
      if (!doc && opts.retries !== false) await sleep(500)
    }
    if (!doc) return { status: 'failed', error: 'Pedido não encontrado.' }

    if (!isLeadType(doc.type)) {
      await setStatus(payload, id, 'off', 'Não é uma lead de vendas (candidaturas não vão para o CRM).')
      return { status: 'off' }
    }
    const cfg = crmConfig()
    if (!cfg.url) {
      const why = cfg.invalid || 'CRM não ligado (falta CRM_URL no servidor).'
      await setStatus(payload, id, 'off', why)
      return { status: 'off', error: why }
    }

    if (opts.retries !== false && overLimit(cfg.maxPerHour)) {
      const why = `Limite de ${cfg.maxPerHour} envios por hora atingido (possível spam). A lead está gravada; use «Reenviar» se for legítima.`
      await setStatus(payload, id, 'failed', why)
      return { status: 'failed', error: why }
    }
    await setStatus(payload, id, 'pending')
    const body = buildLeadDoc(doc)
    const delays = opts.retries === false ? [0] : RETRY_DELAYS_MS
    let last = ''
    for (const wait of delays) {
      if (wait) await sleep(wait)
      const r = await post(cfg.url, cfg.key, cfg.secret, id, body, opts.event ?? 'lead.created')
      if (r.ok) {
        await setStatus(payload, id, 'sent')
        return { status: 'sent' }
      }
      last = r.error
      if (!r.retry) break
    }
    await setStatus(payload, id, 'failed', last)
    return { status: 'failed', error: last }
  } catch (e) {
    const msg = short((e as Error)?.message)
    payload.logger.error(`[crm] lead ${id}: ${msg}`)
    await setStatus(payload, id, 'failed', msg).catch(() => {})
    return { status: 'failed', error: msg }
  } finally {
    inflight.delete(k)
  }
}

/** Para o hook: agenda o envio já fora do pedido (a transação da gravação fecha primeiro). */
export function queueLead(payload: Payload, id: number | string) {
  setTimeout(() => {
    void pushLead(payload, id)
  }, 800)
}
