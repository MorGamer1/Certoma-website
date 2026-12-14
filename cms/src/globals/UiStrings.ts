import type { GlobalConfig } from 'payload'
import { globalAccess, hiddenUnlessRead } from '../access'

export const UiStrings: GlobalConfig = {
  slug: 'ui-strings',
  label: 'Textos da interface',
  admin: { hidden: hiddenUnlessRead('ui-strings'), group: 'Definições', description: 'Pequenos textos fixos do site (botões, mensagens), em português e inglês. Substitui o módulo "System Translation".', components: { elements: { Description: { path: '/components/admin/SettingsTabs#SettingsTabs', clientProps: { description: 'Pequenos textos fixos do site (botões, mensagens), em português e inglês.' } } } } },
  access: globalAccess('ui-strings'),
  fields: [
    {
      name: 'strings',
      label: 'Textos',
      type: 'array',
      labels: { singular: 'Texto', plural: 'Textos' },
      fields: [
        { name: 'key', label: 'Chave', type: 'text', required: true, admin: { width: '30%', description: 'Identificador usado no código. Não mudar.' } },
        { name: 'value', label: 'Texto', type: 'text', required: true, localized: true, admin: { width: '70%' } },
      ],
    },
  ],
}
