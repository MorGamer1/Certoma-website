import { BoldFeature, ItalicFeature, LinkFeature, lexicalEditor, OrderedListFeature, ParagraphFeature, UnorderedListFeature } from '@payloadcms/richtext-lexical'
import type { CollectionConfig } from 'payload'
import { collectionAccess, hiddenUnlessRead } from '../access'
import { onlineField } from '../lib/onlineField'

/** Categorias das perguntas (a cor é a do desenho do Penpot "Perguntas frequentes — CMS"). */
export const FAQ_CATEGORIES = [
  { value: 'geral', label: 'Geral', tone: 'blue' },
  { value: 'orcamentos', label: 'Orçamentos e compra', tone: 'orange' },
  { value: 'aluguer', label: 'Aluguer (Renting)', tone: 'yellow' },
  { value: 'assistencia', label: 'Assistência e peças', tone: 'green' },
  { value: 'recrutamento', label: 'Recrutamento', tone: 'red' },
] as const

/**
 * Perguntas frequentes. Aparecem no site no bloco "Perguntas frequentes" de uma página (ex.: /perguntas-frequentes,
 * feita com o modelo "Perguntas frequentes") e, com "Mostrar também em", no fim de outras páginas. Em cada sítio vão
 * também os dados estruturados FAQPage para o Google (page-blocks.mjs › faqSection).
 */
export const Faqs: CollectionConfig = {
  slug: 'faqs',
  labels: { singular: 'Pergunta frequente', plural: 'Perguntas frequentes' },
  admin: {
    hidden: hiddenUnlessRead('faqs'),
    group: 'Conteúdo',
    useAsTitle: 'question',
    defaultColumns: ['question', 'category', 'alsoOn', 'online'],
    listSearchableFields: ['question'],
    components: { Description: '/components/admin/FaqHead#FaqHead' },
  },
  // ordem: arrastar na lista (é a ordem no site)
  orderable: true,
  access: collectionAccess('faqs', 'all'),
  fields: [
    onlineField('esta pergunta'),
    { name: 'question', label: 'Pergunta', type: 'text', required: true, localized: true },
    {
      name: 'answer',
      label: 'Resposta',
      type: 'richText',
      required: true,
      localized: true,
      editor: lexicalEditor({ features: () => [ParagraphFeature(), BoldFeature(), ItalicFeature(), LinkFeature(), UnorderedListFeature(), OrderedListFeature()] }),
    },
    {
      type: 'row',
      fields: [
        {
          name: 'category',
          label: 'Categoria',
          type: 'select',
          required: true,
          defaultValue: 'geral',
          options: FAQ_CATEGORIES.map(({ value, label }) => ({ value, label })),
          admin: { width: '50%', components: { Cell: '/components/admin/Cells#FaqCategoryCell' } },
        },
        { name: 'moreLink', label: 'Ligação "Saber mais" (opcional)', type: 'text', admin: { width: '50%', description: 'Endereço do site, ex.: /aluguer-operacional' } },
      ],
    },
    {
      name: 'alsoOn',
      label: 'Mostrar também em',
      type: 'relationship',
      relationTo: 'pages',
      hasMany: true,
      admin: { description: 'Repete esta pergunta no fim destas páginas (além da página de perguntas frequentes).' },
    },
  ],
}
