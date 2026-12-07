#!/usr/bin/env node
/**
 * Gera a página "Em breve" / manutenção (manutencao.html), com o aspeto do site.
 *
 *   node build-maintenance.mjs                                   # textos por defeito
 *   node build-maintenance.mjs --cms http://127.0.0.1:3000       # textos de "Definições do site" no CMS
 * Opções: --out pasta   --locale pt   --media-base URL
 *
 * O ficheiro é sempre gerado. Mostrá-lo em vez do site é trabalho do servidor (container "site", ver DOCKER.md),
 * conforme a caixa "Mostrar a página Em breve" do CMS.
 */
import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { BASE, SPRITE, ico, e, cmsGet } from './layout.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const { values: ARGS } = parseArgs({
  options: { cms: { type: 'string' }, out: { type: 'string', default: HERE }, locale: { type: 'string', default: 'pt' }, 'media-base': { type: 'string' } },
})

// os mesmos valores por defeito dos campos do CMS (cms/src/globals/SiteSettings.ts)
const DEFAULTS = {
  companyName: 'Certoma - Comércio Técnico De Máquinas Lda',
  maintenanceEyebrow: 'Novo site',
  maintenanceTitle: 'Estamos a preparar algo novo',
  maintenanceMessage: 'O novo site da Certoma está quase pronto. Entretanto, a nossa equipa continua disponível para o ajudar.',
  maintenancePhone: '+351 231 947 620',
  maintenanceEmail: 'vendas@certoma.pt',
  maintenanceShowSocial: true,
}
const SOCIAL = [
  ['facebook', 'facebook-f', 'https://www.facebook.com/CertomaPt', 'Facebook'],
  ['instagram', 'instagram', 'https://www.instagram.com/certoma/', 'Instagram'],
  ['linkedin', 'linkedin-in', 'https://www.linkedin.com/company/certoma/', 'LinkedIn'],
  ['x', 'twitter', 'https://twitter.com/certomapt', 'X'],
  ['youtube', 'youtube', 'https://www.youtube.com/channel/UC48nqUNgckrjeb3-yc0xo7g', 'YouTube'],
]

let s = { ...DEFAULTS }
if (ARGS.cms) {
  const got = await cmsGet(ARGS.cms, '/api/globals/site-settings', { locale: ARGS.locale, depth: '1' })
  for (const [k, v] of Object.entries(got)) if (v !== null && v !== undefined && v !== '') s[k] = v
}

const mediaBase = (ARGS['media-base'] || ARGS.cms || '').replace(/\/+$/, '')
const mediaUrl = (m) => (m && typeof m === 'object' && m.url ? (m.url.startsWith('http') ? m.url : mediaBase + m.url) : null)
const logo = mediaUrl(s.logos?.main) || `${BASE}/storage/company/certoma-azul-menu_2023-02-07-16-41-14.svg`
const favicon = mediaUrl(s.logos?.favicon)

const paragraphs = String(s.maintenanceMessage).split(/\n\s*\n/).map((p) => `<p>${e(p.trim()).replace(/\n/g, '<br>')}</p>`).join('')
const tel = String(s.maintenancePhone || '').replace(/[^\d+]/g, '')
const contacts = [
  s.maintenancePhone && `<a href="tel:${e(tel)}" class="m-contact"><span class="m-label">Telefone</span>${e(s.maintenancePhone)}</a>`,
  s.maintenanceEmail && `<a href="mailto:${e(s.maintenanceEmail)}" class="m-contact"><span class="m-label">Email</span>${e(s.maintenanceEmail)}</a>`,
].filter(Boolean).join('')
const social = s.maintenanceShowSocial
  ? '<div class="m-social">' +
    SOCIAL.map(([key, icon, url, label]) => {
      const href = s.social?.[key] || url
      return `<a href="${e(href)}" target="_blank" rel="noopener" aria-label="${label}">${ico(icon)}</a>`
    }).join('') +
    '</div>'
  : ''

