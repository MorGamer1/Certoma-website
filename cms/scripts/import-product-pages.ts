/**
 * Passo 5: copia o conteúdo das páginas de produto do site antigo (src/seed/product-pages.json) para os campos
 * do separador "Página do produto" de cada produto no CMS. Daí em diante a página é feita a partir do CMS.
 *
 * - Cada produto só é importado uma vez (marca pageImported). O que se editar depois no CMS nunca é substituído.
 * - A descrição só é substituída se ainda for a versão automática (texto simples do catálogo) ou estiver vazia;
 *   se alguém já a tinha mudado, fica a dele. Vídeo e relacionados: só se estiverem vazios.
 * - As imagens ficam com o endereço do site antigo; para trocar uma, carrega-se um ficheiro no mesmo sítio.
 * - Ao guardar, a lista "Textos alternativos das imagens" atualiza-se sozinha (src/lib/product-alts.ts).
 *
 * Corre no arranque do Docker quando este ficheiro ou product-pages.json mudam; no PC:
 *   npx payload run scripts/import-product-pages.ts
 */
import 'dotenv/config'
import { readFileSync } from 'node:fs'
import { getPayload } from 'payload'
import config from '../src/payload.config'
// módulos .mjs partilhados com o gerador do site (allowJs no tsconfig)
import { htmlToLexical, lexicalToPlain } from '../src/lib/rich-text.mjs'
import { normalizeJsonPage } from '../src/lib/product-page-data.mjs'

type Any = Record<string, any>
const read = (f: string) => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'))
const pages = read('../src/seed/product-pages.json') as { filesBase: string; products: Any[] }
const catalog = read('../src/seed/catalog.json') as { products: Any[]; merged?: { from: number; into: number }[] }
// produtos que eram repetidos no site antigo (ex.: 163 = 10): relacionados que apontavam para a cópia vão para o produto único
const sameAs: Record<string, number> = Object.fromEntries((catalog.merged || []).map((m) => [String(m.from), m.into]))

const abs = (u: string) => (!u ? '' : /^https?:/.test(u) ? u : pages.filesBase + u)
const byLegacy = new Map(pages.products.map((p) => [String(p.id), p]))
const contentOf = new Map(catalog.products.map((p) => [String(p.legacyId), String(p.content || '')]))
const norm = (s: string) => s.replace(/\s+/g, ' ').trim().toLowerCase()
const rich = (html: string) => (html ? htmlToLexical(html).value : null)

const payload = await getPayload({ config })
const { docs } = await payload.find({ collection: 'products', limit: 1000, depth: 0, draft: true, locale: 'pt', pagination: false })
const idOfLegacy = new Map((docs as Any[]).filter((d) => d.legacyId != null).map((d) => [String(d.legacyId), d.id]))
const productId = (legacy: number) => idOfLegacy.get(String(legacy)) ?? idOfLegacy.get(String(sameAs[String(legacy)] ?? ''))

let imported = 0, kept = 0
for (const doc of docs as Any[]) {
  if (doc.pageImported) continue
  const d = doc.legacyId != null ? normalizeJsonPage(byLegacy.get(String(doc.legacyId))) : null
  const data: Any = { pageImported: true }
  if (d) {
    const view = (v: Any) => (v ? [{
      title: v.title,
      imageUrl: abs(v.img),
      points: v.points.map((pt: Any) => ({ x: pt.x, y: pt.y, side: pt.side === 'right' ? 'right' : 'left', title: pt.title, text: rich(pt.html), imageUrl: abs(pt.img) })),
    }] : [])
    Object.assign(data, {
      pageBanner: d.banner ? [{ imageUrl: abs(d.banner) }] : [],
      navCat: d.navCat,
      descTitle: d.descTitle,
      pageSpecs: d.specs.map((s: Any) => ({ value: s.value, label: s.label, note: s.note, iconUrl: abs(s.icon) })),
      slideTitle: d.slideTitle,
      pageSlides: d.slides.map((s: string) => ({ imageUrl: abs(s) })),
      highlightsTitle: d.highlightsTitle,
      pageHighlights: d.highlights.map((h: Any) => ({ imageUrl: abs(h.img), title: h.title, text: rich(h.html) })),
      pageInterior: view(d.interior),
      pageExterior: view(d.exterior),
      pageGallery: d.gallery.map((g: string) => ({ imageUrl: abs(g) })),
      catalogTitle: d.catalogTitle,
    })
    // descrição: só se ainda for a automática (texto do catálogo) ou estiver vazia
    const now = norm(lexicalToPlain(doc.description))
    if (!now || now === norm(contentOf.get(String(doc.legacyId)) || '')) data.description = rich(d.descHtml)
    else { kept++; console.log(`[certoma-cms] ${doc.name}: descrição já editada no CMS, mantida.`) }
    if (!doc.videoUrl && d.video) data.videoUrl = `https://www.youtube.com/watch?v=${d.video}`
    if (!(doc.related || []).length) {
      const rel = [...new Set(d.related.map((k: string) => productId(Number(k.split(':')[1]))).filter((id: unknown) => id != null && id !== doc.id))]
      if (rel.length) data.related = rel
    }
  }
  await payload.update({ collection: 'products', id: doc.id, locale: 'pt', draft: false, data: data as never })
  imported++
}
console.log(`[certoma-cms] páginas de produto: ${imported} produtos importados${kept ? `, ${kept} com a descrição já editada (mantida)` : ''}; ${docs.length - imported} já estavam no CMS.`)
process.exit(0)
