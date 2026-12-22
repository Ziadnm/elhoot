"use client"

import { useFrame } from "@react-three/fiber"
import { useLayoutEffect, useMemo, useRef } from "react"
import * as THREE from "three"
import {
  CRUMBLE_COLS,
  CRUMBLE_COL_W,
  CRUMBLE_DELAY,
  CRUMBLE_ROW,
  HALF_W,
  TILE,
  TRACK_W,
  bridgeX,
  type Level,
} from "@/lib/game/level"
import type { MapTheme } from "@/lib/game/maps"
import type { Sim } from "@/lib/game/sim"
import { stripeTexture, trackTextures } from "@/lib/game/textures"

const dummy = new THREE.Object3D()
const THICK = 0.6

function hide(mesh: THREE.InstancedMesh, i: number) {
  dummy.position.set(0, -999, 0)
  dummy.scale.setScalar(0)
  dummy.rotation.set(0, 0, 0)
  dummy.updateMatrix()
  mesh.setMatrixAt(i, dummy.matrix)
}

interface Props {
  level: Level
  map: MapTheme
  sim: Sim
}

export function Track({ level, map, sim }: Props) {
  const textures = useMemo(() => trackTextures(map), [map])
  const solidTiles = useMemo(() => {
    const list: number[] = []
    for (let i = -3; i < level.tileCount; i++) if (i < 0 || level.solid[i]) list.push(i)
    return list
  }, [level])

  const tilesRef = useRef<THREE.InstancedMesh>(null)
  const postRef = useRef<THREE.InstancedMesh>(null)
  const beamRef = useRef<THREE.InstancedMesh>(null)
  const supportRef = useRef<THREE.InstancedMesh>(null)

  const supports = useMemo(() => solidTiles.filter((i) => i % 6 === 0), [solidTiles])

  useLayoutEffect(() => {
    const tiles = tilesRef.current
    const posts = postRef.current
    const beams = beamRef.current
    const sup = supportRef.current
    if (!tiles || !posts || !beams || !sup) return
    solidTiles.forEach((i, k) => {
      dummy.rotation.set(0, 0, 0)
      dummy.position.set(0, -THICK / 2, -(i * TILE + TILE / 2))
      dummy.scale.set(TRACK_W, THICK, TILE)
      dummy.updateMatrix()
      tiles.setMatrixAt(k, dummy.matrix)
      for (let s = 0; s < 2; s++) {
        const x = s ? HALF_W + 0.15 : -HALF_W - 0.15
        dummy.position.set(x, 0.45, -(i * TILE))
        dummy.scale.set(1, 1, 1)
        dummy.updateMatrix()
        posts.setMatrixAt(k * 2 + s, dummy.matrix)
        dummy.position.set(x, 0.8, -(i * TILE + TILE / 2))
        dummy.scale.set(1, 1, TILE)
        dummy.updateMatrix()
        beams.setMatrixAt(k * 2 + s, dummy.matrix)
      }
    })
    supports.forEach((i, k) => {
      dummy.position.set(0, -THICK - 9, -(i * TILE + TILE / 2))
      dummy.scale.set(1.6, 18, 1.6)
      dummy.updateMatrix()
      sup.setMatrixAt(k, dummy.matrix)
    })
    for (const m of [tiles, posts, beams, sup]) {
      m.instanceMatrix.needsUpdate = true
      m.computeBoundingSphere()
    }
  }, [solidTiles, supports])

  const railMat = (
    <meshStandardMaterial
      color={map.rail.color}
      emissive={map.rail.emissive}
      emissiveIntensity={map.rail.emissiveIntensity}
      metalness={map.rail.metalness}
      roughness={map.rail.roughness}
    />
  )

  return (
    <group>
      <instancedMesh ref={tilesRef} args={[undefined, undefined, solidTiles.length]}>
        <boxGeometry />
        <meshStandardMaterial
          map={textures.map}
          emissiveMap={textures.emissive}
          emissive={textures.emissive ? "#ffffff" : "#000000"}
          emissiveIntensity={textures.emissive ? 1.6 : 0}
          roughness={map.track.style === "asphalt" ? 0.45 : map.track.style === "grate" ? 0.55 : 0.92}
          metalness={map.track.style === "grate" ? 0.6 : 0.05}
        />
      </instancedMesh>
      <instancedMesh ref={postRef} args={[undefined, undefined, solidTiles.length * 2]}>
        <boxGeometry args={[0.22, 0.9, 0.22]} />
        {railMat}
      </instancedMesh>
      <instancedMesh ref={beamRef} args={[undefined, undefined, solidTiles.length * 2]}>
        <boxGeometry args={[0.16, map.id === "temple" ? 0.5 : 0.14, 1]} />
        {railMat}
      </instancedMesh>
      <instancedMesh ref={supportRef} args={[undefined, undefined, supports.length]}>
        <boxGeometry />
        <meshStandardMaterial color={map.hazard.secondary} roughness={0.8} metalness={map.hazard.metalness * 0.5} />
      </instancedMesh>
      <Ramps level={level} map={map} />
      <Crumbles level={level} map={map} sim={sim} textures={textures} />
      <Bridges level={level} map={map} sim={sim} />
      <Boosters level={level} sim={sim} />
      <FinishGate level={level} map={map} />
    </group>
  )
}

