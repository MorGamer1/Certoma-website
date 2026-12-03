import type { Block } from 'payload'

/**
 * Usa um "Bloco de código" (criado em Conteúdo › Blocos de código) numa página.
 * O formulário "Conteúdo" é desenhado pelo componente CodeBlockData a partir dos campos do bloco escolhido.
 */
export const CodeBlock: Block = {
  slug: 'codeBlock',
  labels: { singular: 'Bloco de código', plural: 'Blocos de código' },
  fields: [
    { name: 'block', label: 'Bloco', type: 'relationship', relationTo: 'code-blocks', required: true },
    {
      name: 'data',
      label: 'Conteúdo',
      type: 'json',
      localized: true,
      admin: { components: { Field: '/components/CodeBlockData#CodeBlockData' } },
    },
  ],
}
