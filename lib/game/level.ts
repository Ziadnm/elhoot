import type { HazardKind, MapTheme } from "./maps"

export const TRACK_W = 7
export const HALF_W = TRACK_W / 2
export const TILE = 4
export const BALL_R = 0.5
export const CRUMBLE_ROW = 2
export const CRUMBLE_COLS = 3
export const CRUMBLE_COL_W = TRACK_W / CRUMBLE_COLS
export const START_D = 10
export const HAMMER_PIVOT_Y = 6.5
export const HAMMER_ARM = 5.4
export const PENDULUM_PIVOT_Y = 6.2
export const PENDULUM_ARM = 5.2
export const SPIKE_Y = 0.55
export const SPIKE_R = 0.45
export const BOULDER_R = 0.95
export const BARRIER_W = 2.1
export const BARRIER_H = 1.4
export const LASER_Y = 0.55
export const CRUMBLE_DELAY = 0.45

export interface Hammer { d: number; phase: number; speed: number }
export interface Pendulum { d: number; x: number; phase: number; speed: number }
export interface Spikes { d: number; x0: number; x1: number; spin: number }
export interface Boulder { x: number; dStart: number; range: number; speed: number; phase: number }
export interface Barrier { d: number; x: number; phase: number; speed: number }
export interface Laser { d: number; period: number; onFrac: number; phase: number }
export interface CrumbleZone { d0: number; d1: number; rows: number; state: Float32Array }
export interface Bridge { d0: number; d1: number; width: number; amp: number; speed: number; phase: number }
export interface Ramp { d0: number; len: number; h: number }
export interface Booster { d: number; x: number }

export interface Level {
  length: number
  trackEnd: number
  tileCount: number
  solid: Uint8Array
  hammers: Hammer[]
  pendulums: Pendulum[]
  spikes: Spikes[]
  boulders: Boulder[]
  barriers: Barrier[]
  lasers: Laser[]
  crumbles: CrumbleZone[]
  bridges: Bridge[]
  ramps: Ramp[]
  boosters: Booster[]
  pickups: { x: Float32Array; y: Float32Array; d: Float32Array; gem: Uint8Array; taken: Uint8Array; count: number }
}

function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const LANES = [-2.3, 0, 2.3]

