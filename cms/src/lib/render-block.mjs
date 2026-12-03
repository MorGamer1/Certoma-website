/**
 * Motor dos "blocos de código": pega no que está guardado na coleção "Blocos de código"
 * (HTML com {{campos}}, CSS, JS e a lista de campos) e nos valores preenchidos numa página,
 * e devolve o HTML, o CSS e o JS finais.
 *
 * É JavaScript simples e sem dependências, para o mesmo ficheiro servir o build.mjs (que gera o site)
 * e o admin (pré-visualização). Não executa código do template: só substitui campos, por isso um
 * template nunca consegue fazer mais do que escrever HTML.
 *
 * Sintaxe do HTML (a mesma do Mustache):
 *   {{campo}}            valor, com os caracteres especiais escapados (seguro)
 *   {{{campo}}}          valor sem escapar (só para HTML teu, ex.: {{{texto_html}}})
 *   {{#campo}}…{{/campo}}  mostra se o campo tiver valor; se for uma lista, repete para cada item
 *   {{^campo}}…{{/campo}}  mostra se o campo estiver vazio
 *   {{.}}                o item atual (em listas de valores simples)
 *   {{! comentário }}    não aparece
 */

// ------------------------------------------------------------------ escape
export const escapeHtml = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;')

// ------------------------------------------------------------------ templates
const TAG = /\{\{\{\s*([^}]+?)\s*\}\}\}|\{\{\s*([#^/&!]?)\s*([^}]*?)\s*\}\}/g

/** Texto -> árvore. Lança Error com uma mensagem em português se as secções não fecharem bem. */
export function parseTemplate(template) {
  const root = { children: [] }
  const stack = [root]
  let last = 0
  const lineAt = (i) => template.slice(0, i).split('\n').length
  const text = (t) => t && stack[stack.length - 1].children.push({ type: 'text', value: t })
  for (const m of template.matchAll(TAG)) {
    text(template.slice(last, m.index))
    last = m.index + m[0].length
    if (m[1] !== undefined) {
      stack[stack.length - 1].children.push({ type: 'var', name: m[1], raw: true })
      continue
    }
    const [, sigil, name] = [m[0], m[2], m[3]]
    if (sigil === '!') continue
    if (sigil === '#' || sigil === '^') {
      const node = { type: 'section', name, inverted: sigil === '^', children: [], line: lineAt(m.index) }
      stack[stack.length - 1].children.push(node)
      stack.push(node)
    } else if (sigil === '/') {
      const open = stack.length > 1 ? stack.pop() : null
      if (!open || open.name !== name) {
        throw new Error(`Linha ${lineAt(m.index)}: o {{/${name}}} não fecha nenhum {{#${name}}}.`)
      }
    } else {
      if (!name) throw new Error(`Linha ${lineAt(m.index)}: há um {{ }} vazio.`)
      stack[stack.length - 1].children.push({ type: 'var', name, raw: sigil === '&' })
    }
  }
  text(template.slice(last))
  if (stack.length > 1) {
    const open = stack[stack.length - 1]
    throw new Error(`Linha ${open.line}: o {{#${open.name}}} nunca é fechado com {{/${open.name}}}.`)
  }
  return root.children
}

// só propriedades próprias: {{constructor}}, {{__proto__}} e semelhantes nunca chegam ao objeto de dados
const own = (o, k) => o !== null && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k)

function lookup(name, ctx) {
  if (name === '.') return ctx[ctx.length - 1]
  const [first, ...rest] = name.split('.')
  for (let i = ctx.length - 1; i >= 0; i--) {
    if (own(ctx[i], first)) {
      let v = ctx[i][first]
      for (const k of rest) v = own(v, k) ? v[k] : undefined
      return v
    }
  }
  return undefined
}

const isEmpty = (v) => v === undefined || v === null || v === false || v === '' || (Array.isArray(v) && v.length === 0)

function renderNodes(nodes, ctx) {
  let out = ''
  for (const n of nodes) {
    if (n.type === 'text') out += n.value
    else if (n.type === 'var') {
      const v = lookup(n.name, ctx)
      if (v === undefined || v === null || v === false) continue
      const s = v === true ? 'true' : String(v)
      out += n.raw ? s : escapeHtml(s)
    } else {
      const v = lookup(n.name, ctx)
      if (n.inverted) {
        if (isEmpty(v)) out += renderNodes(n.children, ctx)
      } else if (!isEmpty(v)) {
        if (Array.isArray(v)) for (const item of v) out += renderNodes(n.children, [...ctx, item])
        else out += renderNodes(n.children, typeof v === 'object' ? [...ctx, v] : ctx)
      }
    }
  }
  return out
}

/** Desenha um template com os dados. */
export function renderTemplate(template, data) {
  return renderNodes(parseTemplate(template), [data ?? {}])
}

// ------------------------------------------------------------------ campos
export const FIELD_TYPES = ['text', 'textarea', 'link', 'image', 'number', 'checkbox', 'select', 'list']
const NAME = /^[A-Za-z_][A-Za-z0-9_]*$/

/**
 * Lê e valida a lista de campos (JSON). Devolve { fields, errors }: `errors` são frases em português,
 * vazio se estiver tudo bem. Nunca lança erro.
 */
export function parseFields(input) {
  const errors = []
  let raw = input
  if (typeof input === 'string') {
    if (!input.trim()) return { fields: [], errors }
    try {
      raw = JSON.parse(input)
    } catch (ex) {
      return { fields: [], errors: [`O JSON dos campos não é válido (${ex.message}).`] }
    }
  }
  if (raw == null) return { fields: [], errors }
  if (!Array.isArray(raw)) return { fields: [], errors: ['Os campos têm de ser uma lista: [ { … }, { … } ].'] }

  const walk = (list, where, allowList) => {
    const seen = new Set()
    const out = []
    list.forEach((f, i) => {
      const at = `${where}campo ${i + 1}`
      if (!f || typeof f !== 'object') return errors.push(`${at}: tem de ser um objeto { "name": …, "type": … }.`)
      if (typeof f.name !== 'string' || !NAME.test(f.name)) return errors.push(`${at}: "name" tem de ter só letras, números e _ e não pode começar por número.`)
      if (seen.has(f.name)) return errors.push(`${at}: o nome "${f.name}" está repetido.`)
      seen.add(f.name)
      if (!FIELD_TYPES.includes(f.type)) return errors.push(`${at} ("${f.name}"): "type" tem de ser um de ${FIELD_TYPES.join(', ')}.`)
      const field = { name: f.name, label: typeof f.label === 'string' && f.label ? f.label : f.name, type: f.type }
      if (f.default !== undefined) field.default = f.default
      if (typeof f.help === 'string') field.help = f.help
      if (f.type === 'select') {
        if (!Array.isArray(f.options) || !f.options.length) return errors.push(`${at} ("${f.name}"): um "select" precisa de "options": ["a", "b"].`)
        field.options = f.options.map((o) => (o && typeof o === 'object' ? { value: String(o.value), label: String(o.label ?? o.value) } : { value: String(o), label: String(o) }))
      }
      if (f.type === 'list') {
        if (!allowList) return errors.push(`${at} ("${f.name}"): uma lista não pode ter outra lista lá dentro.`)
        if (!Array.isArray(f.fields) || !f.fields.length) return errors.push(`${at} ("${f.name}"): uma "list" precisa de "fields": [ … ].`)
        field.fields = walk(f.fields, `${where}${f.name} › `, false)
      }
      out.push(field)
    })
    return out
  }
  const fields = walk(raw, '', true)
  return { fields: errors.length ? [] : fields, errors }
}

/** Valor por omissão de um campo. */
function defaultValue(f) {
  if (f.default !== undefined) return f.default
  switch (f.type) {
    case 'checkbox': return false
    case 'select': return f.options[0].value
    case 'list': return []
    default: return ''
  }
}

/** Valores por omissão de todos os campos (usado como exemplo na pré-visualização). */
export function defaultsFromFields(fields) {
  return Object.fromEntries(fields.map((f) => [f.name, defaultValue(f)]))
}

/**
 * Junta os valores preenchidos com os valores por omissão e prepara-os para o template:
 *  - link:  "/noticias" passa a endereço completo do site
 *  - image: "/api/media/…" passa a endereço do CMS; "/…" é do site; endereços completos ficam como estão
 *  - textarea: além de {{campo}}, fica {{{campo_html}}} (escapado, com <br> nas mudanças de linha)
 * `ctx` = { siteBase, mediaBase }.
 */
export function prepareData(fields, values, ctx = {}) {
  const site = (ctx.siteBase || '').replace(/\/+$/, '')
  const media = (ctx.mediaBase || '').replace(/\/+$/, '')
  const src = values && typeof values === 'object' ? values : {}
  const out = {}
  for (const f of fields) {
    let v = src[f.name]
    if (v === undefined || v === null) v = defaultValue(f)
    switch (f.type) {
      case 'link':
        v = String(v).trim()
        out[f.name] = v.startsWith('/') ? site + v : v
        break
      case 'image':
        v = String(v).trim()
        out[f.name] = v.startsWith('/api/media/') ? media + v : v.startsWith('/') ? site + v : v
        break
      case 'number':
        out[f.name] = v === '' || Number.isNaN(Number(v)) ? '' : Number(v)
        break
      case 'checkbox':
        out[f.name] = v === true || v === 'true'
        break
      case 'select': {
        const ok = f.options.some((o) => o.value === String(v))
        out[f.name] = ok ? String(v) : f.options[0].value
        break
      }
      case 'list':
        out[f.name] = (Array.isArray(v) ? v : []).map((item) => prepareData(f.fields, item, ctx))
        break
      case 'textarea':
        out[f.name] = String(v)
        out[f.name + '_html'] = escapeHtml(String(v)).replace(/\r?\n/g, '<br>')
        break
      default:
        out[f.name] = String(v)
    }
  }
  return out
}

// ------------------------------------------------------------------ CSS, JS e caixa do bloco
const className = (slug) => `cb-${slug}`

/**
 * O CSS do bloco fica fechado dentro de ".cb-<slug> { … }" (CSS aninhado, suportado por todos os browsers atuais).
 * Assim "h2 { … }" só afeta os h2 deste bloco, e o que escreveres fora de seletores aplica-se à caixa do bloco.
 */
export function scopedCss(slug, css) {
  const body = String(css || '').trim()
  return body ? `.${className(slug)} {\n${body}\n}` : ''
}

/** O JS do bloco corre uma vez por cada cópia do bloco na página, com `root` = a caixa do bloco. */
export function scopedJs(slug, js) {
  const body = String(js || '').trim()
  return body
    ? `(function () {\n  document.querySelectorAll('[data-cb="${slug}"]').forEach(function (root) {\n${body}\n  });\n})();`
    : ''
}

/**
 * Desenha uma cópia do bloco: a caixa <div class="cb cb-slug" data-cb="slug"> com o HTML lá dentro.
 * `block` = { slug, html, fields } (campos em JSON ou já lidos). Nunca lança erro: se o template estiver mal
 * escrito devolve { html: '', error } para o site continuar a gerar-se.
 */
export function renderBlockHtml(block, values, ctx = {}) {
  const parsed = parseFields(block.fields)
  if (parsed.errors.length) return { html: '', error: parsed.errors[0] }
  try {
    const inner = renderTemplate(block.html || '', prepareData(parsed.fields, values, ctx))
    return { html: `<div class="cb ${className(block.slug)}" data-cb="${escapeHtml(block.slug)}">${inner}</div>`, error: null }
  } catch (ex) {
    return { html: '', error: ex.message }
  }
}
