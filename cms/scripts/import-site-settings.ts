/**
 * Passo 9: preenche Definições do site › Instalações e Redes sociais com os dados que o site já mostra (página
 * Contactos e rodapé), para os dados da empresa para o Google (org-data.mjs) virem do CMS e se editarem lá.
 *
 * Só preenche o que estiver vazio: se já houver instalações ou redes escritas no CMS, ficam como estão.
 * Corre no arranque do Docker quando este ficheiro muda; no PC: npx payload run scripts/import-site-settings.ts
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
// módulo .mjs partilhado com o gerador do site (allowJs no tsconfig)
import { DEFAULT_SOCIAL, officesFromContacts } from '../src/lib/org-data.mjs'

type Any = Record<string, any>
const payload = await getPayload({ config })
const s = (await payload.findGlobal({ slug: 'site-settings', depth: 0 })) as Any
const data: Any = {}
if (!(s.offices || []).length) data.offices = officesFromContacts()
const social = s.social || {}
if (!Object.values(social).some(Boolean)) data.social = DEFAULT_SOCIAL
if (s.foundingYear == null) data.foundingYear = 1986
if (Object.keys(data).length) {
  await payload.updateGlobal({ slug: 'site-settings', data: data as never })
  console.log(`[certoma-cms] passo 9: Definições do site preenchidas (${Object.keys(data).join(', ')}).`)
} else console.log('[certoma-cms] passo 9: Definições do site já tinham instalações e redes; nada mudou.')
process.exit(0)
