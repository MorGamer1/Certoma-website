import type { CollectionConfig } from 'payload'
import { collectionAccess, hiddenUnlessRead } from '../access'
import { slugField } from '../lib/slugField'

export const Brands: CollectionConfig = {
  slug: 'brands',
  labels: { singular: 'Marca', plural: 'Marcas' },
  admin: { hidden: hiddenUnlessRead('brands'), group: 'Conteúdo', useAsTitle: 'name', defaultColumns: ['name', 'slug'] },
  access: collectionAccess('brands', 'all'),
  fields: [
    { name: 'name', label: 'Nome', type: 'text', required: true },
    slugField('name'),
    { name: 'logo', label: 'Logótipo', type: 'upload', relationTo: 'media' },
    { name: 'text', label: 'Texto', type: 'textarea', localized: true },
    { name: 'legacyId', label: 'ID no site antigo', type: 'number', index: true, admin: { position: 'sidebar' } },
  ],
}
