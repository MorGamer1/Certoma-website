import type { CollectionConfig, PayloadRequest, Where } from 'payload'
import { APIError } from 'payload'
import { actorRole, hiddenUnlessPrivileged, isPrivileged, privilegedField } from '../access'
import { canManageAccountRole, sanitizeMatrix, storedDefaultMatrix } from '../lib/permissions'

const fail = (msg: string, status = 403) => new APIError(msg, status, undefined, true)

/** Que chaves a pessoa vê/gere: Proprietário todas; Administrador só as de contas de Editores. */
async function keyScope(req: PayloadRequest): Promise<boolean | Where> {
  const role = actorRole(req)
  if (role === 'owner') return true
  if (role !== 'admin') return false
  const editors = await req.payload.find({ collection: 'users', where: { role: { equals: 'editor' } }, pagination: false, depth: 0, overrideAccess: true, req })
  const ids = editors.docs.map((d) => d.id)
  return ids.length ? { account: { in: ids } } : false
}

/**
 * Chaves de acesso (API REST e MCP). Zona só para Proprietário e Administradores.
 *
 * Cada chave está ligada a UMA conta e tem limites próprios por tipo de conteúdo. O que a chave pode fazer é sempre a
 * interseção "o que a conta pode" ∩ "o que os limites da chave permitem": uma chave nunca excede a conta.
 *  - REST:  Authorization: access-keys API-Key <chave>     (ex.: GET /api/products)
 *  - MCP:   Authorization: Bearer <chave>                  (URL: /api/mcp)
 * Um Administrador só cria/gere chaves de contas de Editores; as de Administradores e Proprietários são do Proprietário.
 */
export const AccessKeys: CollectionConfig = {
  slug: 'access-keys',
  labels: { singular: 'Chave de acesso', plural: 'Chaves de acesso' },
  admin: {
    group: 'Acessos',
    useAsTitle: 'label',
    defaultColumns: ['label', 'account', 'active', 'allowRest', 'allowMcp', 'lastUsedAt'],
    hidden: hiddenUnlessPrivileged,
    components: { Description: '/components/admin/AccessHeads#AccessKeysHead' },
    description:
      'Chaves para outros sistemas e assistentes (API REST e MCP) editarem o site em nome de uma conta, só dentro dos limites que escolheres aqui.',
  },
  // A chave é a única forma de entrar (sem email nem palavra-passe). Cria a chave no painel direito: "Ativar chave de API" › "Gerar" › copia › grava.
  auth: { useAPIKey: true, disableLocalStrategy: true },
  access: {
    create: ({ req }) => isPrivileged(req),
    read: ({ req }) => keyScope(req),
    update: ({ req }) => keyScope(req),
    delete: ({ req }) => keyScope(req),
  },
  hooks: {
    beforeValidate: [
      async ({ data, req, operation }) => {
        if (!data) return data
        const actor = actorRole(req)
        if (req.user && operation === 'create') {
          if (!data.account) throw fail('Escolhe a conta a que a chave pertence.', 400)
          const accountId = typeof data.account === 'object' ? (data.account as { id: number | string }).id : data.account
          const account = (await req.payload.findByID({ collection: 'users', id: accountId, depth: 0, overrideAccess: true, req, disableErrors: true })) as { role?: string } | null
          if (!account) throw fail('Conta não encontrada.', 400)
          if (!canManageAccountRole(actor, account.role)) throw fail('Só um Proprietário cria chaves para Administradores e Proprietários.')
        }
        if (data.limits !== undefined && data.limits !== null) data.limits = sanitizeMatrix(data.limits)
        return data
      },
    ],
  },
  fields: [
    {
      type: 'ui',
      name: 'howTo',
      admin: { components: { Field: '/components/AccessKeyHowTo#AccessKeyHowTo' } },
    },
    { name: 'label', label: 'Nome da chave', type: 'text', required: true, admin: { description: 'Para saberes de quem é e para que serve. Ex.: "Maria – assistente de notícias".' } },
    {
      name: 'account',
      label: 'Conta',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      index: true,
      // A conta fica fixa depois de criada (uma chave não passa a agir como outra pessoa).
      access: { create: privilegedField, update: () => false },
      filterOptions: ({ req }) => (actorRole(req) === 'owner' ? true : { role: { equals: 'editor' } }),
      admin: { description: 'A chave age em nome desta conta e nunca pode mais do que ela.' },
    },
    {
      type: 'row',
      fields: [
        { name: 'allowRest', label: 'API REST', type: 'checkbox', defaultValue: true, admin: { width: '33%', description: 'Permite usar a chave na API REST.' } },
        { name: 'allowMcp', label: 'MCP (assistentes de IA)', type: 'checkbox', defaultValue: true, admin: { width: '33%', description: 'Permite usar a chave como servidor MCP.' } },
        { name: 'active', label: 'Ativa', type: 'checkbox', defaultValue: true, admin: { width: '33%', description: 'Desliga para parar a chave já, sem a apagar.' } },
      ],
    },
    { name: 'expiresAt', label: 'Válida até', type: 'date', admin: { date: { pickerAppearance: 'dayAndTime' }, description: 'Opcional. Depois desta data a chave deixa de funcionar.' } },
    {
      name: 'limits',
      label: 'O que esta chave alcança',
      type: 'json',
      defaultValue: storedDefaultMatrix('none'),
      admin: {
        components: { Field: { path: '/components/PermissionsMatrix#PermissionsMatrix', clientProps: { mode: 'limits' } } },
        description: 'Começa sem nada: liga só o necessário. A chave nunca faz mais do que a conta.',
      },
    },
    { name: 'description', label: 'Notas', type: 'textarea', admin: { description: 'Opcional: para quê, quem pediu, quando rever.' } },
    { name: 'lastUsedAt', label: 'Último uso', type: 'date', admin: { readOnly: true, position: 'sidebar', date: { pickerAppearance: 'dayAndTime' } } },
  ],
}
