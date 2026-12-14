/**
 * Texto rico do CMS (editor Lexical do Payload) <-> HTML, sem dependências.
 *
 * Usado em dois sentidos:
 *   - htmlToLexical(): na importação das fichas do site antigo (HTML simples: p, br, ul/ol, li, strong/b, em/i,
 *     u, a, h2–h4) para os campos de texto rico dos produtos;
 *   - lexicalToHtml(): no gerador do site, para escrever na página o que está no CMS.
 *
 * Só conhece os nós que o editor do CMS usa no dia a dia (parágrafo, quebra de linha, listas, títulos, citação,
 * ligação, texto com negrito/itálico/sublinhado/riscado/código). Um nó desconhecido escreve só os filhos.
 */

// ------------------------------------------------------------------ Lexical -> HTML
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// bits do campo "format" dos nós de texto do Lexical
const BOLD = 1, ITALIC = 2, STRIKE = 4, UNDERLINE = 8, CODE = 16, SUB = 32, SUP = 64

function textHtml(n) {
  let t = esc(n.text || '')
  const f = Number(n.format) || 0
  if (f & CODE) t = `<code>${t}</code>`
  if (f & SUB) t = `<sub>${t}</sub>`
  if (f & SUP) t = `<sup>${t}</sup>`
  if (f & STRIKE) t = `<s>${t}</s>`
  if (f & UNDERLINE) t = `<u>${t}</u>`
  if (f & ITALIC) t = `<em>${t}</em>`
  if (f & BOLD) t = `<strong>${t}</strong>`
  return t
}

