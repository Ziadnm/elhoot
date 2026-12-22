export const TILE = 4
export const HALF_W = 6
export const TRACK_W = HALF_W * 2
export const CRUMBLE_COLS = 4
export const CRUMBLE_COL_W = TRACK_W / CRUMBLE_COLS
export const CRUMBLE_ROW = 2
export const CRUMBLE_DELAY = 0.45
export const GRAVITY = 26

export interface Ramp {
  d0: number
  h: 3 | 4
  len: number
}

export interface Bridge {
  d0: number
  d1: number
  width: number
}

export interface Booster {
  d: number
  x: number
}

export interface CrumbleZone {
  d0: number
  d1: number
  rows: number
  state: Int8Array
}

export interface Level {
  id: number
  name: string
  mapId: string
  length: number
  tileCount: number
  solid: boolean[]
  ramps: Ramp[]
  bridges: Bridge[]
  boosters: Booster[]
  crumbles: CrumbleZone[]
}

let rngState = 1

function rand() {
  rngState = (rngState * 1664525 + 1013904223) % 4294967296
  return rngState / 4294967296
}

export function buildLevel(levelId: number, mapId: string): Level {
  rngState = (levelId * 2654435761 + 1) % 4294967296 || 1
  const length = Math.min(140 + levelId * 12 + Math.floor(rand() * 40), 420)
  const tileCount = Math.ceil(length / TILE)
  const solid: boolean[] = new Array(tileCount).fill(true)
  const ramps: Ramp[] = []
  const bridges: Bridge[] = []
  const boosters: Booster[] = []
  const crumbles: CrumbleZone[] = []

  let d = 30
  while (d < length - 16) {
    const r = rand()
    if (r < 0.16) {
      const h: 3 | 4 = rand() < 0.5 ? 3 : 4
      const len = h * 5
      ramps.push({ d0: d, h, len })
      d += len + 8
    } else if (r < 0.3) {
      const w = 3 + Math.floor(rand() * 2) * 2
      bridges.push({ d0: d, d1: d + 10, width: w })
      for (let i = Math.floor(d / TILE); i < Math.ceil((d + 10) / TILE); i++) {
        if (i >= 0 && i < tileCount) solid[i] = false
      }
      d += 18
    } else if (r < 0.48) {
      const rows = 2 + Math.floor(rand() * 3)
      crumbles.push({ d0: d, d1: d + rows * CRUMBLE_ROW, rows, state: new Int8Array(rows * CRUMBLE_COLS) })
      d += rows * CRUMBLE_ROW + 10
    } else if (r < 0.58) {
      boosters.push({ d, x: (rand() * 2 - 1) * (HALF_W - 1.5) })
      d += 12
    } else {
      d += 8
    }
  }

  return {
    id: levelId,
    name: mapId === "neon" ? "Neon Rush" : mapId === "desert" ? "Dune Run" : "Temple Descent",
    mapId,
    length,
    tileCount,
    solid,
    ramps,
    bridges,
    boosters,
    crumbles,
  }
}

export function trackHeightAt(level: Level, d: number): number | null {
  if (d < 0) return 0
  const i = Math.floor(d / TILE)
  if (i >= level.tileCount) return null
  if (!level.solid[i]) {
    for (const b of level.bridges) {
      if (d >= b.d0 && d <= b.d1) return 0
    }
    return null
  }
  for (const r of level.ramps) {
    if (d >= r.d0 && d <= r.d0 + r.len) return ((d - r.d0) / r.len) * r.h
  }
  return 0
}

export function bridgeX(b: Bridge, t: number): number {
  return Math.sin(t * 0.7 + b.d0) * (TRACK_W / 2 - b.width / 2 - 0.4)
}

export function crumbleTrigger(zone: CrumbleZone, d: number) {
  if (zone.state[0] !== 0) return
  if (d >= zone.d0 - 0.5 && d <= zone.d1) {
    for (let r = 0; r < zone.rows; r++) {
      for (let c = 0; c < CRUMBLE_COLS; c++) {
        zone.state[r * CRUMBLE_COLS + c] = -0.12 * (r * CRUMBLE_COLS + c) - 0.001
      }
    }
  }
}

export function crumbleTick(zones: CrumbleZone[], dt: number) {
  for (const z of zones) {
    for (let i = 0; i < z.state.length; i++) {
      const s = z.state[i]
      if (s < 0) {
        z.state[i] = Math.min(0, s + dt)
      } else if (s > 0 && s <= CRUMBLE_DELAY + 2) {
        z.state[i] = s + dt
      }
    }
  }
}
