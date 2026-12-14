import type { CollectionConfig } from 'payload'
import { collectionAccess, hiddenUnlessRead } from '../access'
import { slugField } from '../lib/slugField'
import { onlineField } from '../lib/onlineField'
import { seoTextField } from '../lib/seoField'

export const Categories: CollectionConfig = {
  slug: 'categories',
  labels: { singular: 'Categoria', plural: 'Categorias' },
  admin: {
    hidden: hiddenUnlessRead('categories'),
    group: 'Conteúdo',
    useAsTitle: 'name',
    defaultColumns: ['name', 'parent', 'online', 'featured'],
    description: 'Uma só árvore. Categorias sem "Categoria-mãe" são os setores (Limpeza Urbana, Águas e Saneamento…).',
  },
  // Ordem por arrastar (Payload "orderable"): na lista das Categorias ordena os setores (menu, slider da página inicial);
  // dentro de cada setor, a lista "Subcategorias" ordena as subcategorias; dentro de cada subcategoria, a lista
  // "Produtos" ordena os produtos. A mesma ordem é usada no menu, nas páginas de categoria e na pesquisa.
  orderable: true,
  access: collectionAccess('categories', 'all'),
  fields: [
    onlineField('esta categoria (e as suas subcategorias e produtos)'),
    { name: 'name', label: 'Nome', type: 'text', required: true, localized: true },
    // endereço /categorias/{setor}/{subcategoria}; o slug é único em todas as categorias
    // (por isso "Aspiradores urbanos" e "Aspiradores industriais" têm nomes diferentes)
    slugField('name'),
    {
      name: 'parent',
      label: 'Categoria-mãe',
      type: 'relationship',
      relationTo: 'categories',
      filterOptions: ({ id }) => (id ? { id: { not_equals: id } } : true),
      admin: { description: 'Deixa vazio para criar um setor (nível principal).' },
    },
    {
      name: 'subcategories',
      label: 'Subcategorias (arrastar para ordenar)',
      type: 'join',
      collection: 'categories',
      on: 'parent',
      orderable: true,
      defaultLimit: 50,
      admin: { condition: (data) => !data?.parent, defaultColumns: ['name'], description: 'A ordem aqui é a do menu, da página do setor e dos cartões "Mais em …".' },
    },
    {
      name: 'products',
      label: 'Produtos (arrastar para ordenar)',
      type: 'join',
      collection: 'products',
      on: 'categories',
      orderable: true,
      defaultLimit: 100,
      admin: { condition: (data) => Boolean(data?.parent), defaultColumns: ['name', 'shortText', 'online'], description: 'A ordem aqui é a do menu, da página da categoria e da pesquisa.' },
    },
    { name: 'description', label: 'Descrição', type: 'textarea', localized: true },
    {
      // topo da página /categorias/…: imagem larga com o caminho, o título (H1) e a introdução por cima
      type: 'collapsible',
      label: 'Topo da página da categoria',
      fields: [
        {
          name: 'pageTitle',
          label: 'Título da página (H1)',
          type: 'text',
          localized: true,
          admin: { description: 'Título grande no topo da página. Se ficar vazio, usa o Nome. Mudar o título não muda o endereço.' },
        },
        {
          name: 'intro',
          label: 'Introdução da página',
          type: 'textarea',
          localized: true,
          admin: { description: 'Texto por baixo do título, sobre a imagem. 1 a 3 frases sobre o que se encontra aqui.' },
        },
        {
          // hasMany (máx. 1) de propósito: fica numa tabela à parte e não obriga a reconstruir a tabela das categorias
          name: 'banner',
          label: 'Imagem do topo',
          type: 'upload',
          relationTo: 'media',
          hasMany: true,
          maxRows: 1,
          admin: { description: 'Imagem larga (ideal 1920 × 500 px) por trás do título. Se ficar vazia, usa a do setor.' },
        },
        {
          // hasMany (máx. 1) pelo mesmo motivo da imagem: fica na tabela categories_rels
          name: 'mainProduct',
          label: 'Produto principal',
          type: 'relationship',
          relationTo: 'products',
          hasMany: true,
          maxRows: 1,
          filterOptions: ({ id }) => (id ? { categories: { contains: id } } : true),
          admin: { condition: (data) => Boolean(data?.parent), description: 'A imagem deste produto representa a categoria noutras páginas (ex.: "Mais em …" no fundo das páginas de categoria). Se ficar vazio, usa o primeiro produto da categoria.' },
        },
      ],
    },
    {
      name: 'searchTags',
      label: 'Palavras de pesquisa',
      type: 'text',
      admin: { description: 'Separadas por vírgulas. Sinónimos que levam a esta categoria e aos seus produtos na pesquisa do site (ex.: varredora, varrer, urbano).' },
    },
    seoTextField,
    { name: 'image', label: 'Imagem', type: 'upload', relationTo: 'media', admin: { description: 'Nos setores é a imagem do cartão do slider da página inicial.' } },
    {
      name: 'menuListTitle',
      label: 'Título da lista no menu',
      type: 'text',
      localized: true,
      admin: { condition: (data) => !data?.parent, description: 'Só nos setores: título mostrado por cima dos produtos no menu grande do site.' },
    },
    {
      name: 'menuFilters',
      label: 'Filtros no menu',
      type: 'array',
      labels: { singular: 'Filtro', plural: 'Filtros' },
      admin: { condition: (data) => !data?.parent, description: 'Só nos setores: botões de filtro do menu grande ("TUDO" é acrescentado automaticamente). Têm de coincidir com a "Etiqueta de filtro" dos produtos.' },
      fields: [{ name: 'label', label: 'Texto', type: 'text', required: true, localized: true }],
    },
    { name: 'legacyImageUrl', label: 'Imagem no site antigo (URL)', type: 'text', admin: { description: 'Temporário, para importar o ficheiro depois.', position: 'sidebar' } },
    { name: 'featured', label: 'Em destaque', type: 'checkbox', defaultValue: false, admin: { position: 'sidebar', components: { Cell: '/components/admin/Cells#BoolCell' } } },
    { name: 'legacyId', label: 'ID no site antigo', type: 'number', index: true, admin: { position: 'sidebar', description: 'Para redirecionamentos e auditoria.' } },
  ],
}
