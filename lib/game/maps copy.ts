export type MapId = "desert" | "neon" | "foundry" | "temple"

export type HazardKind =
  | "hammer"
  | "pendulum"
  | "spikes"
  | "boulder"
  | "barrier"
  | "laser"
  | "crumble"
  | "bridge"
  | "ramp"
  | "booster"

export interface MapTheme {
  id: MapId
  name: string
  tagline: string
  preview: string
  difficulty: number
  length: number
  baseSpeed: number
  maxSpeed: number
  gap: [number, number]
  seed: number
  weights: Record<HazardKind, number>
  skyTop: string
  skyBottom: string
  fog: string
  fogNear: number
  fogFar: number
  hemiSky: string
  hemiGround: string
  hemiIntensity: number
  sun: string
  sunIntensity: number
  ambient: number
  floor: string
  floorEmissive: string
  track: { base: string; detail: string; edge: string; style: "sand" | "asphalt" | "grate" | "stone" }
  rail: { color: string; emissive: string; emissiveIntensity: number; metalness: number; roughness: number }
  hazard: { primary: string; secondary: string; emissive: string; metalness: number; roughness: number }
  laser: string
  dust: string
  scenery: "mesa" | "tower" | "machine" | "jungle"
  sceneryColor: string
  sceneryAccent: string
}