const html = `<!DOCTYPE html>
<html lang="${e(ARGS.locale)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${e(s.maintenanceTitle)} - ${e(s.companyName)}</title>
${favicon ? `<link rel="icon" href="${e(favicon)}">` : ''}
<style>
@font-face{font-family:"Hind Madurai";font-weight:300;font-display:swap;src:url(/assets/fonts/hind-madurai-latin-300-normal.woff2) format("woff2")}
@font-face{font-family:"Hind Madurai";font-weight:400;font-display:swap;src:url(/assets/fonts/hind-madurai-latin-400-normal.woff2) format("woff2")}
@font-face{font-family:"Hind Madurai";font-weight:600;font-display:swap;src:url(/assets/fonts/hind-madurai-latin-600-normal.woff2) format("woff2")}
@font-face{font-family:Poppins;font-weight:200;font-display:swap;src:url(/assets/fonts/poppins-latin-200-normal.woff2) format("woff2")}
@font-face{font-family:Poppins;font-weight:400;font-display:swap;src:url(/assets/fonts/poppins-latin-400-normal.woff2) format("woff2")}
:root{--navy:rgb(28,61,118);--ink:rgb(29,29,27);--paper:rgb(253,253,253);--muted:rgb(110,110,108)}
*,*::before,*::after{box-sizing:border-box}
html,body{margin:0;height:100%}
body{font-family:"Hind Madurai",sans-serif;background:var(--paper);color:var(--ink);font-size:18px;line-height:1.6;-webkit-font-smoothing:antialiased}
a{color:inherit;text-decoration:none}
.m-wrap{min-height:100%;display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr)}
.m-main{display:flex;flex-direction:column;padding:48px clamp(24px,6vw,96px)}
.m-logo img{height:44px;width:auto;display:block}
.m-wordmark{font-family:Poppins,sans-serif;font-weight:400;font-size:26px;letter-spacing:.18em;text-transform:uppercase;color:var(--navy)}
.m-body{flex:1;display:flex;flex-direction:column;justify-content:center;max-width:620px;padding:64px 0}
.m-eyebrow{font-family:Poppins,sans-serif;font-weight:400;font-size:13px;letter-spacing:.28em;text-transform:uppercase;color:var(--navy);display:flex;align-items:center;gap:16px}
.m-eyebrow::before{content:"";width:40px;height:1px;background:var(--navy)}
h1{font-family:Poppins,sans-serif;font-weight:200;text-transform:uppercase;color:var(--navy);font-size:clamp(38px,5.2vw,80px);line-height:1.05;margin:24px 0 32px;letter-spacing:-.01em}
.m-text p{margin:0 0 14px;max-width:520px;color:var(--ink)}
.m-contacts{display:flex;flex-wrap:wrap;gap:16px 48px;margin-top:40px;padding-top:32px;border-top:1px solid rgba(28,61,118,.18)}
.m-contact{display:flex;flex-direction:column;font-size:19px;color:var(--navy);transition:opacity .3s}
.m-contact:hover{opacity:.7}
.m-label{font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:var(--muted)}
.m-social{display:flex;gap:10px;margin-top:32px}
.m-social a{width:40px;height:40px;border:1px solid rgba(28,61,118,.3);border-radius:50%;display:flex;align-items:center;justify-content:center;color:var(--navy);transition:background .3s,color .3s}
.m-social a:hover{background:var(--navy);color:#fff}
.m-social .fa{display:inline-flex}
.m-social svg{width:15px;height:15px;fill:currentColor}
.m-foot{font-size:13px;color:var(--muted)}
.m-side{background:var(--navy);position:relative;overflow:hidden}
.m-side::before,.m-side::after{content:"";position:absolute;border:1px solid rgba(255,255,255,.14);border-radius:50%}
.m-side::before{width:120%;aspect-ratio:1;right:-55%;top:8%}
.m-side::after{width:80%;aspect-ratio:1;right:-30%;top:28%}
.m-mark{position:absolute;left:clamp(24px,4vw,64px);bottom:48px;font-family:Poppins,sans-serif;font-weight:200;font-size:clamp(64px,9vw,150px);line-height:.9;text-transform:uppercase;color:rgba(255,255,255,.08);letter-spacing:-.02em;user-select:none}
.m-in{opacity:0;transform:translateY(16px);animation:m-up .8s cubic-bezier(.2,.7,.2,1) forwards}
.m-in:nth-child(2){animation-delay:.1s}.m-in:nth-child(3){animation-delay:.2s}.m-in:nth-child(4){animation-delay:.3s}.m-in:nth-child(5){animation-delay:.4s}
@keyframes m-up{to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.m-in{animation:none;opacity:1;transform:none}}
@media (max-width:900px){
  .m-wrap{grid-template-columns:1fr;grid-template-rows:auto 10px}
  .m-side{min-height:10px}.m-side::before,.m-side::after,.m-mark{display:none}
  .m-main{padding:32px 24px}.m-body{padding:56px 0 40px}
  body{font-size:17px}
}
</style>
</head>
<body>
${SPRITE}
<div class="m-wrap">
  <main class="m-main">
    <a class="m-logo" href="/" aria-label="${e(s.companyName)}"><img src="${e(logo)}" alt="Certoma" onerror="this.outerHTML='<span class=&quot;m-wordmark&quot;>Certoma</span>'"></a>
    <div class="m-body">
      ${s.maintenanceEyebrow ? `<div class="m-eyebrow m-in">${e(s.maintenanceEyebrow)}</div>` : ''}
      <h1 class="m-in">${e(s.maintenanceTitle)}</h1>
      <div class="m-text m-in">${paragraphs}</div>
      ${contacts ? `<div class="m-contacts m-in">${contacts}</div>` : ''}
      ${social ? `<div class="m-in">${social}</div>` : ''}
    </div>
    <div class="m-foot">© ${new Date().getFullYear()} ${e(s.companyName)}</div>
  </main>
  <aside class="m-side" aria-hidden="true"><div class="m-mark">Certoma</div></aside>
</div>
</body>
</html>
`

const OUT = resolve(ARGS.out)
mkdirSync(OUT, { recursive: true })
writeFileSync(join(OUT, 'manutencao.html'), html)
console.log(`manutencao.html escrito: ${html.length} bytes${s.maintenanceMode ? ' (modo "Em breve" LIGADO no CMS)' : ''}`)
