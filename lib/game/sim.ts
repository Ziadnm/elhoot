import {
  BALL_R,
  BARRIER_H,
  BARRIER_W,
  BOULDER_R,
  CRUMBLE_DELAY,
  CRUMBLE_COLS,
  CRUMBLE_ROW,
  HALF_W,
  LASER_Y,
  SPIKE_R,
  SPIKE_Y,
  barrierLift,
  boulderD,
  groundAt,
  hammerAngle,
  laserOn,
  pendulumAngle,
  bridgeX,
  type Bridge,
  type GroundHit,
  type Level,
} from "./level"

export const BASE_ACCEL = 0.9
export const JUMP_V = 8.2
export const GRAVITY = 22
export const BOOST_SPEED_BONUS = 12
export const BOOST_TIME = 1.6
export const STEER_SPEED = 8.5
export const AIR_STEER = 5.5
export const RESPAWN_DELAY = 1.1
export const START_LIVES = 3

export type Phase = "ready" | "running" | "falling" | "dead" | "finished"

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
  vy: number
  speed: number
  phase: Phase
  deadTimer: number
  lives: number
  coins: number
  gems: number
  score: number
  boostTimer: number
  respawnD: number
  jumpQueued: boolean
  keys: { left: boolean; right: boolean }
  prevGrounded: boolean
  coyote: number
  jumpBuffer: number
}

export function createSim(map: { baseSpeed: number }): Sim {
  return {
    t: 0,
    d: 4,
    x: 0,
    y: BALL_R,
    vy: 0,
    speed: map.baseSpeed,
    phase: "ready",
    deadTimer: 0,
    lives: START_LIVES,
    coins: 0,
    gems: 0,
    score: 0,
    boostTimer: 0,
    respawnD: 4,
    jumpQueued: false,
    keys: { left: false, right: false },
    prevGrounded: true,
    coyote: 0,
    jumpBuffer: 0,
  }
}

export function startRun(sim: Sim, map: { baseSpeed: number }) {
  sim.t = 0
  sim.d = 4
  sim.x = 0
  sim.y = BALL_R
  sim.vy = 0
  sim.speed = map.baseSpeed
  sim.phase = "running"
  sim.deadTimer = 0
  sim.lives = START_LIVES
  sim.coins = 0
  sim.gems = 0
  sim.score = 0
  sim.boostTimer = 0
  sim.respawnD = 4
  sim.jumpQueued = false
}

const groundHit: GroundHit = { y: 0, kind: "main" }

function hazardHit(sim: Sim, level: Level): boolean {
  const { t } = sim

  for (const h of level.hammers) {
    if (Math.abs(sim.d - h.d) > 1.2) continue
    const a = hammerAngle(h, t)
    if (Math.abs(a) < 0.28) return true
  }

  for (const p of level.pendulums) {
    if (Math.abs(sim.d - p.d) > 0.9) continue
    const a = pendulumAngle(p, t)
    const bx = p.x + Math.sin(a) * 5.2
    const by = 6.2 - Math.cos(a) * 5.2
    if (by < 1.4 && Math.abs(sim.x - bx) < 1.0) return true
  }

  for (const s of level.spikes) {
    if (Math.abs(sim.d - s.d) > SPIKE_R + BALL_R) continue
    const angle = t * s.spin
    if (Math.abs(s.x0) < 0.01 && Math.abs(s.x1 - HALF_W) < 0.01) return true
    if (sim.y < SPIKE_Y + SPIKE_R) {
      if (sim.x > s.x0 - BALL_R && sim.x < s.x1 + BALL_R) {
        const snap = Math.floor(angle * 2) / 2
        if (Math.abs(angle - snap) < 0.35) return true
      }
    }
  }

  for (const b of level.boulders) {
    const bd = boulderD(b, t)
    if (Math.abs(bd - sim.d) > BOULDER_R + BALL_R) continue
    if (Math.abs(sim.x - b.x) < BOULDER_R + BALL_R * 0.7 && sim.y < BOULDER_R + 0.4) return true
  }

  for (const bar of level.barriers) {
    if (Math.abs(sim.d - bar.d) > BARRIER_W / 2 + BALL_R * 0.5) continue
    if (barrierLift(bar, t) < 0.55 && Math.abs(sim.x - bar.x) < BARRIER_W / 2 + BALL_R * 0.6 && sim.y < BARRIER_H) {
      return true
    }
  }

  for (const l of level.lasers) {
    if (Math.abs(sim.d - l.d) > BALL_R) continue
    if (laserOn(l, t) && sim.y < LASER_Y + BALL_R) return true
  }

  return false
}

function collectPickups(sim: Sim, level: Level) {
  const p = level.pickups
  for (let i = 0; i < p.count; i++) {
    if (p.taken[i]) continue
    if (Math.abs(p.d[i] - sim.d) > 1.2) continue
    if (Math.abs(p.x[i] - sim.x) > 1.0) continue
    if (Math.abs(p.y[i] - sim.y) > 1.4) continue
    p.taken[i] = 1
    if (p.gem[i]) {
      sim.gems += 1
      sim.coins += 25
    } else {
      sim.coins += 1
    }
    sim.score += p.gem[i] ? 250 : 10
  }
}

