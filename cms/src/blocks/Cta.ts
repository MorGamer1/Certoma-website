import type { Block } from 'payload'

export const Cta: Block = {
  slug: 'cta',
  labels: { singular: 'Chamada para ação', plural: 'Chamadas para ação' },
  fields: [
    { name: 'title', label: 'Título', type: 'text', required: true, localized: true },
    { name: 'text', label: 'Texto', type: 'textarea', localized: true },
    { name: 'buttonLabel', label: 'Texto do botão', type: 'text', localized: true },
    { name: 'buttonLink', label: 'Ligação do botão', type: 'text' },
  ],
}
