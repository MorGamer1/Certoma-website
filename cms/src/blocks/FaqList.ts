import type { Block } from 'payload'
import { FAQ_CATEGORIES } from '../collections/Faqs'

/** Lista das perguntas frequentes online (coleção "Perguntas frequentes"), pela ordem da lista. */
export const FaqList: Block = {
  slug: 'faqList',
  labels: { singular: 'Perguntas frequentes', plural: 'Perguntas frequentes' },
  fields: [
    { name: 'title', label: 'Título', type: 'text', localized: true, defaultValue: 'Perguntas frequentes' },
    { name: 'intro', label: 'Texto de introdução (opcional)', type: 'textarea', localized: true },
    {
      name: 'categories',
      label: 'Só estas categorias',
      type: 'select',
      hasMany: true,
      options: FAQ_CATEGORIES.map(({ value, label }) => ({ value, label })),
      admin: { description: 'Vazio = todas as perguntas online.' },
    },
    { name: 'grouped', label: 'Separar por categoria', type: 'checkbox', defaultValue: true },
  ],
}
