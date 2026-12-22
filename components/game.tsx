"use client"

import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import * as THREE from "three"
import { Track } from "@/components/track"
import { buildLevel, type Level } from "@/lib/game/level"
import { MAP_LIST, mapFor, type MapTheme } from "@/lib/game/maps"
import { BALL_R, createSim, resetSim, stepSim, type Sim } from "@/lib/game/sim"

const HUD_INTERVAL = 0.1

interface InputState {
  left: boolean
  right: boolean
}

function Ball({ sim, map }: { sim: Sim; map: MapTheme }) {
  const ref = useRef<THREE.Mesh>(null)
  useFrame(() => {
    const m = ref.current
    if (!m) return
    m.position.set(sim.x, sim.y, -sim.d)
    m.rotation.x = sim.d / BALL_R
    m.rotation.z = -sim.x / BALL_R
  })
  return (
    <mesh ref={ref} castShadow>
      <sphereGeometry args={[BALL_R, 32, 32]} />
      <meshStandardMaterial
        color={map.track.edge}
        emissive={map.track.edge}
        emissiveIntensity={0.35}
        metalness={0.4}
        roughness={0.25}
      />
    </mesh>
  )
}

function CameraRig({ sim }: { sim: Sim }) {
  const { camera } = useThree()
  const target = useMemo(() => new THREE.Vector3(), [])
  const look = useMemo(() => new THREE.Vector3(), [])
  useFrame((_, dt) => {
    const k = Math.min(1, dt * 6)
    target.set(sim.x * 0.5, sim.y + 5.5, -sim.d + 9)
    camera.position.lerp(target, k)
    look.set(sim.x * 0.3, 1.2, -sim.d - 6)
    camera.lookAt(look)
  })
  return null
}

function Scene({
  level,
  map,
  sim,
  input,
  onHud,
}: {
  level: Level
  map: MapTheme
  sim: Sim
  input: React.RefObject<InputState>
  onHud: (distance: number, speed: number, phase: Sim["phase"]) => void
}) {
  const hudTimer = useRef(0)
  useFrame((_, dt) => {
    const clamped = Math.min(dt, 1 / 20)
    stepSim(sim, level, input.current ?? { left: false, right: false }, clamped)
    hudTimer.current += clamped
    if (hudTimer.current >= HUD_INTERVAL) {
      hudTimer.current = 0
      onHud(sim.d, sim.speed, sim.phase)
    }
  })
  return (
    <>
      <color attach="background" args={[map.sky]} />
      <fog attach="fog" args={[map.fog, map.fogNear, map.fogFar]} />
      <hemisphereLight args={[map.hemiSky, map.hemiGround, map.ambient]} />
      <directionalLight position={[8, 20, -10]} color={map.sunColor} intensity={map.sunIntensity} />
      <Track level={level} map={map} sim={sim} />
      <Ball sim={sim} map={map} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -18.5, -level.length / 2]}>
        <planeGeometry args={[600, level.length + 400]} />
        <meshStandardMaterial color={map.ground} roughness={1} />
      </mesh>
      <CameraRig sim={sim} />
    </>
  )
}

export default function Game() {
  const [mapId, setMapId] = useState("neon")
  const map: MapTheme = mapFor(mapId)
  const level = useMemo(() => buildLevel(1, mapId), [mapId])
  const sim = useMemo(() => createSim(), [])
  const input = useRef<InputState>({ left: false, right: false })
  const [started, setStarted] = useState(false)
  const [hud, setHud] = useState({ distance: 0, speed: 0, phase: "ready" as Sim["phase"] })

  const start = useCallback(() => setStarted(true), [])

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") input.current.left = true
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") input.current.right = true
      setStarted(true)
    }
    const up = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") input.current.left = false
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") input.current.right = false
    }
    window.addEventListener("keydown", down)
    window.addEventListener("keyup", up)
    return () => {
      window.removeEventListener("keydown", down)
      window.removeEventListener("keyup", up)
    }
  }, [])

  const touch = (side: "left" | "right", on: boolean) => {
    input.current[side] = on
    setStarted(true)
  }

  const onHud = useCallback((distance: number, speed: number, phase: Sim["phase"]) => {
    setHud((h) =>
      h.distance === distance && h.speed === speed && h.phase === phase
        ? h
        : { distance, speed, phase }
    )
  }, [])

  const restart = () => {
    resetSim(sim, level, true)
    setHud({ distance: 0, speed: 0, phase: "running" })
    setStarted(true)
  }

  const pct = Math.min(100, (hud.distance / level.length) * 100)

  return (
    <div className="game-root" style={{ background: map.sky }}>
      <Canvas
        shadows={false}
        dpr={[1, 2]}
        camera={{ position: [0, 6, 12], fov: 62, near: 0.1, far: 400 }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <Scene level={level} map={map} sim={sim} input={input} onHud={onHud} />
      </Canvas>

      <div className="hud">
        <div className="hud-top">
          <span className="hud-level">{level.name}</span>
          <span className="hud-speed">{Math.round(hud.speed * 3.6)} km/h</span>
        </div>
        <div className="hud-progress">
          <div className="hud-progress-fill" style={{ width: `${pct}%`, background: map.track.edge }} />
        </div>
      </div>

      <div className="touch-zones">
        <div
          className="touch-zone"
          onPointerDown={() => touch("left", true)}
          onPointerUp={() => touch("left", false)}
          onPointerLeave={() => touch("left", false)}
        />
        <div
          className="touch-zone"
          onPointerDown={() => touch("right", true)}
          onPointerUp={() => touch("right", false)}
          onPointerLeave={() => touch("right", false)}
        />
      </div>

      {!started && (
        <button className="overlay" onClick={start} style={{ color: map.track.edge }}>
          <span className="overlay-title">Rolling Ball 3D</span>
          <span className="overlay-sub">Tap or press a key to roll</span>
        </button>
      )}

      {hud.phase === "fallen" && (
        <div className="overlay overlay-soft">
          <span className="overlay-title">You fell!</span>
          <span className="overlay-sub">Respawning…</span>
        </div>
      )}

      {hud.phase === "finished" && (
        <button className="overlay" onClick={restart} style={{ color: map.track.edge }}>
          <span className="overlay-title">Level complete!</span>
          <span className="overlay-sub">Tap to roll again</span>
        </button>
      )}

      <div className="map-picker">
        {MAP_LIST.map((m) => (
          <button
            key={m.id}
            className={`map-btn${m.id === mapId ? " active" : ""}`}
            style={{ ["--accent" as string]: m.track.edge }}
            onClick={() => {
              setMapId(m.id)
              setStarted(false)
            }}
          >
            {m.name}
          </button>
        ))}
      </div>
    </div>
  )
}
