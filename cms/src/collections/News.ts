import type { CollectionConfig, Field } from 'payload'
import { collectionAccess, hiddenUnlessRead } from '../access'
import { slugField } from '../lib/slugField'
import { onlineField } from '../lib/onlineField'
import { seoTextField } from '../lib/seoField'

/** Imagem: ficheiro carregado ou, enquanto não houver, o endereço no site antigo. */
const image = (label: string): Field[] => [
  {
    type: 'row',
    fields: [
      { name: 'image', label, type: 'upload', relationTo: 'media', admin: { width: '50%' } },
      { name: 'imageUrl', label: 'ou endereço (site antigo)', type: 'text', admin: { width: '50%', description: 'Só conta se não houver ficheiro carregado.' } },
    ],
  },
]

/**
 * Passo 8: notícias. Página /noticias (lista, 9 por página, as mais recentes primeiro) e /noticias/{slug}.
 * Os endereços antigos /noticia/{id}/… redirecionam (301) pelo ID antigo.
 */
export const News: CollectionConfig = {
  slug: 'news',
  labels: { singular: 'Notícia', plural: 'Notícias' },
  admin: {
    hidden: hiddenUnlessRead('news'),
    group: 'Conteúdo',
    useAsTitle: 'title',
    defaultColumns: ['title', 'date', 'online'],
    description: 'Aparecem em /noticias, as mais recentes primeiro.',
  },
  defaultSort: '-date',
  access: collectionAccess('news', 'all'),
  fields: [
    onlineField('esta notícia'),
    { name: 'title', label: 'Título', type: 'text', required: true, localized: true },
    slugField('title'),
    { name: 'date', label: 'Data', type: 'date', required: true, index: true, admin: { position: 'sidebar', date: { pickerAppearance: 'dayOnly', displayFormat: 'd MMMM yyyy' } } },
    { name: 'cover', label: 'Imagem principal', type: 'array', maxRows: 1, labels: { singular: 'Imagem', plural: 'Imagens' }, admin: { description: 'Topo da notícia e cartão na lista.' }, fields: image('Imagem') },
    { name: 'body', label: 'Texto', type: 'richText', localized: true },
    {
      name: 'gallery',
      label: 'Fotografias (depois do texto)',
      type: 'array',
      labels: { singular: 'Fotografia', plural: 'Fotografias' },
      fields: [...image('Fotografia'), { name: 'alt', label: 'Texto alternativo', type: 'text', localized: true, admin: { description: 'O que mostra a fotografia (para o Google e leitores de ecrã).' } }],
    },
    seoTextField,
    { name: 'legacyId', label: 'ID no site antigo', type: 'number', index: true, admin: { position: 'sidebar', readOnly: true, description: 'Para redirecionar /noticia/{id}/… para esta notícia.' } },
  ],
}
