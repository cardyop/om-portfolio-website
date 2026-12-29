import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import * as THREE from 'three'
import { quality } from '../../lib/quality'
import { drive, race } from '../../lib/race'
import { scene as link, stage } from '../../lib/stage'
import { warm } from '../../lib/warm'
import Airflow from './Airflow'
import CameraRig from './CameraRig'
import Car from './Car'
import Effects from './Effects'
import Heat from './Heat'
import Headlights from './Headlights'
import Lights from './Lights'
import Rivals from './Rivals'
import StartLine from './StartLine'
import Track from './Track'

/** Turns our car, with its beams and air, into a lane change. */
function Steered({ children }: { children: ReactNode }) {
  const group = useRef<THREE.Group>(null!)
  useFrame(() => { group.current.rotation.set(0, race.yaw, race.roll) })
  return <group ref={group}>{children}</group>
}

/** Moves the race on, before anything else looks at where the cars are. */
function Race() { useFrame((_, delta) => drive(delta)); return null }

/** Draws a frame only when scrolling changed something or a part is still moving, to save battery. */
function DrawWhenNeeded({ onReady, mobile }: { onReady: () => void; mobile: boolean }) {
  const invalidate = useThree(s => s.invalidate), { gl, scene, camera } = useThree()
  useEffect(() => { link.redraw = invalidate; invalidate(); return () => { link.redraw = () => {} } }, [invalidate])
  useEffect(() => {
    scene.traverse(o => { const map = o instanceof THREE.Mesh && (o.material as THREE.MeshStandardMaterial).map; if (map) gl.initTexture(map) })
    warm(gl, scene, camera, mobile)
  }, [gl, scene, camera, mobile])
  useEffect(() => { const t = setTimeout(onReady, 60); return () => clearTimeout(t) }, [onReady])
  useFrame(() => { if (stage.spin > 0.01 || stage.airflow > 0.01 || stage.speed > 0.01 || stage.smoke > 0.01) invalidate() })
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
function KeepPace({ start, lite }: { start: number; lite: boolean }) {
  const setDpr = useThree(s => s.setDpr), least = start * (lite ? 0.55 : 0.65), state = useRef({ dpr: start, last: 0, late: 0, seen: 0 })
  useFrame(() => {
    const s = state.current, now = performance.now(), gap = now - s.last
    s.last = now
    if (gap > 120) { s.late = s.seen = 0; return } // the page was resting
    s.seen++
    if (gap > pace.frame * 1.45) s.late++
    if (s.seen < 45) return
    if (s.late > 13) {
      if (s.dpr > least) { s.dpr = Math.max(least, s.dpr * 0.86); setDpr(s.dpr) }
      else quality.level = 1 // sharpness was not enough
    }
    s.late = s.seen = 0
  })
  return null
}

/** As sharp as the screen, up to a sensible number of pixels, because very large windows cost the most. */
const sharpness = (mobile: boolean) => Math.min(devicePixelRatio, mobile ? 1.5 : 1.75, Math.max(mobile ? 0.65 : 0.8, Math.sqrt((mobile ? 0.62e6 : 2.1e6) / (innerWidth * innerHeight))))

export default function Scene({ model, mobile, still, onReady }: { model: THREE.Object3D | null; mobile: boolean; still: boolean; onReady: () => void }) {
  const [dpr] = useState(() => sharpness(mobile))
  return (
    <Canvas
      frameloop="demand" dpr={dpr} shadows={mobile ? false : 'percentage'}
      camera={{ near: 0.1, far: 260, fov: 30 }} gl={{ antialias: mobile, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05; gl.debug.checkShaderErrors = import.meta.env.DEV }}
    >
      <color attach="background" args={['#07080b']} />
      <fog attach="fog" args={['#0c0f15', 20, 150]} />
      <KeepPace start={dpr} lite={mobile} />
      <Race />
      <CameraRig />
      <Lights mobile={mobile} />
      <Steered><Car model={model} /><Headlights /><Airflow mobile={mobile} /><Heat mobile={mobile} /></Steered>
      <StartLine />
      <Rivals lite={mobile} />
      <Track mobile={mobile} />
      {!mobile && <Effects />}
      <DrawWhenNeeded mobile={mobile} onReady={onReady} key={String(still)} />
    </Canvas>
  )
}
