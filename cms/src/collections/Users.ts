import type { CollectionConfig } from 'payload'
import { isAdmin, isAdminField, isLoggedIn } from '../access'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Utilizador', plural: 'Utilizadores' },
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'email', 'role'], group: 'Sistema' },
  // useAPIKey: permite criar uma chave de API para o site ir buscar conteúdo (rascunhos incluídos) sem palavra-passe.
  auth: { useAPIKey: true, tokenExpiration: 60 * 60 * 24 * 7 },
  access: {
    create: isAdmin,
    read: isLoggedIn,
    delete: isAdmin,
    // Cada pessoa edita a própria conta; administradores editam todas.
    update: ({ req, id }) => req.user?.role === 'admin' || req.user?.id === id,
  },
  hooks: {
    beforeChange: [
      async ({ data, operation, req }) => {
        // O primeiro utilizador criado é sempre administrador.
        if (operation === 'create') {
          const { totalDocs } = await req.payload.count({ collection: 'users', overrideAccess: true })
          if (totalDocs === 0) data.role = 'admin'
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'name', label: 'Nome', type: 'text', required: true },
    {
      name: 'role',
      label: 'Função',
      type: 'select',
      required: true,
      defaultValue: 'editor',
      saveToJWT: true,
      access: { update: isAdminField },
      options: [
        { label: 'Administrador (tudo)', value: 'admin' },
        { label: 'Editor (conteúdo e pedidos)', value: 'editor' },
      ],
      admin: { description: 'Editores não gerem utilizadores nem as definições do site.' },
    },
  ],
}
