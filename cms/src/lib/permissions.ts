/**
 * Permissões por tipo de conteúdo (catálogo + regras). Código PURO: sem Payload, sem base de dados, para o poderem
 * usar o servidor (access.ts), o admin (tabela de permissões, botões escondidos) e os testes (tests/permissions.test.mjs).
 *
 * Modelo:
 *  - Papéis: owner (Proprietário) e admin (Administrador) têm sempre acesso total ao conteúdo; editor segue a tabela
 *    que o administrador lhe define (campo "permissions" da conta).
 *  - Ações por tipo de conteúdo: ver (read), criar, editar (update), apagar (delete) e publicar (publish).
 *    "Publicar" só existe onde há rascunhos (Páginas, Produtos): sem ele, a pessoa grava rascunhos e um administrador publica.
 *  - Uma chave de acesso (API/MCP) tem a sua própria tabela ("limits") e o resultado é sempre a INTERSEÇÃO
 *    da conta com a chave: a chave nunca faz mais do que a conta.
 *  - Fora desta tabela ficam, de propósito, só para Proprietário/Administrador: contas, chaves de acesso e blocos de código
 *    (executam código no site público).
 */

export const ACTIONS = ['read', 'create', 'update', 'delete', 'publish'] as const
export type Action = (typeof ACTIONS)[number]
export type Grant = Partial<Record<Action, boolean>>
export type Matrix = Record<string, Grant>
export type Role = 'owner' | 'admin' | 'editor'

export const ROLES: Role[] = ['owner', 'admin', 'editor']

export const ACTION_LABELS: Record<Action, string> = {
  read: 'Ver',
  create: 'Criar',
  update: 'Editar',
  delete: 'Apagar',
  publish: 'Publicar',
}

export type Resource = {
  slug: string
  kind: 'collection' | 'global'
  label: string
  group: string
  /** Ações que fazem sentido neste conteúdo. */
  actions: Action[]
  /** Tem rascunhos: só aqui existe "Publicar". */
  drafts?: boolean
  /** Contém dados pessoais (pedidos, newsletter, CV). */
  personal?: boolean
  /** O que um cliente MCP pode fazer com ele (as restantes ações só existem na API e no admin). */
  mcp?: Array<'find' | 'create' | 'update' | 'delete'>
  /** Frase curta para o painel (o que se perde/ganha). */
  hint?: string
}

const CRUD: Action[] = ['read', 'create', 'update', 'delete']
const CRUDP: Action[] = ['read', 'create', 'update', 'delete', 'publish']
const MCP_ALL: Resource['mcp'] = ['find', 'create', 'update', 'delete']

export const RESOURCES: Resource[] = [
  { slug: 'pages', kind: 'collection', label: 'Páginas', group: 'Conteúdo do site', actions: CRUDP, drafts: true, mcp: MCP_ALL, hint: 'Texto e blocos das páginas.' },
  { slug: 'products', kind: 'collection', label: 'Produtos', group: 'Conteúdo do site', actions: CRUDP, drafts: true, mcp: MCP_ALL, hint: 'Fichas de produto.' },
  { slug: 'categories', kind: 'collection', label: 'Categorias', group: 'Conteúdo do site', actions: CRUD, mcp: MCP_ALL, hint: 'Setores e subcategorias (mudam o menu).' },
  { slug: 'news', kind: 'collection', label: 'Notícias', group: 'Conteúdo do site', actions: CRUD, mcp: MCP_ALL },
  { slug: 'catalogs', kind: 'collection', label: 'Catálogos', group: 'Conteúdo do site', actions: CRUD, mcp: MCP_ALL },
  { slug: 'jobs', kind: 'collection', label: 'Ofertas de emprego', group: 'Conteúdo do site', actions: CRUD, mcp: MCP_ALL },
  { slug: 'faqs', kind: 'collection', label: 'Perguntas frequentes', group: 'Conteúdo do site', actions: CRUD, mcp: MCP_ALL },
  { slug: 'page-templates', kind: 'collection', label: 'Modelos de página', group: 'Conteúdo do site', actions: CRUD, mcp: ['find'], hint: 'Modelos para criar páginas novas.' },
  { slug: 'brands', kind: 'collection', label: 'Marcas', group: 'Conteúdo do site', actions: CRUD, mcp: MCP_ALL },
  { slug: 'media', kind: 'collection', label: 'Ficheiros', group: 'Conteúdo do site', actions: CRUD, mcp: ['find', 'update'], hint: 'Imagens, vídeos e PDF. Por MCP só se vê e edita o texto alternativo.' },
  { slug: 'redirects', kind: 'collection', label: 'Redirecionamentos', group: 'Sistema', actions: CRUD, mcp: MCP_ALL, hint: 'Um erro aqui afeta o Google.' },
  { slug: 'requests', kind: 'collection', label: 'Pedidos', group: 'Pedidos e dados pessoais', actions: CRUD, personal: true, mcp: ['find', 'update'], hint: 'Orçamentos e contactos: nomes, emails, telefones.' },
  { slug: 'newsletter-subscribers', kind: 'collection', label: 'Newsletter', group: 'Pedidos e dados pessoais', actions: CRUD, personal: true, mcp: ['find'], hint: 'Emails de subscritores.' },
  { slug: 'cvs', kind: 'collection', label: 'CV recebidos', group: 'Pedidos e dados pessoais', actions: ['read', 'delete'], personal: true, hint: 'Candidaturas (ficheiros privados).' },
  { slug: 'site-settings', kind: 'global', label: 'Definições do site', group: 'Definições', actions: ['read', 'update'], mcp: ['find', 'update'], hint: 'Empresa, moradas, emails, Google Analytics.' },
  { slug: 'footer', kind: 'global', label: 'Rodapé', group: 'Definições', actions: ['read', 'update'], mcp: ['find', 'update'] },
  { slug: 'search-settings', kind: 'global', label: 'Pesquisa do site', group: 'Definições', actions: ['read', 'update'], mcp: ['find', 'update'] },
  { slug: 'ui-strings', kind: 'global', label: 'Textos da interface', group: 'Definições', actions: ['read', 'update'], mcp: ['find', 'update'] },
]

