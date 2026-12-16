/**
 * Doc leve de cada lead (pedido do site) para o CRM: Markdown com "front-matter" (YAML) no topo.
 * Código puro (sem Payload nem rede), testado em tests/lead-doc.test.mjs.
 *
 * O que o CRM pode contar com (contrato "certoma-lead/v1"; ver o README, secção "Leads → CRM"):
 *   - o 1.º bloco entre "---" é YAML; todas as chaves estão SEMPRE presentes (valor `null` quando vazio);
 *   - todo o texto vai entre aspas duplas (um telefone "+351…" ou "0912…" nunca é lido como número);
 *   - nomes das chaves em inglês e valores técnicos estáveis (type: "quote", status: "new", language: "pt");
 *   - `tags` já vem pronta para filtrar: lead, type/…, lang/…, product/…, category/…;
 *   - a mensagem escrita pela pessoa fica só no corpo, sob o título "## Mensagem".
 */

export const SCHEMA = 'certoma-lead/v1'

/** Tipos que contam como lead de vendas. Recrutamento (CVs) não: são candidaturas, não clientes. */
export const LEAD_TYPES = ['quote', 'contact', 'callback', 'catalogue']
export const isLeadType = (t) => LEAD_TYPES.includes(String(t))

const TITLE = {
  quote: 'Pedido de orçamento',
  contact: 'Contacto',
  callback: 'Liguem-me grátis',
  catalogue: 'Pedido de catálogo',
}

/** Texto numa só linha, bem formado, com aspas duplas (JSON é YAML válido); vazio → null. */
const str = (v) => {
  if (v == null) return 'null'
  let s = String(v)
  if (typeof s.isWellFormed === 'function' && !s.isWellFormed()) s = s.toWellFormed()
  s = s.replace(/[\r\n\u2028\u2029]+/g, ' ').trim()
  return s ? JSON.stringify(s) : 'null'
}
const bool = (v) => (v ? 'true' : 'false')
const num = (v) => (Number.isInteger(Number(v)) && String(v).trim() !== '' ? String(Number(v)) : str(v))
const iso = (v) => {
  const d = new Date(String(v))
  return Number.isNaN(d.getTime()) ? 'null' : JSON.stringify(d.toISOString())
}
const rel = (v) => (v && typeof v === 'object' ? v : null)
const slugTag = (s) =>
  String(s ?? '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

/** A mensagem vai para o corpo tal como foi escrita; só se protegem linhas que o Markdown leria como "---". */
const body = (s) =>
  String(s ?? '')
    .replace(/\r\n?/g, '\n')
    .trim()
    .split('\n')
    .map((l) => (/^\s*(-{3,}|={3,})\s*$/.test(l) ? `\\${l.trim()}` : l))
    .join('\n')

/**
 * @param {Record<string, any>} r  pedido da coleção "requests" lido com depth ≥ 1 (produto e categoria como objetos)
 * @returns {string}
 */
export function buildLeadDoc(r) {
  const product = rel(r.product)
  const category = rel(r.category)
  const type = String(r.type ?? '')
  const lang = r.language === 'en' ? 'en' : 'pt'

  const tags = ['lead', `type/${slugTag(type)}`, `lang/${lang}`]
  if (product?.slug) tags.push(`product/${slugTag(product.slug)}`)
  if (category?.slug) tags.push(`category/${slugTag(category.slug)}`)

  const lines = [
    '---',
    `schema: ${str(SCHEMA)}`,
    `id: ${num(r.id)}`,
    `type: ${str(type)}`,
    `status: ${str(r.status ?? 'new')}`,
    `language: ${str(lang)}`,
    `created_at: ${iso(r.createdAt)}`,
    `name: ${str(r.name)}`,
    `email: ${str(r.email)}`,
    `phone: ${str(r.phone)}`,
    `company: ${str(r.company)}`,
    `product_slug: ${str(product?.slug)}`,
    `product_name: ${str(product?.name)}`,
    `category_slug: ${str(category?.slug)}`,
    `category_name: ${str(category?.name)}`,
    `product_text: ${str(r.productText)}`,
    `source_url: ${str(r.sourceUrl)}`,
    `consent: ${bool(r.consent)}`,
    `tags: [${tags.map((t) => JSON.stringify(t)).join(', ')}]`,
    '---',
    '',
    `# ${TITLE[type] ?? 'Lead'} · ${String(r.name ?? '').replace(/[\r\n]+/g, ' ').trim() || 'sem nome'}`,
    '',
    '## Mensagem',
    '',
    body(r.message) || '(sem mensagem)',
    '',
  ]
  return lines.join('\n')
}
