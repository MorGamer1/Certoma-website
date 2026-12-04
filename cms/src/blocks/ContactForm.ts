import type { Block } from 'payload'

/**
 * Formulário de contacto. Na recriação só valida no navegador: não envia nada para lado nenhum.
 * (Quando houver backend, é aqui que se escolhe para onde vai.)
 */
export const ContactForm: Block = {
  slug: 'contactForm',
  labels: { singular: 'Formulário de contacto', plural: 'Formulários de contacto' },
  fields: [
    {
      name: 'variant',
      label: 'Aspeto',
      type: 'select',
      defaultValue: 'page',
      options: [
        { label: 'Secção com título grande (Contactos)', value: 'page' },
        { label: 'Coluna estreita com dois títulos (Pedir orçamento)', value: 'narrow' },
      ],
    },
    { name: 'anchor', label: 'Âncora (id da secção)', type: 'text', defaultValue: 'contactForm' },
    { name: 'formId', label: 'Número do formulário', type: 'number', defaultValue: 1, required: true },
    { name: 'formKind', label: 'Tipo (identificador interno)', type: 'text', defaultValue: 'contact' },
    { name: 'title', label: 'Título', type: 'text', required: true, localized: true },
    { name: 'intro', label: 'Texto de apresentação', type: 'textarea', localized: true },
    {
      name: 'subtitle',
      label: 'Segundo título (por cima dos campos)',
      type: 'text',
      localized: true,
      admin: { condition: (_, siblingData) => siblingData?.variant === 'narrow' },
    },
    {
      name: 'fields',
      label: 'Campos',
      type: 'array',
      fields: [
        { name: 'name', label: 'Nome interno', type: 'text', required: true },
        { name: 'label', label: 'Etiqueta', type: 'text', required: true, localized: true },
        {
          name: 'type',
          label: 'Tipo',
          type: 'select',
          defaultValue: 'text',
          options: [
            { label: 'Texto', value: 'text' },
            { label: 'Email', value: 'email' },
            { label: 'Número', value: 'number' },
            { label: 'Texto longo', value: 'textarea' },
            { label: 'Produto de interesse (pesquisa + lista por categorias)', value: 'productSelect' },
          ],
        },
        { name: 'required', label: 'Obrigatório', type: 'checkbox', defaultValue: true },
        {
          name: 'placeholder',
          label: 'Texto de ajuda dentro do campo',
          type: 'text',
          localized: true,
          admin: {
            condition: (_, siblingData) => siblingData?.type === 'productSelect',
            description: 'Vazio = "Pesquise ou escolha na lista". A lista de produtos vem dos setores, categorias e produtos do CMS.',
          },
        },
        {
          name: 'hint',
          label: 'Nota no fim da lista',
          type: 'text',
          localized: true,
          admin: { condition: (_, siblingData) => siblingData?.type === 'productSelect', description: 'Vazio = "Não encontra? Escreva livremente o que procura."' },
        },
      ],
    },
    { name: 'consentText', label: 'Consentimento (texto antes da ligação)', type: 'text', localized: true },
    { name: 'consentLinkLabel', label: 'Consentimento (texto da ligação)', type: 'text', localized: true },
    { name: 'consentLinkUrl', label: 'Consentimento (ligação)', type: 'text', defaultValue: '/politica-de-privacidade' },
    { name: 'consentEnd', label: 'Consentimento (texto depois da ligação)', type: 'text', localized: true },
    { name: 'submitLabel', label: 'Texto do botão', type: 'text', required: true, localized: true },
  ],
}
