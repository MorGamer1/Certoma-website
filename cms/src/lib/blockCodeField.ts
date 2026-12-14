import type { Field } from 'payload'
import { privilegedField } from '../access'

/**
 * Separador "Código" de cada bloco das páginas (lib/block-code.mjs desenha-o no site).
 * Só Proprietários e Administradores escrevem código; os Editores veem-no mas não o mudam.
 */
export const blockCodeField: Field = {
  type: 'collapsible',
  label: 'Código deste bloco (avançado)',
  admin: {
    initCollapsed: true,
    description: 'Muda o bloco só nesta página. Vazio = o bloco como o site o desenha.',
  },
  fields: [
    {
      name: 'customHtml',
      label: 'HTML (substitui o desenho do bloco)',
      type: 'code',
      access: { create: privilegedField, update: privilegedField },
      admin: {
        language: 'html',
        editorOptions: { minimap: { enabled: false }, wordWrap: 'on' },
        description: 'Se escrever aqui, este HTML aparece no site em vez do bloco. Os campos acima deixam de contar.',
      },
    },
    {
      name: 'customCss',
      label: 'CSS só deste bloco',
      type: 'code',
      access: { create: privilegedField, update: privilegedField },
      admin: {
        language: 'css',
        editorOptions: { minimap: { enabled: false }, wordWrap: 'on' },
        description: 'Aplica-se só dentro deste bloco. Ex.: h2 { color: #1c3d76; }  ·  & { padding: 40px 0; } para a caixa do bloco.',
      },
    },
    {
      name: 'customJs',
      label: 'JavaScript só deste bloco',
      type: 'code',
      access: { create: privilegedField, update: privilegedField },
      admin: {
        language: 'javascript',
        editorOptions: { minimap: { enabled: false }, wordWrap: 'on' },
        description: 'Corre depois de a página abrir, com root = a caixa deste bloco. Ex.: root.querySelector("h2").textContent',
      },
    },
  ],
}
