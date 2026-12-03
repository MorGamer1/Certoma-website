import type { Block } from 'payload'

export const Discover: Block = {
  slug: 'discover',
  labels: { singular: 'Descubra o nosso mundo', plural: 'Descubra o nosso mundo' },
  fields: [
    { name: 'title', label: 'Título', type: 'text', required: true, localized: true },
    { name: 'buttonLabel', label: 'Texto do botão', type: 'text', localized: true, defaultValue: 'Saiba Mais' },
    { name: 'buttonLink', label: 'Ligação do botão', type: 'text' },
    { name: 'image', label: 'Imagem (revela-se com o scroll)', type: 'upload', relationTo: 'media' },
    { name: 'legacyImageUrl', label: 'Imagem no site antigo (URL)', type: 'text', admin: { description: 'Temporário.' } },
  ],
}
