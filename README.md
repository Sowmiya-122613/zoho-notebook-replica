# Zoho Notebook home page: standalone replica

A local copy of https://www.zoho.com/notebook/ (captured 2026-12-10). Open `index.html`, or serve the folder:

```bash
python3 -m http.server 8000
```

then visit http://localhost:8000/. Nothing is loaded from the network, so it works offline.

## What differs from the live page

| | Live | Replica |
|---|---|---|
| Fonts | Zoho Puvi 4.0 from the CDN, faux-bold/italic | Puvi 4.5 woff2 in `fonts/`, real weights/italics, metric-matched fallback (`css/puvi-4.5.css`) |
| Hero (≥1024px) | 972px tall, artwork cut by the fold, ~11px off-centre | Fits the first screen and is centred (`css/hero-fit.css`) |
| Heading weights | Same level, different weights (Regular / SemiBold / Bold mixed) | One weight per role (`css/heading-weights.css`): section titles SemiBold, feature titles Bold. Sizes and layout unchanged |
| Below 1024px, everything else | | Same size and layout as live (section heights match to the pixel) |
| Header, mega menu, footer | Built by JS from JSON/fragments | Static markup; the All Products menu is generated from Zoho's public menu JSON |
| JS | Zoho's bundle (jQuery, Slick, tracking, sign-in logic) | `js/page.js` (Zoho's page logic: tabs, FAQ, carousels), `js/shell.js` (header, scroll effects, video), jQuery + Slick |
| Images and CSS | zohowebstatic.com | `images/`, and `css/` pruned to the rules this page uses |

## Scroll-driven 3D version: `scroll3d.html`

A second page, next to `index.html` (which is untouched). A notebook lies closed on the page; as you scroll it opens, twelve feature icons rise out of it one by one (each with its heading and description from the page), then fly into a phone that ends on the logo, privacy and collaboration copy, and the sign-up button.

- **Motion source:** the Figma file "Zoho Notebook – 3D scroll animation" (frame `Scroll Stage`, 20.5 s timeline). `js/scroll3d.js` holds the same keyframes (times, values, easings) and maps scroll position to that timeline, so the page and the Figma prototype stay one-to-one.
- **How it is built:** a pinned stage inside a tall scroll track; the book, icons and phone are CSS 3D (`perspective`, `preserve-3d`, `translateZ`, `rotateX/Y/Z`); text is ordinary HTML placed relative to the book. No libraries.
- **Artwork:** `images/scroll3d/` (the twelve icons and the colour burst, cut from the supplied icon sheet with transparent backgrounds, plus the logo).
- **Responsive:** on phones and narrow/portrait windows the scene sits on top and the text moves to a panel at the bottom; the closed book is re-centred and zoomed until it opens.
- **Reduced motion:** with `prefers-reduced-motion` (or `?static=1`) nothing is pinned or animated; the copy becomes a normal page and the scene shows its final state.
- **Debugging:** `scroll3d.html#t=12.5` jumps to 12.5 s on the timeline.

## Not included

- Analytics, chat widget, cookie banner, A/B scripts and the sign-in/sign-up flow. Buttons and nav links point at the live zoho.com / accounts.zoho.in URLs.
- Header and footer search post to zoho.com/search.html.
- "Watch video" opens the WorkDrive embed in a modal, and only when clicked (that is the one thing that touches the network).
- Only the English home page.

The page is marked `noindex`, and `robots.txt` disallows crawling. Zoho's names, logos, artwork, copy and the Puvi typeface belong to Zoho Corporation: this is an unofficial copy for internal design/dev review, not for publishing.