export function generateLevel(map: MapTheme, runSeed: number): Level {
  const rand = mulberry32(map.seed * 7919 + runSeed)
  const range = (a: number, b: number) => a + rand() * (b - a)
  const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)]

  const length = map.length
  const trackEnd = length + 48
  const tileCount = Math.ceil(trackEnd / TILE)
  const solid = new Uint8Array(tileCount).fill(1)

  const level: Omit<Level, "pickups"> = {
    length,
    trackEnd,
    tileCount,
    solid,
    hammers: [],
    pendulums: [],
    spikes: [],
    boulders: [],
    barriers: [],
    lasers: [],
    crumbles: [],
    bridges: [],
    ramps: [],
    boosters: [],
  }

  const px: number[] = []
  const py: number[] = []
  const pd: number[] = []
  const pg: number[] = []
  const coin = (x: number, d: number, y = 0.7, gem = false) => {
    px.push(x)
    py.push(y)
    pd.push(d)
    pg.push(gem ? 1 : 0)
  }
  const coinLine = (x: number, d0: number, d1: number, step = 2.2) => {
    for (let d = d0; d <= d1; d += step) coin(x, d)
  }
  const coinArc = (x: number, dCenter: number, span = 6, peak = 2.6, n = 6) => {
    for (let i = 0; i < n; i++) {
      const f = i / (n - 1)
      coin(x, dCenter - span / 2 + f * span, 0.7 + Math.sin(f * Math.PI) * peak, i === Math.floor(n / 2))
    }
  }
  const clearTiles = (d0: number, d1: number) => {
    for (let i = Math.floor(d0 / TILE); i < Math.ceil(d1 / TILE); i++) if (i >= 0 && i < tileCount) solid[i] = 0
  }
  const align = (d: number) => Math.ceil(d / TILE) * TILE

  const kinds = Object.keys(map.weights) as HazardKind[]
  const total = kinds.reduce((s, k) => s + map.weights[k], 0)
  const weighted = (): HazardKind => {
    let r = rand() * total
    for (const k of kinds) {
      r -= map.weights[k]
      if (r <= 0) return k
    }
    return "barrier"
  }

  const intensity = 0.8 + map.difficulty * 0.12
  let cursor = 36
  coinLine(0, 16, 32)
  let last: HazardKind | null = null

  while (cursor < length - 30) {
    let kind = weighted()
    if (kind === last && (kind === "crumble" || kind === "bridge" || kind === "ramp")) kind = "barrier"
    last = kind
    let c = cursor

    switch (kind) {
      case "hammer": {
        const n = 1 + Math.floor(rand() * 3)
        for (let i = 0; i < n; i++) {
          const d = c + 4 + i * 9
          level.hammers.push({ d, phase: rand() * Math.PI * 2, speed: range(1.6, 2.4) * intensity })
          coin(0, d - 3)
          coin(0, d, 0.7, true)
          coin(0, d + 3)
        }
        c += 4 + n * 9
        break
      }
      case "pendulum": {
        const n = 2 + Math.floor(rand() * 2)
        let side = rand() > 0.5 ? 1 : -1
        for (let i = 0; i < n; i++) {
          const d = c + 4 + i * 8
          level.pendulums.push({ d, x: side * 1.75, phase: rand() * Math.PI * 2, speed: range(1.8, 2.6) * intensity })
          coinLine(-side * 1.9, d - 2.5, d + 2.5, 2.5)
          if (rand() > 0.6) coin(side * 1.75, d, 0.7, true)
          side = -side
        }
        c += 4 + n * 8
        break
      }
      case "spikes": {
        const n = 2 + Math.floor(rand() * 3)
        for (let i = 0; i < n; i++) {
          const d = c + 4 + i * 8
          const mode = rand()
          if (mode < 0.4) {
            level.spikes.push({ d, x0: -HALF_W, x1: HALF_W, spin: range(3, 6) })
            coinArc(pick(LANES), d, 7, 2.4)
          } else {
            const left = mode < 0.7
            level.spikes.push({ d, x0: left ? -HALF_W : -0.4, x1: left ? 0.4 : HALF_W, spin: range(3, 6) })
            coinLine(left ? 2.1 : -2.1, d - 2, d + 2, 2)
          }
        }
        c += 4 + n * 8
        break
      }
      case "boulder": {
        const zone = 44
        const count = 2 + Math.floor(rand() * 2)
        const lanes = [...LANES].sort(() => rand() - 0.5)
        for (let i = 0; i < count; i++) {
          level.boulders.push({ x: lanes[i], dStart: c + zone, range: zone, speed: range(5, 9) * intensity, phase: rand() * zone })
        }
        const free = lanes[count] ?? lanes[0]
        coinLine(free, c + 4, c + zone - 4, 3)
        coin(lanes[0], c + zone / 2, 0.7, true)
        c += zone
        break
      }
      case "barrier": {
        const rows = 2 + Math.floor(rand() * 3)
        for (let i = 0; i < rows; i++) {
          const d = c + 4 + i * 7
          const freeLane = Math.floor(rand() * 3)
          for (let l = 0; l < 3; l++) {
            if (l === freeLane) continue
            level.barriers.push({ d, x: LANES[l], phase: rand() * Math.PI * 2, speed: range(1.4, 2.2) * intensity })
          }
          coin(LANES[freeLane], d - 2)
          coin(LANES[freeLane], d, 0.7, rand() > 0.6)
          coin(LANES[freeLane], d + 2)
        }
        c += 4 + rows * 7
        break
      }
      case "laser": {
        const n = 2 + Math.floor(rand() * 3)
        for (let i = 0; i < n; i++) {
          const d = c + 4 + i * 7
          level.lasers.push({ d, period: range(1.6, 2.4), onFrac: range(0.45, 0.65), phase: rand() * 3 })
          coinArc(pick(LANES), d, 6, 2.2, 5)
        }
        c += 4 + n * 7
        break
      }
      case "crumble": {
        const d0 = align(c + 2)
        const len = TILE * (4 + Math.floor(rand() * 4))
        const rows = len / CRUMBLE_ROW
        const state = new Float32Array(rows * CRUMBLE_COLS)
        let path = 1
        for (let r = 0; r < rows; r++) {
          if (r > 0 && rand() < 0.45) path = Math.max(0, Math.min(2, path + (rand() > 0.5 ? 1 : -1)))
          for (let col = 0; col < CRUMBLE_COLS; col++) {
            const onPath = col === path
            state[r * CRUMBLE_COLS + col] = !onPath && rand() < 0.38 ? -1 : 0
          }
          if (r % 2 === 0) coin(-HALF_W + CRUMBLE_COL_W * (path + 0.5), d0 + r * CRUMBLE_ROW + 1)
        }
        level.crumbles.push({ d0, d1: d0 + len, rows, state })
        clearTiles(d0, d0 + len)
        c = d0 + len
        break
      }
      case "bridge": {
        const d0 = align(c + 2)
        const len = TILE * (4 + Math.floor(rand() * 3))
        level.bridges.push({
          d0,
          d1: d0 + len,
          width: Math.max(1.7, 2.5 - map.difficulty * 0.12),
          amp: range(1.2, 2.0),
          speed: range(0.9, 1.5) * intensity,
          phase: rand() * Math.PI * 2,
        })
        clearTiles(d0, d0 + len)
        c = d0 + len
        break
      }
      case "ramp": {
        const d0 = align(c)
        level.ramps.push({ d0: d0 + 2, len: 6, h: 1.3 })
        coinLine(0, d0 + 2, d0 + 7, 1.6)
        clearTiles(d0 + 8, d0 + 16)
        for (let i = 0; i < 7; i++) {
          const f = i / 6
          coin(0, d0 + 9 + f * 10, 2.6 + Math.sin(f * Math.PI) * 2.2, i === 3)
        }
        c = d0 + 20
        break
      }
      case "booster": {
        const x = pick(LANES)
        level.boosters.push({ d: c + 4, x })
        coinLine(x, c + 7, c + 22, 2.1)
        c += 22
        break
      }
    }

    const [gMin, gMax] = map.gap
    const gap = range(gMin, gMax)
    if (gap > 9) coinLine(pick(LANES), c + 2, c + gap - 2, 2.4)
    cursor = c + gap
  }

  coinLine(0, length - 20, length - 4, 2)

  const count = px.length
  return {
    ...level,
    pickups: {
      x: Float32Array.from(px),
      y: Float32Array.from(py),
      d: Float32Array.from(pd),
      gem: Uint8Array.from(pg),
      taken: new Uint8Array(count),
      count,
    },
  }
}

