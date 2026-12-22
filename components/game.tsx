"use client"

import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import * as THREE from "three"
import { Track } from "@/components/track"
import { BALLS, getBall, type BallSkin } from "@/lib/game/balls"
import { generateLevel, type Level } from "@/lib/game/level"
import { MAPS, getMap, type MapId, type MapTheme } from "@/lib/game/maps"
import { saveActions, useSave } from "@/lib/game/save"
import { createSim, scoreOf, step, type Input, type Sim } from "@/lib/game/sim"
import { ballTexture, softCircleTexture } from "@/lib/game/textures"

const HUD_INTERVAL = 0.1

function Ball({ sim, ball }: { sim: Sim; ball: BallSkin }) {
  const ref = useRef<THREE.Mesh>(null)
  const textures = useMemo(() => ballTexture(ball.id), [ball])
  useFrame(() => {
    const m = ref.current
    if (!m) return
    const blink = sim.invuln > 0 && Math.floor(sim.t * 12) % 2 === 0
    m.visible = !blink
    m.position.set(sim.x, sim.y, -sim.d)
    m.rotation.x = sim.spin
    m.rotation.z = -sim.x / 0.5
  })
  return (
    <mesh ref={ref} castShadow>
      <sphereGeometry args={[0.5, 48, 32]} />
      <meshStandardMaterial
        map={textures.map}
        emissiveMap={textures.emissive ?? undefined}
        emissive={textures.emissive ? "#ffffff" : "#000000"}
        emissiveIntensity={textures.emissive ? ball.emissiveIntensity : 0}
        metalness={ball.metalness}
        roughness={ball.roughness}
      />
    </mesh>
  )
}

function CameraRig({ sim }: { sim: Sim }) {
  const { camera } = useThree()
  const target = useMemo(() => new THREE.Vector3(), [])
  const look = useMemo(() => new THREE.Vector3(), [])
  const offset = useMemo(() => new THREE.Vector3(), [])
  useFrame((_, dt) => {
    const k = Math.min(1, dt * 6)
    const shake = sim.shake
    offset.set(
      (Math.random() - 0.5) * shake * 1.6,
      (Math.random() - 0.5) * shake * 1.2,
      (Math.random() - 0.5) * shake
    )
    target.set(sim.x * 0.4, sim.y + 5, -sim.d + 8.5).add(offset)
    camera.position.lerp(target, k)
    look.set(sim.x * 0.3, 1, -sim.d - 6)
    camera.lookAt(look)
  })
  return null
}

function Pickups({ level }: { level: Level }) {
  const coinRef = useRef<THREE.InstancedMesh>(null)
  const gemRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const coins = useMemo(() => {
    const idx: number[] = []
    for (let i = 0; i < level.pickups.count; i++) if (!level.pickups.gem[i]) idx.push(i)
    return idx
  }, [level])
  const gems = useMemo(() => {
    const idx: number[] = []
    for (let i = 0; i < level.pickups.count; i++) if (level.pickups.gem[i]) idx.push(i)
    return idx
  }, [level])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const p = level.pickups
    const cm = coinRef.current
    const gm = gemRef.current
    if (cm) {
      coins.forEach((i, k) => {
        if (p.taken[i]) {
          dummy.position.set(0, -999, 0)
          dummy.scale.setScalar(0)
        } else {
          dummy.position.set(p.x[i], p.y[i] + Math.sin(t * 3 + i) * 0.08, -p.d[i])
          dummy.rotation.set(Math.PI / 2, 0, t * 2)
          dummy.scale.setScalar(1)
        }
        dummy.updateMatrix()
        cm.setMatrixAt(k, dummy.matrix)
      })
      cm.instanceMatrix.needsUpdate = true
    }
    if (gm) {
      gems.forEach((i, k) => {
        if (p.taken[i]) {
          dummy.position.set(0, -999, 0)
          dummy.scale.setScalar(0)
        } else {
          dummy.position.set(p.x[i], p.y[i] + Math.sin(t * 3 + i) * 0.08, -p.d[i])
          dummy.rotation.set(Math.PI / 2, 0, t * 1.4)
          dummy.scale.setScalar(1.2)
        }
        dummy.updateMatrix()
        gm.setMatrixAt(k, dummy.matrix)
      })
      gm.instanceMatrix.needsUpdate = true
    }
  })

  if (!coins.length && !gems.length) return null
  return (
    <group>
      {coins.length > 0 && (
        <instancedMesh ref={coinRef} args={[undefined, undefined, coins.length]} frustumCulled={false}>
          <cylinderGeometry args={[0.35, 0.35, 0.08, 16]} />
          <meshStandardMaterial color="#ffcf3a" emissive="#ffaa00" emissiveIntensity={0.55} metalness={0.85} roughness={0.25} />
        </instancedMesh>
      )}
      {gems.length > 0 && (
        <instancedMesh ref={gemRef} args={[undefined, undefined, gems.length]} frustumCulled={false}>
          <octahedronGeometry args={[0.32]} />
          <meshStandardMaterial color="#4affd8" emissive="#4affd8" emissiveIntensity={1.6} metalness={0.3} roughness={0.1} />
        </instancedMesh>
      )}
    </group>
  )
}

