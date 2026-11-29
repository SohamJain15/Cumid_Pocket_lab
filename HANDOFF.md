# CUMID Pocket Lab — technical handoff

> Small enough to carry. Personal enough to keep.

## Run it

```bash
npm install
npm run dev            # http://localhost:4321
npm run build          # astro check (types) + production build → dist/
npm run preview        # serve dist/
npm run prepare-covers # re-copy assets/cover → public/covers (originals untouched)
```

## Stack

Astro 7 · React 19 (islands) · TypeScript (strict) · Tailwind CSS 4 (`@tailwindcss/vite`) · Three.js 0.187 · React Three Fiber 9 · Drei 10 · Framer Motion 14 · Zustand 5 (shared state).

## Read these first (in order)

1. `src/store/useLab.ts`: all app state and actions
2. `src/data/product.ts`: price, shipping, WhatsApp number, confirmed specs
3. `src/data/covers.ts`: the 13 covers
4. `src/components/diary/Diary3D.tsx`: the procedural diary and hinge
5. `src/lib/pageArt.ts`: first-page and stamp drawing, shared by 2D and 3D
6. `src/components/layout/Studio.tsx`: the main island's layout

## Structure

```
assets/cover/            original artwork (never modified)
public/covers/           slugged copies used by the app
scripts/prepare-covers.mjs
src/
  pages/index.astro      page shell: 3 React islands + Astro header/footer
  layouts/Base.astro     <head>, Google Fonts, grain overlay
  styles/global.css      Tailwind @theme tokens (colours, fonts), tape, ink-draw, perforation, reduced motion
  store/useLab.ts        Zustand store (single source of state)
  data/                  covers.ts · stamps.ts (stamps, inks, handwritings) · product.ts
  lib/                   diaryDims.ts (3D proportions) · pageArt.ts (canvas drawing) · pricing.ts · whatsapp.ts · env.ts
  hooks/                 useMedia · useInView · useEasterEgg
  types/index.ts
  components/
    layout/   Studio.tsx (island: sticky stage + chapters) · Header.astro · Footer.astro
    diary/    DiaryStage (UI around the canvas, fallback, easter egg) · DiaryScene (Canvas, lights, drag, camera)
              Diary3D (geometry and animation) · SpiralBinding · textures.ts (cover texture LRU)
              PagePreview (2D canvas) · DiaryFallback (no-WebGL)
    hero/HeroChapter · covers/CoverWall · personalisation/DedicationStudio · stamps/StampStudio
    comparison/PocketTest (island) · checkout/OrderDesk (island)
    ui/Tactile.tsx (TactileButton, Magnetic) · ui/Paper.tsx (Tape, Note, Arrow, InkCircle, ChapterMark)
```

The three islands (`Studio` client:load, `PocketTest` / `OrderDesk` client:visible) import the same `useLab` module, so they share one store.

## The 3D diary

- **Fully procedural.** Back board, paper block and front cover are `BoxGeometry` meshes. The binding is one `InstancedMesh` of tori: 13 twin loops, each a `TorusGeometry` with its axis along X. All proportions live in `lib/diaryDims.ts`. They are visual proportions only, not real dimensions.
- **Materials.** The cover is `MeshPhysicalMaterial` (light clearcoat) with the artwork on the +Z face (material index 4). The inside of the cover is plain card. The page block's +Z face uses a `CanvasTexture` drawn by `pageArt.drawPage()`. Paper edges use a striped canvas texture. The wire reflects a drei `<Environment>` built from `Lightformer`s, so no HDR is downloaded.
- **Top hinge.** In `Diary3D`, a `hinge` group sits exactly on the wire axis (`y = top edge, z = 0`). The cover mesh is a child offset by `-W/2` in Y, so changing `hinge.rotation.x` swings it around the top spiral and keeps it threaded on the rings. The punched holes on each layer are placed where the circular wire crosses that layer (`holeFromTop(dz)`). Opening is a spring (`k=46, c=10.5`, slightly under-damped) toward `OPEN_ANGLE = 1.2π`, so the cover settles behind the spiral. With reduced motion it switches to a fast critically damped ease.
- **Cover switching.** `textures.ts` loads a cover texture on demand (sRGB, mipmaps, anisotropy ≤ 8) and keeps the 5 most recent in an LRU, disposing the rest. When `coverNonce` changes, the cover lifts on its hinge and the texture is swapped at the peak of the lift. The scene is never rebuilt. Covers are 1200×1200 squares on a square face, so nothing is stretched or cropped.
- **Interaction.** Pointer drag sets yaw and pitch. Touch only changes yaw, and the canvas uses `touch-action: pan-y` so the page can still scroll. Double-click toggles open. Idle drift runs only when nobody is dragging and reduced motion is off. `frameloop` becomes `'never'` when the canvas is off screen or the tab is hidden. DPR is capped at 1.75, and the camera eases back when the diary opens.
- **Fallbacks.** If `hasWebGL()` returns false, or a `SceneBoundary` error occurs, `DiaryFallback` shows a flat cover with a CSS flip and the 2D page preview.

