/**
 * Doc leve de cada lead (pedido do site) para o CRM: Markdown com "front-matter" (YAML) no topo.
 * Código puro (sem Payload nem rede), testado em tests/lead-doc.test.mjs.
 *
 * O que o CRM pode contar com (contrato "certoma-lead/v1"; ver o README, secção "Leads → CRM"):
 *   - o 1.º bloco entre "---" é YAML; todas as chaves estão SEMPRE presentes (valor `null` quando vazio);
 *   - todo o texto vai entre aspas duplas (um telefone "+351…" ou "0912…" nunca é lido como número);
 *   - nomes das chaves em inglês e valores técnicos estáveis (type: "quote", status: "new", language: "pt");
 *   - `flags` lista sinais de ataque (html, sql_like, formula, link); vazia no normal. O texto NÃO é alterado por causa
 *     deles: o CRM decide (ex.: quarentena). Todo o texto vem sem caracteres de controlo/invisíveis e com tamanho limitado;
 *   - `tags` já vem pronta para filtrar: lead, type/…, lang/…, product/…, category/…;
 *   - a mensagem escrita pela pessoa fica só no corpo, sob o título "## Mensagem".
 */

import { clean, leadFlags, MAX, safeUrl } from './lead-sanitize.mjs'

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

/** A mensagem vai para o corpo (já limpa); só se protegem linhas que o Markdown leria como "---". */
const body = (s) =>
  String(s ?? '')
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
  // tudo o que veio de fora é limpo outra vez aqui (a lead pode ter sido criada no admin ou pela API)
  const c = {
    name: clean(r.name, { max: MAX.name }),
    email: clean(r.email, { max: MAX.email }),
    phone: clean(r.phone, { max: MAX.phone }),
    company: clean(r.company, { max: MAX.company }),
    productText: clean(r.productText, { max: MAX.productText }),
    message: clean(r.message, { max: MAX.message, multiline: true }),
    sourceUrl: safeUrl(r.sourceUrl),
    productSlug: clean(product?.slug, { max: 200 }),
    productName: clean(product?.name, { max: 200 }),
    categorySlug: clean(category?.slug, { max: 200 }),
    categoryName: clean(category?.name, { max: 200 }),
  }
  const flags = leadFlags(c)

  const tags = ['lead', `type/${slugTag(type)}`, `lang/${lang}`]
  if (c.productSlug) tags.push(`product/${slugTag(c.productSlug)}`)
  if (c.categorySlug) tags.push(`category/${slugTag(c.categorySlug)}`)
  if (flags.length) tags.push('flagged')

  const lines = [
    '---',
    `schema: ${str(SCHEMA)}`,
    `id: ${num(r.id)}`,
    `type: ${str(type)}`,
    `status: ${str(r.status ?? 'new')}`,
    `language: ${str(lang)}`,
    `created_at: ${iso(r.createdAt)}`,
    `name: ${str(c.name)}`,
    `email: ${str(c.email)}`,
    `phone: ${str(c.phone)}`,
    `company: ${str(c.company)}`,
    `product_slug: ${str(c.productSlug)}`,
    `product_name: ${str(c.productName)}`,
    `category_slug: ${str(c.categorySlug)}`,
    `category_name: ${str(c.categoryName)}`,
    `product_text: ${str(c.productText)}`,
    `source_url: ${str(c.sourceUrl)}`,
    `consent: ${bool(r.consent)}`,
    `flags: [${flags.map((f) => JSON.stringify(f)).join(', ')}]`,
    `tags: [${tags.map((t) => JSON.stringify(t)).join(', ')}]`,
    '---',
    '',
    `# ${TITLE[type] ?? 'Lead'} · ${c.name || 'sem nome'}`,
    '',
    '## Mensagem',
    '',
    body(c.message) || '(sem mensagem)',
    '',
  ]
  return lines.join('\n')
}
