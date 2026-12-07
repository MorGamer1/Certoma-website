/**
 * Só para o Docker: abre o Payload em modo de desenvolvimento para a base de dados SQLite acompanhar os campos
 * (o mesmo que acontece no teu PC com "npm run dev"). Em produção o Payload nunca altera as tabelas sozinho.
 *
 * Se uma alteração apagar dados (ex.: remover um campo), o Drizzle pede confirmação. No container não há ninguém
 * para responder, por isso NÃO aplica nada e o arranque continua com a estrutura antiga. Vê os logs.
 *
 * Quando um campo é removido de propósito, as tabelas dele entram em OBSOLETE_TABLES: são apagadas aqui antes da
 * sincronização, para o Drizzle não ficar parado na pergunta (e não bloquear as alterações seguintes).
 *
 *   NODE_ENV=development npx payload run scripts/sync-schema.ts
 */
import 'dotenv/config'
import { createClient } from '@libsql/client'
import { getPayload } from 'payload'
import config from '../src/payload.config'

// Tabelas de campos removidos (filhas antes das mães). Só SQLite.
const OBSOLETE_TABLES = [
  // 2026-12-07: Definições › Pesquisa perdeu o "Título" e as "Sugestões de pesquisa"
  'search_settings_suggestions_locales',
  'search_settings_suggestions',
  'search_settings_locales',
]
const dbUrl = process.env.DATABASE_URL || 'file:./data/certoma.db'
if (dbUrl.startsWith('file:')) {
  const db = createClient({ url: dbUrl })
  for (const t of OBSOLETE_TABLES) await db.execute(`DROP TABLE IF EXISTS "${t}"`)
  db.close()
}

const payload = await getPayload({ config })
const { totalDocs } = await payload.count({ collection: 'users' })
payload.logger.info(`[certoma-cms] Estrutura da base de dados sincronizada (${totalDocs} utilizador(es)).`)
process.exit(0)
