import type { CollectionConfig } from 'payload'
import { anyone, isLoggedIn } from '../access'

export const Requests: CollectionConfig = {
  slug: 'requests',
  labels: { singular: 'Pedido', plural: 'Pedidos' },
  admin: {
    group: 'Pedidos',
    useAsTitle: 'name',
    defaultColumns: ['createdAt', 'type', 'name', 'email', 'product', 'status'],
    description: 'Tudo o que chega pelos formulários do site (orçamentos, contactos, "liguem-me", candidaturas, catálogos).',
  },
  defaultSort: '-createdAt',
  // Os formulários públicos criam pedidos; só quem está autenticado os vê.
  access: { create: anyone, read: isLoggedIn, update: isLoggedIn, delete: isLoggedIn },
  fields: [
    {
      name: 'status',
      label: 'Estado',
      type: 'select',
      defaultValue: 'new',
      required: true,
      options: [
        { label: 'Novo', value: 'new' },
        { label: 'Tratado', value: 'handled' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'type',
      label: 'Tipo',
      type: 'select',
      required: true,
      options: [
        { label: 'Pedido de orçamento', value: 'quote' },
        { label: 'Contacto', value: 'contact' },
        { label: 'Liguem-me grátis', value: 'callback' },
        { label: 'Recrutamento', value: 'recruitment' },
        { label: 'Pedido de catálogo', value: 'catalogue' },
      ],
      admin: { position: 'sidebar' },
    },
    { name: 'language', label: 'Idioma', type: 'select', defaultValue: 'pt', options: [{ label: 'Português', value: 'pt' }, { label: 'Inglês', value: 'en' }], admin: { position: 'sidebar' } },
    { name: 'name', label: 'Nome', type: 'text', required: true },
    { name: 'email', label: 'Email', type: 'email' },
    { name: 'phone', label: 'Telefone', type: 'text' },
    { name: 'company', label: 'Empresa', type: 'text' },
    { name: 'product', label: 'Produto', type: 'relationship', relationTo: 'products' },
    {
      name: 'category',
      label: 'Categoria de interesse',
      type: 'relationship',
      relationTo: 'categories',
      admin: { description: 'Quando a pessoa escolheu uma categoria (ainda não sabe o modelo) e não um produto.' },
    },
    {
      name: 'productText',
      label: 'Produto (texto escrito)',
      type: 'text',
      admin: { description: 'O que a pessoa escreveu em "Produto de interesse" quando não escolheu nenhum da lista.' },
    },
    { name: 'message', label: 'Mensagem', type: 'textarea' },
    { name: 'consent', label: 'Aceitou a política de privacidade', type: 'checkbox', defaultValue: false },
    { name: 'sourceUrl', label: 'Página de origem', type: 'text' },
    { name: 'notes', label: 'Notas internas', type: 'textarea', admin: { description: 'Só a equipa vê isto.' } },
  ],
}
