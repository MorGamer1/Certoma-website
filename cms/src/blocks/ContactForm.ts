import type { Block } from 'payload'

/**
 * Formulário de contacto. Na recriação só valida no navegador: não envia nada para lado nenhum.
 * (Quando houver backend, é aqui que se escolhe para onde vai.)
 */
export const ContactForm: Block = {
  slug: 'contactForm',
  labels: { singular: 'Formulário de contacto', plural: 'Formulários de contacto' },
  fields: [
    { name: 'anchor', label: 'Âncora (id da secção)', type: 'text', defaultValue: 'contactForm' },
    { name: 'formId', label: 'Número do formulário', type: 'number', defaultValue: 1, required: true },
    { name: 'formKind', label: 'Tipo (identificador interno)', type: 'text', defaultValue: 'contact' },
    { name: 'title', label: 'Título', type: 'text', required: true, localized: true },
    { name: 'intro', label: 'Texto de apresentação', type: 'textarea', localized: true },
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
          ],
        },
        { name: 'required', label: 'Obrigatório', type: 'checkbox', defaultValue: true },
      ],
    },
    { name: 'consentText', label: 'Consentimento (texto antes da ligação)', type: 'text', localized: true },
    { name: 'consentLinkLabel', label: 'Consentimento (texto da ligação)', type: 'text', localized: true },
    { name: 'consentLinkUrl', label: 'Consentimento (ligação)', type: 'text', defaultValue: '/politica-de-privacidade' },
    { name: 'consentEnd', label: 'Consentimento (texto depois da ligação)', type: 'text', localized: true },
    { name: 'submitLabel', label: 'Texto do botão', type: 'text', required: true, localized: true },
  ],
}
