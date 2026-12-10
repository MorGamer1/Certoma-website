/**
 * Passo 8: cria no CMS as notícias e os catálogos lidos do site antigo (src/seed/content-passo8.json).
 *
 * - Só cria o que ainda não existe (procura pelo "ID no site antigo"); nunca altera o que já está no CMS.
 * - Imagens ficam com o endereço do site antigo (trocar por ficheiros antes do lançamento: nota 15 do vault).
 *
 * Corre no arranque do Docker quando este ficheiro ou o JSON mudam; no PC:
 *   npx payload run scripts/import-content-passo8.ts
 */
import 'dotenv/config'
import { readFileSync } from 'node:fs'
import { getPayload } from 'payload'
import config from '../src/payload.config'
// módulo .mjs partilhado com o gerador do site (allowJs no tsconfig)
import { htmlToLexical } from '../src/lib/rich-text.mjs'

type Any = Record<string, any>
const seed = JSON.parse(readFileSync(new URL('../src/seed/content-passo8.json', import.meta.url), 'utf8')) as {
  news: Any[]; catalogs: Any[]
}

const payload = await getPayload({ config })
const exists = async (collection: 'news' | 'catalogs', legacyId: number) =>
  (await payload.find({ collection, where: { legacyId: { equals: legacyId } }, limit: 1, depth: 0, pagination: false })).docs.length > 0

let created = 0
for (const n of seed.news) {
  if (await exists('news', n.legacyId)) continue
  await payload.create({
    collection: 'news',
    locale: 'pt',
    data: {
      online: n.online !== false, // sem texto: entra desligada
      title: n.title,
      slug: n.slug,
      date: `${n.date}T12:00:00.000Z`,
      cover: n.coverUrl ? [{ imageUrl: n.coverUrl }] : [],
      body: htmlToLexical(n.bodyHtml).value,
      gallery: (n.gallery || []).map((g: Any) => ({ imageUrl: g.imageUrl })),
      legacyId: n.legacyId,
    } as never,
  })
  created++
}
for (const c of seed.catalogs) {
  if (await exists('catalogs', c.legacyId)) continue
  await payload.create({
    collection: 'catalogs',
    locale: 'pt',
    data: { online: true, name: c.name, slug: c.slug, coverUrl: c.coverUrl, legacyId: c.legacyId } as never,
  })
  created++
}
console.log(`[certoma-cms] passo 8: ${created} criados (notícias e catálogos do site antigo); os que já existiam ficaram como estão.`)
process.exit(0)
