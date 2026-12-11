# World bible: "Van raster tot livegang"

The home page opens with one persistent Three.js world, the **werkblad** (worktable), conducted by native scroll.
Approved direction: Bart, 11 December 2026 (direction A). Brand source of truth: `BRAND_GUIDELINES.md` (project files) §5 and the approved Instagram posts.

## Idea
A website being made on a gridded table: measuring lines → wireframe → directions → layers → real client sites → live.
Everything is flat graphic material, exactly like the brand's 2D language (grid, ticks, wireframes, browser and phone frames), given depth.
No lights, glow, bloom, gradients or floating shapes. The logo is never rendered in 3D.

## Units and grammar
- 1 unit = one 64px grid cell. Desktop sheet = 16 × 10 (1440 × 900). Phone = 4.5 × 9.4.
- Materials: `MeshBasicMaterial` and SDF shaders only; `NoToneMapping` so brand and client colours stay exact.
- Marks (`src/scripts/world/marks.js`): every line, outline, fill, pill and dot is a rounded-rect SDF quad; one merged geometry per layer, revealed by a per-mark `order` (reads as drawing).
- Screenshots are unlit (`shotMesh`): client colours are never tinted. Tall screenshots scroll inside the frame.
- Depth comes from contact shadows (one radial texture), sheet thickness (extrusion with darker sides) and fog in the ground colour.
- Ground colour follows the Instagram posts: paper (hero) → brand green (process) → each client's `colorDark` (cases) → green (live).

## Chapter ledger
Data in `src/scripts/world/ledger.js` (camera endpoints desktop + portrait, world values). DOM copy in `src/components/home/Journey.astro`.

| # | id | World | DOM |
|---|---|---|---|
| 0 | werkblad | Paper table, 1440 × 900 frame, dimension lines and orange ticks draw once on load | H1, lede, CTAs |
| 1 | schets | Ground turns green, sheet rises out of the table, wireframe draws | 01 / Schets |
| 2 | richting | Directions B and C rise behind; orange ring selects A | 02 / Richting |
| 3 | opbouw | Layers lift: raster, opbouw, typografie, beeld (labels billboard to camera) | 03 / Opbouw |
| 4 | case 1 | Layers collapse; Buddy Run Noord site + phone appear; ground = client colour | Case copy from CMS |
| 5 | case 2 | Camera travels to Kinnie Benelux | Case copy from CMS |
| 6 | case 3 | Reben (screenshot scrolls if taller than 16:10) | Case copy from CMS |
| 7 | live | Three sets glide together into one overview; green sheet section follows | 07 / Live |

Cases are matched by name (`Buddy Run Noord`, `Kinnie Benelux`, `Reben`) from Sanity / `site.js`, with fallback to the first projects.

## Interaction
Scroll is the only motor (exact progress for UI, damped progress for rendering). Hover on a case lifts the set and shows a pointer; click opens `/werk/<id>/`. Every case also has DOM links. Subtle pointer parallax on desktop only.

## Fallbacks
- No WebGL / context loss: `.no-gl` shows each chapter's colour and a framed screenshot; full copy remains.
- `prefers-reduced-motion`: world snaps to the nearest chapter, intro draw is instant, copy reveals are off.
- The canvas is `aria-hidden`; the segmented progress (`.j-prog`) is a real button list; "Sla over" skips to `#na-de-reis`.

## Budgets (measured, swiftshader, Dec 2026)
- 12–32 draw calls, < 1k triangles, ≤ 19 textures. DPR cap 1.75 desktop / 1.25 mobile, no antialias on mobile (SDF edges are self-antialiased).
- Three.js world chunk is lazy-loaded after first paint (≈ 570 kB raw). Textures: 1600w WebP desktop, 640w phone, loaded per case when near.
- Rendering pauses when the journey is off screen or the tab is hidden.

## QA viewports
1440×900, 768×1024, 390×844. Check every chapter endpoint, fast/reverse scroll, reload mid-journey, no-WebGL and reduced motion.
