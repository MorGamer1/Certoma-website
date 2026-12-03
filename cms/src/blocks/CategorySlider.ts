import type { Block } from 'payload'

export const CategorySlider: Block = {
  slug: 'categorySlider',
  labels: { singular: 'Slider de setores', plural: 'Sliders de setores' },
  fields: [
    {
      name: 'categories',
      label: 'Setores / categorias',
      type: 'relationship',
      relationTo: 'categories',
      hasMany: true,
      required: true,
      admin: { description: 'A ordem escolhida é a ordem no slider.' },
    },
  ],
}
