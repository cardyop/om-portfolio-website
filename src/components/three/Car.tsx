import { useFrame, type ThreeElements } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { stage } from '../../lib/stage'
import Engine from './Engine'
import PlaceholderCar from './PlaceholderCar'

export const WHEELS = { wheelFL: [0.712, 0.331, 1.525], wheelFR: [-0.712, 0.331, 1.525], wheelRL: [0.696, 0.331, -1.646], wheelRR: [-0.696, 0.331, -1.646] } as const

/** Paint, rubber and carbon need different finishes from the ones in the download. */
const FINISH: Record<string, { roughness: number; metalness: number; env?: number }> = {
  front_nose: { roughness: 0.24, metalness: 0.15 }, side_left: { roughness: 0.24, metalness: 0.15 }, side_right: { roughness: 0.24, metalness: 0.15 },
  susbody: { roughness: 0.24, metalness: 0.15 }, Suspcar: { roughness: 0.4, metalness: 0.2 }, cover: { roughness: 0.35, metalness: 0.7 },
  side: { roughness: 0.85, metalness: 0, env: 0.6 }, 'tread.002': { roughness: 0.9, metalness: 0, env: 0.6 }, material: { roughness: 0.5, metalness: 0.6 },
  carbon2: { roughness: 0.8, metalness: 0 }, wood: { roughness: 0.95, metalness: 0 }, cockpit: { roughness: 0.7, metalness: 0 }, steeringwheel: { roughness: 0.6, metalness: 0 },
}
const PAINT = ['front_nose', 'side_left', 'side_right', 'susbody']

function prepare(model: THREE.Object3D) {
  // The engine cover shares its paint with the body but keeps both of its sides.
  model.getObjectByName('cover')?.traverse(o => { if (o instanceof THREE.Mesh) { o.material = o.material.clone(); o.material.userData.bothSides = true } })
  model.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return
    object.castShadow = true
    const material = object.material as THREE.MeshStandardMaterial, finish = FINISH[material.name]
    if (finish) { material.roughness = finish.roughness; material.metalness = finish.metalness; material.envMapIntensity = finish.env ?? 1 }
    if (material.map) material.map.anisotropy = 8
    if (PAINT.includes(material.name) && !material.userData.bothSides) {
      // The panels have no inside of their own, so paint and logos would show through from behind.
      material.onBeforeCompile = shader => { shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb = vec3(0.012);') }
    }
  })
  // Compression gives every part its own offset and scale, so each one goes in a holder that turns around the right point.
  const holders = Object.entries({ cover: [0, 0, 0], steering: [0, 0.52, 0.45], ...WHEELS }).flatMap(([name, at]) => {
    const part = model.getObjectByName(name)
    if (!part || part.parent?.userData.holder) return []
    const holder = new THREE.Group()
    holder.userData.holder = true; holder.position.set(at[0], at[1], at[2]); model.add(holder); model.updateMatrixWorld(true)
    holder.attach(part); part.name = `${name}-mesh`; holder.name = name
    return [holder]
  })
  if (holders.length) model.updateMatrixWorld(true)
  return model
}

export default function Car({ model, ...props }: { model: THREE.Object3D | null } & ThreeElements['group']) {
  const car = useMemo(() => (model ? prepare(model) : null), [model])
  const root = useRef<THREE.Group>(null!), engine = useRef<THREE.Group>(null!), disc = useRef<THREE.MeshStandardMaterial>(null!), heat = useRef<THREE.PointLight>(null!)
  const parts = useRef<Record<string, THREE.Object3D | undefined>>({})

  useFrame((_, delta) => {
    const part = (name: string) => (parts.current[name]?.parent ? parts.current[name] : (parts.current[name] = root.current.getObjectByName(name)))
    const cover = part('cover'), steering = part('steering'), turn = Math.min(delta, 0.05) * stage.spin * Math.PI * 2
    if (cover) { cover.position.set(0, stage.cover * 1.1, -stage.cover * 0.5); cover.rotation.x = -stage.cover * 0.12; cover.visible = stage.cover < 0.98 }
    if (steering) steering.rotation.z = THREE.MathUtils.degToRad(stage.steer)
    for (const name of Object.keys(WHEELS)) {
      const wheel = part(name)
      if (!wheel) continue
      wheel.rotation.x += turn
      if (name === 'wheelFL') wheel.position.x = WHEELS.wheelFL[0] + stage.wheel * 0.55
    }
    engine.current.position.y = stage.engine * 0.42
    engine.current.visible = stage.cover > 0.01
    disc.current.emissiveIntensity = stage.glow * 3.2
    heat.current.intensity = stage.glow * 1.6
    // Rolling at speed, the whole car trembles slightly.
    root.current.position.y = stage.speed * Math.sin(performance.now() / 23) * 0.0025
  })

  return (
    <group ref={root} {...props}>
      {car ? <primitive object={car} /> : <PlaceholderCar />}
      <group ref={engine}><Engine /></group>
      <group position={[0.7, 0.331, 1.525]} rotation={[0, 0, Math.PI / 2]}>
        <mesh>
          <cylinderGeometry args={[0.139, 0.139, 0.028, 64]} />
          <meshStandardMaterial ref={disc} color="#2b2624" roughness={0.6} metalness={0.3} emissive="#ff3a08" emissiveIntensity={0} />
        </mesh>
        <mesh><cylinderGeometry args={[0.062, 0.062, 0.05, 32]} /><meshStandardMaterial color="#3a3a3c" roughness={0.35} metalness={0.9} /></mesh>
        <pointLight ref={heat} color="#ff5a1f" distance={1.4} position={[0, -0.18, 0]} intensity={0} />
      </group>
    </group>
  )
}
