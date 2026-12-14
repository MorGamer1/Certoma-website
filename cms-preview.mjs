/**
 * Pré-visualização no admin (separador ao lado da página): o site-builder corre build.mjs / build-pages.mjs com
 * CMS_PREVIEW_TOKEN = a sessão (payload-token) de quem está no admin. Aqui, todos os pedidos ao CMS passam a levar essa
 * sessão e as páginas e produtos pedem a versão em RASCUNHO (draft=true), para se ver o que ainda não foi publicado.
 * Sem CMS_PREVIEW_TOKEN (geração normal do site) não faz nada.
 */
const token = process.env.CMS_PREVIEW_TOKEN
if (token) {
  const realFetch = globalThis.fetch
  globalThis.fetch = (input, init = {}) => {
    let url = typeof input === 'string' ? input : input.url
    if (/\/api\/(pages|products)(\?|\/|$)/.test(url) && !/[?&]draft=/.test(url)) url += (url.includes('?') ? '&' : '?') + 'draft=true'
    const headers = new Headers(init.headers || {})
    headers.set('Authorization', `JWT ${token}`)
    return realFetch(url, { ...init, headers })
  }
}
