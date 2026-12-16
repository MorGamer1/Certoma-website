import { withAudit } from './lib/audit'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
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
import { Faqs } from './collections/Faqs'
import { PageTemplates } from './collections/PageTemplates'
import { Catalogs } from './collections/Catalogs'
import { Jobs } from './collections/Jobs'
import { Cvs } from './collections/Cvs'
import { Requests } from './collections/Requests'
import { Users } from './collections/Users'
import { Footer } from './globals/Footer'
import { Analytics } from './globals/Analytics'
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

// Edição em massa em cartões (em vez do seletor de campos do Payload): ver components/admin/BulkEdit.tsx
const withBulkCards = <C extends { slug: string; admin?: any }>(c: C): C => ({
  ...c,
  admin: {
    ...c.admin,
    components: {
      ...c.admin?.components,
      beforeListTable: [...(c.admin?.components?.beforeListTable ?? []), { path: '/components/admin/BulkEdit#BulkEdit', clientProps: { collectionSlug: c.slug } }],
    },
  },
})

export default buildConfig({
  admin: {
    user: Users.slug,
    avatar: 'default', // não pede avatares ao Gravatar (evita chamadas externas)
    importMap: { baseDir: path.resolve(dirname) },
    meta: { titleSuffix: ' – Certoma CMS' },
    // Redesign (Penpot "CMS CERTOMA WEBSITE DESIGN"): versões escura, clara e preto e branco (botões no topo).
    theme: 'all', // Escuro (por defeito) ou Claro, no botão do topo
    dateFormat: 'dd.MM.yyyy, HH:mm',
    components: {
      Nav: '/components/admin/Nav#CertomaNav',
      actions: ['/components/admin/HeaderActions#HeaderActions'],
      graphics: { Logo: '/components/admin/Login#Logo', Icon: '/components/admin/Login#LogoIcon' },
      beforeLogin: ['/components/admin/Login#BeforeLogin'],
      afterLogin: ['/components/admin/Login#AfterLogin'],
      views: {
        dashboard: { Component: '/components/admin/Dashboard#Dashboard' },
      },
    },
  },
  // withSiteNotify: ao guardar/publicar/apagar, avisa o site para se atualizar logo (ver lib/notify-site.ts)
  collections: [Pages, Products, Categories, News, Catalogs, Faqs, Jobs, PageTemplates, CodeBlocks, Brands, Requests, NewsletterSubscribers, Cvs, Media, Users, AccessKeys, Redirects].map(withAudit).map(withSiteNotify).map(withBulkCards),
  globals: [SiteSettings, Analytics, Footer, UiStrings, SearchSettings].map(withSiteNotifyGlobal),
  localization: {
    locales: [
      { label: 'Português', code: 'pt' },
      { label: 'English', code: 'en' },
    ],
    defaultLocale: 'pt',
    fallback: true, // sem tradução, mostra o português
  },
  i18n: {
    // só português: o redesign está todo em PT-PT (com o telemóvel em inglês o admin aparecia em inglês)
    supportedLanguages: { pt },
    fallbackLanguage: 'pt',
    // O Payload traz português do Brasil; estes textos ficam em português de Portugal (como no redesign).
    translations: {
      pt: {
        authentication: {
          login: 'Entrar',
          forgotPassword: 'Esqueci-me da palavra-passe',
          forgotPasswordQuestion: 'Esqueci-me da palavra-passe',
          changePassword: 'Mudar a palavra-passe',
          confirmPassword: 'Confirmar a palavra-passe',
          newPassword: 'Nova palavra-passe',
          resetPassword: 'Repor a palavra-passe',
          resetYourPassword: 'Repor a sua palavra-passe',
          emailOrPasswordIncorrect: 'O email ou a palavra-passe estão errados.',
        },
        general: {
          password: 'Palavra-passe',
          newPassword: 'Nova palavra-passe',
          createNew: 'Criar novo',
          save: 'Guardar',
          saveChanges: 'Guardar alterações',
          searchBy: 'Procurar por {{label}}',
          selectValue: 'Escolher…',
          leaveWithoutSaving: 'Sair sem guardar',
          duplicateWithoutSaving: 'Duplicar sem guardar as alterações',
        },
        fields: { saveChanges: 'Guardar alterações' },
        version: { saveDraft: 'Guardar rascunho' },
      },
    },
  },
  editor: lexicalEditor(),
  // MCP para assistentes de IA (/api/mcp). Chaves e limites: Acessos › Chaves de acesso (ver lib/mcp.ts).
  plugins: [certomaMcp()],
  onInit: ensureOwner,
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db,
  sharp,
})
