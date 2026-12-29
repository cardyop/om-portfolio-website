import { Environment, Lightformer } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import { stage } from '../../lib/stage'

const TUBES = [4.6, 2.3, 0, -2.3, -4.6]

/** The garage: one light behind the car draws its outline, then the tubes overhead come on one by one. */
export default function Lights({ mobile }: { mobile: boolean }) {
  const scene = useThree(s => s.scene), key = useRef<THREE.SpotLight>(null!), rim = useRef<THREE.DirectionalLight>(null!), tubes = useRef<(THREE.MeshBasicMaterial | null)[]>([]), drawn = useRef('')

  useFrame(() => {
    const on = stage.lights * (1 - stage.dim * 0.6)
    scene.environmentIntensity = 0.015 + on * 0.85
    key.current.intensity = on * 95
    key.current.position.x = THREE.MathUtils.clamp(stage.px, -1, 1) * 3.2 // always lights the side we look at
    key.current.position.z = THREE.MathUtils.clamp(stage.pz, -1, 1) * 3.4
    // The shadow is only drawn again when the light or the shape of the car has changed.
    const shape = [key.current.position.x, key.current.position.z, stage.cover, stage.engine].map(v => v.toFixed(1)).join()
    key.current.shadow.autoUpdate = false
    if (shape !== drawn.current) { drawn.current = shape; key.current.shadow.needsUpdate = true }
    rim.current.intensity = 1.5 - stage.lights * 1.15 // draws the outline while it is dark
    TUBES.forEach((_, i) => {
      const step = THREE.MathUtils.clamp(stage.lights * (TUBES.length + 1) - i, 0, 1), flicker = step > 0.15 && step < 0.6 ? 0.45 + 0.55 * Math.sign(Math.sin(step * 70)) : step
      tubes.current[i]?.color.setScalar(Math.max(0, flicker) * 2.2 * (1 - stage.dim * 0.6) * (1 - stage.speed) ** 2)
    })
  })

  return (
    <>
      <Environment resolution={mobile ? 128 : 256} frames={1} background={false}>
        <color attach="background" args={['#0a0909']} />
        {TUBES.map(z => <Lightformer key={z} form="rect" intensity={5} position={[0, 5, z]} rotation-x={Math.PI / 2} scale={[7, 0.35, 1]} />)}
        <Lightformer form="rect" intensity={1.6} position={[7, 1.6, 0]} rotation-y={-Math.PI / 2} scale={[12, 1.1, 1]} />
        <Lightformer form="rect" intensity={1.6} position={[-7, 1.6, 0]} rotation-y={Math.PI / 2} scale={[12, 1.1, 1]} />
        <Lightformer form="rect" intensity={1.1} position={[0, 1.4, 9]} rotation-y={Math.PI} scale={[8, 1.2, 1]} />
        <Lightformer form="rect" color="#ff4a30" intensity={0.8} position={[0, 0.6, -9]} scale={[9, 0.8, 1]} />
      </Environment>
      <spotLight ref={key} position={[3.2, 6.2, 3.4]} angle={0.62} penumbra={0.9} castShadow={!mobile} shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004} intensity={0} />
      <directionalLight ref={rim} position={[-4, 2.6, -6]} color="#ffd9cc" />
      <directionalLight position={[5, 1.6, -5]} intensity={0.5} color="#ff6a4a" />
      {TUBES.map((z, i) => (
        <mesh key={z} position={[0, 4.4, z]}><boxGeometry args={[5.2, 0.05, 0.09]} /><meshBasicMaterial ref={m => { tubes.current[i] = m }} color="#000" toneMapped={false} /></mesh>
      ))}
    </>
  )
}