## Personalisation

`dedicationName`, `handwriting` and `impression` live in the store. `pageArt.drawPage()` renders them into both the 3D page texture and `PagePreview`. Fonts are awaited through `ensureCanvasFonts()` before redrawing. To press a stamp, the user clicks the preview; the stamp lifts, drops and compresses (framer `useAnimate`), and `pressStamp(x, y)` stores the impression with a random rotation and grain seed. Changing the ink re-inks the existing impression. Stamps and names are labelled everywhere as a **digital preview**, and the WhatsApp message includes them only as a reference note.

## Pricing and checkout

- `src/data/product.ts`: `unitPrice 149`, `mrp 200`, `shippingPerOrder 50`, quantity 1–10, delivery note, confirmed specs. All of these were checked against cumid.store and /shipping on 29 Nov 2026. `lib/pricing.ts#priceFor()` is the only place totals are calculated (1 diary = ₹199, 2 = ₹348).
- `CHECKOUT.whatsappNumber = '919201871597'` is in the same file. `lib/whatsapp.ts` builds the message (cover, quantity, line prices, total, name, PIN, preview notes) and the `wa.me` URL with `encodeURIComponent`.
- The flow is: details → validation (name 2–40 characters, Indian PIN `^[1-9][0-9]{5}$`) → review (slip gets a "Checked" stamp, message preview) → Continue to WhatsApp. The page then says explicitly that nothing is ordered or paid yet.

## Done

- All 13 covers in the cover wall (radiogroup with arrow-key support), each selectable as the 3D texture
- Procedural diary with top-hinge opening, drag/touch rotation, idle motion, shuffle, and the easter egg (type `pakka`)
- Dedication page with 4 handwriting styles, live on the 3D page and the 2D preview
- Rubber-stamp studio: 4 stamps, 4 inks, press animation, impression on the 2D and 3D page
- Pocket test: draggable flat-lay with published reference sizes and a clearly marked illustrative diary size
- Order slip with central pricing, validation and an encoded WhatsApp link
- Reduced motion (`MotionConfig reducedMotion="user"` plus CSS), magnetic hover only on fine pointers, no horizontal overflow at 375 px, skip link, labelled controls

## Not done / next ideas

- A page-curl or extra flippable pages inside the diary (currently only the first page)
- A cross-fade shader for cover swaps (currently a hinge lift with a swap at the peak)
- The stamp press animation was verified in code but could not be watched at full frame rate (see Known issues)
- Hero copy and section headlines are drafts. Brand review needed.
- Cover tones in `covers.ts` were picked by eye from the artwork
- The pocket-test diary size (`DIARY_ILLUSTRATIVE_MM = 90`) is a placeholder. Replace it when CUMID publishes dimensions.
- Persisting state to localStorage (deliberately skipped to avoid SSR hydration mismatches)
- Self-hosting the fonts (currently Google Fonts) and an OG image

## Known issues

- Three filenames have typos ("temprorily", "complecated", "Soft look ,strong opinions"). Display names follow the printed artwork; the file and the id keep the original spelling.
- Hero text uses a framer `initial="hidden"`, so it is invisible until the island hydrates. Consider `initial={false}` or a CSS-only entrance for slow networks.
- three r187 logs a deprecation warning: `THREE.Clock` is used internally by R3F. It is harmless.
- During testing the in-app preview browser throttled every page to about 3 fps, even a bare SVG. That made animation timing impossible to judge there. Check motion feel in a normal browser.
