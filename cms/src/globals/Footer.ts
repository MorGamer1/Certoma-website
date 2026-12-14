import type { GlobalConfig } from 'payload'
import { globalAccess, hiddenUnlessRead } from '../access'

export const Footer: GlobalConfig = {
  slug: 'footer',
  label: 'Rodapé',
  admin: { hidden: hiddenUnlessRead('footer'), group: 'Definições', components: { elements: { Description: { path: '/components/admin/SettingsTabs#SettingsTabs', clientProps: { description: 'Ligações, newsletter e direitos de autor no fundo de todas as páginas.' } } } } },
  access: globalAccess('footer'),
  fields: [
    {
      name: 'linkGroups',
      label: 'Grupos de ligações',
      type: 'array',
      labels: { singular: 'Grupo', plural: 'Grupos' },
      fields: [
        { name: 'title', label: 'Título do grupo', type: 'text', required: true, localized: true },
        {
          name: 'links',
          label: 'Ligações',
          type: 'array',
          labels: { singular: 'Ligação', plural: 'Ligações' },
          fields: [
            { name: 'label', label: 'Texto', type: 'text', required: true, localized: true },
            { name: 'url', label: 'Endereço', type: 'text', required: true },
          ],
        },
      ],
    },
    { name: 'newsletterText', label: 'Texto da newsletter', type: 'text', localized: true },
    { name: 'complaintsBookUrl', label: 'Livro de reclamações (ligação)', type: 'text' },
    { name: 'copyright', label: 'Direitos de autor', type: 'text', localized: true },
  ],
}
