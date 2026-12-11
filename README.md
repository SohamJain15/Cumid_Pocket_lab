# CUMID Pocket Lab

> Small enough to carry. Personal enough to keep.

An interactive, mobile-friendly "diary studio" for [cumid.store](https://cumid.store). You can spin a 3D CUMID pocket diary, flip it open on its top spiral, try all 13 covers, write your name on the first page, stamp it, and send your pick to CUMID on WhatsApp.

**Live preview:** _add your Vercel / Netlify link here_ · **Walkthrough:** _add your Loom link here_

![Pocket Lab: the 3D diary next to the hero](docs/preview.jpg)

## The task and the idea I picked

The brief offered four ideas. I built **#1, the Interactive 3D Diary Cover Previewer**, as the core and connected everything else to it. Picking a cover, typing a name or pressing a stamp all update the same 3D diary straight away, so the diary stays the centre of the page instead of becoming one widget among many.

![Personalising the first page: the name and the stamp show up on the 3D page and the 2D preview](docs/personalise.jpg)

## Features

| Section | What it does |
| --- | --- |
| **3D diary** | Procedural top-spiral diary (no 3D model files). Drag to rotate, double-click or press the button to open it, and the cover springs open around the wire. Has idle motion, a shuffle button and an easter egg (type `pakka`). |
| **Cover wall** | All 13 real CUMID covers. Picking one swaps the texture on the 3D cover with a small lift-and-swap flourish. Works with the keyboard (arrow keys). |
| **Dedication page** | Name input with 4 handwriting styles, drawn live on the 3D first page and on a 2D preview. |
| **Stamp studio** | 4 rubber stamps and 4 inks. Tap the page and the stamp lifts, presses and leaves an inked impression with grain. |
| **Pocket test** | A draggable flat-lay that compares the diary with a phone, an earbuds case and keys. |
| **Order slip** | Price summary, name and PIN code checks, then a prefilled WhatsApp message. Nothing is charged on the site. |

## Tech stack

Astro 7 (React islands) · React 19 · TypeScript (strict) · Tailwind CSS 4 · Three.js + React Three Fiber + Drei · Framer Motion · Zustand

The page is static Astro HTML with three React islands: the studio, the pocket test and the order slip. All three read one Zustand store, so a cover picked in the studio is the cover on the order slip.

## Run it locally

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # type-check (astro check) + production build to dist/
npm run preview    # serve the production build
```

`npm run prepare-covers` re-copies the original artwork from `assets/cover/` into `public/covers/` with URL-safe names. The originals are never modified.

## How it works

### The 3D diary
- **Everything is procedural.** The back board, the paper block and the cover are boxes, and the spiral is a single `InstancedMesh` of 26 tori. All proportions live in `src/lib/diaryDims.ts`.
- **A real hinge.** The cover sits in a group placed exactly on the wire's axis, so rotating that group swings the cover around the spiral, like a real top-bound notebook. Opening uses a slightly springy physics model, and the cover lands on the paper instead of passing through it.
- **Cheap cover swaps.** Cover textures load on demand and are kept in a 5-item cache that frees old ones from GPU memory. The scene is never rebuilt.
- **Performance.** The 3D bundle is lazy-loaded. Rendering pauses when the diary is off screen or the tab is hidden, pixel density is capped, and lighting comes from procedural light shapes instead of a downloaded HDR file.
- **Fallback.** If WebGL is missing or the scene crashes, a flat 2D version with a CSS flip takes its place, and everything still works.

### The first page
`src/lib/pageArt.ts` draws the page (dot grid, punched holes, name, stamp) onto a canvas. The **same function** feeds the 3D page texture and the 2D previews, so the two can't disagree. Names are sized against their real glyph bounds, so loopy script fonts stay inside the writing area. Stamps are kept fully on the page and below the header.

## Accessibility and responsiveness
- Respects `prefers-reduced-motion` (Framer `MotionConfig` plus a CSS override)
- Keyboard support: cover wall and stamp rack as radio groups with arrow keys, a skip link, visible focus rings, labelled controls
- On touch screens, dragging only rotates the diary sideways, so the page still scrolls
- Tested at 390 px (mobile) and 1280–1440 px (desktop) with no horizontal overflow
- Hero text is server-rendered and animated with CSS, so it shows before JavaScript loads

## Project structure

```
assets/cover/          original cover artwork (untouched)
public/covers/         web copies used by the app
src/
  pages/index.astro    page shell: Astro header/footer + 3 React islands
  store/useLab.ts      the single Zustand store
  data/                covers, stamps/inks/handwriting, product and price data
  lib/                 diaryDims (3D proportions), pageArt (canvas drawing), pricing, whatsapp
  components/
    diary/             DiaryStage, DiaryScene (canvas + drag), Diary3D (geometry + hinge), textures, fallback
    covers/ personalisation/ stamps/ comparison/ checkout/ hero/ layout/ ui/
```

## Decisions and trade-offs
- **Astro islands, not a full SPA.** Most of the page is static, so only the interactive parts ship React.
- **Procedural geometry, not a GLB model.** It's tiny, every proportion can be tuned in code, and the hinge and holes line up exactly with the wire.
- **WhatsApp checkout.** This matches how CUMID takes orders today. The site only prepares the message.
- **Prices and specs** come from cumid.store and are kept in one file (`src/data/product.ts`). The diary's size in the pocket test is illustrative until CUMID publishes exact dimensions.

## What I'd do next
- More pages inside the diary with a page-curl
- Mood-based cover matcher (a short quiz that picks a cover and flips the diary to it)
- Freehand doodle on the first page, reusing the canvas-to-texture pipeline
- Saving the user's choices across visits, self-hosted fonts, responsive image sizes and a proper share image

---
Cover artwork © CUMID. Names and stamps are a digital preview only.
