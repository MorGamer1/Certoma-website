/**
 * Código por bloco (Páginas › bloco › "Código"): HTML que substitui o desenho do bloco, CSS e JavaScript só
 * para aquele bloco naquela página. Usado pelos geradores do site (build.mjs e page-blocks.mjs).
 *
 * - HTML: se estiver preenchido, é escrito em vez do HTML que o site gera para o bloco (tal como está; só os
 *   administradores podem escrever código).
 * - CSS: fica dentro de `.cb-blk-<id> { … }` (CSS aninhado): `h2 { … }` mexe só nos títulos deste bloco e
 *   `& { … }` na caixa do bloco.
 * - JavaScript: corre uma vez, com `root` = a caixa do bloco.
 */
import { scopedCss, scopedJs } from './render-block.mjs'

const T = (x) => (x == null ? '' : String(x)).trim()

/** O bloco tem código próprio? */
export const hasBlockCode = (b) => Boolean(b && (T(b.customHtml) || T(b.customCss) || T(b.customJs)))

/** Aplica o código próprio do bloco ao HTML gerado. Sem código: devolve o HTML tal como veio. */
export function withBlockCode(b, html) {
  if (!hasBlockCode(b)) return html
  const key = 'blk-' + (String(b.id ?? '').replace(/[^\w-]/g, '') || Math.random().toString(36).slice(2, 10))
  const css = scopedCss(key, T(b.customCss))
  const js = scopedJs(key, T(b.customJs))
  return `<div class="cb cb-${key}" data-cb="${key}">${T(b.customHtml) || html}</div>` +
    (css ? `\n<style data-block-code>${css.replace(/<\/style/gi, '<\\/style')}</style>` : '') +
    (js ? `\n<script data-block-code>${js.replace(/<\/script/gi, '<\\/script')}</script>` : '')
}
