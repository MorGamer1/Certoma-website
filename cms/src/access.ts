/**
 * Controlo de acesso do CMS. As regras vivem em lib/permissions.ts (puras e testadas); aqui ligam-se ao Payload.
 *
 * Quem faz o pedido pode ser:
 *  - uma pessoa no admin ou com a sessão (coleção "users"): vale a tabela da conta;
 *  - uma chave de acesso por REST (coleção "access-keys", cabeçalho "Authorization: access-keys API-Key …"):
 *    vale a conta a que a chave está ligada ∩ os limites da chave;
 *  - um cliente MCP: o plugin faz o pedido como a conta (req.user) e o nosso overrideAuth (lib/mcp-auth.ts) põe os
 *    limites da chave em req.context.accessKey, que entra na mesma interseção.
 * Conteúdo público (o que o site lê sem sessão) continua público; as chaves/contas controlam o resto.
 */
import type { Access, CollectionBeforeValidateHook, FieldAccess, PayloadRequest, Where } from 'payload'
import { APIError } from 'payload'
import {
  grantFor, intersect, isPrivilegedRole, keyLimitFor, keyUsable,
  type AccountLike, type Action, type Grant,
} from './lib/permissions'

type AnyUser = {
  id: number | string
  collection?: string
  role?: string | null
  permissions?: unknown
  // só nas chaves de acesso
  account?: number | string | { id: number | string } | null
  limits?: unknown
  active?: boolean | null
  allowRest?: boolean | null
  allowMcp?: boolean | null
  expiresAt?: string | null
}

export type AccessKeyContext = { id: number | string; limits: unknown }
type Ctx = {
  accessKey?: AccessKeyContext
  _grants?: Map<string, Grant>
  _accounts?: Map<string, (AccountLike & { id: number | string }) | null>
}

const ctxOf = (req: PayloadRequest): Ctx => {
  if (!req.context) req.context = {}
  return req.context as Ctx
}

// ---------------------------------------------------------------------------------------------------------------
// Chave usada: marca "último uso" (no máximo de 10 em 10 minutos, fora do pedido para não bloquear a base de dados)
// ---------------------------------------------------------------------------------------------------------------
const lastTouch = new Map<string, number>()
export function touchAccessKey(req: PayloadRequest, id: number | string): void {
  const k = String(id)
  const now = Date.now()
  if (now - (lastTouch.get(k) ?? 0) < 10 * 60 * 1000) return
  lastTouch.set(k, now)
  if (lastTouch.size > 1000) lastTouch.clear()
  const payload = req.payload
  setTimeout(() => {
    payload.update({ collection: 'access-keys', id, data: { lastUsedAt: new Date(now).toISOString() } as never, overrideAccess: true, depth: 0 }).catch(() => {})
  }, 1500)
}

async function loadAccount(req: PayloadRequest, ref: AnyUser['account']) {
  const id = ref && typeof ref === 'object' ? ref.id : ref
  if (id === null || id === undefined) return null
  const cache = (ctxOf(req)._accounts ??= new Map())
  const k = String(id)
  if (cache.has(k)) return cache.get(k) ?? null
  const doc = (await req.payload
    .findByID({ collection: 'users', id, depth: 0, overrideAccess: true, req, disableErrors: true })
    .catch(() => null)) as (AccountLike & { id: number | string }) | null
  cache.set(k, doc)
  return doc
}

/** O que o pedido atual pode fazer com `slug` (conta, ou conta ∩ chave). */
export async function effectiveGrant(req: PayloadRequest, slug: string): Promise<Grant> {
  const user = req.user as AnyUser | null | undefined
  if (!user) return {}
  const ctx = ctxOf(req)
  const cache = (ctx._grants ??= new Map())
  const ck = `${user.collection}:${user.id}:${slug}`
  const hit = cache.get(ck)
  if (hit) return hit

  let g: Grant = {}
  if (user.collection === 'users') {
    g = grantFor(user, slug)
    if (ctx.accessKey) g = intersect(g, keyLimitFor(ctx.accessKey.limits, slug)) // pedido MCP
  } else if (user.collection === 'access-keys') {
    if (keyUsable(user, 'rest')) {
      const account = await loadAccount(req, user.account)
      if (account) {
        g = intersect(grantFor(account, slug), keyLimitFor(user.limits, slug))
        touchAccessKey(req, user.id)
      }
    }
  }
  cache.set(ck, g)
  return g
}

