import type { Block } from 'payload'

export const VideoBanner: Block = {
  slug: 'videoBanner',
  labels: { singular: 'Banner com vídeo', plural: 'Banners com vídeo' },
  fields: [
    { name: 'video', label: 'Vídeo (mp4)', type: 'upload', relationTo: 'media' },
    { name: 'videoUrl', label: 'Vídeo (URL)', type: 'text', admin: { description: 'Temporário: usado enquanto o ficheiro não está em "Ficheiros".' } },
    { name: 'poster', label: 'Imagem de reserva', type: 'upload', relationTo: 'media' },
    { name: 'eyebrow', label: 'Linha pequena (em cima)', type: 'text', localized: true, admin: { description: 'Ex.: "1986 - 2026".' } },
    { name: 'heading', label: 'Título', type: 'textarea', required: true, localized: true, admin: { description: 'Cada linha nova fica numa linha do título.' } },
    { name: 'emphasis', label: 'Parte a negrito (opcional)', type: 'text', localized: true, admin: { description: 'Vai numa linha própria, a negrito. Ex.: "RILEY ROBOT".' } },
    { name: 'buttonLabel', label: 'Texto do botão', type: 'text', localized: true, defaultValue: 'Saiba Mais' },
    { name: 'buttonLink', label: 'Ligação do botão', type: 'text', admin: { description: 'Endereço do site, ex.: /sobre-nos' } },
  ],
}
