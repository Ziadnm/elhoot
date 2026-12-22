import {
  GRAVITY,
  HALF_W,
  TRACK_W,
  bridgeX,
  crumbleTick,
  crumbleTrigger,
  trackHeightAt,
  type Level,
} from "./level"

export const BALL_R = 0.55
export const BASE_SPEED = 10
export const MAX_SPEED = 26
export const BOOST_SPEED = 30
export const ACCEL = 0.35
export const STEER_SPEED = 9
export const AIR_STEER = 4
export const RESPAWN_DELAY = 1.2

export type Phase = "ready" | "running" | "fallen" | "finished"

export interface Sim {
  t: number
  d: number
  x: number
  y: number
  vy: number
  speed: number
  steer: number
  phase: Phase
  deadTimer: number
  respawnD: number
  best: number
  attempt: number
}

export function createSim(): Sim {
  return {
    t: 0,
    d: 2,
    x: 0,
    y: BALL_R,
    vy: 0,
    speed: BASE_SPEED,
    steer: 0,
    phase: "ready",
    deadTimer: 0,
    respawnD: 2,
    best: 0,
    attempt: 1,
  }
}

export function resetSim(sim: Sim, level: Level, keepAttempt = false) {
  sim.t = 0
  sim.d = 2
  sim.x = 0
  sim.y = BALL_R
  sim.vy = 0
  sim.speed = BASE_SPEED
  sim.steer = 0
  sim.phase = "running"
  sim.deadTimer = 0
  sim.respawnD = 2
  if (!keepAttempt) sim.attempt += 1
  for (const z of level.crumbles) z.state.fill(0)
}

export function stepSim(sim: Sim, level: Level, input: { left: boolean; right: boolean }, dt: number) {
  sim.t += dt

  if (sim.phase === "ready") {
    sim.phase = "running"
  }

  if (sim.phase === "finished") return

  if (sim.phase === "fallen") {
    sim.deadTimer += dt
    if (sim.deadTimer >= RESPAWN_DELAY) {
      sim.d = sim.respawnD
      sim.x = 0
      sim.y = BALL_R + 1
      sim.vy = 0
      sim.speed = BASE_SPEED
      sim.phase = "running"
    }
    return
  }

  sim.speed = Math.min(sim.speed + ACCEL * dt, MAX_SPEED)

  const targetSteer = (input.right ? 1 : 0) - (input.left ? 1 : 0)
  sim.steer += (targetSteer - sim.steer) * Math.min(1, dt * 12)

  const grounded = trackHeightAt(level, sim.d) !== null && sim.y <= (surfaceY(level, sim) ?? 0) + 0.05
  const steerRate = grounded ? STEER_SPEED : AIR_STEER
  sim.x += sim.steer * steerRate * dt
  sim.x = Math.max(-HALF_W + BALL_R, Math.min(HALF_W - BALL_R, sim.x))

  sim.d += sim.speed * dt
  sim.best = Math.max(sim.best, sim.d)

  const surf = surfaceY(level, sim)
  if (surf === null) {
    sim.phase = "fallen"
    sim.deadTimer = 0
    return
  }

  if (sim.y > surf + 0.02) {
    sim.vy -= GRAVITY * dt
    sim.y += sim.vy * dt
    if (sim.y <= surf) {
      sim.y = surf
      sim.vy = 0
    }
  } else {
    sim.y = surf
    sim.vy = 0
  }

  for (const z of level.crumbles) {
    if (sim.d >= z.d0 - 0.5 && sim.d <= z.d1) crumbleTrigger(z, sim.d)
  }
  crumbleTick(level.crumbles, dt)

  for (const b of level.boosters) {
    if (Math.abs(sim.d - b.d) < 1 && Math.abs(sim.x - b.x) < 1.2) {
      sim.speed = BOOST_SPEED
    }
  }

  if (sim.d >= level.length) {
    sim.phase = "finished"
    sim.best = level.length
  }
}

function surfaceY(level: Level, sim: Sim): number | null {
  const base = trackHeightAt(level, sim.d)
  if (base === null) {
    for (const b of level.bridges) {
      if (sim.d >= b.d0 && sim.d <= b.d1) {
        const bx = bridgeX(b, sim.t)
        if (Math.abs(sim.x - bx) <= b.width / 2) return 0
      }
    }
    return null
  }
  for (const z of level.crumbles) {
    if (sim.d >= z.d0 && sim.d <= z.d1) {
      const cols = z.state.length
      const perCol = TRACK_W / cols
      const col = Math.floor((sim.x + HALF_W) / perCol)
      const idx = Math.max(0, Math.min(cols - 1, col))
      const s = z.state[idx]
      if (s > 0.45 + 0.1) return null
      if (s > 0) return base - 0.05
    }
  }
  return base
}

export function boosters(level: Level) {
  return level.boosters
}
