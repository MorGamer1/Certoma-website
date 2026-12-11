/**
 * Servidor MCP do CMS (plugin oficial @payloadcms/plugin-mcp), URL: /api/mcp  ·  cabeçalho: Authorization: Bearer <chave>
 *
 * O plugin traz a sua própria coleção de chaves; aqui NÃO a usamos (fica escondida e sem acesso). A autenticação é
 * substituída pelas nossas "Chaves de acesso" (collections/AccessKeys.ts), as mesmas da API REST, para haver um só
 * sítio onde um administrador decide o que cada chave alcança.
 *
 * Para cada pedido: encontra a chave → verifica que está ativa, não expirou e tem o canal MCP → calcula, tipo de
 * conteúdo a tipo de conteúdo, "conta ∩ limites da chave" → só regista as ferramentas (Find/Create/Update/Delete) que
 * isso permite. Os limites da chave também ficam em req.context.accessKey, para o access.ts os aplicar de novo em cada
 * operação (defesa dupla, e é assim que "Publicar" também respeita a chave).
 */
import crypto from 'crypto'
import type { CollectionConfig, PayloadRequest } from 'payload'
import { UnauthorizedError } from 'payload'
import { mcpPlugin } from '@payloadcms/plugin-mcp'
import type { MCPAccessSettings, MCPPluginConfig } from '@payloadcms/plugin-mcp'
import { effectiveForKey, keyUsable, RESOURCES, type AccountLike } from './permissions'
import { touchAccessKey, type AccessKeyContext } from '../access'

/** O plugin chama ao campo de cada coleção o slug em camelCase ("code-blocks" → "codeBlocks"). */
export const toCamelCase = (s: string): string =>
  s.replace(/[-_\s]+(.)?/g, (_m, c: string | undefined) => (c ? c.toUpperCase() : '')).replace(/^(.)/, (_m, c: string) => c.toLowerCase())

type KeyDoc = {
  id: number | string
  account?: number | string | { id: number | string } | null
  limits?: unknown
  active?: boolean | null
  allowRest?: boolean | null
  allowMcp?: boolean | null
  expiresAt?: string | null
}

async function certomaMcpAuth(req: PayloadRequest): Promise<MCPAccessSettings> {
  const header = req.headers.get('Authorization') || ''
  const apiKey = header.startsWith('Bearer ') ? header.slice(7).trim() : ''
  if (!apiKey) throw new UnauthorizedError()

  const index = crypto.createHmac('sha256', req.payload.secret).update(apiKey).digest('hex')
  const found = await req.payload.find({
    collection: 'access-keys',
    where: { apiKeyIndex: { equals: index } },
    limit: 1,
    depth: 0,
    pagination: false,
    overrideAccess: true,
  })
  const key = found.docs[0] as unknown as KeyDoc | undefined
  if (!key || !keyUsable(key, 'mcp')) throw new UnauthorizedError()

  const accountId = key.account && typeof key.account === 'object' ? key.account.id : key.account
  if (accountId === null || accountId === undefined) throw new UnauthorizedError()
  const account = (await req.payload
    .findByID({ collection: 'users', id: accountId, depth: 0, overrideAccess: true, disableErrors: true })
    .catch(() => null)) as (AccountLike & { id: number | string }) | null
  if (!account) throw new UnauthorizedError()

  const settings: Record<string, unknown> = {
    user: { ...account, collection: 'users', _strategy: 'certoma-access-key' },
  }
  for (const r of RESOURCES) {
    if (!r.mcp) continue
    const g = effectiveForKey(account, key.limits, r.slug)
    const ops = r.mcp
    settings[toCamelCase(r.slug)] =
      r.kind === 'collection'
        ? {
            find: g.read === true && ops.includes('find'),
            create: g.create === true && ops.includes('create'),
            update: g.update === true && ops.includes('update'),
            delete: g.delete === true && ops.includes('delete'),
          }
        : { find: g.read === true && ops.includes('find'), update: g.update === true && ops.includes('update') }
  }

  const ctx = (req.context ??= {}) as { accessKey?: AccessKeyContext }
  ctx.accessKey = { id: key.id, limits: key.limits }
  touchAccessKey(req, key.id)
  return settings as unknown as MCPAccessSettings
}

/** Instruções que o cliente MCP (o assistente) recebe ao ligar. */
const INSTRUCTIONS = [
  'Servidor MCP do CMS do site da Certoma (certoma.pt), em português de Portugal.',
  'Só tens as ferramentas que esta chave permite; tudo o resto não existe para ti.',
  'Páginas e Produtos têm rascunhos: usa sempre draft=true ao criar ou alterar. Se a conta não puder publicar, publicar é recusado; um administrador publica depois.',
  'Não inventes dados técnicos de produtos: usa só o que o utilizador te der.',
].join('\n')

function entityOptions() {
  const collections: Record<string, unknown> = {}
  const globals: Record<string, unknown> = {}
  for (const r of RESOURCES) {
    if (!r.mcp) continue
    const description = `${r.label}${r.hint ? `: ${r.hint}` : ''}`
    if (r.kind === 'collection') {
      collections[r.slug] = {
        description,
        enabled: {
          find: r.mcp.includes('find'),
          create: r.mcp.includes('create'),
          update: r.mcp.includes('update'),
          delete: r.mcp.includes('delete'),
        },
      }
    } else {
      globals[r.slug] = { description, enabled: { find: r.mcp.includes('find'), update: r.mcp.includes('update') } }
    }
  }
  return { collections, globals } as Pick<MCPPluginConfig, 'collections' | 'globals'>
}

/** A coleção de chaves do próprio plugin fica escondida e inutilizável: usamos "access-keys". */
const disableBuiltInKeys = (c: CollectionConfig): CollectionConfig => ({
  ...c,
  admin: { ...c.admin, hidden: true },
  access: { create: () => false, read: () => false, update: () => false, delete: () => false },
})

export const certomaMcp = () =>
  mcpPlugin({
    ...entityOptions(),
    userCollection: 'users',
    overrideAuth: (req) => certomaMcpAuth(req),
    overrideApiKeyCollection: disableBuiltInKeys,
    mcp: {
      serverOptions: { serverInfo: { name: 'Certoma CMS', version: '1.0.0' }, instructions: INSTRUCTIONS },
      handlerOptions: { basePath: '/api', disableSse: true },
    },
  })
