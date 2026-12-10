/**
 * Conteúdo da página de um produto, no formato que o gerador do site usa (product-page.mjs → renderProduct):
 *
 *   { banner, navCat, descTitle, descHtml, specs[{icon,value,label,note}], video, slideTitle, slides[],
 *     highlightsTitle, highlights[{img,title,html}], interior{title,img,points[{x,y,side,title,html,img}]},
 *     exterior{…}, gallery[], related[chave], catalogTitle }
 *
 * Duas origens, o mesmo formato:
 *   - pageDataFromCms(): o produto no CMS (separador "Página do produto"). É a origem normal desde o passo 5.
 *   - normalizeJsonPage(): cms/src/seed/product-pages.json (as fichas lidas do site antigo). Serve para a
 *     importação para o CMS e para os builds sem CMS (dados fixos).
 *
 * Imagens: ficheiro carregado no CMS (Ficheiros) ou, se não houver, o endereço do site antigo.
 * "related" são chaves: "cms:{id}" (produto do CMS) ou "legacy:{id}" (ID no site antigo).
 */
import { lexicalToHtml } from './rich-text.mjs'

const decode = (s) => String(s)
  .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/&#0?39;|&apos;/g, "'").replace(/&amp;/g, '&')

/** Valor de uma característica do site antigo ("PM<span class=animateNum>2</span>.5") -> texto ("PM2.5"). */
export function specPlain(html) {
  return decode(String(html || '')
    .replace(/<span class="animateNum"[^>]*>(\d+)<\/span>/g, '$1')
    .replace(/<[^>]*>/g, ''))
    .replace(/<span class=?|["<>]/g, '') // restos de HTML partido no site antigo (ex.: RCM ALFA)
    .replace(/\s+/g, ' ')
    .trim()
}

/** Texto de uma característica -> HTML, com cada número numa contagem animada (como no site original). */
export function specValueHtml(value) {
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  return esc(value || '').replace(/\d+/g, (n) => `<span class="animateNum" data-counter-target="${n}">${n}</span>`)
}

/** Endereço do YouTube (ou só o ID) -> ID do vídeo; outro endereço (ex.: .mp4) fica como está. */
export function videoRef(v) {
  const s = String(v || '').trim()
  if (!s) return ''
  const bare = /^([\w-]{10,12})(?:[?&#].*)?$/.exec(s) // só o ID (às vezes com "?feature=share")
  if (bare) return bare[1]
  const m = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{10,12})/.exec(s)
  return m ? m[1] : s
}

/** Tira a 1.ª imagem (<img>) de um bocado de HTML: { html sem a imagem, img }. */
function splitImage(html) {
  let img = ''
  const out = String(html || '').replace(/(\s*<br\s*\/?>)*\s*<img[^>]*src="([^"]+)"[^>]*>/i, (m, _br, src) => { img = src; return '' })
  return { html: out.replace(/(<br\s*\/?>\s*)+<\/p>/gi, '</p>').replace(/<p>\s*<\/p>/g, ''), img }
}

/** Ficha de product-pages.json -> formato da página (características em texto, imagem de cada ponto à parte). */
export function normalizeJsonPage(d) {
  if (!d) return null
  const view = (v) => v && {
    title: v.title || '',
    img: v.img || '',
    points: (v.points || []).map((pt) => ({ ...pt, ...splitImage(pt.html) })),
  }
  return {
    banner: d.banner || '',
    navCat: d.navCat || '',
    navItems: d.navItems || [],
    descTitle: d.descTitle || '',
    descHtml: d.descHtml || '',
    specs: (d.specs || []).map((s) => {
      // legenda com nota pequena por baixo ("TRABALHO*<br><small>*depende das condições da rota</small>")
      const [label, ...note] = String(s.label || '').split(/<br\s*\/?>/i)
      return { icon: s.icon || '', value: specPlain(s.value), label: specPlain(label), note: specPlain(note.join(' ')) }
    }),
    video: videoRef(d.video),
    slideTitle: d.slideTitle || '',
    slides: d.slides || [],
    highlightsTitle: d.highlightsTitle || '',
    highlights: (d.highlights || []).map((h) => ({ img: h.img || '', title: h.title || '', html: h.html || '' })),
    interior: view(d.interior),
    exterior: view(d.exterior),
    gallery: d.gallery || [],
    related: (d.related || []).map((id) => `legacy:${id}`),
    catalogTitle: d.catalogTitle || '',
  }
}

/**
 * Produto do CMS (pedido com depth=1, para as imagens virem com o endereço) -> formato da página.
 * @param {object} p  produto do CMS
 * @param {(upload: any, fallbackUrl?: string) => string} media  imagem carregada -> endereço (ou o de recurso)
 */
export function pageDataFromCms(p, media) {
  const pic = (row) => (row ? media(row.image, row.imageUrl || '') : '')
  const view = (rows) => {
    const v = (rows || [])[0]
    if (!v) return null
    return {
      title: v.title || '',
      img: pic(v),
      points: (v.points || []).map((pt) => ({
        x: Number(pt.x) || 0, y: Number(pt.y) || 0, side: pt.side === 'right' ? 'right' : 'left',
        title: pt.title || '', html: lexicalToHtml(pt.text), img: pic(pt),
      })),
    }
  }
  return {
    banner: pic((p.pageBanner || [])[0]),
    navCat: p.navCat || '',
    navItems: [],
    descTitle: p.descTitle || '',
    descHtml: lexicalToHtml(p.description),
    specs: (p.pageSpecs || []).map((s) => ({ icon: media(s.icon, s.iconUrl || ''), value: s.value || '', label: s.label || '', note: s.note || '' })),
    video: videoRef(p.videoUrl),
    slideTitle: p.slideTitle || '',
    slides: (p.pageSlides || []).map(pic).filter(Boolean),
    highlightsTitle: p.highlightsTitle || '',
    highlights: (p.pageHighlights || []).map((h) => ({ img: pic(h), title: h.title || '', html: lexicalToHtml(h.text) })),
    interior: view(p.pageInterior),
    exterior: view(p.pageExterior),
    gallery: (p.pageGallery || []).map(pic).filter(Boolean),
    related: (p.related || []).map((r) => (r && typeof r === 'object' ? r.id : r)).filter((id) => id != null).map((id) => `cms:${id}`),
    catalogTitle: p.catalogTitle || '',
  }
}

/** O produto do CMS já tem a página preenchida (importada do site antigo ou escrita no CMS)? */
export function hasCmsPage(p) {
  return !!(p && (p.pageImported || (p.pageBanner || []).length || (p.pageSpecs || []).length || (p.pageSlides || []).length ||
    (p.pageHighlights || []).length || (p.pageGallery || []).length || (p.pageInterior || []).length || (p.pageExterior || []).length))
}
