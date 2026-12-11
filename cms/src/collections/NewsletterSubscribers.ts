import type { CollectionConfig } from 'payload'
import { collectionAccess, hiddenUnlessRead } from '../access'

export const NewsletterSubscribers: CollectionConfig = {
  slug: 'newsletter-subscribers',
  labels: { singular: 'Subscritor', plural: 'Newsletter' },
  admin: { hidden: hiddenUnlessRead('newsletter-subscribers'), group: 'Pedidos', useAsTitle: 'email', defaultColumns: ['email', 'name', 'area', 'status', 'consentAt'] },
  // inscrições só pela rota /api/requests/submit (com o filtro anti-spam)
  access: collectionAccess('newsletter-subscribers', false),
  fields: [
    { name: 'email', label: 'Email', type: 'email', required: true, unique: true },
    { name: 'name', label: 'Nome', type: 'text' },
    { name: 'area', label: 'Área de interesse', type: 'text' },
    {
      name: 'status',
      label: 'Estado',
      type: 'select',
      defaultValue: 'subscribed',
      options: [{ label: 'Subscrito', value: 'subscribed' }, { label: 'Cancelado', value: 'unsubscribed' }],
      admin: { position: 'sidebar' },
    },
    {
      name: 'consentAt',
      label: 'Data do consentimento',
      type: 'date',
      admin: { position: 'sidebar', date: { pickerAppearance: 'dayAndTime' } },
      hooks: { beforeChange: [({ value, operation }) => value ?? (operation === 'create' ? new Date().toISOString() : value)] },
    },
  ],
}
