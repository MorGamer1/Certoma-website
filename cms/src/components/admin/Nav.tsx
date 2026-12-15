/**
 * Menu lateral do redesign (Penpot: "Sidebar"). Substitui o menu por defeito do Payload.
 * Só mostra o que a conta pode ver (as mesmas regras do menu original: visibleEntities + permissões de leitura).
 */
import type { ServerProps } from 'payload'
import React from 'react'
import type { IconName } from './Icon'
import { NavClient, type NavGroupData } from './NavClient'

type Item = { label: string; icon: IconName; collection?: string; global?: string; view?: string; count?: 'requestsNew' | 'products'; aviso?: boolean }
type Group = { label: string | null; items: Item[] }

const GROUPS: Group[] = [
  { label: null, items: [{ label: 'Painel', icon: 'grid', view: '' }] },
  {
    label: 'Conteúdo',
    items: [
      { label: 'Páginas', icon: 'page', collection: 'pages' },
      { label: 'Produtos', icon: 'box', collection: 'products', count: 'products' },
      { label: 'Categorias', icon: 'tree', collection: 'categories' },
      { label: 'Notícias', icon: 'news', collection: 'news' },
      { label: 'Catálogos', icon: 'book', collection: 'catalogs' },
      { label: 'Perguntas frequentes', icon: 'faq', collection: 'faqs' },
      { label: 'Ofertas de emprego', icon: 'brief', collection: 'jobs' },
      { label: 'Blocos de código', icon: 'code', collection: 'code-blocks' },
      { label: 'Marcas', icon: 'tag', collection: 'brands' },
    ],
  },
  {
    label: 'Pedidos',
    items: [
      { label: 'Pedidos', icon: 'inbox', collection: 'requests', count: 'requestsNew' },
      { label: 'Newsletter', icon: 'mail', collection: 'newsletter-subscribers' },
      { label: 'CV recebidos', icon: 'file', collection: 'cvs' },
    ],
  },
  {
    label: 'Sistema',
    items: [
      { label: 'Ficheiros', icon: 'image', collection: 'media' },
      { label: 'Utilizadores', icon: 'users', collection: 'users' },
      { label: 'Chaves de acesso', icon: 'key', collection: 'access-keys' },
      { label: 'Redirecionamentos', icon: 'redirect', collection: 'redirects' },
      { label: 'Definições', icon: 'gear', global: 'site-settings' },
    ],
  },
]

// Sub-secções de "Definições" (Penpot: "Definições do site" › Secções)
const SETTINGS = [
  { label: 'Empresa e contactos', global: 'site-settings' },
  { label: 'Rodapé', global: 'footer' },
  { label: 'Textos da interface', global: 'ui-strings' },
  { label: 'Pesquisa', global: 'search-settings' },
  { label: 'Análise e cookies', global: 'analytics' },
]

const ROLE: Record<string, string> = { owner: 'Proprietário', admin: 'Administrador', editor: 'Editor' }

type Props = ServerProps & { visibleEntities?: { collections: string[]; globals: string[] } }

export async function CertomaNav(props: Props) {
  const { payload, permissions, user, visibleEntities } = props
  const adminRoute = payload.config.routes.admin
  const canCol = (slug: string) =>
    Boolean(visibleEntities?.collections.includes(slug) && (permissions?.collections as Record<string, { read?: boolean }> | undefined)?.[slug]?.read)
  const canGlob = (slug: string) =>
    Boolean(visibleEntities?.globals.includes(slug) && (permissions?.globals as Record<string, { read?: boolean }> | undefined)?.[slug]?.read)

  const count = async (collection: string, where?: Record<string, unknown>) => {
    try {
      const r = await payload.count({ collection: collection as never, where: where as never, user, overrideAccess: false })
      return r.totalDocs
    } catch {
      return undefined
    }
  }
  const counts = {
    requestsNew: canCol('requests') ? await count('requests', { status: { equals: 'new' } }) : undefined,
    products: canCol('products') ? await count('products') : undefined,
  }

  const groups: NavGroupData[] = GROUPS.map((g) => ({
    label: g.label,
    items: g.items
      .filter((it) => (it.collection ? canCol(it.collection) : it.global ? canGlob(it.global) : true))
      .map((it) => ({
        label: it.label,
        icon: it.icon,
        href: it.collection
          ? `${adminRoute}/collections/${it.collection}`
          : it.global
            ? `${adminRoute}/globals/${it.global}`
            : `${adminRoute}${it.view ?? ''}`,
        exact: it.view === '',
        badge: it.count ? counts[it.count] : undefined,
        badgeAccent: it.count === 'requestsNew',
        aviso: it.aviso,
        matchPrefixes: it.global === 'site-settings' ? SETTINGS.map((s) => `${adminRoute}/globals/${s.global}`) : undefined,
      })),
  })).filter((g) => g.items.length > 0)

  const u = user as { name?: string; email?: string; role?: string } | null
  const name = u?.name || u?.email || 'Conta'
  const initials = name
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('')

  return (
    <NavClient
      accountHref={`${adminRoute}/account`}
      groups={groups}
      logoutHref={`${adminRoute}${payload.config.admin.routes.logout}`}
      siteHref={process.env.SITE_URL || process.env.PREVIEW_URL || 'https://certoma.navegamoreira.casa'}
      user={{ name, initials, role: ROLE[u?.role ?? ''] ?? '' }}
    />
  )
}

export default CertomaNav
