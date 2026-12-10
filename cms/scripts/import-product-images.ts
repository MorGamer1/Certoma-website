/**
 * Preenche, em cada produto, a lista "Textos alternativos das imagens": uma linha por imagem da página do produto
 * (src/seed/product-pages.json + a capa), com o sítio onde aparece, o endereço e o texto automático.
 *
 * Nunca apaga o que se escreveu: o texto alternativo de cada linha mantém-se pela chave da imagem ("secção:ficheiro").
 * Linhas de imagens que já não existem na página saem da lista.
 *
 * Usado pelo arranque do Docker quando product-pages.json muda; no PC: npx payload run scripts/import-product-images.ts
 */
import 'dotenv/config'
import { readFileSync } from 'node:fs'
import { getPayload } from 'payload'
import config from '../src/payload.config'
// módulo .mjs partilhado com o gerador do site (allowJs no tsconfig)
import { productImages } from '../src/lib/product-images.mjs'

type Row = { id?: string | null; key?: string | null; place?: string | null; image?: string | null; alt?: string | null; autoAlt?: string | null }
type Media = { url?: string | null } | number | string | null | undefined

const data = JSON.parse(readFileSync(new URL('../src/seed/product-pages.json', import.meta.url), 'utf8')) as {
  filesBase: string
  products: { id: number }[]
}
const byId = new Map(data.products.map((p) => [String(p.id), p]))
const abs = (u: string) => (!u ? '' : /^https?:/.test(u) ? u : data.filesBase + u)

const payload = await getPayload({ config })
const { docs } = await payload.find({ collection: 'products', limit: 1000, depth: 1, draft: true, locale: 'pt', pagination: false })
let changed = 0
for (const doc of docs as unknown as Record<string, unknown>[]) {
  const d = doc.legacyId != null ? byId.get(String(doc.legacyId)) : undefined
  const cover = doc.cover as Media
  const coverUrl = cover && typeof cover === 'object' && cover.url ? cover.url : String(doc.legacyCoverUrl || '')
  const images = (productImages((d || null) as never, String(doc.name || ''), coverUrl, String(doc.shortText || '')) as Row[])
    .map((im) => ({ ...im, image: abs(String(im.image || '')) }))
  const old = new Map(((doc.imageAlts as Row[]) || []).filter((r) => r.key).map((r) => [r.key as string, r]))
  // mantém o id de cada linha que já existia: assim os textos noutras línguas (en) não se perdem
  const rows = images.map((im) => {
    const o = old.get(im.key as string)
    return { ...(o?.id ? { id: o.id } : {}), key: im.key, place: im.place, image: im.image, autoAlt: im.autoAlt, alt: o?.alt || '' }
  })
  const same = rows.length === old.size && rows.every((r) => {
    const o = old.get(r.key as string)
    return o && o.place === r.place && o.image === r.image && o.autoAlt === r.autoAlt
  })
  if (same) continue
  await payload.update({
    collection: 'products', id: doc.id as number, locale: 'pt', draft: false,
    data: { imageAlts: rows } as never,
  })
  changed++
}
console.log(`[certoma-cms] textos alternativos: ${changed} de ${docs.length} produtos atualizados`)
process.exit(0)
