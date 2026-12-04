/** Ajudas comuns às páginas interiores. */
import { BASE, ico, e } from '../layout.mjs'

export { BASE, ico, e }
export const FILES = BASE + '/storage/files/original/'

/** Atributos de revelação ao fazer scroll: aos('up'), aos('right', 100) */
export const aos = (t = 'up', delay) => ` data-aos="fade-${t}"` + (delay ? ` data-aos-delay="${delay}"` : '')

/** Espaçador: sp('60 md-spacer0') → <div class="spacer60 md-spacer0"></div> */
export const sp = (c) => `<div class="spacer${c}"></div>`

/** Texto a partir de linhas separadas por \n → com <br> */
export const br = (s) => s.split('\n').map(e).join('<br>')

/** Redes sociais (as mesmas do rodapé) com revelação. */
export function socialsRow(layout, justify = 'justify-content-center justify-content-md-start') {
  const items = [['facebook', 'facebook-f', 'https://www.facebook.com/CertomaPt', 'Facebook'],
    ['instagram', 'instagram', 'https://www.instagram.com/certoma/', 'Instagram'],
    ['linkedin', 'linkedin-in', 'https://www.linkedin.com/company/certoma/', 'LinkedIn'],
    ['twitter', 'twitter', 'https://twitter.com/certomapt', 'Twitter'],
    ['youtube', 'youtube', 'https://www.youtube.com/channel/UC48nqUNgckrjeb3-yc0xo7g', 'YouTube']]
  return `<div class="d-flex align-items-center ${justify}">` + items.map(([cls, icon, url, label], i) =>
    `<a href="${url}" target="_blank" rel="noopener" aria-label="${label}" class="socialIcon ${cls}${i < 4 ? ' me-2' : ''}"${aos('up', i * 100)}>${ico(icon)}</a>`).join('') + '</div>'
}

/** Campo de formulário no formato do site: <div class="formBuild-input"><label>…</label><input …></div> */
export function field(id, label, kind = 'text', extra = '') {
  const control = kind === 'textarea' ? `<textarea id="${id}" name="${id}" rows="5"${extra}></textarea>` : `<input id="${id}" type="${kind}" name="${id}"${extra}>`
  return `<div class="formBuild-input"${aos()}><label for="${id}">${label}</label>${control}</div>`
}

/** Caixa que ocupa o lugar do reCAPTCHA (a recriação não usa o serviço da Google). */
export const recaptchaBox =
  `<div class="formBuild-input recaptchaForm"${aos()}><iframe width="304" height="78" title="reCAPTCHA (marcador)" ` +
  'srcdoc="&lt;body style=&quot;margin:0;font:13px/1.3 Roboto,Arial,sans-serif;color:#555;background:#f9f9f9;border:1px solid #d3d3d3;border-radius:3px;box-sizing:border-box;height:78px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center&quot;&gt;reCAPTCHA&lt;small style=&quot;font-size:10px;color:#999&quot;&gt;(não incluído na recriação)&lt;/small&gt;"></iframe></div>\n'

/** Mapa incorporado a partir de coordenadas (o original usa um endereço de embed próprio). */
export const mapEmbed = (lat, lng) => `https://maps.google.com/maps?q=${lat},${lng}&z=15&output=embed`

// ---------------------------------------------------------------- campo "Produto de interesse"
const plain = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/**
 * Árvore Setor › Categoria › (filtro) › Produto, a partir dos setores do menu:
 * [[id, nome, [[idCat, nomeCat], …], título, filtros, [[caminho, nome, frase, imagem, filtro, elétrico, idCat?], …]], …]
 * Os produtos vão para a categoria indicada em idCat (7.º valor, vem do CMS); sem ela vão para a 1.ª categoria do setor,
 * que é a lista que o menu do site mostra por omissão. Categorias sem produtos continuam escolhíveis (o cliente
 * ainda pode não saber o modelo). Dentro de cada categoria os produtos agrupam-se pela etiqueta de filtro (Condutor apeado, 1 m3…).
 */
export function buildProductTree(SECTORS = []) {
  return SECTORS.map(([sid, sname, cats = [], , , items = []]) => {
    const categories = cats.map(([cid, cname]) => ({ id: cid, name: cname, items: [] }))
    if (!categories.length) categories.push({ id: sid, name: '', virtual: true, items: [] }) // setor sem categorias: os produtos ficam logo debaixo do setor
    for (const it of items) (categories.find((c) => String(c.id) === String(it[6])) || categories[0]).items.push(it)
    for (const c of categories) {
      const groups = []
      for (const [href, name, sub, , flt, electric] of c.items) {
        let g = groups.find((x) => x.label === (flt || ''))
        if (!g) groups.push((g = { label: flt || '', products: [] }))
        g.products.push({ value: href, name, sub: sub || '', electric: Boolean(electric) })
      }
      c.groups = groups
      delete c.items
    }
    return { id: sid, name: sname, count: items.length, categories }
  })
}

