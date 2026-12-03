import type { CollectionConfig } from 'payload'
import { anyone, isLoggedIn } from '../access'
import { slugField } from '../lib/slugField'

export const Brands: CollectionConfig = {
  slug: 'brands',
  labels: { singular: 'Marca', plural: 'Marcas' },
  admin: { group: 'Conteúdo', useAsTitle: 'name', defaultColumns: ['name', 'slug'] },
  access: { read: anyone, create: isLoggedIn, update: isLoggedIn, delete: isLoggedIn },
  fields: [
    { name: 'name', label: 'Nome', type: 'text', required: true },
    slugField('name'),
    { name: 'logo', label: 'Logótipo', type: 'upload', relationTo: 'media' },
    { name: 'text', label: 'Texto', type: 'textarea', localized: true },
    { name: 'legacyId', label: 'ID no site antigo', type: 'number', index: true, admin: { position: 'sidebar' } },
  ],
}
