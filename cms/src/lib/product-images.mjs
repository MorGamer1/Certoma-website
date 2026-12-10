/**
 * Imagens de uma página de produto e o texto alternativo (alt) de cada uma.
 *
 * Usado em dois sítios, para dizerem sempre o mesmo:
 *   - product-page.mjs (gerador do site): alt de cada imagem = o do CMS, ou o automático se estiver vazio;
 *   - cms/scripts/import-product-images.ts: preenche a lista "Textos alternativos das imagens" de cada produto
 *     no CMS, uma linha por imagem, com o sítio onde aparece e o texto automático.
 *
 * A chave de cada imagem ("secção:ficheiro") liga a linha do CMS à imagem na página, mesmo que a ordem mude.
 * Os ícones das características e os do site (catálogo, elétrico) são decorativos: alt vazio, não entram na lista.
 *
 * @param {object} d     conteúdo da ficha (cms/src/seed/product-pages.json)
 * @param {string} name  nome do produto
 * @param {string} [cover] imagem de capa (listagens e relacionados), se houver
 * @param {string} [shortText]
 * @returns {{ key: string, place: string, image: string, autoAlt: string }[]}
 */
export function productImages(d, name, cover = '', shortText = '') {
  const out = []
  const file = (u) => String(u || '').split('/').pop()
  const add = (section, image, place, autoAlt) => { if (image) out.push({ key: `${section}:${file(image)}`, place, image, autoAlt }) }
  add('capa', cover, 'Capa (listagens, menu e relacionados)', shortText ? `${name}, ${shortText.toLowerCase()}` : name)
  if (d) {
    add('banner', d.banner, 'Banner do topo', name)
    ;(d.slides || []).forEach((s, i, a) => add('imagens', s, `Imagens (carrossel) ${i + 1} de ${a.length}`, `${name}, imagem ${i + 1} de ${a.length}`))
    ;(d.highlights || []).forEach((h, i) => add('destaques', h.img, `Destaque ${i + 1}${h.title ? `: ${h.title}` : ''}`, h.title ? `${name}: ${h.title.toLowerCase()}` : name))
    if (d.interior) add('interior', d.interior.img, 'Interior', `${name}: interior`)
    if (d.exterior) add('exterior', d.exterior.img, 'Exterior', `${name}: exterior`)
    ;(d.gallery || []).forEach((g, i, a) => add('galeria', g, `Galeria ${i + 1} de ${a.length}`, `${name}, galeria, imagem ${i + 1} de ${a.length}`))
  }
  return out
}

/** Mapa chave -> alt final: o do CMS (linhas com texto) ou o automático. */
export function altMap(images, cmsRows = []) {
  const set = new Map((cmsRows || []).filter((r) => r && r.key && String(r.alt || '').trim()).map((r) => [r.key, String(r.alt).trim()]))
  return new Map(images.map((im) => [im.key, set.get(im.key) || im.autoAlt]))
}
