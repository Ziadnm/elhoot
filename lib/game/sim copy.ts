import {
  BALL_R,
  BARRIER_H,
  BARRIER_W,
  BOULDER_R,
  HALF_W,
  HAMMER_ARM,
  HAMMER_PIVOT_Y,
  LASER_Y,
  PENDULUM_ARM,
  PENDULUM_PIVOT_Y,
  SPIKE_R,
  SPIKE_Y,
  START_D,
  TILE,
  barrierLift,
  boulderD,
  bridgeX,
  groundAt,
  hammerAngle,
  laserOn,
  pendulumAngle,
  type GroundHit,
  type Level,
} from "./level"
import type { MapTheme } from "./maps"

export const MAX_LIVES = 3
const GRAVITY = 26
const JUMP_V = 9
const STEER = 9.5
const BOOST_TIME = 1.6
const BOOST_EXTRA = 12

export interface Input {
  steer: number
  jumpQueued: boolean
  keys: { left: boolean; right: boolean }
}

export interface Sim {
  t: number
  d: number
  x: number
  y: number
  vx: number
  vy: number
  speed: number
  grounded: boolean
  groundY: number | null
  lives: number
  invuln: number
  boost: number
  coins: number
  gems: number
  status: "running" | "dead" | "won"
  shake: number
  safeD: number
  hits: number
  pickupsTaken: number
  boosts: number
  jumps: number
  spin: number
}

export function createSim(map: MapTheme): Sim {
  return {
    t: 0,
    d: START_D,
    x: 0,
    y: BALL_R,
    vx: 0,
    vy: 0,
    speed: map.baseSpeed * 0.6,
    grounded: true,
    groundY: 0,
    lives: MAX_LIVES,
    invuln: 1,
    boost: 0,
    coins: 0,
    gems: 0,
    status: "running",
    shake: 0,
    safeD: START_D,
    hits: 0,
    pickupsTaken: 0,
    boosts: 0,
    jumps: 0,
    spin: 0,
  }
}

export function scoreOf(s: Sim) {
  return Math.floor(s.d * 1) + s.coins * 10 + s.gems * 50
}

const hit: GroundHit = { y: 0, kind: "main" }
const hit2: GroundHit = { y: 0, kind: "main" }

function damage(s: Sim, knockX: number) {
  if (s.invuln > 0 || s.status !== "running") return
  s.lives -= 1
  s.hits += 1
  s.invuln = 1.6
  s.speed *= 0.55
  s.vx = knockX
  s.vy = Math.max(s.vy, 4)
  s.grounded = false
  s.shake = 0.5
  if (s.lives <= 0) s.status = "dead"
}

function respawn(s: Sim, level: Level, map: MapTheme) {
  s.lives -= 1
  s.hits += 1
  s.shake = 0.6
  if (s.lives <= 0) {
    s.status = "dead"
    return
  }
  for (const z of level.crumbles) {
    for (let i = 0; i < z.state.length; i++) if (z.state[i] > 0) z.state[i] = 0
  }
  s.d = s.safeD
  s.x = 0
  s.y = BALL_R + 2
  s.vx = 0
  s.vy = 0
  s.speed = map.baseSpeed * 0.8
  s.invuln = 2
}

export function step(s: Sim, level: Level, map: MapTheme, input: Input, rawDt: number) {
  if (s.status !== "running") return
  const dt = Math.min(rawDt, 1 / 30)
  const prevT = s.t
  s.t += dt
  const t = s.t
  s.invuln = Math.max(0, s.invuln - dt)
  s.shake = Math.max(0, s.shake - dt)
  s.boost = Math.max(0, s.boost - dt)

  const progress = Math.min(1, s.d / level.length)
  const target = map.baseSpeed + (map.maxSpeed - map.baseSpeed) * progress * 0.85 + (s.boost > 0 ? BOOST_EXTRA : 0)
  s.speed += (target - s.speed) * Math.min(1, dt * (s.speed < target ? 1.4 : 0.8))

  const steer = Math.max(-1, Math.min(1, input.steer + (input.keys.right ? 1 : 0) - (input.keys.left ? 1 : 0)))
  const control = s.grounded ? 10 : 5
  s.vx += (steer * STEER - s.vx) * Math.min(1, dt * control)

  if (input.jumpQueued) {
    input.jumpQueued = false
    if (s.grounded) {
      s.vy = JUMP_V
      s.grounded = false
      s.jumps += 1
    }
  }

  const prevD = s.d
  s.d += s.speed * dt
  s.x += s.vx * dt
  s.spin += (s.speed * dt) / BALL_R

  // carry along moving bridges
  if (s.grounded) {
    const g = groundAt(level, s.x, prevD, prevT, hit2)
    if (g && g.kind === "bridge" && g.ref !== undefined) {
      const b = level.bridges[g.ref]
      s.x += bridgeX(b, t) - bridgeX(b, prevT)
    }
    if (g && g.kind === "ramp") {
      const r = level.ramps.find((rr) => prevD >= rr.d0 && prevD < rr.d0 + rr.len)
      if (r && s.d >= r.d0 + r.len) {
        s.speed = Math.max(s.speed, map.baseSpeed)
        s.vy = 7.5 + s.speed * 0.06
        s.grounded = false
      }
    }
  }

  // side rails on the main track
  const tile = Math.floor(s.d / TILE)
  const onMain = tile < 0 || (tile < level.tileCount && level.solid[tile] === 1)
  if (onMain && s.y < 3) {
    const lim = HALF_W - BALL_R - 0.05
    if (s.x > lim) {
      s.x = lim
      s.vx = Math.min(0, s.vx) * -0.3
    } else if (s.x < -lim) {
      s.x = -lim
      s.vx = Math.max(0, s.vx) * -0.3
    }
  }

  s.vy -= GRAVITY * dt
  s.y += s.vy * dt

  const g = groundAt(level, s.x, s.d, t, hit)
  s.groundY = g ? g.y : null
  if (g) {
    const bottom = s.y - BALL_R
    if (bottom <= g.y + 0.02 && bottom > g.y - 0.7 && s.vy <= 0.5) {
      s.y = g.y + BALL_R
      if (s.vy < -6) s.shake = Math.max(s.shake, 0.12)
      s.vy = 0
      s.grounded = true
      if (g.kind === "crumble" && g.ref !== undefined) {
        const zone = level.crumbles[Math.floor(g.ref / 100000)]
        const idx = g.ref % 100000
        if (zone.state[idx] === 0) zone.state[idx] = 0.0001
      }
      if (g.kind === "main" && onMain) s.safeD = Math.max(START_D, Math.floor(s.d / TILE) * TILE - TILE)
    } else if (bottom > g.y + 0.02) {
      s.grounded = false
    } else {
      s.grounded = false
    }
  } else {
    s.grounded = false
  }

  for (const z of level.crumbles) {
    if (z.d1 < s.d - 30 || z.d0 > s.d + 40) continue
    for (let i = 0; i < z.state.length; i++) if (z.state[i] > 0 && z.state[i] < 4) z.state[i] += dt
  }

  if (s.y < -7) {
    respawn(s, level, map)
    return
  }

  collideHazards(s, level, t)
  collectPickups(s, level)

  for (const b of level.boosters) {
    if (Math.abs(b.d - s.d) < 1.6 && Math.abs(b.x - s.x) < 1.2 && s.grounded && s.boost < BOOST_TIME - 0.3) {
      s.boost = BOOST_TIME
      s.boosts += 1
    }
  }

  if (s.d >= level.length) s.status = "won"
}

