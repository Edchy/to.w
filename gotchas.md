# Gotchas

_Log mistakes and hard-won lessons here so they don't repeat._

- `THREE.MathUtils.smoothstep(x, min, max)` returns 0 for `x <= min` before checking `max`, so reversed edges (GLSL-style fade-out) give 0 everywhere. Write fade-outs as `1 - smoothstep(x, a, b)` with `a < b`.
- A second ScrollTrigger on an element another trigger pins (`pin: true`) never updated here. Drive secondary tweens from the pinning trigger's `onUpdate` (a paused timeline + `.progress()`).
- An inline span's bounding box is the font's content area, not the glyph ink. To place something on a letter, measure with canvas `measureText` (`actualBoundingBox*`, `fontBoundingBoxAscent`).
- At heading sizes, a `.t-hand` phrase (scaled ×√φ, line-height 0) that wraps onto its own line collides with the line above. Keep hand phrases in headings short or on their own line (`.t-hand-block`).
- In scoped Astro CSS, `.parent > *` compiles to `.parent[data-astro-cid] > *[data-astro-cid]`, so it outranks a later `.child` rule inside a media query. Set defaults on the named classes, not on `> *`.
- `mix-blend-mode: difference` over a colour photo produces colours (white on blue-grey turns orange). For text crossing a photo in a monochrome design, use two clipped layers (light over the photo, ink over the paper).
- GSAP 3 sets the CSS individual-transform properties (`scale`, `translate`, `rotate`) to `none` on any element it tweens. A CSS `scale: …` on such an element is silently lost: animate or set that scale through GSAP (or put it on a wrapper).
- `@astrojs/netlify` 7 always starts Netlify's edge-function emulator in `astro dev`; with the installed Deno it fails (`unexpected argument '--allow-scripts'`) and logs an unhandled rejection. The adapter has no option for it, so `astro.config.mjs` loads the adapter only for builds; the dev server serves the `prerender = false` API without it.
- Again (Om, Kurser): a default like `.section > * { grid-column: 1 / -1 }` outranks `.child` placements in media queries once Astro scopes both. Write such defaults as `:where(.section > *)`.

- **Dev server missed edits made by a script.** Files rewritten with python/sed sometimes keep being served stale by `astro dev`. Run `touch <file>` and check the served module with curl before judging a change in the browser.
- **Global `[data-reveal]` / `[data-speed]` selectors.** Exhibition animates every `[data-reveal]` on the page. A second section using the same attribute gets two "from hidden" tweens and stays hidden. Give each section its own attribute (e.g. `data-cb-reveal`) or scope the query.

## `display` beats `[hidden]`
A class that sets `display: grid` (or flex/block) on an element overrides the `hidden` attribute, so
`el.hidden = true` does nothing. Scope the display rule to `:not([hidden])`. (Nyheter room, 2026-12-01:
the fallback list showed above the room; I only checked the room, scrolled straight to it. Check the
whole section top to bottom.) The global reset also makes every `video` (and `img`) a block, so a
hidden video needs an explicit `[hidden] { display: none }`. And a list with `role="list"` loses its
padding to the reset, so `.container` on an `<ol>` has no side margins: wrap it instead.

- **Stacked layers that drop their clip-path.** A clip-path makes a stacking context; once JS sets it to
  `none`, children with a z-index escape and paint over the layers on top. Give each layer
  `isolation: isolate`.

## Product room: text on a card goes in the top band only
The arch shape runs down to the card's bottom edge, so the bottom-left corner is not free: a price there
lands on the arch, and when the arch is the text's colour it vanishes. The band above the shape (top
~20% of the card) is the one place every ground (circle, arch, blob) leaves clear. Check every shape,
not just the one on screen, before placing anything on the cards.

## Canvas text in a WebGL texture: the edge is in alpha
Text drawn on a transparent 2D canvas keeps its antialiasing in the alpha channel; the colour channels
of edge pixels are full strength (WebGL uploads them un-premultiplied). Reading coverage from `.r`
gives hard, stair-stepped edges. Use `.a` for coverage. Also size the canvas for the card's largest
on-screen size × devicePixelRatio (2048 wide for the product room), or close-ups go soft.

## Product room: text must stand clear of every colour it touches
Made twice: the price on the arch, then the name behind the circle, both in the shape's own colour, so
the text vanished where they met. A card's text touches its ground AND its shape (and the blues
--logo-blue / --bg-cobalt read as one). The colours are now chosen in code (`colours(i)` in
ProductRoom: the shape is the palette colour with the most contrast against the text), so no fixed
pairing can bring it back. Before placing text over anything, list every colour under it and check each.

