/**
 * Preenche o CMS com o conteúdo que hoje aparece na recriação: página inicial (setores, categorias, produtos,
 * destaques, rodapé) a partir de src/seed/home-data.json, e as páginas interiores feitas de blocos
 * (contactos, políticas…) a partir de src/seed/inner-pages.json.
 *
 *   npm run seed
 */
import 'dotenv/config'
import { readFileSync } from 'node:fs'
import { getPayload, type Payload } from 'payload'
import config from '../payload.config'
import { slugify } from '../lib/slugify'
import { exampleCodeBlocks } from './code-blocks'
import { importCatalog } from './catalog'

type Data = Record<string, unknown>
type Sector = { legacyId: number; name: string; image: string; menuListTitle: string; menuFilters: string[]; categories: { legacyId: number; name: string }[]; products: Prod[] }
type Prod = { path: string; name: string; shortText: string; cover: string; filterLabel: string; electric: boolean }
type Featured = { path: string; name: string; cover: string; hover: string; electric: boolean }

const seed = JSON.parse(readFileSync(new URL('./home-data.json', import.meta.url), 'utf8')) as {
  filesBase: string
  sectors: Sector[]
  featured: Featured[]
}
const FILES = seed.filesBase

async function uniqueSlug(payload: Payload, collection: 'categories' | 'products', base: string, ownLegacyId?: number) {
  let slug = base || 'item'
  for (let n = 2; ; n++) {
    const { docs } = await payload.find({ collection, where: { slug: { equals: slug } }, limit: 1, depth: 0, draft: true })
    if (!docs[0] || (ownLegacyId !== undefined && (docs[0] as { legacyId?: number }).legacyId === ownLegacyId)) return slug
    slug = `${base}-${n}`
  }
}

// Produtos e páginas têm rascunho/publicado; o seed publica tudo.
const published = (collection: string) => (collection === 'products' ? { _status: 'published' } : {})

async function upsertByLegacyId(payload: Payload, collection: 'categories' | 'products', legacyId: number, data: Data) {
  const { docs } = await payload.find({ collection, where: { legacyId: { equals: legacyId } }, limit: 1, depth: 0, draft: true })
  if (docs[0]) {
    const { slug: _keep, ...rest } = data
    return payload.update({ collection, id: docs[0].id, data: { ...rest, ...published(collection) } as never, draft: false })
  }
  return payload.create({ collection, data: { ...data, legacyId, ...published(collection) } as never, draft: false })
}

