import * as THREE from "three"
import type { MapTheme } from "./maps"

function makeCanvas(w: number, h: number) {
  const c = document.createElement("canvas")
  c.width = w
  c.height = h
  return { c, ctx: c.getContext("2d")! }
}

function toTexture(c: HTMLCanvasElement, repeatY: number, srgb: boolean) {
  const t = new THREE.CanvasTexture(c)
  t.wrapS = THREE.RepeatWrapping
  t.wrapT = THREE.RepeatWrapping
  t.repeat.set(1, repeatY)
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
    ctx.fillStyle = map.track.grid
    for (let y = 0; y < 256; y += 16) ctx.fillRect(0, y, 256, 2)
    for (let x = 0; x < 256; x += 16) ctx.fillRect(x, 0, 2, 256)
  } else if (map.track.style === "stone") {
    ctx.fillStyle = map.track.grid
    for (let y = 0; y < 256; y += 64) {
      const off = (y / 64) % 2 ? 32 : 0
      for (let x = 0; x < 256; x += 64) ctx.fillRect(x + off, y, 60, 60)
    }
  } else {
    ctx.fillStyle = map.track.grid
    for (let i = 0; i < 800; i++) {
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2)
    }
  }

  ctx.fillStyle = map.track.edge
  ctx.fillRect(0, 0, 10, 256)
  ctx.fillRect(246, 0, 10, 256)

  const base = toTexture(c, 1, true)

  let emissive: THREE.Texture | null = null
  if (map.track.emissiveMap) {
    const e = makeCanvas(256, 256)
    e.ctx.fillStyle = "#000000"
    e.ctx.fillRect(0, 0, 256, 256)
    e.ctx.fillStyle = map.track.edge
    e.ctx.fillRect(0, 0, 10, 256)
    e.ctx.fillRect(246, 0, 10, 256)
    if (map.track.style === "grate") {
      e.ctx.fillStyle = "#004455"
      for (let y = 0; y < 256; y += 16) e.ctx.fillRect(0, y, 256, 2)
    }
    if (map.track.style === "stone") {
      e.ctx.fillStyle = "#332200"
      for (let y = 0; y < 256; y += 64) {
        const off = (y / 64) % 2 ? 32 : 0
        for (let x = 0; x < 256; x += 64) e.ctx.fillRect(x + off, y, 60, 60)
      }
    }
    emissive = toTexture(e.c, 1, true)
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
  return toTexture(c, 1, true)
}
