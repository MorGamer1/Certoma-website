import { postgresAdapter } from '@payloadcms/db-postgres'
import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { en } from '@payloadcms/translations/languages/en'
import { pt } from '@payloadcms/translations/languages/pt'
import path from 'path'
import { buildConfig } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

import { AccessKeys } from './collections/AccessKeys'
import { Brands } from './collections/Brands'
import { Categories } from './collections/Categories'
import { CodeBlocks } from './collections/CodeBlocks'
import { Media } from './collections/Media'
import { NewsletterSubscribers } from './collections/NewsletterSubscribers'
import { Pages } from './collections/Pages'
import { Products } from './collections/Products'
import { Redirects } from './collections/Redirects'
import { News } from './collections/News'
import { Catalogs } from './collections/Catalogs'
import { Jobs } from './collections/Jobs'
import { Cvs } from './collections/Cvs'
import { Requests } from './collections/Requests'
import { Users } from './collections/Users'
import { Footer } from './globals/Footer'
import { SiteSettings } from './globals/SiteSettings'
import { UiStrings } from './globals/UiStrings'
import { SearchSettings } from './globals/SearchSettings'
import { ensureOwner } from './lib/ensure-owner'
import { certomaMcp } from './lib/mcp'
import { withSiteNotify, withSiteNotifyGlobal } from './lib/notify-site'

const dirname = path.dirname(fileURLToPath(import.meta.url))

// SQLite por defeito (ficheiro local, zero instalação). Com DATABASE_URL=postgres://... usa Postgres.
const databaseUrl = process.env.DATABASE_URL || 'file:./data/certoma.db'
const db = /^postgres(ql)?:\/\//.test(databaseUrl)
  ? postgresAdapter({ pool: { connectionString: databaseUrl } })
  : sqliteAdapter({
      client: { url: databaseUrl },
      // PAYLOAD_SKIP_PUSH=1: os scripts de importação do arranque (docker/cms-entrypoint.sh) não voltam a sincronizar a
      // estrutura, que o sync-schema.ts acabou de fazer. Sincronizar duas vezes seguidas falhava com "index … already exists"
      // quando há coleções novas (a ferramenta reconstrói a tabela payload_locked_documents_rels).
      push: process.env.PAYLOAD_SKIP_PUSH !== '1',
    })

export default buildConfig({
  admin: {
    user: Users.slug,
    avatar: 'default', // não pede avatares ao Gravatar (evita chamadas externas)
    importMap: { baseDir: path.resolve(dirname) },
    meta: { titleSuffix: ' – Certoma CMS' },
  },
  // withSiteNotify: ao guardar/publicar/apagar, avisa o site para se atualizar logo (ver lib/notify-site.ts)
  collections: [Pages, Products, Categories, News, Catalogs, Jobs, CodeBlocks, Brands, Requests, NewsletterSubscribers, Cvs, Media, Users, AccessKeys, Redirects].map(withSiteNotify),
  globals: [SiteSettings, Footer, UiStrings, SearchSettings].map(withSiteNotifyGlobal),
  localization: {
    locales: [
      { label: 'Português', code: 'pt' },
      { label: 'English', code: 'en' },
    ],
    defaultLocale: 'pt',
    fallback: true, // sem tradução, mostra o português
  },
  i18n: { supportedLanguages: { pt, en }, fallbackLanguage: 'pt' },
  editor: lexicalEditor(),
  // MCP para assistentes de IA (/api/mcp). Chaves e limites: Acessos › Chaves de acesso (ver lib/mcp.ts).
  plugins: [certomaMcp()],
  onInit: ensureOwner,
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db,
  sharp,
})
