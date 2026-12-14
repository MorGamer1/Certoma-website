import type { Field } from 'payload'

/**
 * Online / offline: desligado, a categoria ou o produto deixa de aparecer no site (menu, páginas, cartões, pesquisa,
 * destaques) sem ser apagado. Volta a aparecer ao ligar. Uma categoria offline esconde também as suas subcategorias
 * e os produtos que só estão nela. Coluna simples (sem relação), por isso não obriga a reconstruir tabelas.
 */
export const onlineField = (what: string): Field => ({
  name: 'online',
  label: 'Online (visível no site)',
  type: 'checkbox',
  defaultValue: true,
  index: true,
  admin: {
    position: 'sidebar',
    components: { Cell: '/components/admin/Cells#OnlineCell' },
    description: `Desliga para esconder ${what} do site sem apagar. Podes mudar vários de uma vez: seleciona-os na lista e usa "Editar".`,
  },
})