/**
 * Campo de pesquisa com lista por categorias (combobox). Escreve-se para pesquisar, ou abre-se a árvore.
 * Guarda o valor escolhido em <input type="hidden" name="{id}"> (caminho do produto, ex. "61/rcm-bit", ou "categoria:33")
 * e o que estiver escrito em "{id}-texto" (texto livre, para um produto que não está na lista).
 * O comportamento está em assets/js/pages.js (initProductPickers); sem JavaScript o campo é só texto livre.
 */
export function productPicker({ id, label = 'Produto de interesse', required = false, placeholder = 'Pesquise ou escolha na lista', hint = 'Não encontra? Escreva livremente o que procura.', sectors = [] }) {
  const tree = buildProductTree(sectors)
  let n = 0
  const rid = () => `${id}-o${++n}`
  const row = ({ level, value, name, path, search, sub = '', kind }) =>
    `<div role="treeitem" aria-level="${level}" aria-selected="false" id="${rid()}" class="ppRow ppOption" data-kind="${kind}" data-value="${e(value)}" data-label="${e(name)}" data-path="${e(path)}" data-search="${e(plain(search))}">` +
    `<span class="ppLabel">${e(name)}</span>${sub ? `<span class="ppSub">${e(sub)}</span>` : ''}${kind === 'category' ? '<span class="ppTag">categoria</span>' : ''}</div>`
  const head = (level, cls, name, count, open) =>
    `<div role="treeitem" aria-level="${level}" aria-expanded="${open}" id="${rid()}" class="ppRow ${cls}"><span class="ppLabel">${e(name)}</span>${count ? `<span class="ppCount">${count}</span>` : ''}<span class="ppChev" aria-hidden="true"></span></div>`

  const body = tree.map((s) => {
    const cats = s.categories.map((c) => {
      const path = c.virtual ? s.name : `${s.name} › ${c.name}`
      if (c.virtual) {
        return c.groups.map((g) => (g.label ? `<li role="none" class="ppGroupLabel" aria-hidden="true">${e(g.label)}</li>` : '') +
          g.products.map((p) => `<li role="none">${row({ level: 2, value: p.value, name: p.name, sub: p.sub, path: g.label ? `${path} › ${g.label}` : path, search: `${p.name} ${p.sub} ${s.name} ${g.label}`, kind: 'product' })}</li>`).join('')).join('')
      }
      if (!c.groups.length) return `<li role="none">${row({ level: 2, value: `categoria:${c.id}`, name: c.name, path, search: `${c.name} ${s.name} categoria`, kind: 'category' })}</li>`
      const groups = c.groups.map((g) => (g.label ? `<li role="none" class="ppGroupLabel" aria-hidden="true">${e(g.label)}</li>` : '') +
        g.products.map((p) => `<li role="none">${row({ level: 3, value: p.value, name: p.name, sub: p.sub, path: g.label ? `${path} › ${g.label}` : path, search: `${p.name} ${p.sub} ${c.name} ${s.name} ${g.label}`, kind: 'product' })}</li>`).join('')).join('')
      return `<li role="none">${head(2, 'ppCategory', c.name, 0, 'true')}<ul role="group">${groups}</ul></li>`
    }).join('')
    return `<li role="none">${head(1, 'ppSector', s.name, s.count, 'false')}<ul role="group" hidden>${cats}</ul></li>`
  }).join('')

  return `<div class="formBuild-input productPicker"${aos()} data-picker>` +
    `<label for="${id}-q">${e(label)}${required ? '*' : ''}</label>` +
    '<div class="ppWrap">' +
    `<div class="ppControl"><span class="ppIcon" aria-hidden="true">${ico('search')}</span>` +
    `<input id="${id}-q" class="ppInput" type="text" name="${id}-texto" role="combobox" aria-autocomplete="list" aria-haspopup="tree" aria-expanded="false" aria-controls="${id}-panel" autocomplete="off" spellcheck="false" placeholder="${e(placeholder)}"${required ? ' data-required' : ''}>` +
    `<button type="button" class="ppClear" aria-label="Limpar a escolha" hidden>${ico('times')}</button>` +
    '<button type="button" class="ppToggle" tabindex="-1" aria-label="Mostrar as categorias"><span class="ppChev" aria-hidden="true"></span></button></div>' +
    `<div class="ppPanel" id="${id}-panel" role="tree" aria-label="Produtos por categoria" hidden>` +
    `<ul class="ppTree" role="none">${body}</ul><div class="ppResults" role="listbox" aria-label="Resultados" hidden></div>` +
    `<div class="ppHint">${e(hint)}</div></div></div>` +
    `<div class="ppPath" hidden></div><div class="ppStatus" role="status" aria-live="polite"></div>` +
    `<input id="${id}" type="hidden" name="${id}" value=""></div>`
}
