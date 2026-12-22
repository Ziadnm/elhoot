import type { Input } from "./sim"

export function createInput(): Input {
  return { steer: 0, jumpQueued: false, keys: { left: false, right: false } }
}

export interface HudState {
  fps: number
  score: number
  coins: number
  gems: number
  speed: number
  lives: number
  progress: number
  boost: number
}

export function createHud(): HudState {
  return { fps: 60, score: 0, coins: 0, gems: 0, speed: 0, lives: 3, progress: 0, boost: 0 }
}
