import type { CollectionConfig } from 'payload'
import path from 'path'
import { fileURLToPath } from 'url'
import { can, hiddenUnlessRead } from '../access'

const dirname = path.dirname(fileURLToPath(import.meta.url))

/**
 * Passo 10: CV enviados no formulário de candidatura. PRIVADO: só quem tem sessão no CMS os vê ou descarrega
 * (o CMS verifica a sessão antes de servir o ficheiro). Ficam no volume dos ficheiros, numa pasta própria (media/cv).
 * Ninguém os cria à mão: chegam pela rota /api/requests/submit (endpoints/submit-form.ts), ligados ao pedido.
 */
export const Cvs: CollectionConfig = {
  slug: 'cvs',
  labels: { singular: 'CV', plural: 'CV recebidos' },
  admin: { hidden: hiddenUnlessRead('cvs'), group: 'Pedidos', defaultColumns: ['filename', 'createdAt'], description: 'Anexos das candidaturas. Privado.' },
  access: { read: can('cvs', 'read'), create: () => false, update: () => false, delete: can('cvs', 'delete') },
  upload: {
    staticDir: path.resolve(dirname, '../../media/cv'),
    mimeTypes: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  },
  fields: [],
}
