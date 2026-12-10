/**
 * Mantém a lista "Textos alternativos das imagens" de um produto igual às imagens da página dele:
 * sempre que o produto é guardado, há uma linha por imagem (capa, banner, carrossel, destaques, interior, exterior,
 * galeria), com o sítio onde aparece e o texto automático. Imagem nova = linha nova; imagem tirada = linha sai.
 *
 * Nunca apaga o que se escreveu: cada linha é reconhecida pela chave da imagem ("secção:ficheiro") e mantém o id,
 * por isso o texto alternativo escrito (em todas as línguas) fica.
 */
import type { CollectionBeforeChangeHook } from 'payload'
// módulos .mjs partilhados com o gerador do site (allowJs no tsconfig)
import { productImages } from './product-images.mjs'
import { hasCmsPage, pageDataFromCms } from './product-page-data.mjs'

type Row = { id?: string | null; key?: string | null; alt?: string | null }
type Any = Record<string, any>

/** Ids das imagens carregadas usadas na página (para ir buscar os endereços de uma vez). */
function uploadIds(doc: Any): (string | number)[] {
  const ids: (string | number)[] = []
  const take = (m: unknown) => { if (m != null && typeof m !== 'object') ids.push(m as string | number) }
  take(doc.cover)
  for (const r of doc.pageBanner || []) take(r.image)
  for (const r of doc.pageSlides || []) take(r.image)
  for (const r of doc.pageHighlights || []) take(r.image)
  for (const r of doc.pageGallery || []) take(r.image)
  for (const v of [...(doc.pageInterior || []), ...(doc.pageExterior || [])]) {
    take(v.image)
    for (const pt of v.points || []) take(pt.image)
  }
  return [...new Set(ids)]
}

export const syncImageAlts: CollectionBeforeChangeHook = async ({ data, originalDoc, req }) => {
  const doc: Any = { ...(originalDoc || {}), ...(data || {}) }
  if (!hasCmsPage(doc)) return data // produto ainda sem página no CMS: a lista fica como está

  const ids = uploadIds(doc)
  const urls = new Map<string, string>()
  if (ids.length) {
    const { docs } = await req.payload.find({ collection: 'media', where: { id: { in: ids } }, limit: ids.length, depth: 0, pagination: false, req })
    for (const m of docs as Any[]) if (m.url) urls.set(String(m.id), m.url)
  }
  const media = (m: unknown, fallback = '') =>
    m && typeof m === 'object' ? ((m as Any).url || fallback) : m != null ? urls.get(String(m)) || fallback : fallback

  const d = pageDataFromCms(doc, media)
  const name = String(doc.name || '')
  const images = productImages(d, name, media(doc.cover, doc.legacyCoverUrl || ''), String(doc.shortText || '')) as Any[]

  const current: Row[] = (data && Array.isArray(data.imageAlts) ? data.imageAlts : originalDoc?.imageAlts) || []
  const old = new Map(current.filter((r) => r && r.key).map((r) => [r.key as string, r]))
  const seen = new Set<string>()
  data.imageAlts = images
    .filter((im) => !seen.has(im.key) && seen.add(im.key))
    .map((im) => {
      const o = old.get(im.key)
      return { ...(o?.id ? { id: o.id } : {}), key: im.key, place: im.place, image: im.image, autoAlt: im.autoAlt, alt: o?.alt || '' }
    })
  return data
}