export const RESOURCE_BY_SLUG: Record<string, Resource> = Object.fromEntries(RESOURCES.map((r) => [r.slug, r]))

/** Grupos pela ordem em que aparecem. */
export const GROUPS: string[] = [...new Set(RESOURCES.map((r) => r.group))]

// ---------------------------------------------------------------------------------------------------------------
// Normalização: só ações que existem, só booleanos, e coerência (qualquer ação pressupõe "ver").
// ---------------------------------------------------------------------------------------------------------------

const empty = (): Grant => ({})

/** Limpa um Grant para o que o recurso admite. Qualquer ação ligada liga também "ver". */
export function normalizeGrant(resource: Resource | undefined, input: unknown): Grant {
  if (!resource) return empty()
  const src = input && typeof input === 'object' ? (input as Record<string, unknown>) : {}
  const out: Grant = {}
  for (const a of resource.actions) out[a] = src[a] === true
  if (out.publish && !resource.drafts) out.publish = false
  if (out.create || out.update || out.delete || out.publish) out.read = true
  return out
}

/** Limpa uma tabela inteira (ignora tipos de conteúdo desconhecidos). Guarda sempre todas as linhas, explícitas. */
export function sanitizeMatrix(input: unknown): Matrix {
  const src = input && typeof input === 'object' ? (input as Record<string, unknown>) : {}
  const out: Matrix = {}
  for (const r of RESOURCES) out[r.slug] = normalizeGrant(r, src[r.slug])
  return out
}

// ---------------------------------------------------------------------------------------------------------------
// Predefinições (botões da tabela e valores por omissão)
// ---------------------------------------------------------------------------------------------------------------

export type PresetId = 'none' | 'readOnly' | 'draftEditor' | 'editor' | 'full'

export const PRESET_LABELS: Record<PresetId, string> = {
  none: 'Nada',
  readOnly: 'Só ver',
  draftEditor: 'Editar sem publicar',
  editor: 'Editar e publicar',
  full: 'Tudo',
}

const PRESET_HELP: Record<PresetId, string> = {
  none: 'Sem acesso a nenhum conteúdo.',
  readOnly: 'Vê tudo, não altera nada.',
  draftEditor: 'Cria e edita; em Páginas e Produtos só grava rascunhos.',
  editor: 'Cria, edita, apaga e publica o conteúdo do site. Definições do site e Rodapé só em leitura.',
  full: 'Todas as ações em tudo.',
}
export const presetHelp = (id: PresetId) => PRESET_HELP[id]

const SENSITIVE_GLOBALS = new Set(['site-settings', 'footer'])

function presetGrant(id: PresetId, r: Resource): Grant {
  const g: Grant = {}
  for (const a of r.actions) {
    switch (id) {
      case 'none':
        g[a] = false
        break
      case 'readOnly':
        g[a] = a === 'read'
        break
      case 'draftEditor':
        g[a] = a !== 'publish' && !(r.kind === 'global' && SENSITIVE_GLOBALS.has(r.slug) && a === 'update')
        break
      case 'editor':
        g[a] = !(r.kind === 'global' && SENSITIVE_GLOBALS.has(r.slug) && a === 'update')
        break
      case 'full':
        g[a] = true
        break
    }
  }
  return normalizeGrant(r, g)
}

export function presetMatrix(id: PresetId): Matrix {
  return Object.fromEntries(RESOURCES.map((r) => [r.slug, presetGrant(id, r)]))
}

