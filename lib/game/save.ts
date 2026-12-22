"use client"

import { useSyncExternalStore } from "react"
import { BALLS, type BallId } from "./balls"
import type { MapId } from "./maps"

export interface SaveData {
  coins: number
  owned: BallId[]
  equipped: BallId
  best: Partial<Record<MapId, number>>
  completed: Partial<Record<MapId, boolean>>
}

const KEY = "rolling-ball-3d:save:v2"
const DEFAULT_SAVE: SaveData = {
  coins: 500,
  owned: ["cyber-neon"],
  equipped: "cyber-neon",
  best: {},
  completed: {},
}

const validIds = new Set<string>(BALLS.map((b) => b.id))
let state: SaveData = DEFAULT_SAVE
let loaded = false
const listeners = new Set<() => void>()

function sanitize(raw: unknown): SaveData {
  if (!raw || typeof raw !== "object") return DEFAULT_SAVE
  const r = raw as Partial<SaveData>
  const owned = Array.isArray(r.owned) ? r.owned.filter((id): id is BallId => validIds.has(id)) : []
  if (!owned.includes("cyber-neon")) owned.unshift("cyber-neon")
  const equipped = r.equipped && owned.includes(r.equipped) ? r.equipped : "cyber-neon"
  const coins = typeof r.coins === "number" && Number.isFinite(r.coins) ? Math.max(0, Math.floor(r.coins)) : DEFAULT_SAVE.coins
  return {
    coins,
    owned,
    equipped,
    best: r.best && typeof r.best === "object" ? r.best : {},
    completed: r.completed && typeof r.completed === "object" ? r.completed : {},
  }
}

function load() {
  if (loaded || typeof window === "undefined") return
  loaded = true
  try {
    const raw = window.localStorage.getItem(KEY)
    if (raw) state = sanitize(JSON.parse(raw))
  } catch {
    state = DEFAULT_SAVE
  }
}

function commit(next: SaveData) {
  state = next
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // storage may be unavailable (private mode); keep in-memory state
  }
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  load()
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function getSnapshot() {
  load()
  return state
}

const getServerSnapshot = () => DEFAULT_SAVE

export function useSave() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}

export const saveActions = {
  buy(id: BallId, price: number): boolean {
    const s = getSnapshot()
    if (s.owned.includes(id) || s.coins < price) return false
    commit({ ...s, coins: s.coins - price, owned: [...s.owned, id], equipped: id })
    return true
  },
  equip(id: BallId) {
    const s = getSnapshot()
    if (!s.owned.includes(id)) return
    commit({ ...s, equipped: id })
  },
  finishRun(map: MapId, score: number, coins: number, completed: boolean) {
    const s = getSnapshot()
    commit({
      ...s,
      coins: s.coins + Math.max(0, Math.floor(coins)),
      best: { ...s.best, [map]: Math.max(s.best[map] ?? 0, Math.floor(score)) },
      completed: completed ? { ...s.completed, [map]: true } : s.completed,
    })
  },
}
