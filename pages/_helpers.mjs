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
