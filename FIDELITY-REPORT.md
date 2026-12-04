# Fidelity report

Method: the original home page was measured in the user's Chrome (position, size, font size/weight/line-height/colour of ~60–68 key elements:
header, nav, both banners, sector carousel, highlights, CTA, footer) and the same script was run on this recreation in headless Chrome at the same
viewport. "Match" = every x/y/width/height within 0.6 px and identical text styles (at 1920 also weight, line-height, colour, font family).
The original was measured inside an iframe so any window size could be tested; carousel set to slide 0 and paused, animated marquee position ignored.

| Viewport | Matching elements | Total page height (orig → recreation) |
|---|---|---|
| 1920×991 (desktop) | 57 / 60 | 4570 → 4570 |
| 1440×900 | 59 / 60 | 4144 → 4144 |
| 1280×720 (header/footer zoom .85) | 59 / 60 | 3632 → 3632 |
| 1024×768 (mobile header) | 67 / 68 | 3657 → 3657 |
| 768×1024 (tablet) | 67 / 68 | 4724 → 4724 |
| 390×844 (phone) | 67 / 68 | 4098 → 4099 |

Also compared and equal: header state at scroll 0/200/300+ (transparent gradient + white logo → solid white), reveal-on-scroll counts (41 animated
elements, same thresholds), the "Descubra o mundo" image reveal (0 → 145.5 px at the same scroll position), and the opened mega menu
"Limpeza Urbana" (all panel, link, filter and product-card boxes) at 1920 and 1280.

## What still differs
1. **"critec" credit in the footer** (3 of the misses): the original uses Gilroy, a commercial font I do not have; a fallback is used (70 px vs 66.8 px wide).
2. **First nav item, 1920 only**: 0.8 px, accumulated from ~0.1 px text-width differences per item (different build of Hind Madurai).
3. **Icons**: the original uses Font Awesome Pro (Light/Regular). Here they are Free/hand-drawn SVGs. The arrows, close (×) and search icons were redrawn in a second pass and calibrated numerically against the original glyphs (same ink box, same stroke weight at 22 px, within ~0.2 px); the heart, sliders and phone icons are still approximations.
4. **Phone page height +1 px**: a side effect of (1).
5. **Mega menus**: only the first category of each sector is populated (the original fetches the rest from its backend). Layout of the open panel is identical for that one.
6. **Not pixel-compared**: hover states (the sector slider fade, 35 % opacity on non-hovered cards with a 300 ms ease-in-out transition, was read from the live site and checked by computed opacity, not by pixels), the opened mobile menu, and the visuals themselves (images/videos are the original files, so they only
   differ if the original changes). Nothing was compared with screenshots of the original (they time out in this setup).
7. **Forms do nothing**: newsletter and "Liguem-me grátis" validate locally and never send anything.
8. One deliberate fix: the second banner heading is an `h2` (the original has two `h1`). Invisible.
9. **Drag/swipe on the sliders is smoother than Slick's**: releasing uses the drag velocity (inertia) so a fast flick glides 1–4 slides instead of snapping back; grabbing a slider mid-animation continues from its real position. Slick has no inertia, so this is a deliberate improvement, not a copy. Autoplay, arrows and layout are unchanged.

## Quirks of the original that are reproduced on purpose
- Footer certificate images and the electric-vehicle badge point to `/images/...` files that fail on the live site (redirect loop), so they never show.
- "Política de qualidade" links to `/cookies`; the highlights counter says "/4" with only 3 slides; the "Descubra o mundo" reveal stops updating if you scroll past its range
  quickly (the image can stay partly revealed); copyright still says 2023.

## Inner pages (2026-12-04)
Measured in the same way (live page in Chrome through an iframe, recreation in headless Chrome with gray images of the natural sizes) at 1920, 1440, 768 and 390 px.
- Contactos, Sobre Nós: every element compared (76 and 135 rows), no difference above 0.6 px.
- Pedir orçamento, Recrutamento (+ candidatura), Merchandising, Avaliação de fornecedores, Política de qualidade (`/cookies`), Assistência e Manutenção, Aluguer Operacional, Política de privacidade: document height and each section height identical (Avaliação de fornecedores differs by one text line at 768 px, font rendering).
- Política de privacidade: all 84 text blocks identical (hash of the normalised text).
- Not the same on purpose: forms do not submit, reCAPTCHA is a placeholder, maps are coordinate embeds, Font Awesome glyphs are SVG.
- **Pedir orçamento now has one extra field** ("PRODUTO DE INTERESSE", requested by André, not in the original), so that page is taller than the original by the height of one field (and of its open list). Every other element keeps the measured sizes above. The product list only has the 47 products that exist in the data today (the default category of each sector); other categories can be picked as a whole.
- **"Voltar" button (Recrutamento › candidatura espontânea)**: the arrow was too big and thick. The original glyph is Font Awesome 7 Pro Light *long-arrow-left* at 21 px (1.25em × 1em, thin stroke) inside the 55 px (38 px on mobile) gray circle; the recreation now sizes the SVG the same. Checked by measurement at 1920/1440/768/390 px.
- Not done: Notícias, Elétricos, Usados, Catálogos, product pages.
