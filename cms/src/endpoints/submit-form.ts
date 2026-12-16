/**
 * Passo 10: rota pública que recebe os formulários do site e grava em Pedidos (Requests) ou na Newsletter.
 *   POST /api/requests/submit   (multipart/form-data, enviado por assets/js/pages.js e home.js)
 *
 * Anti-spam (sem serviços externos):
 *   - campo escondido "website": as pessoas não o veem, os robôs preenchem-no → aceita-se em silêncio e não se grava;
 *   - "_t" (quando o formulário ficou pronto no browser): enviado em menos de 3 s → robô, idem;
 *   - no máximo 8 envios por endereço IP em 10 minutos.
 * Email: ainda não há (decisão do André a 2026-12-11: por agora só gravar no CMS). Quando houver, enviar o email ANTES
 * de gravar (para não se perder nenhum pedido se a base de dados falhar): ver notifyByEmail() abaixo.
 */
import type { Endpoint, PayloadRequest } from 'payload'
import { clean, MAX, safeUrl, validEmail, validPhone } from '../lib/lead-sanitize.mjs'

const KINDS: Record<string, string> = {
  quote: 'quote', contact: 'contact', callback: 'callback', catalog: 'catalogue', catalogue: 'catalogue',
  application: 'recruitment', recruitment: 'recruitment',
}
const MAX_CV = 5 * 1024 * 1024
const CV_TYPES = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']

// limite por IP (memória do processo: chega para um site com este tráfego)
const hits = new Map<string, number[]>()
function tooMany(ip: string) {
  const now = Date.now()
  const list = (hits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000)
  list.push(now)
  hits.set(ip, list)
  if (hits.size > 5000) hits.clear()
  return list.length > 8
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } })

/** Nome do campo sem o prefixo do formulário ("f5-nome" → "nome"). */
const bare = (k: string) => k.replace(/^f\d+-/, '').toLowerCase()
const FIELD: Record<string, string> = {
  nome: 'name', name: 'name', email: 'email', telefone: 'phone', phone: 'phone', telemovel: 'phone',
  empresa: 'company', entidade: 'company', company: 'company', mensagem: 'message', message: 'message',
}
const LABEL: Record<string, string> = { catalogo: 'Catálogo', oferta: 'Oferta', funcao: 'Função', localidade: 'Localidade', cargo: 'Cargo' }

async function findProduct(req: PayloadRequest, value: string) {
  // valor do seletor de produtos: "{id antigo}/{slug}" ou só o slug (?produto=slug); "categoria:{id}" para categorias
  const slug = value.split('/').pop()
  if (!slug) return null
  const r = await req.payload.find({ collection: 'products', where: { slug: { equals: slug } }, limit: 1, depth: 0, req })
  return r.docs[0]?.id ?? null
}

