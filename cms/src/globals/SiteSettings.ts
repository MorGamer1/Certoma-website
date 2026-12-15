import type { GlobalConfig } from 'payload'
import { globalAccess, hiddenUnlessRead } from '../access'

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Definições do site',
  admin: { hidden: hiddenUnlessRead('site-settings'), group: 'Definições', components: { elements: { Description: { path: '/components/admin/SettingsTabs#SettingsTabs', clientProps: { description: 'Dados da empresa que aparecem no rodapé, nos contactos e no Google.' } } } } },
  access: globalAccess('site-settings'),
  fields: [
    { name: 'companyName', label: 'Nome da empresa', type: 'text', required: true, defaultValue: 'Certoma - Comércio Técnico De Máquinas Lda' },
    { name: 'freeCall', label: 'Texto de "Liguem-me grátis"', type: 'text', localized: true },
    { name: 'whatsapp', label: 'WhatsApp', type: 'text' },
    // Antigo (passo 10): passou para Definições › Análise e cookies. Fica escondido só para não perder o valor
    // (o site usa-o se "Análise e cookies" ainda não tiver ID).
    {
      name: 'ga4Id', label: 'Google Analytics 4 (ID de medição)', type: 'text',
      admin: { hidden: true, description: 'Ex.: G-ABC123XYZ (Google Analytics › Administrador › Fluxos de dados). Com o ID, o site mostra o aviso de cookies e só mede quem aceitar.' },
      validate: (v: unknown) => !v || /^G-[A-Z0-9]{4,}$/.test(String(v).trim()) || 'O ID tem de ser do tipo G-ABC123XYZ.',
    },
    // passo 9: vai para os dados da empresa que o Google lê na página inicial (org-data.mjs)
    { name: 'foundingYear', label: 'Ano de fundação', type: 'number', defaultValue: 1986 },
    {
      name: 'offices',
      label: 'Instalações',
      type: 'array',
      labels: { singular: 'Instalação', plural: 'Instalações' },
      admin: {
        description:
          'Também vão para os dados que o Google lê na página inicial (empresa e cada local). ' +
          'Nome, morada, código postal e telefone têm de estar escritos exatamente como no Google Business Profile.',
      },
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
        {
          name: 'hours', label: 'Horário', type: 'text',
          admin: { description: 'Como na página Contactos, ex.: "2ª a 6ª feira 09h00 - 12h30 | 14h00 - 18h30". Vai para o Google se seguir este formato.' },
        },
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
    {
      // "collapsible" só agrupa no ecrã: os campos continuam no nível principal (maintenanceMode não muda de sítio)
      type: 'collapsible',
      label: 'Página "Em breve" / manutenção',
      fields: [
        {
          name: 'maintenanceMode',
          label: 'Mostrar a página "Em breve" em vez do site',
          type: 'checkbox',
          defaultValue: false,
          admin: {
            description:
              'Ligado: quem abre o site vê só esta página (resposta 503, o Google não a indexa como conteúdo). ' +
              'Tu continuas a ver o site verdadeiro pelo link secreto (ver DOCKER.md). Demora uns segundos a aplicar.',
          },
        },
        { name: 'maintenanceEyebrow', label: 'Texto pequeno por cima do título', type: 'text', localized: true, defaultValue: 'Novo site' },
        { name: 'maintenanceTitle', label: 'Título', type: 'text', localized: true, defaultValue: 'Estamos a preparar algo novo' },
        {
          name: 'maintenanceMessage',
          label: 'Mensagem',
          type: 'textarea',
          localized: true,
          defaultValue: 'O novo site da Certoma está quase pronto. Entretanto, a nossa equipa continua disponível para o ajudar.',
          admin: { description: 'Uma linha em branco começa um parágrafo novo.' },
        },
        {
          type: 'row',
          fields: [
            { name: 'maintenancePhone', label: 'Telefone', type: 'text', defaultValue: '+351 231 947 620' },
            { name: 'maintenanceEmail', label: 'Email', type: 'email', defaultValue: 'vendas@certoma.pt' },
          ],
        },
        { name: 'maintenanceShowSocial', label: 'Mostrar as redes sociais', type: 'checkbox', defaultValue: true },
      ],
    },
  ],
}
