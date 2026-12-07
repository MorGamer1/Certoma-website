/**
 * Só para o Docker: abre o Payload em modo de desenvolvimento para a base de dados SQLite acompanhar os campos
 * (o mesmo que acontece no teu PC com "npm run dev"). Em produção o Payload nunca altera as tabelas sozinho.
 *
 * Se uma alteração apagar dados (ex.: remover um campo), o Drizzle pede confirmação. No container não há ninguém
 * para responder, por isso NÃO aplica nada e o arranque continua com a estrutura antiga. Vê os logs.
 *
 *   NODE_ENV=development npx payload run scripts/sync-schema.ts
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const payload = await getPayload({ config })
const { totalDocs } = await payload.count({ collection: 'users' })
payload.logger.info(`[certoma-cms] Estrutura da base de dados sincronizada (${totalDocs} utilizador(es)).`)
process.exit(0)