function collideHazards(s: Sim, level: Level, t: number) {
  const { x, y, d } = s
  const near = (hd: number, r = 4) => Math.abs(hd - d) < r

  for (const h of level.hammers) {
    if (!near(h.d)) continue
    const a = hammerAngle(h, t)
    const hx = Math.sin(a) * HAMMER_ARM
    const hy = HAMMER_PIVOT_Y - Math.cos(a) * HAMMER_ARM
    const dx = x - hx
    const dy = y - hy
    const dz = d - h.d
    if (dx * dx + dy * dy + dz * dz < (0.95 + BALL_R) ** 2) damage(s, Math.sign(dx || 1) * 10)
  }

  for (const p of level.pendulums) {
    if (!near(p.d, 6)) continue
    const a = pendulumAngle(p, t)
    const bz = p.d + Math.sin(a) * PENDULUM_ARM
    const by = PENDULUM_PIVOT_Y - Math.cos(a) * PENDULUM_ARM
    if (Math.abs(x - p.x) < 1.6 + BALL_R * 0.6 && Math.abs(y - by) < 0.8 + BALL_R && Math.abs(d - bz) < 0.35 + BALL_R)
      damage(s, Math.sign(x - p.x || 1) * 9)
  }

  for (const sp of level.spikes) {
    if (!near(sp.d)) continue
    if (x + BALL_R * 0.6 < sp.x0 || x - BALL_R * 0.6 > sp.x1) continue
    const dy = y - SPIKE_Y
    const dz = d - sp.d
    if (dy * dy + dz * dz < (SPIKE_R + 0.35 + BALL_R) ** 2) damage(s, (sp.x0 + sp.x1 < 0 ? 1 : -1) * 6)
  }

  for (const b of level.boulders) {
    const bd = boulderD(b, t)
    if (!near(bd)) continue
    const dx = x - b.x
    const dy = y - BOULDER_R
    const dz = d - bd
    if (dx * dx + dy * dy + dz * dz < (BOULDER_R + BALL_R) ** 2) damage(s, Math.sign(dx || 1) * 9)
  }

  for (const b of level.barriers) {
    if (!near(b.d)) continue
    const top = barrierLift(b, t) * BARRIER_H
    if (top < 0.25) continue
    if (Math.abs(x - b.x) < BARRIER_W / 2 + BALL_R * 0.7 && Math.abs(d - b.d) < 0.3 + BALL_R && y - BALL_R < top - 0.05)
      damage(s, Math.sign(x - b.x || 1) * 8)
  }

  for (const l of level.lasers) {
    if (!near(l.d)) continue
    if (laserOn(l, t) && Math.abs(d - l.d) < BALL_R && y - BALL_R < LASER_Y + 0.08 && Math.abs(x) < HALF_W + 0.5) damage(s, 0)
  }
}

function collectPickups(s: Sim, level: Level) {
  const p = level.pickups
  const r2 = (BALL_R + 0.7) ** 2
  for (let i = 0; i < p.count; i++) {
    if (p.taken[i]) continue
    const dz = p.d[i] - s.d
    if (dz > 2 || dz < -2) continue
    const dx = p.x[i] - s.x
    const dy = p.y[i] - s.y
    if (dx * dx + dy * dy + dz * dz < r2) {
      p.taken[i] = 1
      s.pickupsTaken += 1
      if (p.gem[i]) s.gems += 1
      else s.coins += 1
    }
  }
}