export const submitForm: Endpoint = {
  path: '/submit',
  method: 'post',
  handler: async (req) => {
    let fd: FormData
    try { fd = await (req as unknown as Request).formData() } catch { return json({ ok: false, error: 'Pedido inválido.' }, 400) }
    const get = (k: string) => String(fd.get(k) ?? '').trim()

    // anti-spam: respostas "ok" para o robô não insistir, mas nada é gravado
    const started = Number(get('_t'))
    if (get('website') || !started || Date.now() - started < 3000) return json({ ok: true })
    const ip = (req.headers.get('cf-connecting-ip') || req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'desconhecido'
    if (tooMany(ip)) return json({ ok: false, error: 'Demasiados envios seguidos. Tente de novo daqui a alguns minutos.' }, 429)

    const kind = get('_kind')
    const sourceUrl = safeUrl(get('_source')) // só http(s); "javascript:" e semelhantes ficam vazios
    const language = get('_lang') === 'en' ? 'en' : 'pt'

    // newsletter: coleção própria (sem pedido)
    if (kind === 'newsletter') {
      const email = clean(get('email'), { max: MAX.email }).toLowerCase()
      if (!validEmail(email)) return json({ ok: false, error: 'Email inválido.' }, 400)
      if (!get('rgpd')) return json({ ok: false, error: 'Aceite a política de privacidade.' }, 400)
      const exists = await req.payload.find({ collection: 'newsletter-subscribers', where: { email: { equals: email } }, limit: 1, depth: 0, req })
      if (!exists.docs.length) {
        await req.payload.create({ collection: 'newsletter-subscribers', data: { email, consentAt: new Date().toISOString() } as never, overrideAccess: true, req })
      }
      return json({ ok: true })
    }

    const type = KINDS[kind]
    if (!type) return json({ ok: false, error: 'Formulário desconhecido.' }, 400)

    const data: Record<string, unknown> = { type, language, sourceUrl, status: 'new' }
    const extra: string[] = []
    let cv: File | null = null
    let entries = 0
    for (const [k, v] of fd.entries()) {
      if (k.startsWith('_') || k === 'website' || k === 'formid') continue
      if (++entries > 40) break // um formulário normal tem meia dúzia de campos
      if (typeof v !== 'string') { if (v.size) cv = v as File; continue }
      const key = bare(k).slice(0, MAX.key), val = clean(v, { max: 5000, multiline: true })
      if (!val) continue
      if (FIELD[key]) { data[FIELD[key]] = data[FIELD[key]] ? `${data[FIELD[key]]}\n${val}` : val; continue }
      if (key === 'rgpd') { data.consent = true; continue }
      if (key === 'produto') {
        if (val.startsWith('categoria:')) {
          const id = val.slice(10)
          const c = await req.payload.find({ collection: 'categories', where: { or: [{ id: { equals: id } }, { legacyId: { equals: Number(id) || -1 } }] }, limit: 1, depth: 0, req }).catch(() => ({ docs: [] as { id: unknown }[] }))
          if (c.docs[0]) data.category = c.docs[0].id
        } else {
          const id = await findProduct(req, val)
          if (id != null) data.product = id
        }
        continue
      }
      if (key === 'produto-texto') { data.productText = val; continue }
      if (key === 'catalogo') { data.productText = `Catálogo: ${val}`; continue }
      extra.push(`${LABEL[key] || clean(key, { max: MAX.key })}: ${val}`)
    }
    if (extra.length) data.message = [data.message, extra.join('\n')].filter(Boolean).join('\n\n')

    // limites e limpeza finais de cada campo (a mesma regra volta a aplicar-se ao gerar o doc para o CRM)
    const LIMITS: Record<string, number> = { name: MAX.name, email: MAX.email, phone: MAX.phone, company: MAX.company, productText: MAX.productText, message: MAX.message }
    for (const [f, max] of Object.entries(LIMITS)) if (typeof data[f] === 'string') data[f] = clean(data[f], { max, multiline: f === 'message' })
    for (const f of Object.keys(LIMITS)) if (data[f] === '') delete data[f]

    if (!data.name || (!data.email && !data.phone)) return json({ ok: false, error: 'Preencha o nome e um contacto.' }, 400)
    if (data.email && !validEmail(String(data.email))) return json({ ok: false, error: 'Email inválido.' }, 400)
    if (data.phone && !validPhone(String(data.phone))) return json({ ok: false, error: 'Telefone inválido.' }, 400)
    if (type !== 'callback' && !data.consent) return json({ ok: false, error: 'Aceite a política de privacidade.' }, 400)

    if (cv) {
      if (cv.size > MAX_CV) return json({ ok: false, error: 'O CV tem de ter no máximo 5 MB.' }, 400)
      if (!CV_TYPES.includes(cv.type)) return json({ ok: false, error: 'O CV tem de ser PDF ou Word.' }, 400)
      const safe = cv.name.normalize('NFKD').replace(/[^\w.-]+/g, '-').slice(-80) || 'cv.pdf'
      try {
        const doc = await req.payload.create({
          collection: 'cvs', data: {}, overrideAccess: true, req,
          file: { data: Buffer.from(await cv.arrayBuffer()), mimetype: cv.type, name: `${Date.now()}-${safe}`, size: cv.size },
        })
        data.attachments = [{ file: doc.id }]
      } catch {
        // o CMS verifica o conteúdo do ficheiro (não só a extensão)
        return json({ ok: false, error: 'O CV não parece ser um PDF ou Word válido.' }, 400)
      }
    }

    // email primeiro (quando existir); se falhar, o pedido grava-se na mesma e o erro fica no registo do CMS
    await notifyByEmail(req, data).catch((err) => req.payload.logger.error(`[formulários] email não enviado: ${err?.message || err}`))
    await req.payload.create({ collection: 'requests', data: data as never, overrideAccess: true, req })
    return json({ ok: true })
  },
}

/** Email aos destinatários de cada tipo de pedido. Desligado: por agora os pedidos só ficam no CMS (Pedidos). */
async function notifyByEmail(_req: PayloadRequest, _data: Record<string, unknown>) {
  // Para ligar: configurar um adaptador de email no payload.config.ts (ex.: @payloadcms/email-nodemailer com o SMTP do
  // Microsoft 365) e aqui chamar req.payload.sendEmail({ to, subject, text }) com os emails de Definições do site.
}