export const MAPS: MapTheme[] = [
  {
    id: "desert",
    name: "Desert Canyon",
    tagline: "Sun-baked trails, rockfalls and rickety bridges",
    preview: "/maps/desert-canyon.webp",
    difficulty: 2,
    length: 1100,
    baseSpeed: 17,
    maxSpeed: 30,
    gap: [10, 15],
    seed: 1337,
    weights: { hammer: 3, pendulum: 1, spikes: 1, boulder: 4, barrier: 2, laser: 0.5, crumble: 3, bridge: 3, ramp: 3, booster: 2 },
    skyTop: "#5a9be0",
    skyBottom: "#f3c99a",
    fog: "#e9c39a",
    fogNear: 40,
    fogFar: 170,
    hemiSky: "#fff1d6",
    hemiGround: "#9a5530",
    hemiIntensity: 1.2,
    sun: "#ffd9a3",
    sunIntensity: 2.4,
    ambient: 0.25,
    floor: "#b8693c",
    floorEmissive: "#000000",
    track: { base: "#c98b57", detail: "#a8693d", edge: "#7a4a2a", style: "sand" },
    rail: { color: "#7a5232", emissive: "#000000", emissiveIntensity: 0, metalness: 0, roughness: 0.9 },
    hazard: { primary: "#8a5a3c", secondary: "#5a3a26", emissive: "#000000", metalness: 0.1, roughness: 0.85 },
    laser: "#ff5a2a",
    dust: "#d9a36f",
    scenery: "mesa",
    sceneryColor: "#b45a35",
    sceneryAccent: "#d98552",
  },
  {
    id: "neon",
    name: "Neon Metropolis",
    tagline: "Laser grids and boost lanes above a city that never sleeps",
    preview: "/maps/neon-metropolis.webp",
    difficulty: 3,
    length: 1250,
    baseSpeed: 19,
    maxSpeed: 34,
    gap: [9, 13],
    seed: 2077,
    weights: { hammer: 1.5, pendulum: 1.5, spikes: 1.5, boulder: 1, barrier: 4, laser: 5, crumble: 1, bridge: 2, ramp: 2, booster: 4 },
    skyTop: "#05061a",
    skyBottom: "#2a1250",
    fog: "#120a2e",
    fogNear: 30,
    fogFar: 160,
    hemiSky: "#6a7cff",
    hemiGround: "#1a0830",
    hemiIntensity: 0.7,
    sun: "#b9c4ff",
    sunIntensity: 0.9,
    ambient: 0.35,
    floor: "#0a0820",
    floorEmissive: "#1a0a40",
    track: { base: "#1c1f2b", detail: "#2a2e3e", edge: "#28e6ff", style: "asphalt" },
    rail: { color: "#20263a", emissive: "#ff3ccf", emissiveIntensity: 2.2, metalness: 0.6, roughness: 0.3 },
    hazard: { primary: "#2a3050", secondary: "#14182a", emissive: "#28e6ff", metalness: 0.7, roughness: 0.3 },
    laser: "#ff2a6a",
    dust: "#5ff0ff",
    scenery: "tower",
    sceneryColor: "#161a30",
    sceneryAccent: "#28e6ff",
  },
  {
    id: "foundry",
    name: "Industrial Foundry",
    tagline: "Spinning grinders, crushers and molten steel below",
    preview: "/maps/industrial-foundry.webp",
    difficulty: 4,
    length: 1350,
    baseSpeed: 20,
    maxSpeed: 35,
    gap: [8, 12],
    seed: 451,
    weights: { hammer: 3, pendulum: 3, spikes: 5, boulder: 1.5, barrier: 3, laser: 1.5, crumble: 2, bridge: 2, ramp: 2, booster: 2 },
    skyTop: "#1a1512",
    skyBottom: "#4a2a18",
    fog: "#2e1d12",
    fogNear: 25,
    fogFar: 140,
    hemiSky: "#ffcf9a",
    hemiGround: "#2a1a10",
    hemiIntensity: 0.9,
    sun: "#ffb06a",
    sunIntensity: 1.6,
    ambient: 0.3,
    floor: "#ff5a12",
    floorEmissive: "#ff4a00",
    track: { base: "#3c3f44", detail: "#24262a", edge: "#f2c230", style: "grate" },
    rail: { color: "#f2c230", emissive: "#000000", emissiveIntensity: 0, metalness: 0.5, roughness: 0.5 },
    hazard: { primary: "#4a4e55", secondary: "#f2c230", emissive: "#ff6a1a", metalness: 0.8, roughness: 0.4 },
    laser: "#ff6a1a",
    dust: "#ffb347",
    scenery: "machine",
    sceneryColor: "#2c2a2a",
    sceneryAccent: "#ff6a1a",
  },
  {
    id: "temple",
    name: "Ancient Temple",
    tagline: "Crumbling stone, swinging blades and boulder traps",
    preview: "/maps/ancient-temple.webp",
    difficulty: 5,
    length: 1450,
    baseSpeed: 21,
    maxSpeed: 36,
    gap: [7, 11],
    seed: 909,
    weights: { hammer: 2, pendulum: 4, spikes: 2, boulder: 4, barrier: 2, laser: 1, crumble: 5, bridge: 4, ramp: 2, booster: 1.5 },
    skyTop: "#8fc6d8",
    skyBottom: "#d9e8c8",
    fog: "#a9c7a4",
    fogNear: 30,
    fogFar: 150,
    hemiSky: "#e8ffe0",
    hemiGround: "#2e4a22",
    hemiIntensity: 1.1,
    sun: "#fff0c8",
    sunIntensity: 2.0,
    ambient: 0.25,
    floor: "#2f6a4a",
    floorEmissive: "#000000",
    track: { base: "#8d8a78", detail: "#6a6a58", edge: "#4c6a34", style: "stone" },
    rail: { color: "#7d7a68", emissive: "#000000", emissiveIntensity: 0, metalness: 0, roughness: 0.95 },
    hazard: { primary: "#6c6a5a", secondary: "#3e5a2c", emissive: "#ff9a2a", metalness: 0.05, roughness: 0.9 },
    laser: "#ff9a2a",
    dust: "#b5ad8a",
    scenery: "jungle",
    sceneryColor: "#2f6a2c",
    sceneryAccent: "#7d7a68",
  },
]

export function getMap(id: MapId): MapTheme {
  return MAPS.find((m) => m.id === id) ?? MAPS[0]
}