async function main() {
  const payload = await getPayload({ config })

  // ---- administrador de desenvolvimento
  const { totalDocs } = await payload.count({ collection: 'users' })
  if (totalDocs === 0) {
    const email = process.env.SEED_ADMIN_EMAIL || 'admin@certoma.local'
    const password = process.env.SEED_ADMIN_PASSWORD || 'certoma-local'
    await payload.create({ collection: 'users', data: { name: 'Administrador', email, password, role: 'admin' } as never })
    payload.logger.info(`Utilizador criado: ${email} / ${password}  (só para desenvolvimento local)`)
  }

  // ---- categorias: setores (nível principal) e subcategorias
  const sectorDocId = new Map<number, number | string>()
  let order = 0
  for (const s of seed.sectors) {
    const doc = await upsertByLegacyId(payload, 'categories', s.legacyId, {
      name: s.name,
      slug: await uniqueSlug(payload, 'categories', slugify(s.name), s.legacyId),
      legacyImageUrl: FILES + s.image,
      menuListTitle: s.menuListTitle,
      menuFilters: s.menuFilters.map((label) => ({ label })),
      order: order++,
      featured: true,
    })
    sectorDocId.set(s.legacyId, doc.id)
    let subOrder = 0
    for (const c of s.categories) {
      await upsertByLegacyId(payload, 'categories', c.legacyId, {
        name: c.name,
        slug: await uniqueSlug(payload, 'categories', slugify(c.name), c.legacyId),
        parent: doc.id,
        order: subOrder++,
      })
    }
  }

  // ---- produtos
  const productId = new Map<string, number | string>() // "9/ravo-r1" -> id
  const featuredPaths = new Set(seed.featured.map((f) => f.path))
  const hoverByPath = new Map(seed.featured.map((f) => [f.path, f.hover]))
  let productOrder = 0
  for (const s of seed.sectors) {
    for (const p of s.products) {
      const [legacy, slug] = p.path.split('/')
      const doc = await upsertByLegacyId(payload, 'products', Number(legacy), {
        name: p.name,
        slug: await uniqueSlug(payload, 'products', slug, Number(legacy)),
        shortText: p.shortText || undefined,
        filterLabel: p.filterLabel || undefined,
        electric: p.electric,
        featured: featuredPaths.has(p.path),
        order: productOrder++,
        categories: [sectorDocId.get(s.legacyId)!],
        legacyCoverUrl: FILES + p.cover,
        legacyHoverUrl: hoverByPath.has(p.path) ? FILES + hoverByPath.get(p.path) : undefined,
      })
      productId.set(p.path, doc.id)
    }
  }
  // destaques que não estão nas listas dos setores
  for (const f of seed.featured) {
    if (productId.has(f.path)) continue
    const [legacy, slug] = f.path.split('/')
    const doc = await upsertByLegacyId(payload, 'products', Number(legacy), {
      name: f.name,
      slug: await uniqueSlug(payload, 'products', slug, Number(legacy)),
      electric: f.electric,
      featured: true,
      order: productOrder++,
      legacyCoverUrl: FILES + f.cover,
      legacyHoverUrl: FILES + f.hover,
    })
    productId.set(f.path, doc.id)
  }

  // ---- catálogo completo: textos das categorias e todos os produtos na sua subcategoria (src/seed/catalog.json)
  await importCatalog(payload)

  // ---- blocos de código de exemplo (ficam disponíveis para usar nas páginas; a página inicial não os usa)
  for (const cb of exampleCodeBlocks) {
    const found = await payload.find({ collection: 'code-blocks', where: { slug: { equals: cb.slug } }, limit: 1, depth: 0 })
    if (found.docs[0]) await payload.update({ collection: 'code-blocks', id: found.docs[0].id, data: cb as never })
    else await payload.create({ collection: 'code-blocks', data: cb as never })
  }

  // ---- página inicial: blocos pela ordem do site
  const home = {
    title: 'Início',
    slug: 'inicio',
    _status: 'published',
    blocks: [
      {
        blockType: 'videoBanner',
        videoUrl: 'https://www.certoma.pt/storage/files/original/DSCF6037_3_6af4b2aeee601.mp4',
        eyebrow: 'INTELIGÊNCIA ARTIFICIAL INTEGRADA',
        heading: 'LAVADORA AUTÓNOMA',
        emphasis: 'RILEY ROBOT',
        buttonLabel: 'Saiba Mais',
        buttonLink: '/produtos/183/riley-robot',
      },
      {
        blockType: 'videoBanner',
        videoUrl: 'https://www.certoma.pt/storage/files/original/Sequencia_01_10_6af5aff952c60.mp4',
        eyebrow: '1986 - 2026',
        heading: 'A QUALIDADE APROXIMA-NOS\nHÁ 40 ANOS',
        buttonLabel: 'Saiba Mais',
        buttonLink: '/sobre-nos',
      },
      { blockType: 'categorySlider', categories: seed.sectors.map((s) => sectorDocId.get(s.legacyId)!) },
      { blockType: 'featuredProducts', title: 'Destaques', products: seed.featured.map((f) => productId.get(f.path)!) },
      {
        blockType: 'discover',
        title: 'Descubra o nosso mundo',
        buttonLabel: 'Saiba Mais',
        buttonLink: '/sobre-nos',
        legacyImageUrl: FILES + 'DescubraMundoCertoma_6475f6f9537c6.jpg',
      },
    ],
  }
  const existing = await payload.find({ collection: 'pages', where: { slug: { equals: 'inicio' } }, limit: 1, depth: 0, draft: true })
  if (existing.docs[0]) await payload.update({ collection: 'pages', id: existing.docs[0].id, data: home as never, draft: false })
  else await payload.create({ collection: 'pages', data: home as never, draft: false })

  // ---- páginas interiores feitas de blocos (contactos, políticas…): src/seed/inner-pages.json
  //      O mesmo ficheiro é lido por ../build-pages.mjs quando não há CMS ligado.
  const inner = JSON.parse(readFileSync(new URL('./inner-pages.json', import.meta.url), 'utf8')) as { pages: Data[] }
  for (const page of inner.pages) {
    const found = await payload.find({ collection: 'pages', where: { slug: { equals: page.slug as string } }, limit: 1, depth: 0, draft: true })
    if (found.docs[0]) await payload.update({ collection: 'pages', id: found.docs[0].id, data: page as never, draft: false })
    else await payload.create({ collection: 'pages', data: page as never, draft: false })
  }

  // ---- definições, rodapé e textos fixos
  await payload.updateGlobal({
    slug: 'site-settings',
    data: {
      companyName: 'Certoma - Comércio Técnico De Máquinas Lda',
      emails: { commercial: 'vendas@certoma.pt', marketing: 'marketing@certoma.pt', finance: 'contabilidade@certoma.pt', support: 'posvenda@certoma.pt' },
    } as never,
  })
  await payload.updateGlobal({
    slug: 'footer',
    data: {
      linkGroups: [
        { title: 'Serviços', links: [{ label: 'Assistência e Manutenção', url: '/assistencia-e-manutenção' }, { label: 'Aluguer Operacional', url: '/aluguer-operacional' }] },
        {
          title: 'Informações',
          links: [
            { label: 'Notícias', url: '/noticias' },
            { label: 'Catálogos', url: '/catalogos' },
            { label: 'Marcas', url: '/sobre-nos#brands' },
            { label: 'Campanhas', url: '/campanhas' },
            { label: 'Avaliação de fornecedores', url: '/avaliacao-de-fornecedores' },
          ],
        },
      ],
      newsletterText: 'Subscreva a nossa newsletter',
      complaintsBookUrl: 'https://www.livroreclamacoes.pt/INICIO/',
      copyright: '© Copyright 2023 Certoma - Comércio Técnico De Máquinas Lda | Todos os direitos reservados.',
    } as never,
  })
  await payload.updateGlobal({
    slug: 'ui-strings',
    data: { strings: [{ key: 'button.learnMore', value: 'Saiba Mais' }, { key: 'button.requestQuote', value: 'Pedir Orçamento' }] } as never,
  })

  const counts = await Promise.all(
    (['categories', 'products', 'pages', 'code-blocks'] as const).map(async (c) => `${c}: ${(await payload.count({ collection: c })).totalDocs}`),
  )
  payload.logger.info(`Seed concluído (${counts.join(', ')}).`)
  await payload.destroy()
}

// Top-level await: o "payload run" só espera pelo que for aguardado aqui.
try {
  await main()
} catch (err) {
  console.error(err)
  process.exit(1)
}
