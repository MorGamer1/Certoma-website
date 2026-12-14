/**
 * Modelos de página (Penpot: "Páginas — Modelos e lista" › "Começar a partir de um modelo").
 * Um modelo é uma lista de blocos já arrumada. "Criar a partir do modelo" faz uma página nova em RASCUNHO com esses
 * blocos; depois muda-se à vontade (a página não fica presa ao modelo).
 *
 * Os modelos com `from` copiam os blocos de uma página que já existe (ex.: a Página inicial); se essa página não
 * existir, usam a estrutura de reserva (`blocks`). Os textos de exemplo vão entre parênteses retos para se verem.
 */
import type { PayloadHandler } from 'payload'
import { slugify } from './slugify'

type Block = Record<string, unknown> & { blockType: string }

const rt = (text: string) => ({
  root: {
    type: 'root', format: '', indent: 0, version: 1, direction: 'ltr',
    children: [{ type: 'paragraph', format: '', indent: 0, version: 1, direction: 'ltr', textFormat: 0,
      children: [{ type: 'text', text, format: 0, detail: 0, mode: 'normal', style: '', version: 1 }] }],
  },
})

/** Título do banner em texto rico: cada linha um parágrafo; [texto, true] fica a negrito. */
export const richLines = (lines: (string | [string, boolean])[]) => ({
  root: {
    type: 'root', format: '', indent: 0, version: 1, direction: 'ltr',
    children: lines.map((l) => {
      const [text, bold] = typeof l === 'string' ? [l, false] : l
      return { type: 'paragraph', format: '', indent: 0, version: 1, direction: 'ltr', textFormat: bold ? 1 : 0,
        children: [{ type: 'text', text, format: bold ? 1 : 0, detail: 0, mode: 'normal', style: '', version: 1 }] }
    }),
  },
})

