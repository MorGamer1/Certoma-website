import type { CollectionConfig, Field } from 'payload'
import { onlineField } from '../lib/onlineField'
import { collectionAccess, hiddenUnlessRead, publishGate } from '../access'
import { slugField } from '../lib/slugField'
import { seoField } from '../lib/seoField'
import { syncImageAlts } from '../lib/product-alts'

export const Products: CollectionConfig = {
  slug: 'products',
  labels: { singular: 'Produto', plural: 'Produtos' },
  admin: {
    hidden: hiddenUnlessRead('products'),
    group: 'Conteúdo',
    useAsTitle: 'name',
    defaultColumns: ['name', 'brand', 'categories', 'online', 'featured', '_status'],
    listSearchableFields: ['name', 'slug', 'shortText'],
    components: { Description: '/components/admin/ProductsSectors#ProductsSectors' },
    preview: (doc) => {
      const base = process.env.PREVIEW_URL
      return base ? `${base}/produtos/${doc.slug}` : null
    },
  },
  versions: { drafts: true, maxPerDoc: 20 },
  // a lista de textos alternativos acompanha as imagens da página (ver lib/product-alts.ts)
  hooks: { beforeValidate: [publishGate('products')], beforeChange: [syncImageAlts] },
  access: collectionAccess('products', 'published'),
  fields: [
    onlineField('este produto'),
    // ---- barra lateral
    // usados (passo 8): colunas simples (não reconstroem a tabela dos produtos)
    {
      name: 'isUsed', label: 'Usado', type: 'checkbox', defaultValue: false, index: true,
      admin: { position: 'sidebar', description: 'Aparece em /usados. Põe também o produto numa subcategoria para ter página.' },
    },
    { name: 'usedYear', label: 'Ano (usado)', type: 'number', admin: { position: 'sidebar', condition: (d) => Boolean(d?.isUsed) } },
    { name: 'usedHours', label: 'Horas de trabalho (usado)', type: 'number', admin: { position: 'sidebar', condition: (d) => Boolean(d?.isUsed) } },
    slugField('name'),
    {
      name: 'legacyId',
      label: 'ID no site antigo',
      type: 'number',
      index: true,
      admin: { position: 'sidebar', description: 'Só para redirecionar o endereço antigo /produtos/{id}/… para /produtos/{slug}. Para produtos novos, deixa vazio.' },
    },
    { name: 'featured', label: 'Em destaque (página inicial)', type: 'checkbox', defaultValue: false, admin: { position: 'sidebar', components: { Cell: '/components/admin/Cells#BoolCell' } } },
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
    // "Versões" na barra Conteúdo/SEO (como no Penpot): components/admin/MergedTabs.tsx
    { name: 'mergedTabs', type: 'ui', admin: { components: { Field: '/components/admin/MergedTabs#MergedTabs' } } },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Geral',
          fields: [
            {
              name: 'name',
              label: 'Nome',
              type: 'text',
              required: true,
              // Um produto = uma página. Para o mostrar noutra subcategoria, acrescenta-se a categoria; não se duplica.
              // (Dois produtos iguais faziam duas páginas com o mesmo título e descrição.)
              validate: async (value: string | null | undefined, { req, id }: { req: any; id?: string | number }) => {
                const name = String(value || '').trim()
                if (!name) return 'Obrigatório.'
                const { docs } = await req.payload.find({
                  collection: 'products', where: { name: { like: name } }, limit: 20, depth: 0, draft: true, pagination: false, req,
                })
                const clash = (docs as { id: string | number; name?: string }[]).find(
                  (d) => d.id !== id && String(d.name || '').trim().toLowerCase() === name.toLowerCase(),
                )
                return clash
                  ? `Já existe um produto com este nome ("${clash.name}"). Para o mostrar noutra subcategoria, abre esse produto e acrescenta a subcategoria no campo "Categorias".`
                  : true
              },
            },
            { name: 'shortText', label: 'Frase curta', type: 'text', localized: true, admin: { description: 'Aparece por baixo do nome nas listagens. Ex.: "Ultra compacta".' } },
            { name: 'brand', label: 'Marca', type: 'relationship', relationTo: 'brands' },
            { name: 'categories', label: 'Categorias', type: 'relationship', relationTo: 'categories', hasMany: true },
          ],
        },
        {
          // Passo 5: o conteúdo da página do produto, pela ordem em que aparece na página.
          // Campos novos em listas (tabelas próprias) ou texto simples: acrescentá-los não reconstrói a tabela dos produtos.
          label: 'Página do produto',
          description:
            'O que aparece na página do produto, de cima para baixo. Uma secção vazia não aparece. ' +
            'Imagens: carrega um ficheiro para a trocar; o endereço do site antigo só conta enquanto não houver ficheiro.',
          fields: [
            {
              type: 'collapsible',
              label: 'Topo',
              fields: [
                { name: 'pageBanner', label: 'Imagem do topo (banner)', type: 'array', maxRows: 1, labels: { singular: 'Imagem', plural: 'Imagens' }, fields: imageFields() },
                { name: 'navCat', label: 'Categoria na barra do produto', type: 'text', localized: true, admin: { description: 'Ex.: "Varredoras". Vazio = nome da subcategoria principal.' } },
              ],
            },
            {
              type: 'collapsible',
              label: 'Descrição e características',
              fields: [
                { name: 'descTitle', label: 'Título da descrição', type: 'text', localized: true, admin: { description: 'Ex.: "Pequena e ágil".' } },
                { name: 'description', label: 'Descrição', type: 'richText', localized: true },
                {
                  name: 'pageSpecs',
                  label: 'Características (ícones por baixo da descrição)',
                  type: 'array',
                  labels: { singular: 'Característica', plural: 'Características' },
                  admin: { description: 'Até 4 por linha. Os números do valor contam a subir quando aparecem no ecrã.' },
                  fields: [
                    {
                      type: 'row',
                      fields: [
                        { name: 'value', label: 'Valor', type: 'text', localized: true, admin: { width: '35%', description: 'Ex.: "1m3", "PM2.5/10", "ÁGUA".' } },
                        { name: 'label', label: 'Legenda', type: 'text', localized: true, admin: { width: '65%', description: 'Ex.: "CAPACIDADE DO CONTENTOR".' } },
                      ],
                    },
                    { name: 'note', label: 'Nota pequena (opcional)', type: 'text', localized: true, admin: { description: 'Por baixo da legenda, em letra pequena. Ex.: "*depende das condições da rota".' } },
                    ...imageFields('Ícone', 'icon', 'iconUrl'),
                  ],
                },
              ],
            },
            {
              type: 'collapsible',
              label: 'Vídeo',
              fields: [{ name: 'videoUrl', label: 'Vídeo do YouTube', type: 'text', admin: { description: 'Endereço do vídeo (ex.: https://www.youtube.com/watch?v=…). Vazio = sem secção de vídeo.' } }],
            },
            {
              type: 'collapsible',
              label: 'Imagens (carrossel)',
              fields: [
                { name: 'slideTitle', label: 'Título do carrossel', type: 'text', localized: true },
                { name: 'pageSlides', label: 'Imagens do carrossel', type: 'array', labels: { singular: 'Imagem', plural: 'Imagens' }, fields: imageFields() },
              ],
            },
            {
              type: 'collapsible',
              label: 'Destaques',
              fields: [
                { name: 'highlightsTitle', label: 'Título dos destaques', type: 'text', localized: true, admin: { description: 'Ex.: "Highlights".' } },
                {
                  name: 'pageHighlights',
                  label: 'Destaques',
                  type: 'array',
                  labels: { singular: 'Destaque', plural: 'Destaques' },
                  fields: [...imageFields(), { name: 'title', label: 'Título', type: 'text', localized: true }, { name: 'text', label: 'Texto', type: 'richText', localized: true }],
                },
              ],
            },
            {
              type: 'collapsible',
              label: 'Interior e exterior',
              admin: { initCollapsed: true, description: 'Imagem com pontos numerados. Posição de cada ponto em % da imagem (0 = esquerda/topo, 100 = direita/fundo).' },
              fields: [viewField('pageInterior', 'Interior', 'Explore o interior'), viewField('pageExterior', 'Exterior', 'Explore o exterior')],
            },
            {
              type: 'collapsible',
              label: 'Galeria',
              fields: [{ name: 'pageGallery', label: 'Galeria', type: 'array', labels: { singular: 'Imagem', plural: 'Imagens' }, admin: { description: 'As 4 primeiras aparecem na página; as outras abrem em ecrã inteiro.' }, fields: imageFields() }],
            },
            {
              type: 'collapsible',
              label: 'Fim da página',
              fields: [{ name: 'catalogTitle', label: 'Título do pedido de catálogo', type: 'text', localized: true, admin: { description: 'Vazio = "Solicite o catálogo de produto".' } }],
            },
            // marca: o conteúdo do site antigo já foi importado para este produto (não volta a ser importado)
            { name: 'pageImported', type: 'checkbox', defaultValue: false, admin: { hidden: true } },
            // campos antigos, nunca usados pelo site (vazios); escondidos para não confundir, mantidos para não mexer na base de dados
            { name: 'highlights', type: 'array', admin: { hidden: true }, fields: [{ name: 'title', type: 'text', required: true, localized: true }, { name: 'text', type: 'textarea', localized: true }] },
            { name: 'specIcons', type: 'array', admin: { hidden: true }, fields: [{ name: 'icon', type: 'upload', relationTo: 'media' }, { name: 'title', type: 'text', required: true, localized: true }, { name: 'text', type: 'text', localized: true }] },
            { name: 'gallery', type: 'array', admin: { hidden: true }, fields: [{ name: 'image', type: 'upload', relationTo: 'media', required: true }] },
          ],
        },
        {
          label: 'Imagens de listagem',
          fields: [
            { name: 'cover', label: 'Imagem de capa', type: 'upload', relationTo: 'media', admin: { description: 'Nos cartões: menu, categorias, pesquisa e relacionados.' } },
            { name: 'hoverImage', label: 'Imagem ao passar o rato', type: 'upload', relationTo: 'media' },
            {
              type: 'collapsible',
              label: 'Imagens no site antigo (temporário)',
              admin: { initCollapsed: true, description: 'Usadas enquanto não houver imagem carregada acima.' },
              fields: [
                { name: 'legacyCoverUrl', label: 'Capa (URL)', type: 'text' },
                { name: 'legacyHoverUrl', label: 'Imagem ao passar o rato (URL)', type: 'text' },
              ],
            },
          ],
        },
        {
          // Uma linha por imagem da página do produto (capa, banner, carrossel, destaques, interior, exterior, galeria).
          // As linhas atualizam-se sozinhas ao guardar o produto (lib/product-alts.ts): só o texto alternativo
          // se edita. Fica numa tabela própria (array), por isso acrescentar o campo não reconstrói a tabela dos produtos.
          label: 'Textos alternativos',
          fields: [
            {
              name: 'imageAlts',
              label: 'Textos alternativos das imagens (alt)',
              type: 'array',
              labels: { singular: 'Imagem', plural: 'Imagens' },
              admin: {
                description:
                  'Descreve o que se vê em cada imagem, numa frase curta (até ~125 caracteres), como a dirias a quem não a vê. ' +
                  'Serve a leitores de ecrã e ao Google Imagens. Vazio = usa-se o texto automático. ' +
                  'Para abrir a imagem, copia o endereço do campo "Imagem".',
                initCollapsed: false,
              },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'place', label: 'Onde aparece', type: 'text', admin: { readOnly: true, width: '35%' } },
                    { name: 'image', label: 'Imagem', type: 'text', admin: { readOnly: true, width: '65%' } },
                  ],
                },
                {
                  name: 'alt',
                  label: 'Texto alternativo',
                  type: 'text',
                  localized: true,
                  maxLength: 250,
                  admin: { description: 'Ex.: "Varredora RAVO R5e a varrer uma rua com o contentor aberto". Sem "imagem de" nem "foto de".' },
                },
                { name: 'autoAlt', label: 'Texto automático (quando o campo acima está vazio)', type: 'text', admin: { readOnly: true } },
                { name: 'key', type: 'text', admin: { hidden: true } },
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

/** Imagem: ficheiro carregado (Ficheiros) ou, enquanto não houver, o endereço no site antigo. */
function imageFields(label = 'Imagem', upload = 'image', url = 'imageUrl'): Field[] {
  return [
    {
      type: 'row',
      fields: [
        { name: upload, label, type: 'upload', relationTo: 'media', admin: { width: '50%' } },
        { name: url, label: 'ou endereço (site antigo)', type: 'text', admin: { width: '50%', description: 'Só conta se não houver ficheiro carregado.' } },
      ],
    },
  ]
}

/** Interior / exterior: título, imagem e pontos numerados com texto (e imagem opcional). */
function viewField(name: string, label: string, title: string): Field {
  return {
    name,
    label,
    type: 'array',
    maxRows: 1,
    labels: { singular: label, plural: label },
    fields: [
      { name: 'title', label: 'Título', type: 'text', localized: true, admin: { description: `Ex.: "${title}".` } },
      ...imageFields(),
      {
        name: 'points',
        label: 'Pontos',
        type: 'array',
        labels: { singular: 'Ponto', plural: 'Pontos' },
        fields: [
          {
            type: 'row',
            fields: [
              { name: 'x', label: 'Posição horizontal (%)', type: 'number', min: 0, max: 100, admin: { width: '33%' } },
              { name: 'y', label: 'Posição vertical (%)', type: 'number', min: 0, max: 100, admin: { width: '33%' } },
              {
                name: 'side', label: 'Texto abre para', type: 'select', defaultValue: 'left', admin: { width: '34%', description: 'Só no interior.' },
                options: [{ label: 'Esquerda', value: 'left' }, { label: 'Direita', value: 'right' }],
              },
            ],
          },
          { name: 'title', label: 'Título', type: 'text', localized: true },
          { name: 'text', label: 'Texto', type: 'richText', localized: true },
          ...imageFields('Imagem no texto (opcional)'),
        ],
      },
    ],
  }
}
