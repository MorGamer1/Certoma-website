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

export const PAGE_TEMPLATES: { key: string; name: string; sub: string; from?: string; blocks: () => Block[] }[] = [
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
]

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
  const tpl = PAGE_TEMPLATES.find((t) => t.key === body.template)
  const title = String(body.title ?? '').trim()
  if (!tpl) return Response.json({ error: 'Modelo desconhecido.' }, { status: 400 })
  if (!title) return Response.json({ error: 'Escreva o título da página.' }, { status: 400 })

  let blocks: unknown[] = tpl.blocks()
  if (tpl.from) {
    const src = await req.payload.find({ collection: 'pages', where: { slug: { equals: tpl.from } }, depth: 0, limit: 1, locale: 'pt', overrideAccess: true })
    const doc = src.docs[0] as { blocks?: unknown[] } | undefined
    if (doc?.blocks?.length) blocks = (stripIds(doc.blocks) as Record<string, unknown>[]).map(upgradeBanner)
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
      data: { title, slug, blocks, template: tpl.key, showInMenu: false, _status: 'draft' } as never,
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