function nodeHtml(n) {
  if (!n || typeof n !== 'object') return ''
  const kids = () => (n.children || []).map(nodeHtml).join('')
  switch (n.type) {
    case 'text': return textHtml(n)
    case 'linebreak': return '<br>'
    case 'tab': return ' '
    case 'paragraph': return `<p>${kids()}</p>`
    case 'heading': return `<${/^h[1-6]$/.test(n.tag) ? n.tag : 'h3'}>${kids()}</${/^h[1-6]$/.test(n.tag) ? n.tag : 'h3'}>`
    case 'quote': return `<blockquote>${kids()}</blockquote>`
    case 'list': {
      const tag = n.listType === 'number' || n.tag === 'ol' ? 'ol' : 'ul'
      return `<${tag}>${kids()}</${tag}>`
    }
    case 'listitem': return `<li>${kids()}</li>`
    case 'link':
    case 'autolink': {
      const url = n.fields?.url || n.url || ''
      if (!/^(https?:|mailto:|tel:|\/|#)/i.test(url)) return kids()
      const blank = n.fields?.newTab ? ' target="_blank" rel="noopener"' : ''
      return `<a href="${esc(url)}"${blank}>${kids()}</a>`
    }
    case 'horizontalrule': return '<hr>'
    default: return kids()
  }
}

/** Campo de texto rico (objeto { root }) -> HTML. Vazio -> ''. */
export function lexicalToHtml(rt) {
  const root = rt && typeof rt === 'object' ? rt.root || rt : null
  if (!root || !Array.isArray(root.children)) return ''
  const html = root.children.map(nodeHtml).join('')
  return html.replace(/^(<p><\/p>)+|(<p><\/p>)+$/g, '')
}

/**
 * Título curto em texto rico (só negrito e itálico) -> HTML numa linha: cada parágrafo fica uma linha do título (<br>).
 * Usado no título do banner com vídeo. Devolve também se há negrito, para o resto do título ficar fino (como no site).
 */
export function lexicalToInline(rt) {
  const root = rt && typeof rt === 'object' ? rt.root || rt : null
  if (!root || !Array.isArray(root.children)) return { html: '', bold: false }
  let bold = false
  const inline = (n) => {
    if (!n || typeof n !== 'object') return ''
    if (n.type === 'text') {
      const f = Number(n.format) || 0
      let t = esc(n.text || '')
      if (f & ITALIC) t = `<em>${t}</em>`
      if (f & BOLD) { bold = true; t = `<strong style="font-weight:900">${t}</strong>` }
      return t
    }
    if (n.type === 'linebreak') return '<br> '
    return (n.children || []).map(inline).join('')
  }
  const lines = root.children.map(inline).filter((l) => l.replace(/<[^>]+>/g, '').trim())
  return { html: lines.join('<br> '), bold }
}

/** Campo de texto rico -> texto simples (uma linha por parágrafo/item). */
export function lexicalToPlain(rt) {
  const out = []
  const walk = (n) => {
    if (!n || typeof n !== 'object') return
    if (n.type === 'text' && n.text) out.push(n.text)
    if (n.type === 'linebreak') out.push('\n')
    for (const c of n.children || []) walk(c)
    if (['paragraph', 'heading', 'listitem', 'quote'].includes(n.type)) out.push('\n')
  }
  walk(rt?.root)
  return out.join('').replace(/[ \t]*\n+/g, '\n').trim()
}

// ------------------------------------------------------------------ HTML -> Lexical
const decode = (s) => String(s)
  .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/&#0?39;|&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&amp;/g, '&')

const base = { direction: 'ltr', format: '', indent: 0, version: 1 }
const para = (children) => ({ type: 'paragraph', ...base, textFormat: 0, textStyle: '', children })
const text = (t, format) => ({ type: 'text', text: t, format, detail: 0, mode: 'normal', style: '', version: 1 })
const FORMAT_TAGS = { strong: BOLD, b: BOLD, em: ITALIC, i: ITALIC, u: UNDERLINE, s: STRIKE, strike: STRIKE, sub: SUB, sup: SUP, code: CODE }

/** Lista de tokens: { open: tag, attrs } | { close: tag } | { text } */
function tokens(html) {
  const out = []
  const re = /<!--[\s\S]*?-->|<\/?([a-zA-Z][a-zA-Z0-9]*)([^>]*)>|([^<]+)/g
  let m
  while ((m = re.exec(html))) {
    if (m[3] != null) out.push({ text: m[3] })
    else if (m[1]) {
      const tag = m[1].toLowerCase()
      if (m[0][1] === '/') out.push({ close: tag })
      else out.push({ open: tag, attrs: m[2] || '' })
    }
  }
  return out
}

/**
 * HTML simples -> campo de texto rico do Payload ({ root }).
 * Imagens (<img>) não entram no texto: devolve-as em `images` (endereços), para irem para um campo de imagem.
 */
export function htmlToLexical(html) {
  const blocks = []
  const images = []
  let inline = null // filhos do bloco atual (parágrafo, item, título)
  let format = 0
  const fmtStack = []
  const listStack = [] // listas abertas (a mais funda no fim)
  let link = null
  let blockTag = null

  const target = () => {
    if (inline) return inline
    // texto solto fora de um bloco: abre um parágrafo
    inline = []
    blockTag = 'p'
    blocks.push(para(inline))
    return inline
  }
  const push = (node) => { (link ? link.children : target()).push(node) }
  const closeBlock = () => {
    if (inline) {
      // tira quebras de linha e espaços no fim e no início do bloco
      while (inline.length && (inline[inline.length - 1].type === 'linebreak' || (inline[inline.length - 1].type === 'text' && !inline[inline.length - 1].text.trim()))) inline.pop()
      while (inline.length && (inline[0].type === 'linebreak' || (inline[0].type === 'text' && !inline[0].text.trim()))) inline.shift()
      if (inline.length && inline[0].type === 'text') inline[0].text = inline[0].text.replace(/^\s+/, '')
      const last = inline[inline.length - 1]
      if (last && last.type === 'text') last.text = last.text.replace(/\s+$/, '')
    }
    inline = null
    blockTag = null
  }

  for (const t of tokens(html || '')) {
    if (t.text != null) {
      const s = decode(t.text).replace(/\s+/g, ' ')
      if (!s.trim() && !inline) continue // espaço entre blocos
      if (!s) continue
      if (listStack.length && !inline) continue // espaço entre <li>
      push(text(s, format))
      continue
    }
    if (t.open) {
      const tag = t.open
      if (tag === 'br') { push({ type: 'linebreak', version: 1 }); continue }
      if (tag === 'img') {
        const src = /src="([^"]+)"/i.exec(t.attrs)
        if (src) images.push(decode(src[1]))
        continue
      }
      if (FORMAT_TAGS[tag]) { fmtStack.push(format); format |= FORMAT_TAGS[tag]; continue }
      if (tag === 'a') {
        const href = /href="([^"]*)"/i.exec(t.attrs)
        link = { type: 'link', ...base, fields: { url: href ? decode(href[1]) : '', newTab: /target="_blank"/i.test(t.attrs), linkType: 'custom' }, children: [] }
        target().push(link)
        continue
      }
      if (tag === 'p' || tag === 'div') {
        if (listStack.length && inline) continue // <p> dentro de <li>: fica no item
        closeBlock(); inline = []; blockTag = 'p'; blocks.push(para(inline)); continue
      }
      if (/^h[1-6]$/.test(tag)) {
        closeBlock(); inline = []; blockTag = tag
        blocks.push({ type: 'heading', ...base, tag: tag === 'h1' ? 'h2' : tag, children: inline }); continue
      }
      if (tag === 'ul' || tag === 'ol') {
        closeBlock()
        const list = { type: 'list', ...base, listType: tag === 'ol' ? 'number' : 'bullet', start: 1, tag, children: [] }
        if (listStack.length) {
          // lista dentro de lista: vai num item próprio
          listStack[listStack.length - 1].children.push({ type: 'listitem', ...base, value: listStack[listStack.length - 1].children.length + 1, children: [list] })
        } else blocks.push(list)
        listStack.push(list)
        continue
      }
      if (tag === 'li') {
        const list = listStack[listStack.length - 1]
        if (!list) { closeBlock(); inline = []; blocks.push(para(inline)); continue }
        closeBlock()
        inline = []
        blockTag = 'li'
        list.children.push({ type: 'listitem', ...base, value: list.children.length + 1, children: inline })
        continue
      }
      continue // outras etiquetas (span, …): só o texto
    }
    if (t.close) {
      const tag = t.close
      if (FORMAT_TAGS[tag]) { format = fmtStack.length ? fmtStack.pop() : 0; continue }
      if (tag === 'a') { link = null; continue }
      if ((tag === 'p' || tag === 'div') && blockTag === 'p') { closeBlock(); continue }
      if (/^h[1-6]$/.test(tag) && blockTag && blockTag[0] === 'h') { closeBlock(); continue }
      if (tag === 'li') { closeBlock(); continue }
      if (tag === 'ul' || tag === 'ol') { closeBlock(); listStack.pop(); continue }
    }
  }
  closeBlock()
  // sem parágrafos vazios
  const children = blocks.filter((b) => b.type !== 'paragraph' || b.children.length)
  return { value: { root: { type: 'root', ...base, children } }, images }
}
