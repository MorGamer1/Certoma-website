import type { CollectionConfig } from 'payload'
import { collectionAccess, hiddenUnlessRead } from '../access'
import { slugField } from '../lib/slugField'
import { onlineField } from '../lib/onlineField'
import { seoTextField } from '../lib/seoField'

/**
 * Passo 8: catálogos. Página /catalogos (lista) e /catalogos/{slug}: pedido do catálogo (formulário), como no
 * site antigo. Os endereços antigos /catalogos/{id}/… redirecionam (301) pelo ID antigo.
 */
export const Catalogs: CollectionConfig = {
  slug: 'catalogs',
  labels: { singular: 'Catálogo', plural: 'Catálogos' },
  admin: { hidden: hiddenUnlessRead('catalogs'), group: 'Conteúdo', useAsTitle: 'name', defaultColumns: ['name', 'online'], description: 'Aparecem em /catalogos, pela ordem desta lista (arrastar).' },
  orderable: true,
  access: collectionAccess('catalogs', 'all'),
  fields: [
    onlineField('este catálogo'),
    { name: 'name', label: 'Nome', type: 'text', required: true, localized: true },
    slugField('name'),
    {
      type: 'row',
      fields: [
        { name: 'cover', label: 'Capa', type: 'upload', relationTo: 'media', admin: { width: '50%' } },
        { name: 'coverUrl', label: 'ou endereço da capa (site antigo)', type: 'text', admin: { width: '50%', description: 'Só conta se não houver capa carregada.' } },
      ],
    },
    { name: 'description', label: 'Texto (opcional)', type: 'textarea', localized: true, admin: { description: 'Aparece por cima do formulário de pedido.' } },
    { name: 'file', label: 'Ficheiro do catálogo (PDF, opcional)', type: 'upload', relationTo: 'media', admin: { description: 'Para enviar a quem pedir. Não fica público no site.' } },
    seoTextField,
    { name: 'legacyId', label: 'ID no site antigo', type: 'number', index: true, admin: { position: 'sidebar', readOnly: true } },
  ],
}
