import type { Block } from 'payload'

export const TextImage: Block = {
  slug: 'textImage',
  labels: { singular: 'Texto e imagem', plural: 'Textos e imagens' },
  fields: [
    { name: 'heading', label: 'Título', type: 'text', localized: true },
    { name: 'text', label: 'Texto', type: 'richText', localized: true },
    { name: 'image', label: 'Imagem', type: 'upload', relationTo: 'media' },
    {
      name: 'side',
      label: 'Imagem à…',
      type: 'select',
      defaultValue: 'right',
      options: [{ label: 'Direita', value: 'right' }, { label: 'Esquerda', value: 'left' }],
    },
  ],
}
