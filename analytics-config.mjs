/**
 * site-config.json: o que o browser precisa para a medição (CMS › Definições › Análise e cookies). home.js lê-o.
 * Nada aqui é secreto: o ID do GA4 e o contentor do Tag Manager ficam sempre visíveis no código de qualquer site.
 */
const T = (x) => (x == null ? '' : String(x)).trim()
// texto de uma língua; sem tradução inglesa fica o texto inglês por omissão (não o português)
const loc = (v, l) => (v && typeof v === 'object' ? T(v[l]) : l === 'pt' ? T(v) : '')

const DEFAULTS = {
  pt: {
    text: 'Usamos cookies de estatística (Google Analytics) para perceber como o site é usado e, com a sua autorização, cookies de marketing para medir campanhas. Pode aceitar, recusar ou escolher.',
    accept: 'Aceitar tudo', reject: 'Recusar', customize: 'Escolher', save: 'Guardar escolha', analytics: 'Estatística (Google Analytics)', marketing: 'Marketing (anúncios e campanhas)', policy: 'Política de privacidade', prefs: 'Preferências de cookies',
  },
  en: {
    text: 'We use statistics cookies (Google Analytics) to understand how the site is used and, with your permission, marketing cookies to measure campaigns. You can accept, reject or choose.',
    accept: 'Accept all', reject: 'Reject', customize: 'Choose', save: 'Save choice', analytics: 'Statistics (Google Analytics)', marketing: 'Marketing (ads and campaigns)', policy: 'Privacy policy', prefs: 'Cookie preferences',
  },
}
const EVENT_KEYS = ['leads', 'quoteClick', 'phone', 'email', 'whatsapp', 'downloads', 'productView', 'search']

/**
 * a = global "analytics" lido com locale=all (textos {pt, en}); settings = "Definições do site" (o ga4Id antigo).
 * Devolve o objeto que vai para site-config.json.
 */
export function analyticsConfig(a = {}, settings = {}) {
  a = a && typeof a === 'object' ? a : {}
  let ga4Id = T(a.ga4Id)
  const gtmId = T(a.gtmId)
  let enabled = Boolean(a.enabled) && Boolean(ga4Id || gtmId)
  let domains = T(a.domains).split(/[\s,;]+/).map((d) => d.toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '')).filter(Boolean)
  // antes de "Análise e cookies" existir: o ID estava nas Definições do site e media em qualquer endereço
  if (!a.updatedAt && !ga4Id && !gtmId && /^G-[A-Z0-9]{4,}$/.test(T(settings.ga4Id))) {
    ga4Id = T(settings.ga4Id)
    enabled = true
    domains = ['*']
  }
  if (ga4Id && !/^G-[A-Z0-9]{4,}$/.test(ga4Id)) ga4Id = ''
  const gtm = /^GTM-[A-Z0-9]{4,}$/.test(gtmId) ? gtmId : ''
  const text = {}
  for (const l of ['pt', 'en']) {
    const d = DEFAULTS[l]
    text[l] = {
      ...d,
      text: loc(a.bannerText, l) || d.text,
      accept: loc(a.acceptLabel, l) || d.accept,
      reject: loc(a.rejectLabel, l) || d.reject,
      customize: loc(a.customizeLabel, l) || d.customize,
      analytics: loc(a.analyticsLabel, l) || d.analytics,
      marketing: loc(a.marketingLabel, l) || d.marketing,
    }
    // os textos por omissão estão em português: em inglês, se o CMS só tiver o português igual ao de origem, usa o inglês
    for (const k of ['text', 'accept', 'reject', 'customize', 'analytics', 'marketing']) if (l === 'en' && text.en[k] === DEFAULTS.pt[k]) text.en[k] = d[k]
  }
  const ev = a.events && typeof a.events === 'object' ? a.events : {}
  return {
    enabled: enabled && Boolean(ga4Id || gtm),
    ga4Id,
    gtmId: gtm,
    domains,
    version: Math.max(1, Number(a.consentVersion) || 1),
    policy: T(a.policyLink) || '/politica-de-privacidade',
    debug: Boolean(a.debug),
    events: Object.fromEntries(EVENT_KEYS.map((k) => [k, ev[k] !== false])),
    text,
  }
}
