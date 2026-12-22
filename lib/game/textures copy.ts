import * as THREE from "three"
import type { BallId } from "./balls"
import type { MapTheme } from "./maps"

const cache = new Map<string, THREE.Texture>()

function canvas(w: number, h: number) {
  const c = document.createElement("canvas")
  c.width = w
  c.height = h
  const ctx = c.getContext("2d")!
  return { c, ctx }
}

function finish(key: string, c: HTMLCanvasElement, opts: { repeat?: boolean; srgb?: boolean } = {}) {
  const tex = new THREE.CanvasTexture(c)
  if (opts.srgb !== false) tex.colorSpace = THREE.SRGBColorSpace
  if (opts.repeat) tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.anisotropy = 4
  tex.needsUpdate = true
  cache.set(key, tex)
  return tex
}

function rng(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

function speckle(ctx: CanvasRenderingContext2D, w: number, h: number, colors: string[], n: number, size: number, seed = 7) {
  const r = rng(seed)
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = colors[Math.floor(r() * colors.length)]
    ctx.globalAlpha = 0.15 + r() * 0.35
    const s = 0.5 + r() * size
    ctx.fillRect(r() * w, r() * h, s, s)
  }
  ctx.globalAlpha = 1
}

export function trackTextures(map: MapTheme): { map: THREE.Texture; emissive: THREE.Texture | null } {
  const key = `track:${map.id}`
  const cached = cache.get(key)
  if (cached) return { map: cached, emissive: cache.get(`${key}:e`) ?? null }

  const W = 448
  const H = 256
  const { c, ctx } = canvas(W, H)
  const { base, detail, edge, style } = map.track
  ctx.fillStyle = base
  ctx.fillRect(0, 0, W, H)
  let emissive: THREE.Texture | null = null

  if (style === "sand") {
    speckle(ctx, W, H, [detail, "#e2b07a", "#8a5530"], 2600, 3)
    ctx.strokeStyle = detail
    ctx.globalAlpha = 0.35
    ctx.lineWidth = 10
    for (const x of [W * 0.3, W * 0.7]) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, H)
      ctx.stroke()
    }
    ctx.globalAlpha = 1
    ctx.fillStyle = edge
    ctx.fillRect(0, 0, 14, H)
    ctx.fillRect(W - 14, 0, 14, H)
  } else if (style === "asphalt") {
    speckle(ctx, W, H, ["#3a3f52", "#0e1018", detail], 3200, 2)
    ctx.fillStyle = "#e8ecff"
    ctx.globalAlpha = 0.5
    ctx.fillRect(W / 2 - 3, 20, 6, H / 2 - 40)
    ctx.fillRect(W / 2 - 3, H / 2 + 20, 6, H / 2 - 40)
    ctx.globalAlpha = 1
    ctx.fillStyle = edge
    ctx.fillRect(8, 0, 8, H)
    ctx.fillRect(W - 16, 0, 8, H)
    const e = canvas(W, H)
    e.ctx.fillStyle = "#000"
    e.ctx.fillRect(0, 0, W, H)
    e.ctx.fillStyle = edge
    e.ctx.fillRect(8, 0, 8, H)
    e.ctx.fillRect(W - 16, 0, 8, H)
    e.ctx.fillStyle = "#3a3f5a"
    e.ctx.fillRect(W / 2 - 3, 20, 6, H / 2 - 40)
    e.ctx.fillRect(W / 2 - 3, H / 2 + 20, 6, H / 2 - 40)
    emissive = finish(`${key}:e`, e.c, { repeat: true })
  } else if (style === "grate") {
    ctx.fillStyle = detail
    for (let y = 6; y < H; y += 16) for (let x = 24; x < W - 24; x += 16) ctx.fillRect(x, y, 10, 10)
    speckle(ctx, W, H, ["#6a6e75", "#1a1a1a", "#8a5a2a"], 900, 3)
    const stripe = 18
    for (const x0 of [0, W - 22]) {
      for (let y = -stripe; y < H + stripe; y += stripe * 2) {
        ctx.fillStyle = edge
        ctx.beginPath()
        ctx.moveTo(x0, y)
        ctx.lineTo(x0 + 22, y + 11)
        ctx.lineTo(x0 + 22, y + 11 + stripe)
        ctx.lineTo(x0, y + stripe)
        ctx.fill()
      }
    }
  } else {
    const r = rng(42)
    const tw = W / 4
    const th = H / 2
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 5; col++) {
        const off = row % 2 ? tw / 2 : 0
        const x = col * tw - off
        const shade = 0.85 + r() * 0.3
        ctx.fillStyle = base
        ctx.filter = `brightness(${shade})`
        ctx.fillRect(x + 3, row * th + 3, tw - 6, th - 6)
        ctx.filter = "none"
      }
    }
    ctx.strokeStyle = detail
    ctx.lineWidth = 5
    for (let row = 0; row <= 2; row++) {
      ctx.beginPath()
      ctx.moveTo(0, row * th)
      ctx.lineTo(W, row * th)
      ctx.stroke()
    }
    speckle(ctx, W, H, [detail, "#a9a690", "#5a5a48"], 1800, 3, 11)
    ctx.fillStyle = edge
    for (let i = 0; i < 26; i++) {
      ctx.globalAlpha = 0.35 + r() * 0.4
      const edgeSide = r() > 0.5
      const x = edgeSide ? r() * 60 : W - r() * 60
      ctx.beginPath()
      ctx.arc(x, r() * H, 6 + r() * 16, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1
  }

  return { map: finish(key, c, { repeat: true }), emissive }
}

