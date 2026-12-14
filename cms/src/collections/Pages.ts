import type { CollectionConfig } from 'payload'
import { collectionAccess, hiddenUnlessRead, publishGate } from '../access'
import { slugField } from '../lib/slugField'
import { seoField } from '../lib/seoField'
import { blocks } from '../blocks'

export const Pages: CollectionConfig = {
  slug: 'pages',
  labels: { singular: 'Página', plural: 'Páginas' },
  admin: {
    hidden: hiddenUnlessRead('pages'),
    group: 'Conteúdo',
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', 'parent', 'showInMenu', '_status'],
    description: 'Uma página é um título e uma lista de blocos por ordem. O menu do site é a árvore de páginas.',
    preview: (doc) => {
      const base = process.env.PREVIEW_URL
      return base ? `${base}/${doc.slug === 'inicio' ? '' : doc.slug}` : null
    },
    components: { Description: '/components/admin/PageTemplates#PageTemplates' },
  },
  versions: { drafts: true, maxPerDoc: 20 },
  hooks: { beforeValidate: [publishGate('pages')] },
  access: collectionAccess('pages', 'published'),
  fields: [
    slugField('title'),
    {
      name: 'parent',
      label: 'Página-mãe',
      type: 'relationship',
      relationTo: 'pages',
      filterOptions: ({ id }) => (id ? { id: { not_equals: id } } : true),
      admin: { position: 'sidebar', description: 'Para páginas dentro de outra no menu.' },
    },
    { name: 'showInMenu', label: 'Mostrar no menu', type: 'checkbox', defaultValue: false, admin: { position: 'sidebar', components: { Cell: '/components/admin/Cells#BoolCell' } } },
    { name: 'menuLabel', label: 'Texto no menu', type: 'text', localized: true, admin: { position: 'sidebar', description: 'Se vazio, usa o título.' } },
    { name: 'order', label: 'Ordem no menu', type: 'number', defaultValue: 0, admin: { position: 'sidebar' } },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Conteúdo',
          fields: [
            { name: 'editorNotice', type: 'ui', admin: { components: { Field: '/components/admin/EditorNotice#EditorNotice' } } },
            { name: 'title', label: 'Título', type: 'text', required: true, localized: true },
            {
              name: 'blocks',
              label: 'Blocos da página',
              type: 'blocks',
              blocks,
              admin: { description: 'Arrasta para mudar a ordem. Cada bloco tem só os campos de que precisa.' },
            },
          ],
        },
        {
          label: 'SEO',
          fields: [
            { name: 'seoPreview', type: 'ui', admin: { components: { Field: '/components/admin/SeoPreview#SeoPreview' } } },
            seoField,
            {
              // fora do grupo "seo" (que tem imagem): coluna de texto simples, não reconstrói a tabela
              name: 'h1',
              label: 'Título principal (H1)',
              type: 'text',
              localized: true,
              admin: {
                description:
                  'Só para a página inicial: o título principal que o Google lê (não aparece no ecrã). ' +
                  'Diz o que a Certoma faz, ex.: "Certoma: equipamentos de limpeza urbana, industrial e de saneamento". ' +
                  'Nas outras páginas o H1 é o título que já aparece na página.',
              },
            },
          ],
        },
      ],
    },
  ],
}
