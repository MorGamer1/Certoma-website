import type { CollectionConfig } from 'payload'
import { anyone, isLoggedIn } from '../access'

export const Redirects: CollectionConfig = {
  slug: 'redirects',
  labels: { singular: 'Redirecionamento', plural: 'Redirecionamentos' },
  admin: { group: 'Sistema', useAsTitle: 'from', defaultColumns: ['from', 'to', 'code'], description: 'Endereços antigos que passam a apontar para endereços novos (protege o Google).' },
  access: { read: anyone, create: isLoggedIn, update: isLoggedIn, delete: isLoggedIn },
  fields: [
    { name: 'from', label: 'De', type: 'text', required: true, unique: true, admin: { description: 'Ex.: /produtos/9/ravo-r1' } },
    { name: 'to', label: 'Para', type: 'text', required: true },
    { name: 'code', label: 'Tipo', type: 'select', defaultValue: '301', options: [{ label: '301 (permanente)', value: '301' }, { label: '302 (temporário)', value: '302' }] },
  ],
}
