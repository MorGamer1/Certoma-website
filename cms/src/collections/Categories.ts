import type { CollectionConfig } from 'payload'
import { anyone, isLoggedIn } from '../access'
import { slugField } from '../lib/slugField'

export const Categories: CollectionConfig = {
  slug: 'categories',
  labels: { singular: 'Categoria', plural: 'Categorias' },
  admin: {
    group: 'Conteúdo',
    useAsTitle: 'name',
    defaultColumns: ['name', 'parent', 'order', 'featured'],
    description: 'Uma só árvore. Categorias sem "Categoria-mãe" são os setores (Limpeza Urbana, Águas e Saneamento…).',
  },
  defaultSort: 'order',
  access: { read: anyone, create: isLoggedIn, update: isLoggedIn, delete: isLoggedIn },
  fields: [
    { name: 'name', label: 'Nome', type: 'text', required: true, localized: true },
    slugField('name'),
    {
      name: 'parent',
      label: 'Categoria-mãe',
      type: 'relationship',
      relationTo: 'categories',
      filterOptions: ({ id }) => (id ? { id: { not_equals: id } } : true),
      admin: { description: 'Deixa vazio para criar um setor (nível principal).' },
    },
    { name: 'description', label: 'Descrição', type: 'textarea', localized: true },
    { name: 'image', label: 'Imagem', type: 'upload', relationTo: 'media', admin: { description: 'Nos setores é a imagem do cartão do slider da página inicial.' } },
    { name: 'legacyImageUrl', label: 'Imagem no site antigo (URL)', type: 'text', admin: { description: 'Temporário, para importar o ficheiro depois.', position: 'sidebar' } },
    { name: 'order', label: 'Ordem', type: 'number', defaultValue: 0, admin: { position: 'sidebar' } },
    { name: 'featured', label: 'Em destaque', type: 'checkbox', defaultValue: false, admin: { position: 'sidebar' } },
    { name: 'legacyId', label: 'ID no site antigo', type: 'number', index: true, admin: { position: 'sidebar', description: 'Para redirecionamentos e auditoria.' } },
  ],
}