export function ballTexture(id: BallId): { map: THREE.Texture; emissive: THREE.Texture | null } {
  const key = `ball:${id}`
  const cached = cache.get(key)
  if (cached) return { map: cached, emissive: cache.get(`${key}:e`) ?? null }
  const W = 512
  const H = 256
  const { c, ctx } = canvas(W, H)
  const e = canvas(W, H)
  e.ctx.fillStyle = "#000"
  e.ctx.fillRect(0, 0, W, H)
  const r = rng(id.length * 97 + id.charCodeAt(0))
  let hasEmissive = false

  switch (id) {
    case "cyber-neon": {
      ctx.fillStyle = "#0c0f22"
      ctx.fillRect(0, 0, W, H)
      hasEmissive = true
      for (const g of [ctx, e.ctx]) {
        g.lineWidth = 3
        for (let i = 0; i < 40; i++) {
          g.strokeStyle = i % 3 === 0 ? "#ff3ccf" : "#28e6ff"
          let x = r() * W
          let y = r() * H
          g.beginPath()
          g.moveTo(x, y)
          for (let k = 0; k < 4; k++) {
            if (k % 2) x += (r() - 0.5) * 120
            else y += (r() - 0.5) * 80
            g.lineTo(x, y)
          }
          g.stroke()
          g.fillStyle = g.strokeStyle
          g.beginPath()
          g.arc(x, y, 4, 0, Math.PI * 2)
          g.fill()
        }
      }
      break
    }
    case "fireball": {
      ctx.fillStyle = "#1a0a06"
      ctx.fillRect(0, 0, W, H)
      hasEmissive = true
      const pts = Array.from({ length: 60 }, () => [r() * W, r() * H])
      for (const g of [ctx, e.ctx]) {
        g.strokeStyle = "#ff7a1a"
        g.lineWidth = 4
        for (const [x, y] of pts) {
          let best: number[] | null = null
          let bd = Infinity
          for (const [x2, y2] of pts) {
            const dd = (x - x2) ** 2 + (y - y2) ** 2
            if (dd > 1 && dd < bd) {
              bd = dd
              best = [x2, y2]
            }
          }
          if (best) {
            g.beginPath()
            g.moveTo(x, y)
            g.lineTo(best[0], best[1])
            g.stroke()
          }
        }
      }
      speckle(ctx, W, H, ["#3a1a10", "#000"], 1500, 4)
      break
    }
    case "golden-royale": {
      const grd = ctx.createLinearGradient(0, 0, 0, H)
      grd.addColorStop(0, "#fff0a0")
      grd.addColorStop(0.5, "#e2a924")
      grd.addColorStop(1, "#8a5a0a")
      ctx.fillStyle = grd
      ctx.fillRect(0, 0, W, H)
      ctx.strokeStyle = "rgba(120,70,0,0.55)"
      ctx.lineWidth = 3
      for (let i = 0; i < 26; i++) {
        const cx = r() * W
        const cy = r() * H
        ctx.beginPath()
        for (let a = 0; a < 12; a += 0.2) ctx.lineTo(cx + Math.cos(a) * a * 2.2, cy + Math.sin(a) * a * 2.2)
        ctx.stroke()
      }
      break
    }
    case "carbon-fiber": {
      ctx.fillStyle = "#0c0d0f"
      ctx.fillRect(0, 0, W, H)
      const s = 12
      for (let y = 0; y < H; y += s) {
        for (let x = 0; x < W; x += s) {
          const g = ctx.createLinearGradient(x, y, x + s, y + s)
          const alt = ((x / s + y / s) | 0) % 2 === 0
          g.addColorStop(0, alt ? "#2a2d33" : "#15161a")
          g.addColorStop(1, alt ? "#121316" : "#2a2d33")
          ctx.fillStyle = g
          ctx.fillRect(x + 1, y + 1, s - 2, s - 2)
        }
      }
      break
    }
    case "cosmic-nebula": {
      ctx.fillStyle = "#0a0624"
      ctx.fillRect(0, 0, W, H)
      hasEmissive = true
      for (const g of [ctx, e.ctx]) {
        for (let i = 0; i < 18; i++) {
          const x = r() * W
          const y = r() * H
          const rad = 30 + r() * 80
          const grd = g.createRadialGradient(x, y, 0, x, y, rad)
          const col = ["#7a3ad9", "#3a6aff", "#ff5ac8"][i % 3]
          grd.addColorStop(0, col)
          grd.addColorStop(1, "rgba(0,0,0,0)")
          g.globalAlpha = g === e.ctx ? 0.35 : 0.6
          g.fillStyle = grd
          g.fillRect(x - rad, y - rad, rad * 2, rad * 2)
        }
        g.globalAlpha = 1
        g.fillStyle = "#ffffff"
        for (let i = 0; i < 160; i++) g.fillRect(r() * W, r() * H, 1.5, 1.5)
      }
      break
    }
    case "marble-stone": {
      ctx.fillStyle = "#1f6a46"
      ctx.fillRect(0, 0, W, H)
      for (let i = 0; i < 30; i++) {
        ctx.strokeStyle = i % 3 === 0 ? "rgba(230,255,240,0.6)" : "rgba(8,40,24,0.6)"
        ctx.lineWidth = 1 + r() * 3
        ctx.beginPath()
        let x = r() * W
        let y = r() * H
        ctx.moveTo(x, y)
        for (let k = 0; k < 14; k++) {
          x += 20 + r() * 20
          y += (r() - 0.5) * 30
          ctx.lineTo(x, y)
        }
        ctx.stroke()
      }
      break
    }
    case "chrome-matrix": {
      const grd = ctx.createLinearGradient(0, 0, 0, H)
      grd.addColorStop(0, "#f2f5f8")
      grd.addColorStop(0.5, "#8a939d")
      grd.addColorStop(1, "#e6eaee")
      ctx.fillStyle = grd
      ctx.fillRect(0, 0, W, H)
      hasEmissive = true
      for (const g of [ctx, e.ctx]) {
        g.strokeStyle = "#3aff7a"
        g.lineWidth = 2
        for (let x = 0; x <= W; x += 32) {
          g.beginPath()
          g.moveTo(x, 0)
          g.lineTo(x, H)
          g.stroke()
        }
        for (let y = 0; y <= H; y += 32) {
          g.beginPath()
          g.moveTo(0, y)
          g.lineTo(W, y)
          g.stroke()
        }
      }
      break
    }
  }

  const emissive = hasEmissive ? finish(`${key}:e`, e.c) : null
  return { map: finish(key, c), emissive }
}