/** Banners antigos (título + "parte a negrito") -> título em texto rico. */
const upgradeBanner = (b: Record<string, unknown>) => {
  if (b.blockType !== 'videoBanner' || b.title || !(b.heading || b.emphasis)) return b
  const lines: (string | [string, boolean])[] = String(b.heading ?? '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  if (b.emphasis) lines.push([String(b.emphasis), true])
  const { heading: _h, emphasis: _e, ...rest } = b
  return { ...rest, title: richLines(lines) }
}

export const PAGE_TEMPLATES: { key: string; name: string; sub: string; from?: string; thumb?: string; blocks: () => Block[] }[] = [
  {
    key: 'home', name: 'Página inicial', sub: '5 blocos · Início', from: 'inicio',
    blocks: () => [
      { blockType: 'videoBanner', eyebrow: '[LINHA PEQUENA]', title: richLines(['[TÍTULO DO BANNER]', ['[PARTE A NEGRITO]', true]]), buttonLabel: 'Saiba Mais' },
      { blockType: 'categorySlider', categories: [] },
      { blockType: 'featuredProducts', title: 'Destaques' },
      { blockType: 'discover', title: 'Descubra o nosso mundo', buttonLabel: 'Saiba Mais' },
      { blockType: 'cta', title: '[Chamada para ação]', buttonLabel: 'Pedir orçamento', buttonLink: '/pedir-orcamento' },
    ],
  },
  {
    key: 'service', name: 'Serviço', sub: '4 blocos · Aluguer, Assistência',
    blocks: () => [
      { blockType: 'videoBanner', eyebrow: '[SERVIÇO]', title: richLines(['[TÍTULO DO SERVIÇO]', ['[PARTE A NEGRITO]', true]]), buttonLabel: 'Saiba Mais' },
      { blockType: 'textImage', heading: '[Título]', text: rt('[Texto sobre o serviço.]'), side: 'right' },
      { blockType: 'textImage', heading: '[Título]', text: rt('[Mais texto sobre o serviço.]'), side: 'left' },
      { blockType: 'cta', title: '[Fale connosco]', buttonLabel: 'Pedir orçamento', buttonLink: '/pedir-orcamento' },
    ],
  },
  {
    key: 'text', name: 'Texto', sub: '1 bloco · Políticas',
    blocks: () => [{ blockType: 'pageText', title: '[Título da página]', html: '<p>[Escreva aqui o texto.]</p>' }],
  },
  {
    key: 'contacts', name: 'Contactos', sub: '2 blocos · Moradas + formulário', from: 'contactos',
    blocks: () => [
      { blockType: 'contactsOverview', title: 'Contactos', offices: [] },
      { blockType: 'contactForm', title: 'Contacte-nos', formKind: 'contact', submitLabel: 'Enviar' },
    ],
  },
  {
    key: 'form', name: 'Formulário', sub: '1 bloco · Pedir orçamento', from: 'pedir-orcamento',
    blocks: () => [{ blockType: 'contactForm', title: '[Título do formulário]', formKind: 'quote', submitLabel: 'Enviar pedido' }],
  },
  {
    key: 'faq', name: 'Perguntas frequentes', sub: '2 blocos · Perguntas + contacto', thumb: 'text',
    blocks: () => [
      { blockType: 'faqList', title: 'Perguntas frequentes', grouped: true },
      { blockType: 'cta', title: 'Não encontrou a resposta?', text: 'Fale connosco: respondemos o mais depressa possível.', buttonLabel: 'Contactos', buttonLink: '/contactos' },
    ],
  },
]

/** Valor do campo "Modelo de origem" das páginas feitas com um modelo do backoffice (coleção page-templates). */
export const CUSTOM_TEMPLATE = { key: 'custom', name: 'Modelo do backoffice' }

/** Copia blocos sem os "id" (cada bloco e linha novos recebem ids novos). */
const stripIds = (v: unknown): unknown =>
  Array.isArray(v)
    ? v.map(stripIds)
    : v && typeof v === 'object'
      ? Object.fromEntries(Object.entries(v as Record<string, unknown>).filter(([k]) => k !== 'id').map(([k, x]) => [k, stripIds(x)]))
      : v

/** POST /api/pages/from-template  { template, title }  ->  { id }  (rascunho; com as permissões de quem pede) */
export const createFromTemplate: PayloadHandler = async (req) => {
  if (!req.user) return Response.json({ error: 'Entre no backoffice primeiro.' }, { status: 401 })
  const body = (await req.json?.().catch(() => ({}))) as { template?: string; title?: string }
  const title = String(body.title ?? '').trim()
  if (!title) return Response.json({ error: 'Escreva o título da página.' }, { status: 400 })
  const key = String(body.template ?? '')
  let blocks: unknown[]
  let templateKey: string

  if (key.startsWith('db:')) {
    // modelo do backoffice: blocos da página de exemplo (versão mais recente)
    let tdoc: { sourcePage?: unknown } | null = null
    try {
      tdoc = (await req.payload.findByID({ collection: 'page-templates', id: key.slice(3), depth: 0, req, overrideAccess: false })) as { sourcePage?: unknown }
    } catch {
      return Response.json({ error: 'Modelo desconhecido.' }, { status: 400 })
    }
    const sid = tdoc?.sourcePage && typeof tdoc.sourcePage === 'object' ? (tdoc.sourcePage as { id: number | string }).id : (tdoc?.sourcePage as number | string | undefined)
    const src = sid == null ? null : ((await req.payload.findByID({ collection: 'pages', id: sid, depth: 0, locale: 'pt', draft: true, overrideAccess: true, disableErrors: true })) as { blocks?: unknown[] } | null)
    if (!src) return Response.json({ error: 'A página de exemplo deste modelo já não existe.' }, { status: 400 })
    blocks = (stripIds(src.blocks ?? []) as Record<string, unknown>[]).map(upgradeBanner)
    templateKey = CUSTOM_TEMPLATE.key
  } else {
    const tpl = PAGE_TEMPLATES.find((t) => t.key === key)
    if (!tpl) return Response.json({ error: 'Modelo desconhecido.' }, { status: 400 })
    blocks = tpl.blocks()
    templateKey = tpl.key
    if (tpl.from) {
      const src = await req.payload.find({ collection: 'pages', where: { slug: { equals: tpl.from } }, depth: 0, limit: 1, locale: 'pt', overrideAccess: true })
      const doc = src.docs[0] as { blocks?: unknown[] } | undefined
      if (doc?.blocks?.length) blocks = (stripIds(doc.blocks) as Record<string, unknown>[]).map(upgradeBanner)
    }
  }

  // endereço livre: titulo, titulo-2, titulo-3…
  const base = slugify(title) || 'pagina'
  let slug = base
  for (let i = 2; i < 50; i++) {
    const taken = await req.payload.count({ collection: 'pages', where: { slug: { equals: slug } }, overrideAccess: true })
    if (!taken.totalDocs) break
    slug = `${base}-${i}`
  }

  try {
    const doc = await req.payload.create({
      collection: 'pages',
      data: { title, slug, blocks, template: templateKey, showInMenu: false, _status: 'draft' } as never,
      draft: true,
      locale: 'pt',
      req,
      overrideAccess: false,
    })
    return Response.json({ id: doc.id })
  } catch (e) {
    return Response.json({ error: (e as Error).message || 'Não foi possível criar a página.' }, { status: 403 })
  }
}
