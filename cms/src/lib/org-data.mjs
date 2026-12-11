/**
 * Passo 9: partes dos dados da empresa usadas pelo gerador do site (org-data.mjs, na raiz) e pelo CMS
 * (scripts/import-site-settings.ts): instalações da página Contactos, redes sociais por omissão, telefone e horário.
 */
import { readFileSync } from 'node:fs'

// redes sociais do rodapé (layout.mjs) e logótipo do site antigo: valores por omissão
export const DEFAULT_SOCIAL = {
  facebook: 'https://www.facebook.com/CertomaPt',
  instagram: 'https://www.instagram.com/certoma/',
  linkedin: 'https://www.linkedin.com/company/certoma/',
  x: 'https://twitter.com/certomapt',
  youtube: 'https://www.youtube.com/channel/UC48nqUNgckrjeb3-yc0xo7g',
}
export const DEFAULT_LOGO = 'https://www.certoma.pt/storage/company/certoma-azul-menu_2023-02-07-16-41-14.svg'

/**
 * Instalações a partir do bloco "Contactos" (morada em duas linhas: rua / "código - localidade, país").
 * @returns {{name,kind,address,postcode,city,country,phone,fax,lat,lng,hours}[]}
 */
export function officesFromContacts() {
  const pages = JSON.parse(readFileSync(new URL('../seed/inner-pages.json', import.meta.url), 'utf8'))
  const list = (Array.isArray(pages) ? pages : pages.pages || []).find((p) => p.slug === 'contactos')
  const block = (list?.blocks || []).find((b) => b.blockType === 'contactsOverview')
  return (block?.offices || []).map((o, i) => {
    const [street = '', rest = ''] = String(o.address || '').split('\n')
    const m = /^\s*(\d{4}-\d{3})\s*-?\s*([^,]+?)\s*(?:,\s*(.+))?$/.exec(rest)
    return {
      name: o.name === 'SEDE' ? 'Sede' : o.name === 'FILIAL' ? 'Filial' : o.name,
      kind: i === 0 ? 'headquarters' : 'branch',
      address: street.replace(/,\s*$/, '').trim(),
      postcode: m ? m[1] : '',
      city: m ? m[2] : '',
      country: (m && m[3]) || 'Portugal',
      phone: o.phone || '', fax: o.fax || '',
      lat: o.lat ?? null, lng: o.lng ?? null,
      hours: String(o.hours || '').replace(/\s*\n\s*/g, ' '),
    }
  })
}

/** "231 947 620" -> "+351 231 947 620" (números portugueses sem indicativo). */
export function intlPhone(p) {
  const s = String(p || '').trim()
  if (!s) return ''
  if (s.startsWith('+') || s.startsWith('00')) return s.replace(/^00/, '+')
  return /^\d{3}\s?\d{3}\s?\d{3}$/.test(s) ? `+351 ${s}` : s
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
/**
 * "2ª a 6ª feira 09h00 - 12h30 | 14h00 - 18h30" -> openingHoursSpecification. Só entende "Nª a Nª feira" (ou
 * "sábado"/"domingo" no fim) e horas "HHhMM - HHhMM"; outra coisa → [] (nada é melhor do que um horário errado).
 */
export function openingHours(text) {
  const s = String(text || '').toLowerCase()
  const d = /([2-6])\s*ª\s*(?:feira\s*)?a\s*(?:([2-6])\s*ª|(sábado|domingo))/.exec(s)
  if (!d) return []
  const from = Number(d[1]) - 2
  const to = d[2] ? Number(d[2]) - 2 : d[3] === 'sábado' ? 5 : 6
  const days = DAYS.slice(from, to + 1)
  const ranges = [...s.matchAll(/(\d{1,2})h(\d{2})\s*-\s*(\d{1,2})h(\d{2})/g)]
  return ranges.map((r) => ({
    '@type': 'OpeningHoursSpecification', dayOfWeek: days,
    opens: `${r[1].padStart(2, '0')}:${r[2]}`, closes: `${r[3].padStart(2, '0')}:${r[4]}`,
  }))
}

