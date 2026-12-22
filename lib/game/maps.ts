export interface MapTheme {
  id: string
  name: string
  sky: string
  fog: string
  fogNear: number
  fogFar: number
  ground: string
  hemiSky: string
  hemiGround: string
  ambient: number
  sunColor: string
  sunIntensity: number
  rail: {
    color: string
    emissive: string
    emissiveIntensity: number
    metalness: number
    roughness: number
  }
  track: {
    style: "asphalt" | "grate" | "stone"
    base: string
    edge: string
    grid: string
    emissiveMap: boolean
  }
  hazard: {
    primary: string
    secondary: string
    emissive: string
    metalness: number
  }
  props: "pylons" | "cacti" | "pillars"
}

export const MAPS: Record<string, MapTheme> = {
  neon: {
    id: "neon",
    name: "Neon Rush",
    sky: "#050510",
    fog: "#050510",
    fogNear: 30,
    fogFar: 140,
    ground: "#0a0a18",
    hemiSky: "#2a2a55",
    hemiGround: "#050508",
    ambient: 0.35,
    sunColor: "#7fdfff",
    sunIntensity: 1.1,
    rail: { color: "#151528", emissive: "#00e5ff", emissiveIntensity: 2.2, metalness: 0.7, roughness: 0.3 },
    track: { style: "grate", base: "#16162a", edge: "#00e5ff", grid: "#00e5ff", emissiveMap: true },
    hazard: { primary: "#1a1a33", secondary: "#ff2d78", emissive: "#ff2d78", metalness: 0.5 },
    props: "pylons",
  },
  desert: {
    id: "desert",
    name: "Dune Run",
    sky: "#f4c98a",
    fog: "#f4c98a",
    fogNear: 40,
    fogFar: 160,
    ground: "#d9a05b",
    hemiSky: "#ffe8c4",
    hemiGround: "#a06a35",
    ambient: 0.55,
    sunColor: "#fff2d8",
    sunIntensity: 1.6,
    rail: { color: "#8a5a32", emissive: "#000000", emissiveIntensity: 0, metalness: 0.15, roughness: 0.75 },
    track: { style: "asphalt", base: "#b08050", edge: "#e8642a", grid: "#00000033", emissiveMap: false },
    hazard: { primary: "#c2542a", secondary: "#e8642a", emissive: "#000000", metalness: 0.1 },
    props: "cacti",
  },
  temple: {
    id: "temple",
    name: "Temple Descent",
    sky: "#1a2416",
    fog: "#1a2416",
    fogNear: 25,
    fogFar: 120,
    ground: "#22301d",
    hemiSky: "#3d5535",
    hemiGround: "#0d140a",
    ambient: 0.4,
    sunColor: "#e8ffd8",
    sunIntensity: 0.9,
    rail: { color: "#6b6448", emissive: "#ffd76a", emissiveIntensity: 0.5, metalness: 0.3, roughness: 0.6 },
    track: { style: "stone", base: "#8c8468", edge: "#ffd76a", grid: "#00000044", emissiveMap: true },
    hazard: { primary: "#4a5535", secondary: "#ffd76a", emissive: "#ffd76a", metalness: 0.2 },
    props: "pillars",
  },
}

export const MAP_LIST = [MAPS.neon, MAPS.desert, MAPS.temple]

export function mapFor(mapId: string): MapTheme {
  return MAPS[mapId] ?? MAPS.neon
}
