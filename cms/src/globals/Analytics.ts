import type { Access, GlobalConfig } from 'payload'
import { isPrivileged, privilegedField } from '../access'

const privileged: Access = ({ req }) => isPrivileged(req)

/**
 * Análise e cookies: Google Analytics 4 e Google Tag Manager, com o aviso de cookies do site (Consent Mode v2,
 * modo básico: nada vai para a Google antes de a pessoa aceitar). O site lê isto em site-config.json (build.mjs).
 * Só Proprietários e Administradores mudam (o Tag Manager põe código no site).
 */
export const Analytics: GlobalConfig = {
  slug: 'analytics',
  label: 'Análise e cookies',
  admin: {
    group: 'Definições',
    hidden: ({ user }) => !['owner', 'admin'].includes(String((user as { role?: string } | null)?.role ?? '')),
    components: {
      elements: {
        Description: {
          path: '/components/admin/SettingsTabs#SettingsTabs',
          clientProps: { description: 'Google Analytics 4, Google Tag Manager e o aviso de cookies do site. Nada é medido sem a pessoa aceitar.' },
        },
      },
    },
  },
  access: { read: () => true, update: privileged },
  fields: [
    { name: 'status', type: 'ui', admin: { components: { Field: '/components/admin/AnalyticsStatus#AnalyticsStatus' } } },
    {
      name: 'enabled',
      label: 'Medir o site (ligado)',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'Desligado: o site não carrega o Google Analytics nem o Tag Manager e não mostra o aviso de cookies.' },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'ga4Id',
          label: 'Google Analytics 4 — ID de medição',
          type: 'text',
          admin: { width: '50%', placeholder: 'G-ABC123XYZ', description: 'Google Analytics › Administrador › Fluxos de dados › o site.' },
          validate: (v: unknown) => !v || /^G-[A-Z0-9]{4,}$/.test(String(v).trim()) || 'O ID tem de ser do tipo G-ABC123XYZ.',
        },
        {
          name: 'gtmId',
          label: 'Google Tag Manager — contentor',
          type: 'text',
          admin: { width: '50%', placeholder: 'GTM-ABC1234', description: 'tagmanager.google.com › o contentor do site. Os tags lá dentro seguem o aviso de cookies.' },
          validate: (v: unknown) => !v || /^GTM-[A-Z0-9]{4,}$/.test(String(v).trim()) || 'O contentor tem de ser do tipo GTM-ABC1234.',
        },
      ],
    },
    {
      name: 'domains',
      label: 'Domínios onde mede',
      type: 'text',
      defaultValue: 'certoma.pt, www.certoma.pt',
      admin: { description: 'Separados por vírgulas. Noutros endereços (ex.: o site de testes) não mede nem mostra o aviso. Para testar no site de testes, junte-o aqui.' },
    },
    {
      type: 'collapsible',
      label: 'Aviso de cookies',
      admin: { initCollapsed: true },
      fields: [
        {
          name: 'consentVersion',
          label: 'Versão do consentimento',
          type: 'number',
          defaultValue: 1,
          min: 1,
          admin: { description: 'Aumente (ex.: de 1 para 2) quando mudar o que se mede ou a política: o aviso volta a aparecer a toda a gente. A escolha também é pedida de novo ao fim de 6 meses.' },
        },
        {
          name: 'bannerText',
          label: 'Texto do aviso',
          type: 'textarea',
          localized: true,
          defaultValue: 'Usamos cookies de estatística (Google Analytics) para perceber como o site é usado e, com a sua autorização, cookies de marketing para medir campanhas. Pode aceitar, recusar ou escolher.',
        },
        {
          type: 'row',
          fields: [
            { name: 'acceptLabel', label: 'Botão "Aceitar"', type: 'text', localized: true, defaultValue: 'Aceitar tudo', admin: { width: '33%' } },
            { name: 'rejectLabel', label: 'Botão "Recusar"', type: 'text', localized: true, defaultValue: 'Recusar', admin: { width: '33%' } },
            { name: 'customizeLabel', label: 'Botão "Escolher"', type: 'text', localized: true, defaultValue: 'Escolher', admin: { width: '33%' } },
          ],
        },
        { name: 'analyticsLabel', label: 'Categoria: estatística', type: 'text', localized: true, defaultValue: 'Estatística (Google Analytics)' },
        { name: 'marketingLabel', label: 'Categoria: marketing', type: 'text', localized: true, defaultValue: 'Marketing (anúncios e campanhas)' },
        { name: 'policyLink', label: 'Ligação da política', type: 'text', defaultValue: '/politica-de-privacidade', admin: { description: 'Página com a política de privacidade e cookies.' } },
      ],
    },
    {
      name: 'events',
      label: 'Eventos enviados',
      type: 'group',
      admin: { description: 'O GA4 já mede sozinho páginas vistas, scroll e saídas para outros sites (Medição otimizada).' },
      fields: [
        { name: 'leads', label: 'Formulário enviado (generate_lead, com o tipo de pedido)', type: 'checkbox', defaultValue: true },
        { name: 'quoteClick', label: 'Clique em "Pedir orçamento" (click_quote)', type: 'checkbox', defaultValue: true },
        { name: 'phone', label: 'Clique num telefone (click_phone)', type: 'checkbox', defaultValue: true },
        { name: 'email', label: 'Clique num email (click_email)', type: 'checkbox', defaultValue: true },
        { name: 'whatsapp', label: 'Clique no WhatsApp (click_whatsapp)', type: 'checkbox', defaultValue: true },
        { name: 'downloads', label: 'Descarga de catálogo / PDF (download_catalogue)', type: 'checkbox', defaultValue: true },
        { name: 'productView', label: 'Produto visto (view_item)', type: 'checkbox', defaultValue: true },
        { name: 'search', label: 'Pesquisa no site (search)', type: 'checkbox', defaultValue: true },
      ],
    },
    {
      name: 'debug',
      label: 'Modo de depuração',
      type: 'checkbox',
      defaultValue: false,
      access: { update: privilegedField },
      admin: { description: 'As visitas aparecem em tempo real no GA4 › Administrador › DebugView. Desligue depois de testar.' },
    },
  ],
}
