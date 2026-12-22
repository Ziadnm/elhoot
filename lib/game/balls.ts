export type BallId =
  | "cyber-neon"
  | "fireball"
  | "golden-royale"
  | "carbon-fiber"
  | "cosmic-nebula"
  | "marble-stone"
  | "chrome-matrix"

export interface BallSkin {
  id: BallId
  name: string
  price: number
  preview: string
  /** CSS gradient used when the preview image fails to load */
  fallback: string
  glow: string
  trail: string
  metalness: number
  roughness: number
  emissiveIntensity: number
}

export const BALLS: BallSkin[] = [
  {
    id: "cyber-neon",
    name: "Cyber Neon",
    price: 0,
    preview: "/balls/cyber-neon.webp",
    fallback: "radial-gradient(circle at 35% 30%, #5ff0ff 0%, #2a2a6a 40%, #0a0a1a 75%)",
    glow: "#28e6ff",
    trail: "#5ff0ff",
    metalness: 0.4,
    roughness: 0.25,
    emissiveIntensity: 1.6,
  },
  {
    id: "fireball",
    name: "Fireball",
    price: 300,
    preview: "/balls/fireball.webp",
    fallback: "radial-gradient(circle at 35% 30%, #ffd36a 0%, #ff5a12 35%, #3a0a00 80%)",
    glow: "#ff6a1a",
    trail: "#ff8a2a",
    metalness: 0.1,
    roughness: 0.7,
    emissiveIntensity: 2.2,
  },
  {
    id: "golden-royale",
    name: "Golden Royale",
    price: 500,
    preview: "/balls/golden-royale.webp",
    fallback: "radial-gradient(circle at 35% 30%, #fff3b0 0%, #e8b52a 40%, #6a4a08 85%)",
    glow: "#f5b72a",
    trail: "#ffd36a",
    metalness: 1,
    roughness: 0.22,
    emissiveIntensity: 0,
  },
  {
    id: "carbon-fiber",
    name: "Carbon Fiber",
    price: 1000,
    preview: "/balls/carbon-fiber.webp",
    fallback: "radial-gradient(circle at 35% 30%, #8a8f99 0%, #2a2c30 40%, #050506 85%)",
    glow: "#e6ecf5",
    trail: "#c9d2e0",
    metalness: 0.5,
    roughness: 0.3,
    emissiveIntensity: 0,
  },
  {
    id: "cosmic-nebula",
    name: "Cosmic Nebula",
    price: 750,
    preview: "/balls/cosmic-nebula.webp",
    fallback: "radial-gradient(circle at 35% 30%, #ffb3f0 0%, #7a3ad9 35%, #120a3a 80%)",
    glow: "#c05cff",
    trail: "#d98aff",
    metalness: 0.2,
    roughness: 0.2,
    emissiveIntensity: 1.2,
  },
  {
    id: "marble-stone",
    name: "Marble Stone",
    price: 1200,
    preview: "/balls/marble-stone.webp",
    fallback: "radial-gradient(circle at 35% 30%, #d6f5e0 0%, #2e8a5a 40%, #0a2a18 85%)",
    glow: "#3ad68a",
    trail: "#9af0c0",
    metalness: 0.05,
    roughness: 0.35,
    emissiveIntensity: 0,
  },
  {
    id: "chrome-matrix",
    name: "Chrome Matrix",
    price: 2000,
    preview: "/balls/chrome-matrix.webp",
    fallback: "radial-gradient(circle at 35% 30%, #ffffff 0%, #9aa3ad 35%, #1a2a1a 85%)",
    glow: "#3aff7a",
    trail: "#7affa6",
    metalness: 1,
    roughness: 0.06,
    emissiveIntensity: 1.4,
  },
]

export function getBall(id: BallId): BallSkin {
  return BALLS.find((b) => b.id === id) ?? BALLS[0]
}
