/**
 * Redirecionamentos 301 dos endereços antigos (site da critec) e dos que se criarem no CMS.
 *
 * Três origens, por ordem de prioridade (a primeira que tiver o endereço ganha):
 *   1. CMS › Sistema › Redirecionamentos (o que se escreve no admin)
 *   2. redirects.json na raiz do repositório (regras de base, vindas do mapa de 301 do vault)
 *   3. automáticas, pelo "ID no site antigo" (legacyId) de cada produto:
 *        /produtos/{id}/{qualquer coisa}  →  /produtos/{slug}        (o site antigo ignora o slug)
 *        /pedir-orcamento/{id}            →  /pedir-orcamento?produto={slug}  (id desconhecido: /pedir-orcamento)
 *
 * build-redirects.mjs junta as três numa tabela (_redirects.json) em cada build; docker/site-builder.mjs usa
 * resolveRedirect() para responder aos endereços que não correspondem a nenhuma página (o nginx só lhe pergunta
 * quando não encontra ficheiro, por isso uma página que exista ganha sempre a um redirecionamento).
 */

/** Caminho comparável: sem domínio, sem ?query nem #, com acentos descodificados, sem "/" no fim. */
export function normalizePath(raw) {
  let p = String(raw || '').trim()
  p = p.replace(/^https?:\/\/[^/]+/i, '') // aceita endereços completos (https://www.certoma.pt/inicio)
  p = p.replace(/[?#].*$/, '')
  try { p = decodeURIComponent(p) } catch {}
  if (!p.startsWith('/')) p = '/' + p
  if (p.length > 1) p = p.replace(/\/+$/, '')
  return p.normalize('NFC')
}

/** Destino: caminho do site ("/contactos", com ?query se tiver) ou endereço completo externo. */
export function normalizeTarget(raw) {
  const t = String(raw || '').trim()
  if (/^https?:\/\//i.test(t)) return t
  return t.startsWith('/') ? t : '/' + t
}

/**
 * Tabela de redirecionamentos a partir das três origens.
 * @param {{ cms?: {from,to,code}[], file?: {from,to,code}[], products?: {legacyId,slug}[], aliases?: Record<string,number|string> }} src
 *   aliases: ID antigo de um produto repetido -> ID antigo do produto que ficou (redirects.json › produtosIguais)
 * @returns {{ exact: Record<string,{to:string,code:number,source:string}>, products: Record<string,string> }}
 */
export function buildTable({ cms = [], file = [], products = [], aliases = {}, news = [], catalogs = [], jobs = [] } = {}) {
  const exact = {}
  const add = (list, source) => {
    for (const r of list) {
      if (!r || !r.from || !r.to) continue
      const from = normalizePath(r.from)
      if (from === '/' || exact[from]) continue // a página inicial nunca é redirecionada; a primeira origem ganha
      exact[from] = { to: normalizeTarget(r.to), code: Number(r.code) === 302 ? 302 : 301, source }
    }
  }
  add(cms, 'cms')
  add(file, 'redirects.json')
  const byId = {}
  for (const p of products) if (p && p.legacyId != null && p.slug) byId[String(p.legacyId)] = p.slug
  for (const [from, to] of Object.entries(aliases || {})) if (!byId[from] && byId[String(to)]) byId[from] = byId[String(to)]
  // passo 8: notícias, catálogos e ofertas pelo ID antigo (/noticia/{id}/…, /catalogos/{id}/…, /recrutamento/{id}/…)
  const ids = (list) => Object.fromEntries(list.filter((x) => x && x.legacyId != null && x.slug).map((x) => [String(x.legacyId), x.slug]))
  return { exact, products: byId, news: ids(news), catalogs: ids(catalogs), jobs: ids(jobs) }
}

/** Para onde vai um endereço pedido (ou null se não houver regra). */
export function resolveRedirect(table, raw) {
  const path = normalizePath(raw)
  const hit = table.exact[path] || table.exact[path.toLowerCase()]
  if (hit) return hit
  let m = path.match(/^\/produtos\/(\d+)(?:\/.*)?$/i)
  if (m && table.products[m[1]]) return { to: `/produtos/${table.products[m[1]]}`, code: 301, source: 'produto (legacyId)' }
  m = path.match(/^\/pedir-orcamento\/(\d+)$/i)
  if (m) {
    const slug = table.products[m[1]]
    // produto que já não existe: o formulário de orçamento sem produto escolhido
    return slug
      ? { to: `/pedir-orcamento?produto=${encodeURIComponent(slug)}`, code: 301, source: 'orçamento (legacyId)' }
      : { to: '/pedir-orcamento', code: 301, source: 'orçamento (produto antigo sem correspondência)' }
  }
  // passo 8: com o ID antigo conhecido vai para a página nova; sem ele, para a lista (a notícia/catálogo/oferta já não existe)
  m = path.match(/^\/noticia\/(\d+)(?:\/.*)?$/i)
  if (m) return table.news?.[m[1]]
    ? { to: `/noticias/${table.news[m[1]]}`, code: 301, source: 'notícia (legacyId)' }
    : { to: '/noticias', code: 301, source: 'notícia antiga sem correspondência' }
  m = path.match(/^\/catalogos\/(\d+)(?:\/.*)?$/i)
  if (m) return table.catalogs?.[m[1]]
    ? { to: `/catalogos/${table.catalogs[m[1]]}`, code: 301, source: 'catálogo (legacyId)' }
    : { to: '/catalogos', code: 301, source: 'catálogo antigo sem correspondência' }
  m = path.match(/^\/recrutamento\/([1-9]\d*)(?:\/.*)?$/i) // /recrutamento/0/… é a candidatura espontânea (redirects.json)
  if (m) return table.jobs?.[m[1]]
    ? { to: `/recrutamento/${table.jobs[m[1]]}`, code: 301, source: 'oferta (legacyId)' }
    : { to: '/recrutamento', code: 301, source: 'oferta antiga (fechada)' }
  return null
}