export const hammerAngle = (h: Hammer, t: number) => Math.sin(t * h.speed + h.phase) * 1.15
export const pendulumAngle = (p: Pendulum, t: number) => Math.sin(t * p.speed + p.phase) * 1.0
export const bridgeX = (b: Bridge, t: number) => Math.sin(t * b.speed + b.phase) * b.amp
export const barrierLift = (b: Barrier, t: number) => Math.max(0, Math.min(1, Math.sin(t * b.speed + b.phase) * 1.6 + 0.4))
export const boulderD = (b: Boulder, t: number) => b.dStart - ((t * b.speed + b.phase) % b.range)
export function laserOn(l: Laser, t: number) {
  const p = ((t + l.phase) % l.period) / l.period
  return p < l.onFrac
}
export function laserWarn(l: Laser, t: number) {
  const p = ((t + l.phase) % l.period) / l.period
  return p > 0.85
}

export type GroundKind = "main" | "ramp" | "crumble" | "bridge"
export interface GroundHit {
  y: number
  kind: GroundKind
  ref?: number
}

/** Height of the surface below (x, d) at time t, or null for a void. */
export function groundAt(level: Level, x: number, d: number, t: number, out: GroundHit): GroundHit | null {
  if (d < -4) return null
  for (let i = 0; i < level.bridges.length; i++) {
    const b = level.bridges[i]
    if (d >= b.d0 && d < b.d1) {
      if (Math.abs(x - bridgeX(b, t)) < b.width / 2) {
        out.y = 0
        out.kind = "bridge"
        out.ref = i
        return out
      }
      return null
    }
  }
  for (let i = 0; i < level.crumbles.length; i++) {
    const z = level.crumbles[i]
    if (d >= z.d0 && d < z.d1) {
      const col = Math.floor((x + HALF_W) / CRUMBLE_COL_W)
      if (col < 0 || col >= CRUMBLE_COLS) return null
      const row = Math.floor((d - z.d0) / CRUMBLE_ROW)
      const s = z.state[row * CRUMBLE_COLS + col]
      if (s < 0 || s > CRUMBLE_DELAY) return null
      out.y = 0
      out.kind = "crumble"
      out.ref = i * 100000 + row * CRUMBLE_COLS + col
      return out
    }
  }
  if (Math.abs(x) > HALF_W + 0.2) return null
  const tile = Math.floor(d / TILE)
  if (tile >= level.tileCount || (tile >= 0 && !level.solid[tile])) return null
  for (const r of level.ramps) {
    if (d >= r.d0 && d < r.d0 + r.len) {
      out.y = ((d - r.d0) / r.len) * r.h
      out.kind = "ramp"
      return out
    }
  }
  out.y = 0
  out.kind = "main"
  return out
}
