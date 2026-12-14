/**
 * Página "inicio-new" (proposta de nova página inicial, 2026-12-14): cria no CMS os blocos de código e a página,
 * a partir de src/seed/home-new.mjs.
 *
 * - Blocos de código: cria os que faltam. Um bloco que já existe só é atualizado se ninguém o mudou no CMS desde a
 *   última vez que este script o escreveu (guarda uma impressão digital em data/.home-new-state.json). Se foi
 *   mudado no CMS, fica como está e aparece um aviso no registo.
 * - Página "inicio-new": só é criada se ainda não existir (publicada). Depois edita-se no CMS; o script não lhe toca.
 *
 * Corre no arranque do Docker quando este ficheiro ou home-new.mjs mudam; no PC:
 *   npx payload run scripts/import-home-new.ts
 */
import 'dotenv/config'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { getPayload } from 'payload'
import config from '../src/payload.config'
// módulo .mjs partilhado com o gerador do site (allowJs no tsconfig)
import { homeNewCodeBlocks, homeNewPage } from '../src/seed/home-new.mjs'

type Any = Record<string, any>
const STATE_FILE = 'data/.home-new-state.json'
const CODE_FIELDS = ['name', 'description', 'html', 'css', 'js', 'fields'] as const

/** Impressão digital do código de um bloco (o que este script escreve). */
const fingerprint = (cb: Any) =>
  createHash('sha1').update(JSON.stringify(CODE_FIELDS.map((k) => String(cb[k] ?? '')))).digest('hex')

const state: { blocks: Record<string, string> } = existsSync(STATE_FILE)
  ? JSON.parse(readFileSync(STATE_FILE, 'utf8'))
  : { blocks: {} }

const payload = await getPayload({ config })
const ids = new Map<string, number | string>()
const log: string[] = []

for (const cb of homeNewCodeBlocks as Any[]) {
  const data = Object.fromEntries(CODE_FIELDS.map((k) => [k, cb[k]]).concat([['slug', cb.slug]]))
  const wanted = fingerprint(cb)
  const found = (await payload.find({ collection: 'code-blocks', where: { slug: { equals: cb.slug } }, limit: 1, depth: 0 })).docs[0] as Any | undefined
  if (!found) {
    const doc = await payload.create({ collection: 'code-blocks', data: data as never })
    ids.set(cb.slug, doc.id)
    state.blocks[cb.slug] = wanted
    log.push(`criado: ${cb.name}`)
    continue
  }
  ids.set(cb.slug, found.id)
  const current = fingerprint(found)
  if (current === wanted) {
    state.blocks[cb.slug] = wanted
  } else if (state.blocks[cb.slug] && current === state.blocks[cb.slug]) {
    await payload.update({ collection: 'code-blocks', id: found.id, data: data as never })
    state.blocks[cb.slug] = wanted
    log.push(`atualizado: ${cb.name}`)
  } else {
    log.push(`AVISO: "${cb.name}" foi mudado no CMS; a versão nova do ficheiro não o substituiu`)
  }
}

const existing = await payload.find({ collection: 'pages', where: { slug: { equals: homeNewPage.slug } }, limit: 1, depth: 0, draft: true })
if (!existing.docs.length) {
  await payload.create({
    collection: 'pages',
    locale: 'pt',
    draft: false,
    data: {
      title: homeNewPage.title,
      slug: homeNewPage.slug,
      showInMenu: false,
      _status: 'published',
      seo: homeNewPage.seo,
      blocks: (homeNewPage.blocks as Any[]).map((b) => ({ blockType: 'codeBlock', block: ids.get(b.block), data: b.data })),
    } as never,
  })
  log.push(`página criada: /${homeNewPage.slug}`)
}

mkdirSync('data', { recursive: true })
writeFileSync(STATE_FILE, JSON.stringify(state, null, 2) + '\n', 'utf8')
console.log(`[certoma-cms] início novo: ${log.length ? log.join('; ') : 'nada a mudar'}`)
process.exit(0)