export function stepSim(sim: Sim, level: Level, input: Input, map: { maxSpeed: number }, dt: number) {
  sim.t += dt

  if (sim.phase === "ready") {
    sim.phase = "running"
  }

  if (sim.phase === "finished") return

  if (sim.phase === "dead") {
    sim.deadTimer += dt
    if (sim.deadTimer >= RESPAWN_DELAY) {
      if (sim.lives <= 0) {
        sim.phase = "finished"
        return
      }
      sim.d = sim.respawnD
      sim.x = 0
      sim.y = BALL_R + 0.5
      sim.vy = 0
      sim.speed = map.maxSpeed * 0.55
      sim.boostTimer = 0
      sim.phase = "running"
    }
    return
  }

  const targetSteer = (input.keys.right ? 1 : 0) - (input.keys.left ? 1 : 0) + input.steer
  const steer = Math.max(-1, Math.min(1, targetSteer))

  const hit = groundAt(level, sim.x, sim.d, sim.t, groundHit)
  const grounded = hit !== null && sim.y <= hit.y + 0.08 && sim.vy <= 0.01

  const steerRate = grounded ? STEER_SPEED : AIR_STEER
  sim.x += steer * steerRate * dt
  sim.x = Math.max(-HALF_W + BALL_R, Math.min(HALF_W - BALL_R, sim.x))

  const accel = sim.boostTimer > 0 ? BOOST_SPEED_BONUS / BOOST_TIME : BASE_ACCEL
  sim.speed = Math.min(sim.speed + accel * dt, sim.boostTimer > 0 ? map.maxSpeed + BOOST_SPEED_BONUS : map.maxSpeed)

  const wasGrounded = grounded
  if (grounded) sim.coyote = 0.12
  else sim.coyote = Math.max(0, sim.coyote - dt)

  if (input.jumpQueued) sim.jumpBuffer = 0.15
  else sim.jumpBuffer = Math.max(0, sim.jumpBuffer - dt)

  if (sim.jumpBuffer > 0 && sim.coyote > 0) {
    sim.vy = JUMP_V
    sim.jumpBuffer = 0
    sim.coyote = 0
    if (hit !== null && hit.kind === "crumble" && hit.ref !== undefined) {
      const zoneIdx = Math.floor(hit.ref / 100000)
      const zone = level.crumbles[zoneIdx]
      if (zone) sim.respawnD = Math.max(4, zone.d0 - 4)
    } else {
      sim.respawnD = Math.max(4, Math.floor((sim.d - 6) / 4) * 4)
    }
  }

  if (sim.boostTimer > 0) sim.boostTimer = Math.max(0, sim.boostTimer - dt)

  sim.d += sim.speed * dt

  const hitAfter = groundAt(level, sim.x, sim.d, sim.t, groundHit)
  if (hitAfter === null) {
    sim.vy -= GRAVITY * dt
    sim.y += sim.vy * dt
  } else {
    if (sim.y > hitAfter.y + 0.02 || sim.vy > 0) {
      sim.vy -= GRAVITY * dt
      sim.y += sim.vy * dt
      if (sim.y <= hitAfter.y && sim.vy <= 0) {
        sim.y = hitAfter.y
        sim.vy = 0
      }
    } else {
      sim.y = hitAfter.y
      sim.vy = 0
    }
  }
  sim.prevGrounded = wasGrounded

  if (sim.y < -30) {
    sim.lives -= 1
    sim.phase = "dead"
    sim.deadTimer = 0
    return
  }

  if (hazardHit(sim, level)) {
    sim.lives -= 1
    sim.phase = "dead"
    sim.deadTimer = 0
    return
  }

  for (const z of level.crumbles) {
    if (sim.d >= z.d0 - 0.3 && sim.d <= z.d1) {
      const row = Math.floor((sim.d - z.d0) / CRUMBLE_ROW)
      for (let c = 0; c < CRUMBLE_COLS; c++) {
        const i = row * CRUMBLE_COLS + c
        if (z.state[i] === 0) z.state[i] = CRUMBLE_DELAY
      }
    }
  }

  for (const b of level.boosters) {
    if (Math.abs(sim.d - b.d) < 1.2 && Math.abs(sim.x - b.x) < 1.3) {
      sim.boostTimer = BOOST_TIME
    }
  }

  collectPickups(sim, level)

  if (sim.d >= level.length) {
    sim.phase = "finished"
    sim.score += 500
    return
  }
}

export function crumbleTick(level: Level, dt: number) {
  for (const z of level.crumbles) {
    let allGone = true
    for (let i = 0; i < z.state.length; i++) {
      const s = z.state[i]
      if (s < 0) continue
      if (s > 0) {
        z.state[i] = s + dt
        if (z.state[i] > CRUMBLE_DELAY + 3) z.state[i] = -2
        else allGone = false
      } else {
        allGone = false
      }
    }
    if (allGone) {
      for (let i = 0; i < z.state.length; i++) if (z.state[i] === 0) allGone = false
    }
  }
}

export function onBridge(level: Level, x: number, d: number, t: number): Bridge | null {
  for (const b of level.bridges) {
    if (d >= b.d0 && d < b.d1 && Math.abs(x - bridgeX(b, t)) < b.width / 2) return b
  }
  return null
}
