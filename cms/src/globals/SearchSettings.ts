import type { GlobalConfig } from 'payload'
import { globalAccess, hiddenUnlessRead } from '../access'

/** O que aparece na pesquisa do cabeçalho (lupa) antes de se escrever: carrossel de produtos em destaque. */
export const SearchSettings: GlobalConfig = {
  slug: 'search-settings',
  label: 'Pesquisa',
  admin: {
    hidden: hiddenUnlessRead('search-settings'),
    group: 'Definições',
    description: 'Ao abrir a pesquisa do site (lupa), aparecem estes produtos num carrossel por baixo da barra. Ao escrever, aparecem os resultados. Demora uns segundos a aplicar no site.',
    components: { elements: { Description: { path: '/components/admin/SettingsTabs#SettingsTabs', clientProps: { description: 'Ao abrir a pesquisa do site (lupa), aparecem estes produtos num carrossel por baixo da barra. Demora uns segundos a aplicar no site.' } } } },
  },
  access: globalAccess('search-settings'),
  fields: [
    {
      name: 'featuredProducts',
      label: 'Produtos em destaque',
      type: 'relationship',
      relationTo: 'products',
      hasMany: true,
      maxRows: 8,
      admin: { description: 'Até 8, pela ordem em que aparecem. Arraste para mudar a ordem.' },
    },
  ],
}