function BoostTrail({ sim, map }: { sim: Sim; map: MapTheme }) {
  const ref = useRef<THREE.Points>(null)
  const COUNT = 90
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(COUNT * 3).fill(-999), 3))
    return g
  }, [])
  const sprite = useMemo(() => softCircleTexture(), [])
  const cursor = useRef(0)
  useFrame((_, dt) => {
    const pos = geo.attributes.position as THREE.BufferAttribute
    const arr = pos.array as Float32Array
    for (let i = 0; i < COUNT; i++) {
      arr[i * 3 + 1] -= dt * 0.6
    }
    if (sim.boost > 0) {
      for (let n = 0; n < 3; n++) {
        const i = cursor.current
        cursor.current = (cursor.current + 1) % COUNT
        arr[i * 3] = sim.x + (Math.random() - 0.5) * 0.5
        arr[i * 3 + 1] = sim.y + (Math.random() - 0.5) * 0.5
        arr[i * 3 + 2] = -sim.d + 0.6 + Math.random() * 0.4
      }
    }
    pos.needsUpdate = true
  })
  return (
    <points ref={ref} geometry={geo} frustumCulled={false}>
      <pointsMaterial size={0.35} map={sprite} color={map.track.edge} transparent depthWrite={false} opacity={0.8} />
    </points>
  )
}

function Scene({
  level,
  map,
  sim,
  ball,
  input,
  onHud,
}: {
  level: Level
  map: MapTheme
  sim: Sim
  ball: BallSkin
  input: React.RefObject<Input>
  onHud: (s: Sim) => void
}) {
  const hudTimer = useRef(0)
  useFrame((_, dt) => {
    step(sim, level, map, input.current ?? { steer: 0, jumpQueued: false, keys: { left: false, right: false } }, dt)
    hudTimer.current += dt
    if (hudTimer.current >= HUD_INTERVAL) {
      hudTimer.current = 0
      onHud(sim)
    }
  })
  return (
    <>
      <color attach="background" args={[map.skyBottom]} />
      <fog attach="fog" args={[map.fog, map.fogNear, map.fogFar]} />
      <hemisphereLight args={[map.hemiSky, map.hemiGround, map.hemiIntensity]} />
      <directionalLight position={[8, 20, -10]} color={map.sun} intensity={map.sunIntensity} />
      <ambientLight intensity={map.ambient} />
      <Track level={level} map={map} sim={sim} />
      <Pickups level={level} />
      <BoostTrail sim={sim} map={map} />
      <Ball sim={sim} ball={ball} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -19, -level.length / 2]}>
        <planeGeometry args={[700, level.length + 400]} />
        <meshStandardMaterial
          color={map.floor}
          emissive={map.floorEmissive}
          emissiveIntensity={map.floorEmissive === "#000000" ? 0 : 0.7}
          roughness={1}
        />
      </mesh>
      <CameraRig sim={sim} />
    </>
  )
}

interface Hud {
  distance: number
  speed: number
  coins: number
  gems: number
  score: number
  lives: number
  status: Sim["status"]
  invuln: number
}

const INITIAL_HUD: Hud = {
  distance: 0,
  speed: 0,
  coins: 0,
  gems: 0,
  score: 0,
  lives: 3,
  status: "running",
  invuln: 0,
}

