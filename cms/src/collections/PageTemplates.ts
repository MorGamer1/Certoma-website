import type { CollectionConfig } from 'payload'
import { collectionAccess, hiddenUnlessRead } from '../access'

/**
 * Modelos de página feitos no backoffice ("Gerir modelos"). Um modelo aponta para uma página de exemplo: criar uma
 * página a partir dele copia os blocos dessa página (a versão mais recente, rascunho incluído). Aparecem em
 * Páginas › "Começar a partir de um modelo", a seguir aos modelos de base (lib/pageTemplates.ts).
 */
export const PageTemplates: CollectionConfig = {
  slug: 'page-templates',
  labels: { singular: 'Modelo de página', plural: 'Modelos de página' },
  admin: {
    hidden: hiddenUnlessRead('page-templates'),
    group: 'Conteúdo',
    useAsTitle: 'name',
    defaultColumns: ['name', 'description', 'sourcePage', 'thumb'],
    description:
      'Um modelo copia os blocos de uma página de exemplo. Aparecem em Páginas › “Começar a partir de um modelo”, pela ordem desta lista (arrastar), depois dos modelos de base.',
  },
  orderable: true,
  access: collectionAccess('page-templates', false),
  fields: [
    { name: 'name', label: 'Nome do modelo', type: 'text', required: true },
    { name: 'description', label: 'Descrição curta', type: 'text', admin: { description: 'Ex.: "4 blocos · Aluguer, Assistência".' } },
    {
      name: 'sourcePage',
      label: 'Página de exemplo',
      type: 'relationship',
      relationTo: 'pages',
      required: true,
      admin: { description: 'Os blocos desta página são copiados para cada página nova feita com o modelo.' },
    },
    {
      name: 'thumb',
      label: 'Miniatura',
      type: 'select',
      defaultValue: 'service',
      options: [
        { label: 'Página inicial (banner + grelha)', value: 'home' },
        { label: 'Serviço (banner + texto)', value: 'service' },
        { label: 'Texto', value: 'text' },
        { label: 'Contactos', value: 'contacts' },
        { label: 'Formulário', value: 'form' },
      ],
    },
  ],
}
