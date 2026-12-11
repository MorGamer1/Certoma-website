/**
 * Passo 9 do guião SEO: dados da empresa para o Google (schema.org Organization + um LocalBusiness por instalação),
 * escritos na página inicial (build.mjs). Não aparecem no ecrã.
 *
 * Origem: CMS › Definições do site (Instalações, Redes sociais, Logótipos, Ano de fundação). Sem CMS, ou com a lista de
 * instalações vazia, usa os dados da página Contactos (cms/src/seed/inner-pages.json) e as redes do rodapé.
 * O CMS é preenchido uma vez com esses mesmos dados (cms/scripts/import-site-settings.ts).
 */
import { canonicalUrl } from './seo.mjs'
import { DEFAULT_LOGO, DEFAULT_SOCIAL, intlPhone, officesFromContacts, openingHours } from './cms/src/lib/org-data.mjs'

/**
 * JSON-LD da empresa e das instalações.
 * @param {object} s  Definições do site (CMS, depth=1) — pode vir vazio
 * @param {(upload:any)=>string} [media]  imagem carregada -> endereço completo
 */
export function organizationJsonLd(s = {}, media = () => '') {
  const offices = (s.offices && s.offices.length ? s.offices : officesFromContacts())
  const social = { ...DEFAULT_SOCIAL, ...Object.fromEntries(Object.entries(s.social || {}).filter(([, v]) => v)) }
  const home = canonicalUrl('/')
  const orgId = `${home}#organizacao`
  const logo = media(s.logos?.main) || DEFAULT_LOGO
  const hq = offices.find((o) => o.kind === 'headquarters') || offices[0]
  const place = (o) => ({
    '@type': 'PostalAddress',
    ...(o.address ? { streetAddress: o.address } : {}),
    ...(o.postcode ? { postalCode: o.postcode } : {}),
    ...(o.city ? { addressLocality: o.city } : {}),
    addressCountry: /portugal/i.test(o.country || 'Portugal') ? 'PT' : o.country,
  })
  const org = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': orgId,
    name: 'Certoma',
    legalName: s.companyName || 'Certoma - Comércio Técnico De Máquinas Lda',
    url: home,
    logo: { '@type': 'ImageObject', url: logo },
    ...(s.foundingYear || s.foundingYear === undefined ? { foundingDate: String(s.foundingYear || 1986) } : {}),
    ...(hq?.phone ? { telephone: intlPhone(hq.phone) } : {}),
    ...(s.emails?.commercial ? { email: s.emails.commercial } : {}),
    ...(hq ? { address: place(hq) } : {}),
    sameAs: Object.values(social).filter((u) => /^https?:\/\//.test(u)),
  }
  const locals = offices.map((o, i) => ({
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    '@id': `${home}#local-${i + 1}`,
    name: `Certoma — ${o.name}${o.city && !String(o.name).includes(o.city) ? ` (${o.city})` : ''}`,
    parentOrganization: { '@id': orgId },
    url: home,
    image: logo,
    ...(o.phone ? { telephone: intlPhone(o.phone) } : {}),
    ...(o.fax ? { faxNumber: intlPhone(o.fax) } : {}),
    address: place(o),
    ...(o.lat != null && o.lng != null ? { geo: { '@type': 'GeoCoordinates', latitude: Number(o.lat), longitude: Number(o.lng) } } : {}),
    ...(o.mapUrl ? { hasMap: o.mapUrl } : {}),
    ...(openingHours(o.hours).length ? { openingHoursSpecification: openingHours(o.hours) } : {}),
  }))
  return [org, ...locals]
}