function Ramps({ level, map }: { level: Level; map: MapTheme }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const stripes = useMemo(() => stripeTexture(map.hazard.secondary, map.track.edge), [map])
  useLayoutEffect(() => {
    const m = ref.current
    if (!m) return
    level.ramps.forEach((r, i) => {
      const angle = Math.atan2(r.h, r.len)
      const slope = Math.hypot(r.h, r.len)
      dummy.position.set(0, r.h / 2 - 0.15, -(r.d0 + r.len / 2))
      dummy.rotation.set(angle, 0, 0)
      dummy.scale.set(TRACK_W, 0.3, slope)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    })
    m.instanceMatrix.needsUpdate = true
    m.computeBoundingSphere()
  }, [level])
  if (!level.ramps.length) return null
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, level.ramps.length]}>
      <boxGeometry />
      <meshStandardMaterial map={stripes} emissive={map.track.edge} emissiveIntensity={map.id === "neon" ? 0.6 : 0.1} roughness={0.6} />
    </instancedMesh>
  )
}

function Crumbles({
  level,
  map,
  sim,
  textures,
}: {
  level: Level
  map: MapTheme
  sim: Sim
  textures: ReturnType<typeof trackTextures>
}) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const count = level.crumbles.reduce((s, z) => s + z.state.length, 0)
  const offsets = useMemo(() => {
    const o: number[] = []
    let acc = 0
    for (const z of level.crumbles) {
      o.push(acc)
      acc += z.state.length
    }
    return o
  }, [level])

  const write = (m: THREE.InstancedMesh, t: number, near: boolean) => {
    level.crumbles.forEach((z, zi) => {
      if (near && (z.d1 < sim.d - 20 || z.d0 > sim.d + 60)) return
      for (let r = 0; r < z.rows; r++) {
        for (let c = 0; c < CRUMBLE_COLS; c++) {
          const idx = r * CRUMBLE_COLS + c
          const s = z.state[idx]
          const i = offsets[zi] + idx
          if (s < 0 || s > CRUMBLE_DELAY + 2) {
            hide(m, i)
            continue
          }
          let y = -THICK / 2
          let rx = 0
          let jx = 0
          if (s > 0 && s <= CRUMBLE_DELAY) jx = Math.sin(t * 60 + idx) * 0.05
          if (s > CRUMBLE_DELAY) {
            const f = s - CRUMBLE_DELAY
            y -= f * f * 14
            rx = f * 1.5
          }
          dummy.position.set(-HALF_W + CRUMBLE_COL_W * (c + 0.5) + jx, y, -(z.d0 + r * CRUMBLE_ROW + CRUMBLE_ROW / 2))
          dummy.rotation.set(rx, 0, rx * 0.5)
          dummy.scale.set(CRUMBLE_COL_W - 0.12, THICK, CRUMBLE_ROW - 0.12)
          dummy.updateMatrix()
          m.setMatrixAt(i, dummy.matrix)
        }
      }
    })
    m.instanceMatrix.needsUpdate = true
  }

  useLayoutEffect(() => {
    if (ref.current) write(ref.current, 0, false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level])

  useFrame(() => {
    if (ref.current) write(ref.current, sim.t, true)
  })

  if (!count) return null
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} frustumCulled={false}>
      <boxGeometry />
      <meshStandardMaterial map={textures.map} color={map.id === "temple" ? "#c9c2a0" : "#d0c0b0"} roughness={0.9} />
    </instancedMesh>
  )
}

