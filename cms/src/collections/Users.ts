import type { Access, CollectionConfig, Where } from 'payload'
import { APIError } from 'payload'
import { actorRole, hiddenUnlessPrivileged, isPrivileged, privilegedField } from '../access'
import { notificationsEndpoints } from '../endpoints/notifications'
import { canManageAccountRole, sanitizeMatrix, storedDefaultMatrix } from '../lib/permissions'

const fail = (msg: string, status = 403) => new APIError(msg, status, undefined, true)

/**
 * Contas do CMS. Três papéis:
 *  - Proprietário: tudo, incluindo criar/alterar administradores e as chaves deles;
 *  - Administrador: todo o conteúdo; gere os Editores (contas, permissões e chaves de acesso deles);
 *  - Editor: só o que a tabela "O que esta conta pode fazer" permitir (ver, criar, editar, apagar, publicar por tipo de conteúdo).
 * Quem pode o quê vive em lib/permissions.ts; a aplicação das regras em access.ts.
 */
export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Utilizador', plural: 'Utilizadores' },
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'email', 'role'], group: 'Sistema', hidden: hiddenUnlessPrivileged, components: { Description: '/components/admin/AccessHeads#UsersHead' } },
  // useAPIKey: chave de API pessoal, só para Proprietários (para scripts). Para qualquer outra conta, as chaves criam-se
  // em Acessos › Chaves de acesso, com limites próprios. O hook abaixo recusa chaves pessoais a Administradores e Editores.
  auth: { useAPIKey: true, tokenExpiration: 60 * 60 * 24 * 7 },
  // sino no topo do admin: GET /api/users/notifications e POST /api/users/notifications/seen
  endpoints: notificationsEndpoints,
  access: {
    create: ({ req }) => isPrivileged(req),
    // Cada pessoa vê a própria conta; Proprietário e Administradores veem todas.
    read: ({ req }) => {
      const role = actorRole(req)
      if (role === 'owner' || role === 'admin') return true
      if (role === 'editor' && req.user) return { id: { equals: req.user.id } }
      return false
    },
    // Cada pessoa edita a própria conta (nome, email, palavra-passe); papel e permissões só com administradores (ver campos).
    update: (({ req }) => {
      const role = actorRole(req)
      if (!role || !req.user) return false
      if (role === 'owner') return true
      if (role === 'admin') return { or: [{ role: { equals: 'editor' } }, { id: { equals: req.user.id } }] } as Where
      return { id: { equals: req.user.id } } as Where
    }) as Access,
    delete: ({ req }) => {
      const role = actorRole(req)
      if (role === 'owner') return true
      if (role === 'admin') return { role: { equals: 'editor' } }
      return false
    },
  },
  hooks: {
    beforeValidate: [
      async ({ data, originalDoc, operation, req }) => {
        if (!data) return data
        const actor = actorRole(req)
        const hasActor = Boolean(req.user)
        const current = originalDoc as { role?: string; id?: number | string } | undefined

        // Chaves pessoais (Payload) só para Proprietários.
        const wantsKey = data.enableAPIKey === true || (typeof data.apiKey === 'string' && data.apiKey !== '')
        const finalRole = (data.role as string | undefined) ?? current?.role ?? 'editor'
        if (hasActor && wantsKey && (actor !== 'owner' || finalRole !== 'owner')) {
          throw fail('As chaves pessoais são só para Proprietários. Para outras contas cria uma chave em Acessos › Chaves de acesso.', 400)
        }

        if (hasActor) {
          if (operation === 'create') {
            const target = (data.role as string | undefined) ?? 'editor'
            if (!canManageAccountRole(actor, target)) throw fail('Só um Proprietário cria Proprietários e Administradores.')
          } else if (data.role !== undefined && data.role !== current?.role) {
            if (!canManageAccountRole(actor, current?.role) || !canManageAccountRole(actor, data.role)) {
              throw fail('Só um Proprietário muda o papel de Proprietários e Administradores.')
            }
            if (current?.role === 'owner') {
              const others = await req.payload.count({ collection: 'users', where: { and: [{ role: { equals: 'owner' } }, { id: { not_equals: current.id } }] }, overrideAccess: true, req })
              if (others.totalDocs === 0) throw fail('Tem de existir sempre pelo menos um Proprietário.', 400)
            }
          }
        }

        if (data.permissions !== undefined && data.permissions !== null) data.permissions = sanitizeMatrix(data.permissions)
        return data
      },
    ],
    beforeChange: [
      async ({ data, operation, req }) => {
        // A primeira conta criada é sempre Proprietária.
        if (operation === 'create') {
          const { totalDocs } = await req.payload.count({ collection: 'users', overrideAccess: true, req })
          if (totalDocs === 0) data.role = 'owner'
        }
        return data
      },
    ],
    beforeDelete: [
      async ({ id, req }) => {
        if (!req.user) return
        if (req.user.collection === 'users' && String(req.user.id) === String(id)) throw fail('Não podes apagar a tua própria conta.', 400)
        const target = await req.payload.findByID({ collection: 'users', id, depth: 0, overrideAccess: true, req, disableErrors: true })
        if ((target as { role?: string } | null)?.role === 'owner') {
          const others = await req.payload.count({ collection: 'users', where: { and: [{ role: { equals: 'owner' } }, { id: { not_equals: id } }] }, overrideAccess: true, req })
          if (others.totalDocs === 0) throw fail('Tem de existir sempre pelo menos um Proprietário.', 400)
        }
      },
    ],
    // Sem a conta, as chaves de acesso dela deixavam de servir: apaga-as também.
    afterDelete: [
      async ({ id, req }) => {
        await req.payload.delete({ collection: 'access-keys', where: { account: { equals: id } }, overrideAccess: true, req }).catch(() => undefined)
      },
    ],
  },
  fields: [
    { name: 'name', label: 'Nome', type: 'text', required: true },
    {
      // quando a pessoa carregou em "Marcar tudo como visto" no sino (só muda pela rota das notificações)
      name: 'notificationsSeenAt',
      label: 'Notificações vistas em',
      type: 'date',
      access: { create: () => false, update: () => false },
      admin: { hidden: true },
    },
    {
      name: 'role',
      label: 'Papel',
      type: 'select',
      required: true,
      defaultValue: 'editor',
      saveToJWT: true,
      access: { create: privilegedField, update: privilegedField },
      options: [
        { label: 'Proprietário (tudo, incluindo Administradores e as chaves deles)', value: 'owner' },
        { label: 'Administrador (todo o conteúdo; gere Editores e as chaves deles)', value: 'admin' },
        { label: 'Editor (só o que a tabela abaixo permitir)', value: 'editor' },
      ],
      admin: { description: 'Só um Proprietário cria ou altera Proprietários e Administradores.', components: { Cell: '/components/admin/Cells#RoleCell' } },
    },
    {
      name: 'permissions',
      label: 'O que esta conta pode fazer',
      type: 'json',
      defaultValue: storedDefaultMatrix('readOnly'),
      access: { create: privilegedField, update: privilegedField },
      admin: {
        condition: (data) => data?.role === 'editor',
        components: { Field: { path: '/components/PermissionsMatrix#PermissionsMatrix', clientProps: { mode: 'account' } } },
        description: 'Por tipo de conteúdo. Sem "Publicar", a pessoa só grava rascunhos (Páginas e Produtos).',
      },
    },
  ],
}
