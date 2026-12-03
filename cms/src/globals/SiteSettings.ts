import type { GlobalConfig } from 'payload'
import { anyone, isAdmin } from '../access'

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Definições do site',
  admin: { group: 'Definições' },
  access: { read: anyone, update: isAdmin },
  fields: [
    { name: 'companyName', label: 'Nome da empresa', type: 'text', required: true, defaultValue: 'Certoma - Comércio Técnico De Máquinas Lda' },
    { name: 'freeCall', label: 'Texto de "Liguem-me grátis"', type: 'text', localized: true },
    { name: 'whatsapp', label: 'WhatsApp', type: 'text' },
    {
      name: 'offices',
      label: 'Instalações',
      type: 'array',
      labels: { singular: 'Instalação', plural: 'Instalações' },
      fields: [
        { name: 'name', label: 'Nome', type: 'text', required: true },
        { name: 'kind', label: 'Tipo', type: 'select', defaultValue: 'branch', options: [{ label: 'Sede', value: 'headquarters' }, { label: 'Delegação', value: 'branch' }, { label: 'Showroom', value: 'showroom' }] },
        { name: 'address', label: 'Morada', type: 'text' },
        { name: 'postcode', label: 'Código postal', type: 'text' },
        { name: 'city', label: 'Localidade', type: 'text' },
        { name: 'country', label: 'País', type: 'text', defaultValue: 'Portugal' },
        { name: 'phone', label: 'Telefone', type: 'text' },
        { name: 'fax', label: 'Fax', type: 'text' },
        { name: 'mapUrl', label: 'Ligação do mapa', type: 'text' },
        { name: 'lat', label: 'Latitude', type: 'number' },
        { name: 'lng', label: 'Longitude', type: 'number' },
      ],
    },
    {
      name: 'emails',
      label: 'Emails por departamento',
      type: 'group',
      fields: [
        { name: 'general', label: 'Geral', type: 'email' },
        { name: 'commercial', label: 'Comercial', type: 'email' },
        { name: 'marketing', label: 'Marketing', type: 'email' },
        { name: 'finance', label: 'Administrativo / contabilidade', type: 'email' },
        { name: 'support', label: 'Assistência técnica', type: 'email' },
      ],
    },
    {
      name: 'social',
      label: 'Redes sociais',
      type: 'group',
      fields: [
        { name: 'facebook', label: 'Facebook', type: 'text' },
        { name: 'instagram', label: 'Instagram', type: 'text' },
        { name: 'linkedin', label: 'LinkedIn', type: 'text' },
        { name: 'x', label: 'X (Twitter)', type: 'text' },
        { name: 'youtube', label: 'YouTube', type: 'text' },
      ],
    },
    {
      name: 'logos',
      label: 'Logótipos',
      type: 'group',
      fields: [
        { name: 'main', label: 'Principal', type: 'upload', relationTo: 'media' },
        { name: 'alternative', label: 'Alternativo (fundo escuro)', type: 'upload', relationTo: 'media' },
        { name: 'print', label: 'Para impressão', type: 'upload', relationTo: 'media' },
        { name: 'favicon', label: 'Ícone do separador (favicon)', type: 'upload', relationTo: 'media' },
      ],
    },
    { name: 'maintenanceMode', label: 'Modo de manutenção', type: 'checkbox', defaultValue: false, admin: { description: 'Quando ligado, o site mostra uma página de manutenção.' } },
  ],
}
