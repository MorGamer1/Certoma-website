# Certoma – home page and inner pages recreation (fidelity test)

An independent rebuild of the certoma.pt home page and its main inner pages, written from scratch (own HTML/CSS/JS) from measurements of the live page.
**This is a test/study page, not the official site** – it is marked `noindex` and should not be published.

## Open it
Double-click `index.html`; the menus and footer link to the recreated inner pages (the other links still go to the real site). It needs an internet connection: product images, the two banner videos and the logos are
hot-linked from certoma.pt (nothing is copied). Fonts are bundled locally.

## Files
- `index.html` – generated output (single page, no framework)
- `contactos.html`, `sobre-nos.html`, `pedir-orcamento.html`, `recrutamento.html`, `recrutamento-candidatura.html`, `assistencia-e-manutencao.html`, `aluguer-operacional.html`, `merchandising.html`, `avaliacao-de-fornecedores.html`, `cookies.html` (the live page titled "Política de qualidade"), `politica-de-privacidade.html` – generated inner pages. Forms only validate in the browser: **nothing is sent anywhere**. The quote form (`pedir-orcamento.html`) has an extra "Produto de interesse" field (type-ahead search plus a Sector › Category › Product dropdown) that the original does not have.
- `layout.mjs` – header, footer, chat button and icons shared by every page; `pages/*.mjs` – one module per inner page not yet moved to the CMS; `page-blocks.mjs` + `cms/src/seed/inner-pages.json` – the CMS-driven inner pages (Contactos, Pedir orçamento, Política de privacidade, Política de qualidade, Avaliação de fornecedores); `node build-pages.mjs [--only slug,slug] [--cms URL] [--media-base URL]` regenerates the HTML files (with `--cms` the CMS-driven pages and the product lists in the menus and in the quote form's product field are read from the local CMS instead of the built-in data)
- `assets/css/grid.css` (Bootstrap-style grid and utilities), `assets/css/pages.css` (inner-page styles), `assets/js/pages.js` (forms, history panels, carousels, sticky product nav)
- `assets/css/home.css` – styles (same class names as the original, so the same measurement script runs on both)
- `assets/js/home.js` – vanilla JS: header state, mega menu / side menu / search panels, carousels (replaces Slick), scroll reveal (replaces AOS), "Descubra o mundo" image reveal
- `assets/fonts/` – Poppins and Hind Madurai (SIL OFL 1.1, via Fontsource)
- `build.mjs` – generates `index.html` from data (sectors, categories, products, highlights); needs only Node 18+. `node build.mjs` uses the built-in data (`cms/src/seed/home-data.json`); `node build.mjs --cms http://127.0.0.1:3000` reads the same data from the local CMS in `cms/` (branch `experiment/cms`)
- `verify/` – the measurement/comparison scripts and the measurements of the original (reference only; paths are hard-coded to the author's machine)
- `FIDELITY-REPORT.md` – what matches and what does not

## Licences
Icons are inline SVGs from Font Awesome Free (brands/regular/solid; CC BY 4.0, https://fontawesome.com/license/free) plus a few hand-drawn ones.
Fonts: SIL Open Font License 1.1. Site content, logos, images and videos belong to Certoma and are only linked, not redistributed.
