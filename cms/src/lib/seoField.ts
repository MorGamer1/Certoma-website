import type { Field } from 'payload'

export const seoField: Field = {
  name: 'seo',
  label: 'SEO (Google e redes sociais)',
  type: 'group',
  admin: { description: 'Se ficar vazio, usa-se o título do conteúdo.' },
  fields: [
    { name: 'title', label: 'Título para o Google', type: 'text', localized: true, admin: { description: 'Idealmente até 60 caracteres.' } },
    { name: 'description', label: 'Descrição para o Google', type: 'textarea', localized: true, admin: { description: 'Idealmente até 160 caracteres.' } },
    { name: 'image', label: 'Imagem para partilha', type: 'upload', relationTo: 'media' },
  ],
}
