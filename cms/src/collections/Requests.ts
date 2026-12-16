import type { CollectionConfig } from 'payload'
import { collectionAccess, hiddenUnlessRead } from '../access'
import { exportRequests } from '../endpoints/export-requests'
import { leadCrmResend, leadCrmStatus, leadDoc } from '../endpoints/lead-doc'
import { submitForm } from '../endpoints/submit-form'
import { queueLead } from '../lib/crm-push'

export const Requests: CollectionConfig = {
  slug: 'requests',
  labels: { singular: 'Pedido', plural: 'Pedidos' },
  admin: {
    hidden: hiddenUnlessRead('requests'),
    group: 'Pedidos',
    useAsTitle: 'name',
    defaultColumns: ['createdAt', 'type', 'name', 'email', 'product', 'status'],
    description: 'Tudo o que chega pelos formulários do site (orçamentos, contactos, "liguem-me", candidaturas, catálogos).',
    components: { Description: '/components/admin/RequestsSummary#RequestsSummary' },
  },
  defaultSort: '-createdAt',
  // Os formulários do site entram só pela rota /api/requests/submit (com o filtro anti-spam); só quem está autenticado vê os pedidos.
  access: collectionAccess('requests', false),
  endpoints: [submitForm, exportRequests, leadDoc, leadCrmStatus, leadCrmResend],
  hooks: {
    // Lead gravada → envio automático para o CRM (fora do pedido; ver lib/crm-push.ts). Só na criação; as
    // atualizações de estado do envio (context.crmPush) nunca voltam a disparar.
    afterChange: [
      ({ doc, operation, req, context }) => {
        if (operation === 'create' && !context?.crmPush) queueLead(req.payload, doc.id)
        return doc
      },
    ],
  },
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
      admin: { position: 'sidebar', components: { Cell: '/components/admin/Cells#RequestStatusCell' } },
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
      admin: { position: 'sidebar', components: { Cell: '/components/admin/Cells#RequestTypeCell' } },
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
    {
      // lista (tabela própria): acrescentar uma relação diretamente à tabela dos pedidos obrigava a reconstruí-la
      name: 'attachments', label: 'Anexos (CV)', type: 'array', labels: { singular: 'Anexo', plural: 'Anexos' },
      fields: [{ name: 'file', label: 'Ficheiro', type: 'upload', relationTo: 'cvs' }],
    },
    // Estado do envio para o CRM: escrito só pelo servidor (ninguém o altera por REST/admin); o painel «CRM» mostra-o.
    {
      name: 'crmStatus', label: 'CRM · estado', type: 'select', defaultValue: 'off',
      options: [{ label: 'Não enviada', value: 'off' }, { label: 'A enviar', value: 'pending' }, { label: 'Enviada', value: 'sent' }, { label: 'Falhou', value: 'failed' }],
      access: { create: () => false, update: () => false }, admin: { hidden: true },
    },
    { name: 'crmSentAt', label: 'CRM · enviada em', type: 'date', access: { create: () => false, update: () => false }, admin: { hidden: true } },
    { name: 'crmError', label: 'CRM · erro', type: 'text', access: { create: () => false, update: () => false }, admin: { hidden: true } },
    { name: 'crm', type: 'ui', admin: { position: 'sidebar', condition: (data) => Boolean(data?.id), components: { Field: '/components/admin/CrmStatus#CrmStatus' } } },
    { name: 'notes', label: 'Notas internas', type: 'textarea', admin: { description: 'Só a equipa vê isto.' } },
  ],
}
