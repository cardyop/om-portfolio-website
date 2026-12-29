import { Environment, Lightformer } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import { stage } from '../../lib/stage'
import { underMast } from './Track'

const TUBES = [4.6, 2.3, 0, -2.3, -4.6]

/** The light on the car: one from behind draws its outline, then the floodlights along the track come on. */
export default function Lights({ mobile }: { mobile: boolean }) {
  const scene = useThree(s => s.scene), key = useRef<THREE.SpotLight>(null!), rim = useRef<THREE.DirectionalLight>(null!), drawn = useRef('')

  useFrame(() => {
    const on = stage.lights * (1 - stage.dim * 0.6)
    scene.environmentIntensity = 0.015 + on * 0.7
    key.current.intensity = on * 70 * (1 - Math.min(1, stage.speed * 1.4) * 0.45 * (1 - underMast())) // dips between the masts
    key.current.position.x = THREE.MathUtils.clamp(stage.px, -1, 1) * 3.2 // always lights the side we look at
    key.current.position.z = THREE.MathUtils.clamp(stage.pz, -1, 1) * 3.4
    // The shadow is only drawn again when the light or the shape of the car has changed.
    const shape = [key.current.position.x, key.current.position.z, stage.cover, stage.engine].map(v => v.toFixed(1)).join()
    key.current.shadow.autoUpdate = false
    if (shape !== drawn.current) { drawn.current = shape; key.current.shadow.needsUpdate = true }
    rim.current.intensity = 1.5 - stage.lights * 0.6 // draws the outline against the dark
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
    </>
  )
}
