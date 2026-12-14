import { BoldFeature, ItalicFeature, lexicalEditor, ParagraphFeature } from '@payloadcms/richtext-lexical'
import type { Block } from 'payload'

export const VideoBanner: Block = {
  slug: 'videoBanner',
  labels: { singular: 'Banner com vídeo', plural: 'Banners com vídeo' },
  fields: [
    { name: 'video', label: 'Vídeo (mp4)', type: 'upload', relationTo: 'media' },
    { name: 'videoUrl', label: 'Vídeo (URL)', type: 'text', admin: { description: 'Temporário: usado enquanto o ficheiro não está em "Ficheiros".' } },
    { name: 'poster', label: 'Imagem de reserva', type: 'upload', relationTo: 'media' },
    { name: 'eyebrow', label: 'Linha pequena (em cima)', type: 'text', localized: true, admin: { description: 'Ex.: "1986 - 2026".' } },
    {
      name: 'title',
      label: 'Título',
      type: 'richText',
      localized: true,
      // só negrito e itálico, no próprio texto (selecionar e Ctrl+B / Ctrl+I, ou a barra que aparece ao selecionar)
      editor: lexicalEditor({ features: () => [ParagraphFeature(), BoldFeature(), ItalicFeature()] }),
      admin: { description: 'Cada parágrafo (Enter) fica numa linha do título. Selecione texto para pôr a negrito (Ctrl+B) ou itálico (Ctrl+I); o resto fica fino.' },
    },
    // formato antigo (antes do título com negrito/itálico): continua a funcionar enquanto o "Título" acima estiver vazio
    {
      name: 'heading',
      label: 'Título (formato antigo)',
      type: 'textarea',
      localized: true,
      admin: { condition: (_, s) => Boolean(s?.heading || s?.emphasis) && !hasText(s?.title), description: 'Usado só enquanto o "Título" acima estiver vazio. Passe o texto para lá e apague este.' },
    },
    {
      name: 'emphasis',
      label: 'Parte a negrito (formato antigo)',
      type: 'text',
      localized: true,
      admin: { condition: (_, s) => Boolean(s?.heading || s?.emphasis) && !hasText(s?.title) },
    },
    { name: 'buttonLabel', label: 'Texto do botão', type: 'text', localized: true, defaultValue: 'Saiba Mais' },
    { name: 'buttonLink', label: 'Ligação do botão', type: 'text', admin: { description: 'Endereço do site, ex.: /sobre-nos' } },
  ],
}

function hasText(rt: unknown): boolean {
  const root = (rt as { root?: { children?: unknown[] } } | null)?.root
  return JSON.stringify(root?.children ?? []).includes('"text":"')
}
