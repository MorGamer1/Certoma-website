import type { Block } from 'payload'

/**
 * Título grande + texto em HTML. Serve para páginas de texto: política de privacidade, política de qualidade,
 * avaliação de fornecedores… O HTML é do próprio site; <script> e atributos on…= são retirados ao desenhar.
 */
export const PageText: Block = {
  slug: 'pageText',
  labels: { singular: 'Texto de página', plural: 'Textos de página' },
  fields: [
    { name: 'title', label: 'Título', type: 'text', required: true, localized: true },
    {
      name: 'html',
      label: 'Texto (HTML)',
      type: 'code',
      localized: true,
      admin: {
        language: 'html',
        description: 'Usa <p>, <h3>, <ul>, <a>… Scripts e atributos onclick/onload etc. são retirados automaticamente.',
        editorOptions: { minimap: { enabled: false }, wordWrap: 'on' },
      },
    },
  ],
}
