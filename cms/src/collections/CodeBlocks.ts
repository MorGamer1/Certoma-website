import type { CollectionConfig } from 'payload'
import { privilegedOnly } from '../access'
import { defaultCss, defaultFields, defaultHtml, defaultJs } from '../lib/codeBlockDefaults'
import { parseFields, parseTemplate } from '../lib/render-block.mjs'
import { slugField } from '../lib/slugField'

export const CodeBlocks: CollectionConfig = {
  slug: 'code-blocks',
  labels: { singular: 'Bloco de código', plural: 'Blocos de código' },
  admin: {
    group: 'Conteúdo',
    useAsTitle: 'name',
    defaultColumns: ['name', 'slug', 'description', 'updatedAt'],
    description:
      'Cria aqui os teus próprios blocos escrevendo o código: HTML (com {{campos}}), CSS, JavaScript e a lista de campos que o editor vai preencher. Depois usa-os nas páginas com o bloco "Bloco de código".',
  },
  // Qualquer pessoa lê (o site precisa do código para desenhar a página); só administradores o alteram.
  access: { read: () => true, create: privilegedOnly, update: privilegedOnly, delete: privilegedOnly },
  fields: [
    { name: 'name', label: 'Nome', type: 'text', required: true },
    slugField('name'),
    { name: 'description', label: 'Descrição (para quem escolhe o bloco)', type: 'textarea' },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'HTML',
          fields: [
            {
              name: 'html',
              label: 'HTML do bloco',
              type: 'code',
              required: true,
              defaultValue: defaultHtml,
              admin: {
                language: 'html',
                description:
                  '{{campo}} escreve o valor (seguro). {{{campo}}} escreve sem escapar. {{#campo}}…{{/campo}} mostra só se tiver valor, e repete se for uma lista. {{^campo}}…{{/campo}} mostra se estiver vazio. {{.}} é o item atual numa lista de textos.',
                editorOptions: { minimap: { enabled: false }, wordWrap: 'on' },
              },
              validate: (value: unknown) => {
                try {
                  parseTemplate(String(value ?? ''))
                  return true
                } catch (ex) {
                  return (ex as Error).message
                }
              },
            },
          ],
        },
        {
          label: 'CSS',
          fields: [
            {
              name: 'css',
              label: 'CSS do bloco',
              type: 'code',
              defaultValue: defaultCss,
              admin: {
                language: 'css',
                description:
                  'O CSS fica fechado na caixa deste bloco, por isso "h2 { … }" só afeta os h2 daqui. O que escreveres fora de seletores (background, padding…) aplica-se à própria caixa. Podes usar as classes do site (btnBlue, t25, poppins…).',
                editorOptions: { minimap: { enabled: false } },
              },
            },
          ],
        },
        {
          label: 'JavaScript',
          fields: [
            {
              name: 'js',
              label: 'JavaScript do bloco (opcional)',
              type: 'code',
              defaultValue: defaultJs,
              admin: {
                language: 'javascript',
                description: 'Corre no browser de quem visita o site, uma vez por cada cópia do bloco. "root" é a caixa do bloco.',
                editorOptions: { minimap: { enabled: false } },
              },
            },
          ],
        },
        {
          label: 'Campos',
          fields: [
            {
              name: 'fields',
              label: 'Campos que o editor preenche (JSON)',
              type: 'code',
              defaultValue: defaultFields,
              admin: {
                language: 'json',
                description:
                  'Lista de campos. Tipos: text, textarea, link, image, number, checkbox, select (com "options": ["a","b"]) e list (com "fields": [ … ] lá dentro). Cada campo: "name" (o que usas no HTML), "label" (o que o editor vê), "default" e "help" são opcionais.',
                editorOptions: { minimap: { enabled: false } },
              },
              validate: (value: unknown) => {
                const { errors } = parseFields(String(value ?? ''))
                return errors.length ? errors.join(' ') : true
              },
            },
          ],
        },
      ],
    },
  ],
}
