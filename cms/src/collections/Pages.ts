import type { CollectionConfig } from 'payload'
import { collectionAccess, hiddenUnlessRead, publishGate } from '../access'
import { slugField } from '../lib/slugField'
import { seoField } from '../lib/seoField'
import { blocks } from '../blocks'
import { createFromTemplate, CUSTOM_TEMPLATE, PAGE_TEMPLATES } from '../lib/pageTemplates'

export const Pages: CollectionConfig = {
  slug: 'pages',
  labels: { singular: 'Página', plural: 'Páginas' },
  admin: {
    hidden: hiddenUnlessRead('pages'),
    group: 'Conteúdo',
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', 'template', 'showInMenu', '_status', 'updatedAt'],
    description: 'Uma página é um título e uma lista de blocos por ordem. O menu do site é a árvore de páginas.',
    preview: (doc) => {
      const base = process.env.PREVIEW_URL
      return base ? `${base}/${doc.slug === 'inicio' ? '' : doc.slug}` : null
    },
    components: { Description: '/components/admin/PageTemplates#PageTemplates' },
    // Pré-visualização ao lado da página: o site-builder gera a página com os rascunhos (docker/site-builder.mjs,
    // /__build/preview). O admin está no mesmo endereço do site (nginx), por isso o endereço é relativo.
    livePreview: {
      url: ({ data, locale }) =>
        `${process.env.SITE_PREVIEW_ORIGIN ?? ''}/__build/preview?slug=${encodeURIComponent(String(data?.slug ?? 'inicio'))}&locale=${locale?.code ?? 'pt'}`,
      breakpoints: [
        { label: 'Computador', name: 'desktop', width: 1440, height: 900 },
        { label: 'Tablet', name: 'tablet', width: 820, height: 1180 },
        { label: 'Telemóvel', name: 'mobile', width: 390, height: 844 },
      ],
    },
  },
  // Sem rascunho automático (autosave): no SQLite o Drizzle voltava a recriar a tabela das versões a cada arranque.
  // A pré-visualização ao lado atualiza sempre que se carrega em "Guardar rascunho".
  versions: { drafts: true, maxPerDoc: 20 },
  endpoints: [{ path: '/from-template', method: 'post', handler: createFromTemplate }],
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
      name: 'template',
      label: 'Modelo de origem',
      type: 'select',
      options: [...PAGE_TEMPLATES, CUSTOM_TEMPLATE].map((t) => ({ label: t.name, value: t.key })),
      admin: { position: 'sidebar', readOnly: true, description: 'Preenchido ao criar a partir de um modelo.' },
    },
    // "Versões" na barra Conteúdo/SEO (como no Penpot): components/admin/MergedTabs.tsx
    { name: 'mergedTabs', type: 'ui', admin: { components: { Field: '/components/admin/MergedTabs#MergedTabs' } } },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Conteúdo',
          fields: [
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
