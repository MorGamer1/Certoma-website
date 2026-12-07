/**
 * Importa só o catálogo (src/seed/catalog.json): categorias com textos SEO e os produtos nas suas subcategorias.
 * Usado pelo arranque do Docker quando o catalog.json muda; no PC: npx payload run scripts/import-catalog.ts
 * Atualiza pelo ID do site antigo: os campos que o catálogo define (nome, textos SEO, categoria, grupo, filtro…)
 * voltam aos valores do ficheiro; o resto (descrição, imagens carregadas, destaques…) fica como está.
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import { importCatalog } from '../src/seed/catalog'

const payload = await getPayload({ config })
await importCatalog(payload)
process.exit(0)
