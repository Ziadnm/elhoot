import * as THREE from "three"
import type { MapTheme } from "./maps"

function makeCanvas(w: number, h: number) {
  const c = document.createElement("canvas")
  c.width = w
  c.height = h
  return { c, ctx: c.getContext("2d")! }
}

function toTexture(c: HTMLCanvasElement, srgb = true) {
  const t = new THREE.CanvasTexture(c)
  t.wrapS = THREE.RepeatWrapping
  t.wrapT = THREE.RepeatWrapping
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  return t
}

export function trackTextures(map: MapTheme): {
  map: THREE.Texture
  emissive: THREE.Texture | null
} {
  const { c, ctx } = makeCanvas(256, 256)
  ctx.fillStyle = map.track.base
  ctx.fillRect(0, 0, 256, 256)

  if (map.track.style === "grate") {
    ctx.strokeStyle = map.track.detail
    ctx.lineWidth = 2
    for (let y = 0; y <= 256; y += 16) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(256, y)
      ctx.stroke()
    }
    for (let x = 0; x <= 256; x += 16) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, 256)
      ctx.stroke()
    }
  } else if (map.track.style === "stone") {
    ctx.fillStyle = map.track.detail
    for (let y = 0; y < 256; y += 64) {
      const off = (y / 64) % 2 ? 32 : 0
      for (let x = 0; x < 256; x += 64) ctx.fillRect(x + off, y, 60, 60)
    }
  } else if (map.track.style === "sand") {
    ctx.fillStyle = map.track.detail
    for (let i = 0; i < 600; i++) {
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2)
    }
    ctx.strokeStyle = map.track.detail
    ctx.lineWidth = 3
    for (let y = 20; y < 256; y += 48) {
      ctx.beginPath()
      for (let x = 0; x <= 256; x += 16) {
        ctx.lineTo(x, y + Math.sin(x / 20) * 6)
      }
      ctx.stroke()
    }
  } else {
    ctx.fillStyle = map.track.detail
    for (let i = 0; i < 900; i++) {
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2)
    }
  }

  ctx.fillStyle = map.track.edge
  ctx.fillRect(0, 0, 10, 256)
  ctx.fillRect(246, 0, 10, 256)

  const base = toTexture(c)

  let emissive: THREE.Texture | null = null
  const glowingEdge = map.track.style === "asphalt" || map.track.style === "grate"
  if (glowingEdge) {
    const e = makeCanvas(256, 256)
    e.ctx.fillStyle = "#000000"
    e.ctx.fillRect(0, 0, 256, 256)
    e.ctx.fillStyle = map.track.edge
    e.ctx.fillRect(0, 0, 10, 256)
    e.ctx.fillRect(246, 0, 10, 256)
    if (map.track.style === "grate") {
      e.ctx.strokeStyle = "#333333"
      e.ctx.lineWidth = 2
      for (let y = 0; y <= 256; y += 16) {
        e.ctx.beginPath()
        e.ctx.moveTo(0, y)
        e.ctx.lineTo(256, y)
        e.ctx.stroke()
      }
    }
    emissive = toTexture(e.c)
  }

  return { map: base, emissive }
}

export function stripeTexture(fill: string, edge: string): THREE.Texture {
  const { c, ctx } = makeCanvas(128, 128)
  ctx.fillStyle = fill
  ctx.fillRect(0, 0, 128, 128)
  ctx.fillStyle = edge
  const bw = 16
  for (let i = -4; i < 12; i++) {
    ctx.save()
    ctx.translate(i * bw * 2, 0)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(bw, 0)
    ctx.lineTo(bw + 64, 128)
    ctx.lineTo(64, 128)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }
  return toTexture(c)
}
