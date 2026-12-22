# Project memory

## Product intent & audience

- Endless/level-based 3D ball-rolling track game, packaged as a Capacitor Android app via a Next.js static export.
- Mobile-first audience: touch controls (left/right steering + jump button) plus keyboard support for desktop testing.

## Brand personality & voice

- Arcade-style, energetic. Four map themes: Desert Canyon, Neon Metropolis, Industrial Foundry, Ancient Temple.
- Home screen + shop UI with playful arcade copy; preview images referenced but not yet shipped.

## Visual design & UX direction

- Dark theme; viewport locked (no zoom, notch-safe via `viewport-fit`).
- HUD: speed, progress, score, coins/gems, lives (3 per run). Home screen with map picker + best score; shop with 7 purchasable/equippable ball skins; equipped skin colors the in-game ball.
- Procedural track textures generated in code; texture module adapted to the richer map theme shape (new color/style fields, "sand" style).
- Track mechanics: crumble tiles, moving bridges, ramps, boost pads, finish gate, plus upgraded hazards — hammers, pendulums, spinning spikes, rolling boulders, barriers, lasers.
- Skin/map preview images (e.g. `/balls/fireball.webp`) not yet in project; UI uses built-in gradient/color fallbacks.

## Decisions, constraints & rationale

- Framework: Next.js App Router with `output: 'export'`, `images.unoptimized: true`, `typescript.ignoreBuildErrors: true` for Capacitor compatibility — preserved and verified.
- Game mounts client-side only (`ssr: false`) wrapped in an error boundary — 3D/canvas code can't SSR.
- First batch of upgrade files (`balls.ts`, `level.ts`, `maps.ts`, `runtime.ts`, `save.ts`) integrated; placeholder duplicates removed. `components/track.tsx` imports (`CRUMBLE_COL_W`, `bridgeX`, etc.) preserved.
- Physics module rebuilt to match the upgraded level system: hazard collisions, coin/gem collection, jump with coyote-time, 3 lives.
- `balls.ts` + `save.ts` wired into state/UI: ball selection, owned skins, coin wallet, best scores, and completed maps persist on-device across reloads.
- `textures.ts` and scene fallbacks kept temporarily until second batch arrives; they match the exports `track.tsx` uses.

## Open questions & assumptions

- Second batch pending: upgrade `scene.ts` and `texture.ts` — wire in and remove temporary `textures.ts`/scene fallbacks on arrival.
- Preview image assets (`/balls/*.webp`, map previews) not yet transferred; fallbacks in use.
- Still missing from upgrade: `audio.ts` (game is silent) and `particles.ts` (effects); verify whether later batches include them.
- Runtime module's role vs. the rebuilt physics integration assumed compatible; verify against original if issues arise.
- No `.bolt/prompt` instructions exist for this project yet.