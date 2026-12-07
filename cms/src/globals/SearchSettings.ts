import type { GlobalConfig } from 'payload'
import { anyone, isLoggedIn } from '../access'

/** O que aparece na pesquisa do cabeçalho (lupa) antes de se escrever: produtos em destaque e sugestões de pesquisa. */
export const SearchSettings: GlobalConfig = {
  slug: 'search-settings',
  label: 'Pesquisa',
  admin: {
    group: 'Definições',
    description: 'Ao abrir a pesquisa do site (lupa), aparecem estes produtos por baixo da barra. Ao escrever, aparecem os resultados. Demora uns segundos a aplicar no site.',
  },
  access: { read: anyone, update: isLoggedIn },
  fields: [
    // Sem uso desde que os destaques passaram a carrossel sem título. Fica escondido (não apagado) para não mexer na tabela.
    { name: 'featuredTitle', label: 'Título', type: 'text', localized: true, defaultValue: 'Produtos em destaque', admin: { hidden: true } },
    {
      name: 'featuredProducts',
      label: 'Produtos em destaque',
      type: 'relationship',
      relationTo: 'products',
      hasMany: true,
      maxRows: 8,
      admin: { description: 'Até 8, pela ordem em que aparecem. Arraste para mudar a ordem.' },
    },
    {
      name: 'suggestions',
      label: 'Sugestões de pesquisa',
      type: 'array',
      labels: { singular: 'Sugestão', plural: 'Sugestões' },
      maxRows: 8,
      admin: { description: 'Palavras em botões por baixo da barra (ex.: Varredora, Lavadora, Praias). Ao clicar, pesquisa essa palavra.' },
      fields: [{ name: 'term', label: 'Palavra', type: 'text', required: true, localized: true }],
    },
  ],
}
