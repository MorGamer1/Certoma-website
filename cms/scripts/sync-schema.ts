/**
 * Só para o Docker: abre o Payload em modo de desenvolvimento para a base de dados SQLite acompanhar os campos
 * (o mesmo que acontece no teu PC com "npm run dev"). Em produção o Payload nunca altera as tabelas sozinho.
 *
 * Se uma alteração apagar dados (ex.: remover um campo), o Drizzle pede confirmação. No container não há ninguém
 * para responder, por isso NÃO aplica nada e o arranque continua com a estrutura antiga. Vê os logs.
 *
 * Quando um campo é removido de propósito, as tabelas dele entram em OBSOLETE_TABLES: são apagadas aqui antes da
 * sincronização, para o Drizzle não ficar parado na pergunta (e não bloquear as alterações seguintes).
 * O mesmo para colunas: ver OLD_ORDER_COLUMNS.
 *
 *   NODE_ENV=development npx payload run scripts/sync-schema.ts
 */
import 'dotenv/config'
import { createClient } from '@libsql/client'
import { existsSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { getPayload } from 'payload'
import { generateNKeysBetween } from 'payload/shared'
import config from '../src/payload.config'

// Tabelas de campos removidos (filhas antes das mães). Só SQLite.
const OBSOLETE_TABLES = [
  // 2026-12-07: Definições › Pesquisa perdeu o "Título" e as "Sugestões de pesquisa"
  'search_settings_suggestions_locales',
  'search_settings_suggestions',
  'search_settings_locales',
]
// 2026-12-09: a "Ordem" em número das categorias e dos produtos passou a ordem por arrastar (Payload "orderable").
// Antes da sincronização: guarda a ordem antiga num ficheiro e apaga as colunas (senão o Drizzle fica parado a
// perguntar se é uma coluna nova ou renomeada). Depois da sincronização: converte-a para as novas chaves de ordem.
const OLD_ORDER_COLUMNS: [string, string][] = [['categories', 'order'], ['products', 'order'], ['_products_v', 'version_order']]

const dbUrl = process.env.DATABASE_URL || 'file:./data/certoma.db'
const isFile = dbUrl.startsWith('file:')
const migrationFile = join(dirname(dbUrl.replace(/^file:/, '')), '.order-migration.json')

if (isFile) {
  const db = createClient({ url: dbUrl })
  for (const t of OBSOLETE_TABLES) await db.execute(`DROP TABLE IF EXISTS "${t}"`)
  const columns = async (t: string) => (await db.execute(`PRAGMA table_info("${t}")`)).rows.map((r) => String(r.name))
  if ((await columns('categories')).includes('order')) {
    const cats = (await db.execute('SELECT id, parent_id AS parent, "order" AS o FROM categories')).rows
    const prods = (await db.execute(
      'SELECT p.id, p."order" AS o, (SELECT r.categories_id FROM products_rels r WHERE r.parent_id = p.id AND r.path = \'categories\' ORDER BY r."order" LIMIT 1) AS cat FROM products p',
    )).rows
    writeFileSync(migrationFile, JSON.stringify({ cats, prods }))
    for (const [t, c] of OLD_ORDER_COLUMNS) if ((await columns(t)).includes(c)) await db.execute(`ALTER TABLE "${t}" DROP COLUMN "${c}"`)
  }
  db.close()
}

// Drizzle Kit (SQLite): quando reconstrói uma tabela (ex.: uma relação nova numa tabela com dados ficou sem chave
// estrangeira na 1.ª sincronização e é refeita na 2.ª), repete os CREATE INDEX dessa tabela e falha com "index …
// already exists" — a sincronização fica a meio e todas as seguintes falham. Aqui os CREATE INDEX passam a
// "IF NOT EXISTS" (o repetido não faz nada). Só neste script; o CMS em produção nunca altera tabelas.
if (isFile) {
  const probe = createClient({ url: dbUrl })
  const proto = Object.getPrototypeOf(probe) as { execute: (stmt: unknown, ...rest: unknown[]) => unknown; __certomaIdx?: boolean }
  probe.close()
  if (!proto.__certomaIdx) {
    const original = proto.execute
    const fix = (q: string) => q.replace(/^(\s*CREATE (?:UNIQUE )?INDEX )(?!IF NOT EXISTS)/i, '$1IF NOT EXISTS ')
    proto.execute = function (stmt: unknown, ...rest: unknown[]) {
      if (typeof stmt === 'string') stmt = fix(stmt)
      else if (stmt && typeof (stmt as { sql?: unknown }).sql === 'string') stmt = { ...(stmt as object), sql: fix((stmt as { sql: string }).sql) }
      return original.call(this, stmt, ...rest)
    }
    proto.__certomaIdx = true
  }
}

const payload = await getPayload({ config })

if (isFile && existsSync(migrationFile)) {
  type Row = { id: number; parent?: number | null; o?: number | null; cat?: number | null }
  const { cats, prods } = JSON.parse(readFileSync(migrationFile, 'utf8')) as { cats: Row[]; prods: Row[] }
  const byOrder = (a: Row, b: Row) => (a.o ?? 0) - (b.o ?? 0) || a.id - b.id
  const db = createClient({ url: dbUrl })
  const setKeys = async (table: string, column: string, rows: Row[]) => {
    const keys = generateNKeysBetween(null, null, rows.length)
    for (let i = 0; i < rows.length; i++) await db.execute({ sql: `UPDATE "${table}" SET "${column}" = ? WHERE id = ?`, args: [keys[i], rows[i].id] })
  }
  // lista das Categorias: setores primeiro (pela ordem antiga), depois as subcategorias de cada setor
  const sectors = cats.filter((c) => !c.parent).sort(byOrder)
  const subsOf = (id: number) => cats.filter((c) => c.parent === id).sort(byOrder)
  await setKeys('categories', '_order', [...sectors, ...sectors.flatMap((s) => subsOf(s.id)), ...cats.filter((c) => c.parent && !sectors.some((s) => s.id === c.parent))])
  for (const s of sectors) await setKeys('categories', '_categories_subcategories_order', subsOf(s.id))
  // produtos: ordem dentro da sua (primeira) subcategoria
  for (const catId of [...new Set(prods.map((p) => p.cat).filter((c) => c != null))]) {
    await setKeys('products', '_products_products_order', prods.filter((p) => p.cat === catId).sort(byOrder))
  }
  db.close()
  unlinkSync(migrationFile)
  payload.logger.info(`[certoma-cms] Ordem antiga convertida para ordem por arrastar (${cats.length} categorias, ${prods.length} produtos).`)
}

const { totalDocs } = await payload.count({ collection: 'users' })
payload.logger.info(`[certoma-cms] Estrutura da base de dados sincronizada (${totalDocs} utilizador(es)).`)
process.exit(0)
