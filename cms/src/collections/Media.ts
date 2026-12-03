import type { CollectionConfig } from 'payload'
import path from 'path'
import { fileURLToPath } from 'url'
import { anyone, isLoggedIn } from '../access'

const dirname = path.dirname(fileURLToPath(import.meta.url))

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Ficheiro', plural: 'Ficheiros' },
  admin: { group: 'Ficheiros', defaultColumns: ['filename', 'alt', 'mimeType', 'updatedAt'] },
  access: { read: anyone, create: isLoggedIn, update: isLoggedIn, delete: isLoggedIn },
  upload: {
    staticDir: path.resolve(dirname, '../../media'),
    mimeTypes: ['image/*', 'video/mp4', 'application/pdf'],
    imageSizes: [
      { name: 'thumb', width: 400 },
      { name: 'card', width: 800 },
      { name: 'large', width: 1920 },
    ],
    adminThumbnail: 'thumb',
    focalPoint: true,
  },
  fields: [
    {
      name: 'alt',
      label: 'Texto alternativo / descrição',
      type: 'text',
      required: true,
      localized: true,
      admin: { description: 'Obrigatório: descreve o que se vê (acessibilidade e SEO). Em PDF e vídeo, diz o que é.' },
    },
    { name: 'caption', label: 'Legenda', type: 'text', localized: true },
  ],
}