export function softCircleTexture() {
  const key = "soft-circle"
  const cached = cache.get(key)
  if (cached) return cached
  const { c, ctx } = canvas(64, 64)
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, "rgba(255,255,255,1)")
  g.addColorStop(0.4, "rgba(255,255,255,0.6)")
  g.addColorStop(1, "rgba(255,255,255,0)")
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  return finish(key, c, { srgb: false })
}

export function windowTexture(accent: string) {
  const key = `windows:${accent}`
  const cached = cache.get(key)
  if (cached) return cached
  const { c, ctx } = canvas(64, 128)
  ctx.fillStyle = "#000"
  ctx.fillRect(0, 0, 64, 128)
  const r = rng(99)
  for (let y = 4; y < 128; y += 8) {
    for (let x = 4; x < 64; x += 8) {
      if (r() > 0.55) continue
      ctx.fillStyle = r() > 0.75 ? accent : r() > 0.5 ? "#ff3ccf" : "#ffd9a0"
      ctx.globalAlpha = 0.4 + r() * 0.6
      ctx.fillRect(x, y, 4, 4)
    }
  }
  ctx.globalAlpha = 1
  return finish(key, c, { repeat: true })
}

export function stripeTexture(a: string, b: string) {
  const key = `stripe:${a}:${b}`
  const cached = cache.get(key)
  if (cached) return cached
  const { c, ctx } = canvas(64, 64)
  ctx.fillStyle = a
  ctx.fillRect(0, 0, 64, 64)
  ctx.fillStyle = b
  for (let i = -64; i < 128; i += 32) {
    ctx.beginPath()
    ctx.moveTo(i, 0)
    ctx.lineTo(i + 16, 0)
    ctx.lineTo(i + 16 + 64, 64)
    ctx.lineTo(i + 64, 64)
    ctx.fill()
  }
  return finish(key, c, { repeat: true })
}
