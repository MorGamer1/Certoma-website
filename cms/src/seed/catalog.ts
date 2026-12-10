/**
 * Catálogo completo (lido do menu do site em 2026-12-07): 5 setores, 29 subcategorias com textos SEO e introdução,
 * 150 produtos cada um na sua subcategoria, com grupo, filtro, marca e palavras de pesquisa.
 * Fonte: src/seed/catalog.json (gerado a partir do site; textos marcados [A VALIDAR] no Obsidian).
 *
 * Corre dentro de "npm run seed", depois dos dados da página inicial. Atualiza pelo ID do site antigo (legacyId),
 * por isso pode correr várias vezes sem duplicar nada.
 */
import { readFileSync } from 'node:fs'
import type { Payload } from 'payload'
import { slugify } from '../lib/slugify'

type Seo = { seoTitle: string; seoDescription: string; intro: string; searchTags: string[] }
type Sub = Seo & { legacyId: number; name: string; slug: string }
type Sector = Sub & { subcategories: Sub[] }
type Product = {
  legacyId: number; slug: string; name: string; shortText: string; cover: string; filterLabel: string
  electric: boolean; h2: boolean; subcategory: number; group: string; brand: string | null; searchTags: string[]
  used?: boolean // usado (passo 8): aparece em /usados
  content?: string
  /** outras subcategorias onde o mesmo produto aparece (um produto, uma página, várias categorias) */
  alsoIn?: number[]
}
const catalog = JSON.parse(readFileSync(new URL('./catalog.json', import.meta.url), 'utf8')) as {
  filesBase: string
  sectors: Sector[]
  products: Product[]
  search: { featured: number[] }
  /** produtos que eram cópias de outro (mesmo produto noutra subcategoria): apagados, o original fica nas duas */
  merged?: { from: number; into: number }[]
}

type Id = number | string


async function findOne(payload: Payload, collection: 'categories' | 'products' | 'brands', where: Record<string, unknown>) {
  const { docs } = await payload.find({ collection, where: where as never, limit: 1, depth: 0, draft: true })
  return docs[0] as unknown as ({ id: Id; legacyId?: number | null; description?: unknown }) | undefined
}

/** Texto simples (uma linha = um parágrafo) -> campo de texto rico do Payload (Lexical). */
function richText(text: string) {
  const paragraph = (line: string) => ({
    type: 'paragraph', format: '', indent: 0, version: 1, direction: 'ltr', textFormat: 0, textStyle: '',
    children: [{ type: 'text', text: line, format: 0, style: '', mode: 'normal', detail: 0, version: 1 }],
  })
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean)
  return { root: { type: 'root', format: '', indent: 0, version: 1, direction: 'ltr', children: lines.map(paragraph) } }
}

async function upsertCategory(payload: Payload, c: Sub, parent: Id | null) {
  const data = {
    name: c.name,
    slug: c.slug,
    parent: parent ?? null,
    intro: c.intro,
    searchTags: c.searchTags.join(', '),
    seo: { title: c.seoTitle, description: c.seoDescription },
    legacyId: c.legacyId,
  }
  const found = await findOne(payload, 'categories', { legacyId: { equals: c.legacyId } })
  if (found) return (await payload.update({ collection: 'categories', id: found.id, data: data as never })).id
  return (await payload.create({ collection: 'categories', data: data as never })).id
}

async function brandId(payload: Payload, name: string | null, cache: Map<string, Id>) {
  if (!name) return undefined
  if (cache.has(name)) return cache.get(name)
  const found = await findOne(payload, 'brands', { name: { equals: name } })
  const id = found ? found.id : (await payload.create({ collection: 'brands', data: { name, slug: slugify(name) } as never })).id
  cache.set(name, id)
  return id
}

/** Slug do produto: o do menu do site; se já existir noutro produto (ex.: Macro M40 duplicado), acrescenta -2. */
async function productSlug(payload: Payload, base: string, legacyId: number) {
  let slug = base
  for (let n = 2; ; n++) {
    const other = await findOne(payload, 'products', { slug: { equals: slug } })
    if (!other || other.legacyId === legacyId) return slug
    slug = `${base}-${n}`
  }
}

export async function importCatalog(payload: Payload) {
  const subId = new Map<number, Id>()
  // a ordem (arrastar no CMS) não é tocada: as categorias e os produtos novos ficam no fim, pela ordem do ficheiro
  for (const s of catalog.sectors) {
    const sid = await upsertCategory(payload, s, null)
    for (const c of s.subcategories) subId.set(c.legacyId, await upsertCategory(payload, c, sid))
  }

  // cópias antigas (ex.: Macro M40 em "Varredoras aspiradoras"): apaga-as antes de atualizar os originais,
  // que passam a estar nas duas subcategorias. O endereço antigo da cópia redireciona (redirects.json).
  for (const m of catalog.merged || []) {
    const copy = await findOne(payload, 'products', { legacyId: { equals: m.from } })
    if (copy) {
      await payload.delete({ collection: 'products', id: copy.id })
      payload.logger.info(`Catálogo: produto repetido (ID antigo ${m.from}) apagado; fica o ${m.into}, em várias subcategorias.`)
    }
  }

  const brands = new Map<string, Id>()
  for (const p of catalog.products) {
    const data = {
      name: p.name,
      shortText: p.shortText || undefined,
      filterLabel: p.filterLabel || undefined,
      groupLabel: p.group || undefined,
      searchTags: p.searchTags.join(', ') || undefined,
      electric: p.electric,
      h2: p.h2,
      ...(p.used ? { isUsed: true } : {}),
      categories: [p.subcategory, ...(p.alsoIn || [])].map((id) => subId.get(id)!).filter(Boolean),
      brand: await brandId(payload, p.brand, brands),
      legacyCoverUrl: p.cover ? catalog.filesBase + p.cover : undefined,
      _status: 'published',
    }
    const found = await findOne(payload, 'products', { legacyId: { equals: p.legacyId } })
    // texto da página do site atual: só preenche a descrição se ainda estiver vazia (não apaga o que foi escrito no admin)
    const description = p.content && !found?.description ? { description: richText(p.content) } : {}
    if (found) {
      await payload.update({ collection: 'products', id: found.id, data: { ...data, ...description, slug: await productSlug(payload, p.slug, p.legacyId) } as never, draft: false })
    } else {
      await payload.create({
        collection: 'products',
        data: { ...data, ...description, slug: await productSlug(payload, p.slug, p.legacyId), legacyId: p.legacyId } as never,
        draft: false,
      })
    }
  }
  // pesquisa: produtos em destaque por omissão, só se ainda estiver vazio (não apaga escolhas feitas no admin)
  const search = (await payload.findGlobal({ slug: 'search-settings', depth: 0 })) as { featuredProducts?: unknown[] }
  if (!search.featuredProducts?.length) {
    const ids: Id[] = []
    for (const legacyId of catalog.search.featured) {
      const doc = await findOne(payload, 'products', { legacyId: { equals: legacyId } })
      if (doc) ids.push(doc.id)
    }
    await payload.updateGlobal({
      slug: 'search-settings',
      data: { featuredProducts: ids } as never,
    })
  }
  payload.logger.info(`Catálogo: ${catalog.sectors.length} setores, ${subId.size} subcategorias, ${catalog.products.length} produtos, ${brands.size} marcas.`)
}
