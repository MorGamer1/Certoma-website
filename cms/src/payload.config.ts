import { postgresAdapter } from '@payloadcms/db-postgres'
import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { en } from '@payloadcms/translations/languages/en'
import { pt } from '@payloadcms/translations/languages/pt'
import path from 'path'
import { buildConfig } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

import { Brands } from './collections/Brands'
import { Categories } from './collections/Categories'
import { CodeBlocks } from './collections/CodeBlocks'
import { Media } from './collections/Media'
import { NewsletterSubscribers } from './collections/NewsletterSubscribers'
import { Pages } from './collections/Pages'
import { Products } from './collections/Products'
import { Redirects } from './collections/Redirects'
import { Requests } from './collections/Requests'
import { Users } from './collections/Users'
import { Footer } from './globals/Footer'
import { SiteSettings } from './globals/SiteSettings'
import { UiStrings } from './globals/UiStrings'
import { SearchSettings } from './globals/SearchSettings'
import { withSiteNotify, withSiteNotifyGlobal } from './lib/notify-site'

const dirname = path.dirname(fileURLToPath(import.meta.url))

// SQLite por defeito (ficheiro local, zero instalação). Com DATABASE_URL=postgres://... usa Postgres.
const databaseUrl = process.env.DATABASE_URL || 'file:./data/certoma.db'
const db = /^postgres(ql)?:\/\//.test(databaseUrl)
  ? postgresAdapter({ pool: { connectionString: databaseUrl } })
  : sqliteAdapter({ client: { url: databaseUrl } })

export default buildConfig({
  admin: {
    user: Users.slug,
    avatar: 'default', // não pede avatares ao Gravatar (evita chamadas externas)
    importMap: { baseDir: path.resolve(dirname) },
    meta: { titleSuffix: ' – Certoma CMS' },
  },
  // withSiteNotify: ao guardar/publicar/apagar, avisa o site para se atualizar logo (ver lib/notify-site.ts)
  collections: [Pages, Products, Categories, CodeBlocks, Brands, Requests, NewsletterSubscribers, Media, Users, Redirects].map(withSiteNotify),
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
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db,
  sharp,
})
