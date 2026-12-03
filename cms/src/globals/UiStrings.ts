import type { GlobalConfig } from 'payload'
import { anyone, isLoggedIn } from '../access'

export const UiStrings: GlobalConfig = {
  slug: 'ui-strings',
  label: 'Textos da interface',
  admin: { group: 'Definições', description: 'Pequenos textos fixos do site (botões, mensagens), em português e inglês. Substitui o módulo "System Translation".' },
  access: { read: anyone, update: isLoggedIn },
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
