# Certoma – home page recreation (fidelity test)

An independent rebuild of the certoma.pt home page, written from scratch (own HTML/CSS/JS) from measurements of the live page.
**This is a test/study page, not the official site** – it is marked `noindex` and should not be published.

## Open it
Double-click `index.html`. It needs an internet connection: product images, the two banner videos and the logos are
hot-linked from certoma.pt (nothing is copied). Fonts are bundled locally.

## Files
- `index.html` – generated output (single page, no framework)
- `assets/css/home.css` – styles (same class names as the original, so the same measurement script runs on both)
- `assets/js/home.js` – vanilla JS: header state, mega menu / side menu / search panels, carousels (replaces Slick), scroll reveal (replaces AOS), "Descubra o mundo" image reveal
- `assets/fonts/` – Poppins and Hind Madurai (SIL OFL 1.1, via Fontsource)
- `build.mjs` – generates `index.html` from data (sectors, categories, products, highlights); needs only Node 18+. `node build.mjs` uses the built-in data (`cms/src/seed/home-data.json`); `node build.mjs --cms http://127.0.0.1:3000` reads the same data from the local CMS in `cms/` (branch `experiment/cms`)
- `verify/` – the measurement/comparison scripts and the measurements of the original (reference only; paths are hard-coded to the author's machine)
- `FIDELITY-REPORT.md` – what matches and what does not

## Licences
Icons are inline SVGs from Font Awesome Free (brands/regular/solid; CC BY 4.0, https://fontawesome.com/license/free) plus a few hand-drawn ones.
Fonts: SIL Open Font License 1.1. Site content, logos, images and videos belong to Certoma and are only linked, not redistributed.
