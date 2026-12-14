/**
 * Pré-visualização no admin (separador ao lado da página): o site-builder corre build.mjs / build-pages.mjs com
 * CMS_PREVIEW_TOKEN = a sessão (payload-token) de quem está no admin. Aqui, todos os pedidos ao CMS passam a levar essa
 * sessão e as páginas e produtos pedem a versão em RASCUNHO (draft=true), para se ver o que ainda não foi publicado.
 *
 * CMS_PREVIEW_DOC (opcional) = ficheiro JSON com a página tal como está no formulário do admin (ainda por guardar):
 * substitui essa página nas respostas de /api/pages (pelo id; ou pelo endereço, se ainda não estiver guardada).
 * Sem CMS_PREVIEW_TOKEN (geração normal do site) não faz nada.
 */
import { readFileSync } from 'node:fs'

const token = process.env.CMS_PREVIEW_TOKEN
if (token) {
  let override = null
  try {
    if (process.env.CMS_PREVIEW_DOC) override = JSON.parse(readFileSync(process.env.CMS_PREVIEW_DOC, 'utf8'))
  } catch {
    override = null
  }
  const realFetch = globalThis.fetch
  globalThis.fetch = async (input, init = {}) => {
    let url = typeof input === 'string' ? input : input.url
    if (/\/api\/(pages|products)(\?|\/|$)/.test(url) && !/[?&]draft=/.test(url)) url += (url.includes('?') ? '&' : '?') + 'draft=true'
    const headers = new Headers(init.headers || {})
    headers.set('Authorization', `JWT ${token}`)
    const res = await realFetch(url, { ...init, headers })
    if (!override || !res.ok || !/\/api\/pages\?/.test(url)) return res
    const json = await res.json()
    const q = new URL(url).searchParams
    const wantSlug = q.get('where[slug][equals]')
    const excluded = (q.get('where[slug][not_in]') || '').split(',')
    let found = false
    json.docs = (json.docs || []).map((d) => {
      if (override.id != null && String(d.id) === String(override.id)) {
        found = true
        return { ...d, ...override }
      }
      return d
    })
    // filtro por endereço: se o endereço mudou no formulário, a página guardada já não corresponde
    if (wantSlug) json.docs = json.docs.filter((d) => d.slug === wantSlug)
    // página ainda não guardada: só entra quando se pede por este endereço, ou na lista de todas as páginas interiores
    const otherFilters = [...q.keys()].some((k) => k.startsWith('where[') && k !== 'where[slug][equals]' && k !== 'where[slug][not_in]')
    if (!found && !otherFilters && (wantSlug ? override.slug === wantSlug : !excluded.includes(override.slug))) json.docs.push(override)
    return new Response(JSON.stringify(json), { status: 200, headers: { 'content-type': 'application/json' } })
  }
}