## The ring's baked engraving can't be lit up
The model's poem is baked into its 2048×256 maps at ~15 texels of letter height, scratches running through it. Fine as a faint dent; the moment the glow lit it, every blocky edge showed, and no threshold or strength fixes that. `src/lab/engrave.ts` covers the old band with the ring's own surface and sets the poem again at 2× in a canvas (the mask lives in the occlusion map's unused blue channel). If a texture detail gets an effect (glow, reveal), check its source resolution first.

## Reflection motion previews: start small
Full-resolution FFmpeg `geq` expressions with repeated per-pixel mask calculations render slowly. Cache shared expressions with `st`/`ld` and test a small, low-frame-rate loop before rendering a larger deliverable. A moving reflection from a still image is a motion study, not generated character animation.

## Shared state across component instances: a hidden one still runs
LightTable sizes one tile for every table on the page. The footer's table was hidden (another footer variant), measured 0 wide, and as the last in the loop it set the tile to two columns: the Instagram photos piled up on the left. Take the tile from the widest/tallest instance, never from whichever ran last. Also: after adding new image files, the dev server kept serving the old hoisted component script; restart it if a change doesn't show (check the served module, not just the file).

## Astro: `:global()` inside `:not()` breaks the selector
In a scoped `<style>`, `.a:not(:global(.b))` is left as-is: an invalid selector the browser drops (the rule never applies, with no error). Wrap the whole selector instead: `:global(.a:not(.b))`.

## Swapped an image, the page still shows the old one (dev)
In `astro dev`, a processed image (`getImage`) keeps the same `/_image?…` address when its source file changes, so the browser shows its cached copy. A built site names files by content, so it's dev-only. After replacing an image: hard reload (Cmd+Shift+R) or disable the cache in DevTools before judging it.

## An edited page's styles don't change in dev (stale style module)
Sometimes Astro's dev server keeps serving an old `…astro?astro&type=style…` module after an edit (seen on a newly created page edited soon after). The HTML has the new CSS, the browser applies the old. Check with `curl "http://localhost:4400/src/pages/<page>.astro?astro&type=style&index=0&lang.css"`; if it's old, restart the dev server.

## Astro: a page's scoped style can't place a child component's root
`.parent > :first-child` in a page's `<style>` is scoped to the page, so it never matches the root of a child component (that root carries the child's scope, not the page's). The rule silently drops: on the Workshop study A, `<Details />` fell into one grid column of twelve, cramped, with a big gap beside it. Wrap the component in an element of the page's own (`<div class="x"><Details /></div>`) and place that, or check with a browser measurement, not just the CSS.

## A changed `.env` needs a real restart of the dev server
After `STRIPE_SECRET_KEY` was swapped for another account's, `astro dev` logged ".env changed, restarting server..." but the checkout API kept using the old key (2026-12-04: a test purchase landed in the old Stripe account, and I blamed the file). Stop and start the dev server after editing `.env`. To see which account a key belongs to without reading it: the Stripe checkout page's requests carry `acct_…`, the same id as in the dashboard's address.

## SVG files: no `--` inside a comment
A comment naming a token (`--logo-blue`) makes the file invalid XML: sharp refuses it and a browser shows nothing for it as an image. In an SVG file's comments, name the token without its dashes ("the logo blue").

## Netlify could not install: onnxruntime's GPU binaries
`@imgly/background-removal-node` (the cut-out tool, a dev dependency) pulls in `onnxruntime-node`, whose install script on Linux x64 downloads CUDA binaries that are gone (404), so `npm install` failed on Netlify while everything built on the Mac. `.npmrc` sets `onnxruntime-node-install-cuda=skip`. npm 11 warns that unknown keys in `.npmrc` stop working in npm 12: if the install fails again there, set the same thing as an environment variable in Netlify (`NPM_CONFIG_ONNXRUNTIME_NODE_INSTALL_CUDA=skip`) or drop the dependency. A clean build on macOS proves nothing about Linux-only install steps.

## `dvh` on anything in the page's flow stutters on a phone
`dvh` changes while the browser's toolbar slides away, so a block sized in it (the product page's opening was `min-height: 100dvh`) reflows the whole page under the finger. Use `svh` for in-flow heights; keep `dvh` for things that cover the screen (the photo viewer, the cart drawer).