export default function Game() {
  const save = useSave()
  const [mapId, setMapId] = useState<MapId>("neon")
  const [screen, setScreen] = useState<"home" | "game" | "shop">("home")
  const [runSeed, setRunSeed] = useState(1)
  const map = getMap(mapId)
  const level = useMemo(() => generateLevel(map, runSeed), [map, runSeed])
  const sim = useMemo(() => createSim(map), [map])
  const ball = getBall(save.equipped)
  const input = useRef<Input>({ steer: 0, jumpQueued: false, keys: { left: false, right: false } })
  const [hud, setHud] = useState<Hud>(INITIAL_HUD)

  const onHud = useCallback((s: Sim) => {
    const score = scoreOf(s)
    setHud((h) =>
      h.distance === s.d && h.speed === s.speed && h.coins === s.coins && h.gems === s.gems && h.score === score && h.lives === s.lives && h.status === s.status
        ? h
        : { distance: s.d, speed: s.speed, coins: s.coins, gems: s.gems, score, lives: s.lives, status: s.status, invuln: s.invuln }
    )
  }, [])

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.repeat) return
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") input.current.keys.left = true
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") input.current.keys.right = true
      if (e.key === " " || e.key === "ArrowUp" || e.key === "w" || e.key === "W") input.current.jumpQueued = true
    }
    const up = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") input.current.keys.left = false
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") input.current.keys.right = false
    }
    window.addEventListener("keydown", down)
    window.addEventListener("keyup", up)
    return () => {
      window.removeEventListener("keydown", down)
      window.removeEventListener("keyup", up)
    }
  }, [])

  const play = (id: MapId) => {
    setMapId(id)
    setRunSeed((n) => n + 1)
    setScreen("game")
    setHud(INITIAL_HUD)
  }

  const finishedRef = useRef(false)
  useEffect(() => {
    if (hud.status !== "running" && !finishedRef.current) {
      finishedRef.current = true
      saveActions.finishRun(mapId, hud.score, hud.coins, hud.status === "won")
    }
    if (hud.status === "running") finishedRef.current = false
  }, [hud.status, hud.score, hud.coins, mapId])

  const touch = (side: "left" | "right", on: boolean) => {
    input.current.keys[side] = on
  }

  const jump = () => {
    input.current.jumpQueued = true
  }

  const pct = Math.min(100, (hud.distance / level.length) * 100)
  const over = hud.status !== "running"

  if (screen === "home" || screen === "shop") {
    return (
      <div className="menu-root">
        <div className="menu-card">
          <span className="menu-title">Rolling Ball 3D</span>
          <span className="menu-coins">
            <span className="coin-dot" /> {save.coins}
          </span>

          {screen === "home" ? (
            <>
              <div className="menu-maps">
                {MAPS.map((m) => (
                  <button key={m.id} className="map-card" onClick={() => play(m.id)}>
                    <span className="map-card-name" style={{ color: m.track.edge }}>
                      {m.name}
                    </span>
                    <span className="map-card-tag">{m.tagline}</span>
                    <span className="map-card-best">
                      Best {save.best[m.id] ?? 0}
                      {save.completed[m.id] ? " · Completed" : ""}
                    </span>
                  </button>
                ))}
              </div>
              <button className="menu-secondary" onClick={() => setScreen("shop")}>
                Balls & Shop
              </button>
            </>
          ) : (
            <>
              <div className="shop-list">
                {BALLS.map((b) => {
                  const owned = save.owned.includes(b.id)
                  const equipped = save.equipped === b.id
                  return (
                    <button
                      key={b.id}
                      className={`shop-item${equipped ? " equipped" : ""}`}
                      onClick={() => {
                        if (owned) saveActions.equip(b.id)
                        else saveActions.buy(b.id, b.price)
                      }}
                    >
                      <span className="shop-swatch" style={{ background: b.fallback, boxShadow: `0 0 12px ${b.glow}55` }} />
                      <span className="shop-info">
                        <span className="shop-name">{b.name}</span>
                        <span className="shop-price">{owned ? (equipped ? "Equipped" : "Owned") : `${b.price} coins`}</span>
                      </span>
                    </button>
                  )
                })}
              </div>
              <button className="menu-secondary" onClick={() => setScreen("home")}>
                Back to Maps
              </button>
            </>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="game-root" style={{ background: map.skyTop }}>
      <Canvas
        shadows={false}
        dpr={[1, 2]}
        camera={{ position: [0, 6, 12], fov: 62, near: 0.1, far: 400 }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <Scene level={level} map={map} sim={sim} ball={ball} input={input} onHud={onHud} />
      </Canvas>

      <div className="hud">
        <div className="hud-top">
          <span className="hud-level">
            <span className="coin-dot" />
            {hud.coins}
            {hud.gems > 0 && <span className="hud-gems">◆{hud.gems}</span>}
          </span>
          <span className="hud-level">{Math.round(hud.score)}</span>
          <span className="hud-speed">
            {"♥".repeat(Math.max(0, hud.lives))} {Math.round(hud.speed * 3.6)} km/h
          </span>
        </div>
        <div className="hud-progress">
          <div className="hud-progress-fill" style={{ width: `${pct}%`, background: map.track.edge }} />
        </div>
      </div>

      <button className="jump-btn" onPointerDown={jump}>
        Jump
      </button>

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

      {over && (
        <button
          className="overlay"
          onClick={() => {
            setScreen("home")
          }}
          style={{ color: map.track.edge }}
        >
          <span className="overlay-title">{hud.status === "won" ? "Run complete!" : "Run over"}</span>
          <span className="overlay-sub">
            Score {Math.round(hud.score)} · {hud.coins} coins · {hud.gems} gems banked
          </span>
          <span className="overlay-sub">Tap to return home</span>
        </button>
      )}

      <button className="hud-exit" onPointerDown={() => setScreen("home")}>
        Exit
      </button>
    </div>
  )
}
