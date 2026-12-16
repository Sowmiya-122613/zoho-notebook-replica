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

A second page, next to `index.html` (which is untouched). It starts with the real header and a full-screen, text-only hero (the heading, line, sign-up button and store badges from `index.html`, centred across and down the screen; the hero artwork is left out on this page), and the scroll story begins right under it. A spiral notebook lies closed; as you scroll its cover swings open (and flexes a little as it goes) and twelve feature icons stand up and float above the pages, one by one, each with its heading and description from the page and a soft shadow on the page below. Then the icons are pulled back into the book, the cover closes, and the book spins and turns into a phone that ends on the logo, the privacy and collaboration copy, and the sign-up button.

- **Motion source:** the Figma file "Zoho Notebook – 3D scroll animation" (frame `Scroll Stage`). `js/scroll3d.js` holds the keyframes (times, values, easings; 23.7 s timeline) and maps scroll position to that timeline; it is the source of truth for the motion.
- **How it is built:** a pinned stage inside a tall scroll track; the book, icons and phone are CSS 3D (`perspective`, `preserve-3d`, `translateZ`, `rotateX/Y/Z`); text is ordinary HTML placed relative to the book. No libraries. `css/scroll3d.css` is scoped to the story (`.s3d-track`), so the replica's own header and hero keep their styles; `js/shell.js` provides the header behaviour (the sticky product bar appears over the pinned stage's empty top edge).
- **Look and feel:** the notebook is drawn after a photo reference and built as a solid object, not flat layers: navy leather covers (`cover.svg`) that are real slabs with edges, a 22 px page block whose front, side and edges are striped like stacked paper, a ruled top page with a shaded gutter (`pageR.svg`, `pageL.svg`, `leftPage.svg`) with punched holes and soft contact shadows, a yellow ribbon bookmark that comes out of the front edge of the page block and hangs below it, and gold spiral binding made of 11 real wire loops (built in `js/scroll3d.js` from short crossed strips with a lit gradient, so each reads as a round wire) that pass through the paper. The loops on the cover side fade while the cover is closed, and the open cover sits level with the right page. The pages are curved like a real open book: each page is three strips tilted 6.5, 3 and 0.5 degrees, so the surface sinks about 19 px into the spine and flattens out toward the outer edge, on both the left and right pages (the front edge of the page block follows that curve like a smile, and the cover lies at the same angles), and the pages spring up into that shape as the cover rises and flatten under it as it closes. As the cover finishes opening, a ruled page turns with a soft curl at its outer edge (about 2.5 to 3.6 s on the timeline) and lands on the left. The open cover's inner face (the left page) is plain ruled paper with no leather border, and the cover has no top edge strip, so the left page runs to its edge like the right one. The cover board's front and outer edge strips fade out once the book is open, so the page stacks sit directly on the navy back cover (no extra blue line above the gold page edges). The phone has a layered titanium frame (about 20 px of thickness while it spins), side buttons, a glass screen with a moving reflection, a Dynamic Island, and a camera back that shows as it turns. The phone screen shows only the Zoho Notebook logo (no note cards). The story ends with its own security step: once the phone has settled (about 21 s on the timeline) the logo slides down and a green shield (`shield.png`, cut out of the supplied image) pops in above it, on the phone's screen, while the "Security and Privacy" copy slides in on the left, then the sign-up button appears (about 22.7 s). The second "Share and collaborate" block next to the phone was removed (the one in the feature list stays). Shadows are plain `box-shadow` / gradients (no blur filters on moving layers).

**Text cards:** the story copy (the intro line, each feature's description and the security copy) sits on frosted-glass cards (`backdrop-filter` blur over the video, a white tint, a light border and soft shadow). The feature and security cards take a random slot on every visit: the left or right column, at one of three heights, never the same slot twice in a row and never more than two in a row on one side. Each card slides in from the side it sits on. Add `?seed=7` to the address to repeat one layout. Narrow layouts keep a full-width card at the bottom, and `?static=1` shows the copy as plain text on the cream page. The "AI Meeting Notes" icon is drawn at 100 x 78 so it matches the others.

**Book position:** on wide layouts the open book sits 60 design px lower than the stage centre (`BOOK_DY` in `js/scroll3d.js`, keyframes on the `rig` `ty` track), so the floating icons stay clear of the intro card at the top on wide, short windows. The shift eases in as the cover opens and back to zero as the closed book slides to the middle, so the phone at the end is unchanged. Narrow layouts are not shifted.

**Background video:** `video/bg-loop.mp4` (1920x1080, 5.2 s, about 3 MB) plays muted on a loop behind the whole page. It is one fixed layer (`.s3d-bg` in `scroll3d.html`), so the hero and the scroll story share it with no seam, and a cream veil in `css/scroll3d.css` keeps the copy readable. It fades in once it is playing. Under reduced motion, or with `?static=1`, it holds on one still frame instead of playing. The clip's last frame matches its first, so the loop point is not visible. To swap the footage, replace the file (keep the name) or change the `<source>`.
- **Smoothness:** scroll drives a critically damped spring (time-based, so it feels the same at any frame rate), easings are sine / quart / back-overshoot instead of stop-start, the cover and the icons overlap in time, and the scene breathes and leans a little toward the pointer (off with reduced motion).
- **Artwork:** `images/scroll3d/` (the twelve icons, cut from the supplied icon sheet with transparent backgrounds, plus the logo and the SVG notebook parts: cover, pages, ring).
- **Responsive:** from 1024px up the hero fills the first screen exactly (`hero-fit.css`); below that `css/scroll3d.css` makes it fill the screen too. On phones and narrow/portrait windows the scene sits on top and the text moves to a panel at the bottom, above the mobile menu's fixed sign-up bar; the closed book is re-centred and zoomed until it opens.
- **Reduced motion:** with `prefers-reduced-motion` (or `?static=1`) nothing is pinned or animated; the copy becomes a normal page between the hero and the scene, and the scene shows its final state.
- **Debugging:** `scroll3d.html#t=12.5` jumps to 12.5 s on the timeline (counted from the start of the story, below the hero).

## Not included

- Analytics, chat widget, cookie banner, A/B scripts and the sign-in/sign-up flow. Buttons and nav links point at the live zoho.com / accounts.zoho.in URLs.
- Header and footer search post to zoho.com/search.html.
- "Watch video" opens the WorkDrive embed in a modal, and only when clicked (that is the one thing that touches the network).
- Only the English home page.

The page is marked `noindex`, and `robots.txt` disallows crawling. Zoho's names, logos, artwork, copy and the Puvi typeface belong to Zoho Corporation: this is an unofficial copy for internal design/dev review, not for publishing.
