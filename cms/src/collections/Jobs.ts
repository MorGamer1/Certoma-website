import type { CollectionConfig } from 'payload'
import { collectionAccess, hiddenUnlessRead } from '../access'
import { slugField } from '../lib/slugField'
import { seoTextField } from '../lib/seoField'

/**
 * Passo 8: ofertas de emprego. Aparecem na secção "Ofertas" de /recrutamento e têm página /recrutamento/{slug}
 * (com JSON-LD JobPosting). Oferta fechada: sai do site e do sitemap, e o endereço redireciona para /recrutamento.
 */
export const Jobs: CollectionConfig = {
  slug: 'jobs',
  labels: { singular: 'Oferta de emprego', plural: 'Ofertas de emprego' },
  admin: { hidden: hiddenUnlessRead('jobs'), group: 'Conteúdo', useAsTitle: 'title', defaultColumns: ['title', 'location', 'open', 'date'] },
  defaultSort: '-date',
  access: collectionAccess('jobs', 'all'),
  fields: [
    {
      name: 'open', label: 'Aberta (visível no site)', type: 'checkbox', defaultValue: true, index: true,
      admin: { position: 'sidebar', description: 'Desliga quando a vaga fechar: sai do site e o endereço passa a levar a /recrutamento.' },
    },
    { name: 'title', label: 'Função', type: 'text', required: true, localized: true },
    slugField('title'),
    {
      type: 'row',
      fields: [
        { name: 'location', label: 'Local', type: 'text', defaultValue: 'Mealhada', admin: { width: '34%' } },
        { name: 'type', label: 'Tipo', type: 'select', defaultValue: 'FULL_TIME', admin: { width: '33%' },
          options: [{ label: 'Tempo inteiro', value: 'FULL_TIME' }, { label: 'Tempo parcial', value: 'PART_TIME' }, { label: 'Estágio', value: 'INTERN' }, { label: 'Temporário', value: 'TEMPORARY' }] },
        { name: 'date', label: 'Publicada em', type: 'date', admin: { width: '33%', date: { pickerAppearance: 'dayOnly', displayFormat: 'd MMMM yyyy' } } },
      ],
    },
    { name: 'summary', label: 'Resumo (cartão na lista)', type: 'textarea', localized: true },
    { name: 'body', label: 'Descrição da oferta', type: 'richText', localized: true },
    { name: 'validThrough', label: 'Candidaturas até (opcional)', type: 'date', admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'd MMMM yyyy' } } },
    seoTextField,
    { name: 'legacyId', label: 'ID no site antigo', type: 'number', index: true, admin: { position: 'sidebar', readOnly: true } },
  ],
}
