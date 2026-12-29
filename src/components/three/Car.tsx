import { useFrame, type ThreeElements } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { stage } from '../../lib/stage'
import Engine from './Engine'
import PlaceholderCar from './PlaceholderCar'

export const WHEELS = { wheelFL: [0.84, 0.342, 1.225], wheelFR: [-0.84, 0.342, 1.225], wheelRL: [0.835, 0.349, -1.44], wheelRR: [-0.835, 0.349, -1.44] } as const

/** Paint, rubber and carbon need different finishes from the ones in the download. */
const FINISH: Record<string, { roughness: number; metalness: number; env?: number }> = {
  EXT_Carpaint_Inst: { roughness: 0.27, metalness: 0.1 }, EXT_Windows: { roughness: 0.16, metalness: 0, env: 0.7 }, EXT_Mechanics: { roughness: 0.5, metalness: 0.3 },
  EXT_RIM: { roughness: 0.38, metalness: 0.75 }, MI_Tyre_Flex_Dry_L: { roughness: 0.9, metalness: 0, env: 0.6 }, EXT_Disc: { roughness: 0.4, metalness: 0.8 },
}

/** The paint gives off a little of its own colour, and a cool light runs along its edges. */
function glow(material: THREE.MeshStandardMaterial) {
  material.emissive.set('#ffffff'); material.emissiveMap = material.map; material.emissiveIntensity = 0
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += emissive * vec3(0.35, 0.6, 1.0) * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0) * 0.8;`)
  }
}

function prepare(model: THREE.Object3D) {
  const lamps = { front: [] as THREE.MeshStandardMaterial[], rear: [] as THREE.MeshStandardMaterial[], paint: [] as THREE.MeshStandardMaterial[] }
  model.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return
    object.castShadow = true
    const material = object.material as THREE.MeshStandardMaterial, finish = FINISH[material.name]
    if (finish) { material.roughness = finish.roughness; material.metalness = finish.metalness; material.envMapIntensity = finish.env ?? 1 }
    if (material.map) material.map.anisotropy = 8
    if (material.name === 'EXT_Carpaint_Inst') { glow(material); lamps.paint.push(material) }
    if (material.name === 'EXT_Emissive_Light_Front') { material.emissive.set('#dfeaff'); lamps.front.push(material) }
    if (material.name === 'EXT_Emissive_Light_Rear') { material.emissive.set('#ff1a0c'); lamps.rear.push(material) }
  })
  // Compression gives every part its own offset and scale, so each one goes in a holder that turns around the right point.
  for (const [name, at] of Object.entries({ cover: [0, 0, 0], ...WHEELS })) {
    const part = model.getObjectByName(name)
    if (!part || part.userData.holder) continue
    const holder = new THREE.Group()
    holder.userData.holder = true; holder.position.set(at[0], at[1], at[2]); model.add(holder); model.updateMatrixWorld(true)
    holder.attach(part); part.name = `${name}-mesh`; holder.name = name
  }
  model.updateMatrixWorld(true)
  return { model, lamps }
}

export default function Car({ model, ...props }: { model: THREE.Object3D | null } & ThreeElements['group']) {
  const car = useMemo(() => (model ? prepare(model) : null), [model])
  const root = useRef<THREE.Group>(null!), engine = useRef<THREE.Group>(null!), parts = useRef<Record<string, THREE.Object3D | undefined>>({})

  useFrame((_, delta) => {
    const part = (name: string) => (parts.current[name]?.parent ? parts.current[name] : (parts.current[name] = root.current.getObjectByName(name)))
    const cover = part('cover'), turn = Math.min(delta, 0.05) * stage.spin * Math.PI * 2
    if (cover) { cover.position.set(0, stage.cover * 1.5, -stage.cover * 0.5); cover.visible = stage.cover < 0.98 }
    for (const name of Object.keys(WHEELS)) { const wheel = part(name); if (wheel) wheel.rotation.x += turn }
    engine.current.position.y = stage.engine * 0.5
    engine.current.visible = stage.cover > 0.01
    const on = THREE.MathUtils.smoothstep(stage.lights, 0.05, 0.3) // headlights first, then the floodlights
    car?.lamps.front.forEach(m => { m.emissiveIntensity = on * 2.6 })
    car?.lamps.rear.forEach(m => { m.emissiveIntensity = on * 1.5 })
    car?.lamps.paint.forEach(m => { m.emissiveIntensity = on * 0.2 })
    // Rolling at speed, the whole car trembles slightly.
    root.current.position.y = stage.speed * Math.sin(performance.now() / 23) * 0.0025
  })

  return (
    <group ref={root} {...props}>
      {car ? <primitive object={car.model} /> : <PlaceholderCar />}
      <group ref={engine}><Engine /></group>
    </group>
  )
}
