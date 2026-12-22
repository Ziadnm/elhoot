# Project memory

## Product intent & audience

- Endless/level-based 3D ball-rolling track game, packaged as a Capacitor Android app via a Next.js static export.
- Mobile-first audience: touch controls (left/right steering) plus keyboard support for desktop testing.

## Brand personality & voice

- Arcade-style, energetic — three map themes: Neon Rush, Dune Run, Temple Descent.
- Playful UI copy (start/complete overlays, error screen) not yet firmly established.

## Visual design & UX direction

- Dark theme; viewport locked (no zoom, notch-safe via `viewport-fit`).
- HUD shows speed and progress; overlays for start and level-complete; map picker for themes.
- Procedural track textures (track + stripe) generated in code rather than image assets.
- Track mechanics rendered: crumble tiles (shake then drop), moving bridges, ramps, boost pads, finish gate.

## Decisions, constraints & rationale

- Framework: Next.js App Router with `output: 'export'`, `images.unoptimized: true`, `typescript.ignoreBuildErrors: true` for Capacitor compatibility.
- Game mounts client-side only (`ssr: false`) wrapped in an error boundary — 3D/canvas code can't SSR.
- Only `components/track.tsx` arrived from the upgrade; supporting modules were recreated under `lib/game/`: `level.ts` (generation + themes), `maps.ts`, `sim.ts` (rolling, steering, jump gravity, respawn after falls, boost, crumble physics), `textures.ts`. `CRUMBLE_COL_W` was the one missing export track.tsx expected — added rather than editing track.tsx.
- Recreated modules are functional stand-ins; richer upgrade originals should replace them if recovered.
- Build verified: `out/index.html` generated, zero TypeScript/import errors.

## Open questions & assumptions

- Missing upgrade files to source or rebuild: `lib/game/audio.ts` (game is silent), `lib/game/save.ts` (progress/high scores/level unlocks reset on reload), `lib/game/particles.ts` (effects), and any additional `components/` (menus, customization, settings) — only `track.tsx` transferred.
- Assumed the recreated game modules match the upgrade's intended API; verify against original versions if they become available.
- No `.bolt/prompt` instructions exist for this project yet.