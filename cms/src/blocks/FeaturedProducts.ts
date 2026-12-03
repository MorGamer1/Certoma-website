import type { Block } from 'payload'

export const FeaturedProducts: Block = {
  slug: 'featuredProducts',
  labels: { singular: 'Produtos em destaque', plural: 'Produtos em destaque' },
  fields: [
    { name: 'title', label: 'Título', type: 'text', localized: true, defaultValue: 'Destaques' },
    {
      name: 'products',
      label: 'Produtos',
      type: 'relationship',
      relationTo: 'products',
      hasMany: true,
      admin: { description: 'Se ficar vazio, usa todos os produtos marcados "Em destaque".' },
    },
  ],
}