## A drag that ignores presses on links can't be swiped where the links are big
Samarbeten skipped `pointerdown` on `a`, and its headings are links most of a card wide: on a phone the swipe "didn't work". Start the drag from links too, and cancel the click (capture phase) if the press moved. Also: arrow characters (↗ and friends) have no glyph in Instrument Serif, so a phone draws them as emoji; draw arrows as SVG.

## A page's own rule against Base's: right in dev, lost in the build
The thank-you page set `.page`'s background from its own stylesheet with a selector as strong as Base.astro's (2026-12-06). The dev server loaded the page's styles last, so the lime showed; the build put Base's last, so it didn't, and only the dev server had been looked at. When a page changes something Base styles, change the token the rule reads (`--color-bg`), not the property, and look at the built site (`npm run build`, `npm run serve:dist`) before saying a style works.

## What an animation will bring in shows first, then vanishes
The thank-you page's HTML has the handwritten word and its lines whole (for no script and for less motion); the script that clears them before writing runs after the first paint, so they showed, went and came back (2026-12-06). Hide what will animate in CSS, where it will animate: `@media (prefers-reduced-motion: no-preference) and (scripting: enabled)`, with a late CSS fallback that shows it should the script never arrive. Then animate with `fromTo`, since `from` reads the hidden state as its end.

## A worktree's `node_modules` link got committed, and a pull wiped the real folder
A worktree with `node_modules` symlinked to the main checkout's, then `git add -A`: `.gitignore` had `node_modules/` (with the slash), which matches folders only, so the symlink was committed (PR #6, 2026-12-06). Pulling that into the main checkout replaced the real `node_modules` folder with the link (git treats ignored files as expendable), pointing at itself: nothing ran until `npm ci`. `.gitignore` now says `node_modules`, without the slash, so a link is ignored too. In a worktree, stage files by name, or check `git status` before `git add -A`.

## An SVG placed by script shifts the page (CLS)
An `<svg>` with no width or height is 300×150 until a script sizes and moves it. The hero's hallmark did that and was the phone front page's whole layout shift (0.367, "poor"). Give such an element `width: 0; height: 0` in CSS until the script sets them: a box with no area doesn't count as a shift.

## A render that changes the store before its listener is attached
The cart drawer's first `render()` removed stale lines (each removal fires `cart:change`), but `onChange(render)` was attached only after that call, so the drawer stayed empty until the next change (2026-12-07). A render that writes to the store has to render from what it wrote, in the same call, rather than wait for the change event.
  Found again in RingMark (2026-12-07): the hero's start state (`.hero:not(:global(.is-static))`) had never applied, so the O was a letter and T and W showed until the ring's script arrived, and the desktop front page shifted (CLS 0.12). Grep for `:not(:global(` after writing scoped CSS.

## A `<noscript><style>` loses to the component's scoped rule
RingMark hid its curtain without script with `<noscript><style>.curtain { display: none }</style></noscript>`; Astro compiles the component's own rule to `.curtain[data-astro-cid-…]`, which is stronger, so without JavaScript the front page stayed blank paper (found 2026-12-07; it had been so since launch). Put no-script styles in the component's own `<style>` under `@media (scripting: none)`.

## Testing lazy loading: JavaScript off, and the lab's distance
Two traps found while slimming the desktop front page (2026-12-08). With JavaScript disabled Chrome turns `loading="lazy"` off, so every photo loads and a no-JS test says nothing about it. And Chrome starts a lazy image up to ~3000px below the screen on an unknown connection (localhost, Lighthouse) but ~1250px on 4G/wifi, so the light-table photos that load at once in the lab don't for a visitor.
  Also: start something "when it nears the screen" with a scroll check, not only an IntersectionObserver. A reload's restored scroll can jump straight past the target, and the observer never reports it (ProductRoom).

## Safari draws wrong after a `column-span: all` inside columns
The piece's page on a phone had her line (and the first photo) spanning both columns of the photo grid. Safari and every iPhone browser (all WebKit) then clipped the first photo after the line at the wrong offset: it showed as a strip, or lay over the line (2026-12-14). Chrome on a computer draws it right, so only a WebKit run shows it (`playwright`'s `webkit` with an iPhone device reproduces it; `getBoundingClientRect` there is not to be trusted inside columns, look at a screenshot). Keep what is full width outside the column block, and give the columns a wrapper of their own (`.show__more`).
