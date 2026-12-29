import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import * as THREE from 'three'
import { drive, race } from '../../lib/race'
import { scene as link, stage } from '../../lib/stage'
import Airflow from './Airflow'
import CameraRig from './CameraRig'
import Car from './Car'
import Effects from './Effects'
import Headlights from './Headlights'
import Lights from './Lights'
import Rivals from './Rivals'
import Track from './Track'

/** Turns our car, with its beams and air, into a lane change. */
function Steered({ children }: { children: ReactNode }) {
  const group = useRef<THREE.Group>(null!)
  useFrame(() => { group.current.rotation.set(0, race.yaw, race.yaw * 0.22) })
  return <group ref={group}>{children}</group>
}

/** Moves the race on, before anything else looks at where the cars are. */
function Race() { useFrame((_, delta) => drive(delta)); return null }

/** Draws a frame only when scrolling changed something or a part is still moving, to save battery. */
function DrawWhenNeeded({ onReady }: { onReady: () => void }) {
  const invalidate = useThree(s => s.invalidate), { gl, scene, camera } = useThree()
  useEffect(() => { link.redraw = invalidate; invalidate(); return () => { link.redraw = () => {} } }, [invalidate])
  useEffect(() => {
    // Prepares the engine, the streaks and everything else that starts hidden, so nothing stutters the first time it appears.
    const hidden: THREE.Object3D[] = []
    scene.traverse(o => { if (!o.visible) { hidden.push(o); o.visible = true } })
    gl.compile(scene, camera)
    scene.traverse(o => { const map = o instanceof THREE.Mesh && (o.material as THREE.MeshStandardMaterial).map; if (map) gl.initTexture(map) })
    hidden.forEach(o => { o.visible = false })
  }, [gl, scene, camera])
  useEffect(() => { const t = setTimeout(onReady, 60); return () => clearTimeout(t) }, [onReady])
  useFrame(() => { if (stage.spin > 0.01 || stage.airflow > 0.01 || stage.speed > 0.01) invalidate() })
  return null
}

/** The screen's own pace: 60, 120 or more frames a second. */
const pace = { frame: 1000 / 60 }
if (typeof window !== 'undefined') {
  const gaps: number[] = []
  let last = 0
  const look = (now: number) => {
    if (last) gaps.push(now - last)
    last = now
    if (gaps.length < 40) requestAnimationFrame(look)
    else pace.frame = Math.min(1000 / 50, Math.max(1000 / 240, gaps.sort((a, b) => a - b)[12]))
  }
  requestAnimationFrame(look)
}

/** Keeps up with the screen: if frames keep arriving late, the 3D scene is drawn a little less sharply. Text is never affected. */
function KeepPace({ start }: { start: number }) {
  const setDpr = useThree(s => s.setDpr), state = useRef({ dpr: start, last: 0, late: 0, seen: 0 })
  useFrame(() => {
    const s = state.current, now = performance.now(), gap = now - s.last
    s.last = now
    if (gap > 120) { s.late = s.seen = 0; return } // the page was resting
    s.seen++
    if (gap > pace.frame * 1.45) s.late++
    if (s.seen < 45) return
    if (s.late > 13 && s.dpr > start * 0.65) { s.dpr = Math.max(start * 0.65, s.dpr * 0.88); setDpr(s.dpr) }
    s.late = s.seen = 0
  })
  return null
}

/** As sharp as the screen, up to a sensible number of pixels, because very large windows cost the most. */
const sharpness = (mobile: boolean) => Math.min(devicePixelRatio, mobile ? 1.5 : 1.75, Math.max(0.8, Math.sqrt((mobile ? 1.2e6 : 2.1e6) / (innerWidth * innerHeight))))

export default function Scene({ model, mobile, still, onReady }: { model: THREE.Object3D | null; mobile: boolean; still: boolean; onReady: () => void }) {
  const [dpr] = useState(() => sharpness(mobile))
  return (
    <Canvas
      frameloop="demand" dpr={dpr} shadows={mobile ? false : 'percentage'}
      camera={{ near: 0.1, far: 260, fov: 30 }} gl={{ antialias: mobile, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05 }}
    >
      <color attach="background" args={['#07080b']} />
      <fog attach="fog" args={['#0c0f15', 20, 150]} />
      <KeepPace start={dpr} />
      <Race />
      <CameraRig />
      <Lights mobile={mobile} />
      <Steered><Car model={model} /><Headlights /><Airflow mobile={mobile} /></Steered>
      <Rivals mobile={mobile} />
      <Track mobile={mobile} />
      {!mobile && <Effects />}
      <DrawWhenNeeded onReady={onReady} key={String(still)} />
    </Canvas>
  )
}
