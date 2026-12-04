import type { Block } from 'payload'

/** Parte de cima da página de contactos: moradas com mapa, apresentação, redes sociais e contactos por departamento. */
export const ContactsOverview: Block = {
  slug: 'contactsOverview',
  labels: { singular: 'Contactos (moradas e departamentos)', plural: 'Contactos (moradas e departamentos)' },
  fields: [
    { name: 'title', label: 'Título da página', type: 'text', required: true, localized: true },
    {
      name: 'offices',
      label: 'Moradas',
      type: 'array',
      admin: { description: 'Cada morada aparece com o mapa por cima (primeiro à direita, depois à esquerda).' },
      fields: [
        { name: 'name', label: 'Nome', type: 'text', required: true, localized: true },
        { name: 'address', label: 'Morada (uma linha por linha)', type: 'textarea', localized: true },
        { name: 'gps', label: 'Coordenadas GPS (texto)', type: 'text' },
        { name: 'lat', label: 'Latitude (mapa)', type: 'number', required: true },
        { name: 'lng', label: 'Longitude (mapa)', type: 'number', required: true },
        { name: 'hours', label: 'Horário (uma linha por linha)', type: 'textarea', localized: true },
        { name: 'phone', label: 'Telefone', type: 'text' },
        { name: 'fax', label: 'Fax', type: 'text' },
      ],
    },
    { name: 'introTitle', label: 'Título da apresentação', type: 'text', localized: true },
    { name: 'introText', label: 'Texto da apresentação', type: 'textarea', localized: true },
    { name: 'socialLabel', label: 'Texto das redes sociais', type: 'text', localized: true },
    { name: 'formButtonLabel', label: 'Texto do botão do formulário', type: 'text', localized: true },
    { name: 'formButtonLink', label: 'Ligação do botão', type: 'text', defaultValue: '#contactForm' },
    {
      name: 'departments',
      label: 'Departamentos',
      type: 'array',
      fields: [
        { name: 'name', label: 'Nome', type: 'text', required: true, localized: true },
        { name: 'email', label: 'Email', type: 'email', required: true },
        { name: 'icon', label: 'Ícone (nome do ficheiro .svg)', type: 'text', required: true },
      ],
    },
  ],
}