export const can =
  (slug: string, action: Action): Access =>
  async ({ req }) =>
    (await effectiveGrant(req, slug))[action] === true

/** O que o site e o público veem sem sessão. */
export type PublicRead = 'all' | 'published' | false

/** Acesso de uma coleção: ver/criar/editar/apagar segundo a tabela; a leitura pública mantém-se como estava. */
export function collectionAccess(slug: string, publicRead: PublicRead) {
  const read: Access = async ({ req }) => {
    if ((await effectiveGrant(req, slug)).read === true) return true
    if (publicRead === 'all') return true
    if (publicRead === 'published') return { _status: { equals: 'published' } } as Where
    return false
  }
  return { read, create: can(slug, 'create'), update: can(slug, 'update'), delete: can(slug, 'delete') }
}

/** Acesso de um global: ver é público (o site lê-o); editar segue a tabela. */
export function globalAccess(slug: string) {
  return { read: (() => true) as Access, update: can(slug, 'update') }
}

// ---------------------------------------------------------------------------------------------------------------
// Papéis (contas e chaves só para Proprietário/Administrador)
// ---------------------------------------------------------------------------------------------------------------

/** Papel de quem faz o pedido, só se for uma pessoa (nunca uma chave, nunca um cliente MCP). */
export function actorRole(req: PayloadRequest): 'owner' | 'admin' | 'editor' | null {
  const u = req.user as AnyUser | null | undefined
  if (!u || u.collection !== 'users' || ctxOf(req).accessKey) return null
  return u.role === 'owner' || u.role === 'admin' || u.role === 'editor' ? u.role : null
}

export const isOwner = (req: PayloadRequest) => actorRole(req) === 'owner'
export const isPrivileged = (req: PayloadRequest) => isPrivilegedRole(actorRole(req))

/** Só Proprietário e Administrador (ex.: blocos de código, que executam código no site). */
export const privilegedOnly: Access = ({ req }) => isPrivileged(req)
export const privilegedField: FieldAccess = ({ req }) => isPrivileged(req)
export const ownerField: FieldAccess = ({ req }) => isOwner(req)

/** Esconde do menu do admin o que a pessoa não pode ver. (`user` é a conta com sessão.) */
export const hiddenUnlessRead =
  (slug: string) =>
  ({ user }: { user?: unknown }) =>
    grantFor(user as AccountLike, slug).read !== true
export const hiddenUnlessPrivileged = ({ user }: { user?: unknown }) => !isPrivilegedRole((user as AccountLike)?.role)

// ---------------------------------------------------------------------------------------------------------------
// "Publicar" separado de "Editar" (Páginas e Produtos)
// ---------------------------------------------------------------------------------------------------------------

const NO_PUBLISH = 'Esta conta não pode publicar. Grava como rascunho; um administrador publica.'

/**
 * Sem a permissão "Publicar", só se gravam rascunhos. Bloqueia publicar (a gravação final fica `_status: 'published'`)
 * e despublicar um documento já publicado (que o tiraria do site). Sem utilizador (scripts, seed, o site) não se aplica.
 */
export const publishGate =
  (slug: string): CollectionBeforeValidateHook =>
  async ({ data, operation, req }) => {
    if (!req.user) return data
    const status = (data as { _status?: string } | undefined)?._status
    const publishing = status === 'published'
    // "Despublicar" = gravar `draft` por REST sem ?draft=true (o "Gravar rascunho" do admin leva sempre ?draft=true).
    // Não se usa o estado do documento original: depois de um rascunho, o original que o Payload carrega já é o rascunho.
    const unpublishing = status === 'draft' && operation === 'update' && req.payloadAPI === 'REST' && String(req.query?.draft) !== 'true'
    if (!publishing && !unpublishing) return data
    if ((await effectiveGrant(req, slug)).publish === true) return data
    throw new APIError(unpublishing ? 'Esta conta não pode tirar páginas do site (despublicar). Fala com um administrador.' : NO_PUBLISH, 403, undefined, true)
  }