function Bridges({ level, map, sim }: { level: Level; map: MapTheme; sim: Sim }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useFrame(() => {
    const m = ref.current
    if (!m) return
    level.bridges.forEach((b, i) => {
      dummy.position.set(bridgeX(b, sim.t), -0.2, -(b.d0 + b.d1) / 2)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.set(b.width, 0.4, b.d1 - b.d0)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    })
    m.instanceMatrix.needsUpdate = true
  })
  if (!level.bridges.length) return null
  const wood = map.id === "desert" || map.id === "temple"
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, level.bridges.length]} frustumCulled={false}>
      <boxGeometry />
      <meshStandardMaterial
        color={wood ? "#8a5a32" : map.hazard.primary}
        emissive={map.id === "neon" ? map.hazard.emissive : "#000000"}
        emissiveIntensity={map.id === "neon" ? 0.35 : 0}
        metalness={wood ? 0 : 0.6}
        roughness={wood ? 0.85 : 0.4}
      />
    </instancedMesh>
  )
}

function Boosters({ level, sim }: { level: Level; sim: Sim }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const mat = useRef<THREE.MeshStandardMaterial>(null)
  useLayoutEffect(() => {
    const m = ref.current
    if (!m) return
    level.boosters.forEach((b, i) => {
      dummy.position.set(b.x, 0.03, -b.d)
      dummy.rotation.set(-Math.PI / 2, 0, 0)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    })
    m.instanceMatrix.needsUpdate = true
    m.computeBoundingSphere()
  }, [level])
  useFrame(() => {
    if (mat.current) mat.current.emissiveIntensity = 1.6 + Math.sin(sim.t * 10) * 0.8
  })
  const arrow = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(-1, -1.4)
    s.lineTo(0, -0.4)
    s.lineTo(1, -1.4)
    s.lineTo(1, -0.4)
    s.lineTo(0, 1.4)
    s.lineTo(-1, -0.4)
    s.closePath()
    return s
  }, [])
  if (!level.boosters.length) return null
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, level.boosters.length]}>
      <shapeGeometry args={[arrow]} />
      <meshStandardMaterial ref={mat} color="#28e6ff" emissive="#28e6ff" emissiveIntensity={2} toneMapped={false} />
    </instancedMesh>
  )
}

function FinishGate({ level, map }: { level: Level; map: MapTheme }) {
  const checker = useMemo(() => {
    const c = document.createElement("canvas")
    c.width = 128
    c.height = 32
    const ctx = c.getContext("2d")!
    for (let y = 0; y < 2; y++)
      for (let x = 0; x < 8; x++) {
        ctx.fillStyle = (x + y) % 2 ? "#111" : "#f5f5f5"
        ctx.fillRect(x * 16, y * 16, 16, 16)
      }
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [])
  const z = -level.length
  return (
    <group position={[0, 0, z]}>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (HALF_W + 0.6), 2.6, 0]}>
          <boxGeometry args={[0.5, 5.2, 0.5]} />
          <meshStandardMaterial color={map.rail.color} emissive={map.track.edge} emissiveIntensity={0.4} />
        </mesh>
      ))}
      <mesh position={[0, 5.2, 0]}>
        <boxGeometry args={[TRACK_W + 1.8, 1, 0.3]} />
        <meshStandardMaterial map={checker} />
      </mesh>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[TRACK_W, 1.6]} />
        <meshStandardMaterial map={checker} />
      </mesh>
    </group>
  )
}
