import type { Field } from 'payload'
import { slugify } from './slugify'

/** Campo "slug" único, gerado a partir de `from` quando está vazio. */
export const slugField = (from = 'name'): Field => ({
  name: 'slug',
  label: 'Endereço (slug)',
  type: 'text',
  unique: true,
  index: true,
  admin: {
    position: 'sidebar',
    description: 'Parte do endereço do site. Deixa vazio para gerar automaticamente.',
  },
  hooks: {
    beforeValidate: [
      ({ value, data, originalDoc }) => {
        if (typeof value === 'string' && value.trim()) return slugify(value)
        const base = (data?.[from] ?? originalDoc?.[from]) as unknown
        return typeof base === 'string' ? slugify(base) : value
      },
    ],
  },
})