/**
 * O que um Editor podia fazer ANTES de existir esta tabela (contas sem tabela guardada continuam iguais):
 * todo o conteúdo e os pedidos, sem contas nem blocos de código; Definições do site e Rodapé só para administradores.
 */
export const LEGACY_EDITOR: Matrix = presetMatrix('editor')

/**
 * Tipos de conteúdo que existiam quando os valores por omissão de "users.permissions" e "access-keys.limits" ficaram
 * gravados na estrutura da base de dados (SQLite: DEFAULT da coluna). NÃO ACRESCENTAR: mudar esse valor obriga o
 * SQLite a reconstruir as tabelas users/access_keys, e o Drizzle falha nessa reconstrução quando há dados (o arranque
 * do Docker fica com a estrutura a meio). Os tipos novos ficam sem acesso nas contas novas até o administrador o dar.
 */
const STORED_DEFAULT_SLUGS = [
  'pages', 'products', 'categories', 'news', 'catalogs', 'jobs', 'brands', 'media', 'redirects', 'requests',
  'newsletter-subscribers', 'cvs', 'site-settings', 'footer', 'search-settings', 'ui-strings',
]
/** Valor por omissão para os campos JSON de permissões (sempre o mesmo texto: ver STORED_DEFAULT_SLUGS). */
export function storedDefaultMatrix(id: PresetId): Matrix {
  return Object.fromEntries(RESOURCES.filter((r) => STORED_DEFAULT_SLUGS.includes(r.slug)).map((r) => [r.slug, presetGrant(id, r)]))
}

// ---------------------------------------------------------------------------------------------------------------
// Resolução: o que uma conta/chave pode fazer com um tipo de conteúdo
// ---------------------------------------------------------------------------------------------------------------

export type AccountLike = { role?: string | null; permissions?: unknown } | null | undefined

export const isPrivilegedRole = (role: unknown): boolean => role === 'owner' || role === 'admin'

/** A conta de uma pessoa: o que ela pode fazer com `slug`. */
export function grantFor(account: AccountLike, slug: string): Grant {
  const r = RESOURCE_BY_SLUG[slug]
  if (!r || !account) return empty()
  if (isPrivilegedRole(account.role)) return presetGrant('full', r)
  if (account.role !== 'editor') return empty()
  // sem tabela guardada (contas antigas) = comportamento antigo; tabela vazia {} = nada
  if (account.permissions === null || account.permissions === undefined) return normalizeGrant(r, LEGACY_EDITOR[slug])
  const src = account.permissions as Record<string, unknown>
  return normalizeGrant(r, src[slug])
}

/** A tabela completa de uma conta (para mostrar na interface). */
export function matrixFor(account: AccountLike): Matrix {
  return Object.fromEntries(RESOURCES.map((r) => [r.slug, grantFor(account, r.slug)]))
}

/** Interseção: só o que as duas permitem. `b` em falta = nada. */
export function intersect(a: Grant, b: Grant | undefined): Grant {
  const out: Grant = {}
  for (const x of ACTIONS) out[x] = a[x] === true && b?.[x] === true
  return out
}

/** Os limites de uma chave para `slug`, já limpos. */
export function keyLimitFor(limits: unknown, slug: string): Grant {
  const src = limits && typeof limits === 'object' ? (limits as Record<string, unknown>) : {}
  return normalizeGrant(RESOURCE_BY_SLUG[slug], src[slug])
}

/** Uma chave pode ser usada? (ativa, canal permitido, não expirada). `now` é injetável nos testes. */
export function keyUsable(
  key: { active?: boolean | null; allowRest?: boolean | null; allowMcp?: boolean | null; expiresAt?: string | Date | null } | null | undefined,
  channel: 'rest' | 'mcp',
  now: number = Date.now(),
): boolean {
  if (!key) return false
  if (key.active === false) return false
  if (channel === 'rest' && key.allowRest === false) return false
  if (channel === 'mcp' && key.allowMcp === false) return false
  if (key.expiresAt && new Date(key.expiresAt).getTime() <= now) return false
  return true
}

/** O que realmente pode uma chave: conta ∩ limites da chave. */
export function effectiveForKey(account: AccountLike, limits: unknown, slug: string): Grant {
  return intersect(grantFor(account, slug), keyLimitFor(limits, slug))
}

/** Apenas Proprietário e Administrador gerem contas e chaves; o Administrador só as de Editores. */
export function canManageAccountRole(actorRole: unknown, targetRole: unknown): boolean {
  if (actorRole === 'owner') return true
  if (actorRole === 'admin') return targetRole === 'editor'
  return false
}

/** Legendas das tabelas de permissões (também usadas na ajuda do admin). */
export const MATRIX_NOTES = [
  'Qualquer ação ligada liga também "Ver".',
  '"Publicar" só existe em Páginas e Produtos: sem ele, a pessoa grava rascunhos e um administrador publica.',
  'Contas, chaves de acesso e blocos de código são sempre só de administradores.',
]
