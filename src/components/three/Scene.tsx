import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import * as THREE from 'three'
import { scene as link, stage } from '../../lib/stage'
import Airflow from './Airflow'
import CameraRig from './CameraRig'
import Car from './Car'
import Effects from './Effects'
import Lights from './Lights'
import Track from './Track'

/** Draws a frame only when scrolling changed something or a part is still moving, to save battery. */
function DrawWhenNeeded({ onReady }: { onReady: () => void }) {
  const invalidate = useThree(s => s.invalidate)
  useEffect(() => { link.redraw = invalidate; invalidate(); return () => { link.redraw = () => {} } }, [invalidate])
  useEffect(() => { const t = setTimeout(onReady, 60); return () => clearTimeout(t) }, [onReady])
  useFrame(() => { if (stage.spin > 0.01 || stage.airflow > 0.01 || stage.speed > 0.01) invalidate() })
  return null
}

export default function Scene({ model, mobile, still, onReady }: { model: THREE.Object3D | null; mobile: boolean; still: boolean; onReady: () => void }) {
  return (
    <Canvas
      frameloop="demand" dpr={[1, mobile ? 1.5 : 1.75]} shadows={mobile ? false : 'percentage'}
      camera={{ near: 0.03, far: 60, fov: 30 }} gl={{ antialias: mobile, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05 }}
    >
      <color attach="background" args={['#0b0a0a']} />
      <fog attach="fog" args={['#0b0a0a', 11, 26]} />
      <CameraRig />
      <Lights mobile={mobile} />
      <Car model={model} />
      <Airflow mobile={mobile} />
      <Track mobile={mobile} />
      {!mobile && <Effects />}
      <DrawWhenNeeded onReady={onReady} key={String(still)} />
    </Canvas>
  )
}
