import type { CollectionConfig } from 'payload'
import { anyone, isLoggedIn, publishedOrLoggedIn } from '../access'
import { slugField } from '../lib/slugField'
import { seoField } from '../lib/seoField'

export const Products: CollectionConfig = {
  slug: 'products',
  labels: { singular: 'Produto', plural: 'Produtos' },
  admin: {
    group: 'Conteúdo',
    useAsTitle: 'name',
    defaultColumns: ['name', 'brand', 'categories', 'featured', 'order', '_status'],
    listSearchableFields: ['name', 'slug', 'shortText'],
    preview: (doc) => {
      const base = process.env.PREVIEW_URL
      return base ? `${base}/produtos/${doc.slug}` : null
    },
  },
  versions: { drafts: true, maxPerDoc: 20 },
  access: { read: publishedOrLoggedIn, create: isLoggedIn, update: isLoggedIn, delete: isLoggedIn },
  fields: [
    // ---- barra lateral
    slugField('name'),
    {
      name: 'legacyId',
      label: 'ID no site antigo',
      type: 'number',
      index: true,
      admin: { position: 'sidebar', description: 'Só para redirecionar o endereço antigo /produtos/{id}/… para /produtos/{slug}. Para produtos novos, deixa vazio.' },
    },
    { name: 'order', label: 'Ordem nas listas', type: 'number', defaultValue: 0, admin: { position: 'sidebar', description: 'Ordem dentro do setor (menor primeiro).' } },
    { name: 'featured', label: 'Em destaque (página inicial)', type: 'checkbox', defaultValue: false, admin: { position: 'sidebar' } },
    { name: 'electric', label: '100% elétrico', type: 'checkbox', defaultValue: false, admin: { position: 'sidebar' } },
    { name: 'h2', label: 'Hidrogénio (H2)', type: 'checkbox', defaultValue: false, admin: { position: 'sidebar' } },
    {
      name: 'filterLabel',
      label: 'Etiqueta de filtro',
      type: 'text',
      admin: { position: 'sidebar', description: 'Usada nos filtros da listagem (ex.: "1 m3", "Condutor sentado").' },
    },
    {
      name: 'groupLabel',
      label: 'Grupo na categoria',
      type: 'text',
      admin: { position: 'sidebar', description: 'Secção dentro da página da categoria (ex.: "Grande porte", "Noremat"). Vazio = sem secção.' },
    },
    {
      name: 'searchTags',
      label: 'Palavras de pesquisa',
      type: 'text',
      admin: { position: 'sidebar', description: 'Separadas por vírgulas: sinónimos e termos que os clientes usam (ex.: elétrica, bateria, compacta). O nome, a marca e as categorias já contam.' },
    },
    // ---- conteúdo principal
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Geral',
          fields: [
            { name: 'name', label: 'Nome', type: 'text', required: true },
            { name: 'shortText', label: 'Frase curta', type: 'text', localized: true, admin: { description: 'Aparece por baixo do nome nas listagens. Ex.: "Ultra compacta".' } },
            { name: 'brand', label: 'Marca', type: 'relationship', relationTo: 'brands' },
            { name: 'categories', label: 'Categorias', type: 'relationship', relationTo: 'categories', hasMany: true },
            { name: 'description', label: 'Descrição', type: 'richText', localized: true },
          ],
        },
        {
          label: 'Destaques e características',
          fields: [
            {
              name: 'highlights',
              label: 'Destaques',
              type: 'array',
              labels: { singular: 'Destaque', plural: 'Destaques' },
              admin: { description: 'Lista livre (sem limite de 3).' },
              fields: [
                { name: 'title', label: 'Título', type: 'text', required: true, localized: true },
                { name: 'text', label: 'Texto', type: 'textarea', localized: true },
              ],
            },
            {
              name: 'specIcons',
              label: 'Características com ícone',
              type: 'array',
              labels: { singular: 'Característica', plural: 'Características' },
              fields: [
                { name: 'icon', label: 'Ícone', type: 'upload', relationTo: 'media' },
                { name: 'title', label: 'Título', type: 'text', required: true, localized: true },
                { name: 'text', label: 'Texto', type: 'text', localized: true },
              ],
            },
          ],
        },
        {
          label: 'Imagens e vídeo',
          fields: [
            { name: 'cover', label: 'Imagem de capa', type: 'upload', relationTo: 'media' },
            { name: 'hoverImage', label: 'Imagem ao passar o rato', type: 'upload', relationTo: 'media' },
            {
              name: 'gallery',
              label: 'Galeria',
              type: 'array',
              labels: { singular: 'Imagem', plural: 'Imagens' },
              fields: [{ name: 'image', label: 'Imagem', type: 'upload', relationTo: 'media', required: true }],
            },
            { name: 'videoUrl', label: 'Vídeo (URL)', type: 'text', admin: { description: 'YouTube ou ficheiro mp4.' } },
            {
              type: 'collapsible',
              label: 'Imagens no site antigo (temporário)',
              admin: { initCollapsed: true, description: 'Servem para importar os ficheiros para "Ficheiros". Depois de importados, podem ser apagados.' },
              fields: [
                { name: 'legacyCoverUrl', label: 'Capa (URL)', type: 'text' },
                { name: 'legacyHoverUrl', label: 'Imagem ao passar o rato (URL)', type: 'text' },
              ],
            },
          ],
        },
        {
          label: 'Relacionados e transferências',
          fields: [
            {
              name: 'related',
              label: 'Produtos relacionados',
              type: 'relationship',
              relationTo: 'products',
              hasMany: true,
              filterOptions: ({ id }) => (id ? { id: { not_equals: id } } : true),
            },
            {
              name: 'downloads',
              label: 'Transferências (fichas técnicas, catálogos)',
              type: 'array',
              labels: { singular: 'Ficheiro', plural: 'Ficheiros' },
              fields: [
                { name: 'label', label: 'Nome', type: 'text', required: true, localized: true },
                { name: 'file', label: 'Ficheiro', type: 'upload', relationTo: 'media', required: true },
              ],
            },
          ],
        },
        { label: 'SEO', fields: [seoField] },
      ],
    },
  ],
}
