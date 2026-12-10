/**
 * Passo 7 do guião SEO: títulos com significado (H1/H2) sem mudar o aspeto.
 *
 * As páginas recriadas do original usam <div class="t80 …"> / <div class="t50 …"> para os títulos. Para o Google
 * (e leitores de ecrã) o título da página tem de ser um <h1> e os títulos de secção <h2>. Aqui troca-se só a etiqueta:
 * as classes ficam iguais e a classe "hx" (assets/css) anula as margens e o peso que o browser dá aos títulos.
 *
 * Regra, por página:
 *   - H1: o primeiro título grande da página (t80 ou t50, o que vier primeiro); se não houver, o primeiro t25
 *     (formulários: "Pedido de orçamento ou demonstração"). Pode ser dado à parte (opts.h1), como na página inicial.
 *   - H2: os outros títulos grandes (t80 e t50).
 *   - Só se trocam <div> com texto simples lá dentro (sem outros <div>), e nunca se a página já tiver um <h1>.
 */

const TITLE = /<div(\s+class="([^"]*)"[^>]*)>((?:(?!<\/?div[\s>])[\s\S])*?)<\/div>/g
const BLOCKY = /<(p|ul|ol|li|h[1-6]|section|table|form|figure|img)[\s>]/i // estes não podem ficar dentro de um título
const has = (cls, t) => new RegExp(`(^|\\s)${t}(\\s|$)`).test(cls)

/**
 * @param {string} html  conteúdo da página (sem o <head>)
 * @param {{ hasH1?: boolean }} [opts]  hasH1: a página já tem o seu H1 (ex.: página inicial) → nada vira H1
 */
export function semanticHeadings(html, opts = {}) {
  let h1Done = !!opts.hasH1 || /<h1[\s>]/i.test(html)
  if (!h1Done) {
    // escolhe o H1: o primeiro título grande da página (t80 ou t50, pela ordem em que aparecem); sem nenhum, o primeiro t25
    for (const sizes of [['t80', 't50'], ['t25']]) {
      let done = false
      html = html.replace(TITLE, (m, attrs, cls, inner) => {
        if (done || !sizes.some((t) => has(cls, t)) || !inner.trim() || BLOCKY.test(inner)) return m
        done = true
        return `<h1${addHx(attrs)}>${inner}</h1>`
      })
      if (done) { h1Done = true; break }
    }
  }
  // os outros títulos grandes passam a H2
  return html.replace(TITLE, (m, attrs, cls, inner) =>
    (has(cls, 't80') || has(cls, 't50')) && inner.trim() && !BLOCKY.test(inner) ? `<h2${addHx(attrs)}>${inner}</h2>` : m)
}

/** Acrescenta a classe "hx" (repõe o aspeto de <div>: sem margens, peso e altura de linha herdados). */
function addHx(attrs) {
  return attrs.replace(/class="([^"]*)"/, (m, c) => (has(c, 'hx') ? m : `class="${c} hx"`))
}
