import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const METAL = { color: '#8f9196', roughness: 0.38, metalness: 0.9 }
const DARK = { color: '#26262a', roughness: 0.5, metalness: 0.7 }
const RED = { color: '#b3140b', roughness: 0.45, metalness: 0.3 }
const CYLINDERS = [-0.195, -0.065, 0.065, 0.195]

/** Joins all pieces that share a material, so the graphics chip gets a handful of objects instead of about a hundred. */
function join(group: THREE.Group) {
  const kinds = new Map<string, { material: THREE.MeshStandardMaterial; pieces: THREE.BufferGeometry[] }>(), base = group.matrixWorld.clone().invert(), meshes: THREE.Mesh[] = []
  group.traverse(o => { if (o instanceof THREE.Mesh) meshes.push(o) })
  for (const mesh of meshes) {
    const material = mesh.material as THREE.MeshStandardMaterial, key = `${material.color.getHexString()} ${material.side}`
    const kind = kinds.get(key) ?? kinds.set(key, { material: material.clone(), pieces: [] }).get(key)!
    kind.pieces.push(mesh.geometry.clone().applyMatrix4(base.clone().multiply(mesh.matrixWorld)))
  }
  const joined = new THREE.Group()
  for (const { material, pieces } of kinds.values()) {
    const mesh = new THREE.Mesh(mergeGeometries(pieces), material)
    mesh.castShadow = true; joined.add(mesh); pieces.forEach(p => p.dispose())
  }
  return joined
}

/** An illustrated 90 degree V8, built from simple shapes. The downloaded car has no engine inside. */
export default function Engine() {
  const pipes = useMemo(() => [1, -1].flatMap(side => CYLINDERS.map((z, i) => {
    const p = (x: number, y: number, dz: number) => new THREE.Vector3(side * x, y, dz)
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p(0.19, 0.12, z), p(0.27, 0.08, z), p(0.285, 0, z - 0.05), p(0.25, -0.05, -0.26), p(0.2, -0.04, -0.4 - i * 0.004)]), 28, 0.017, 10)
  })), [])

  const parts = useRef<THREE.Group>(null!), whole = useRef<THREE.Group>(null!)
  useLayoutEffect(() => {
    parts.current.updateWorldMatrix(true, true)
    const joined = join(parts.current), holder = whole.current
    holder.add(joined); parts.current.removeFromParent()
    const loose = parts.current
    return () => { holder.remove(joined); joined.children.forEach(m => { (m as THREE.Mesh).geometry.dispose() }); holder.add(loose) }
  }, [])

  return (
    <group ref={whole} position={[0, 0.5, -1.1]}><group ref={parts}>
      <mesh position={[0, -0.06, 0]} castShadow><boxGeometry args={[0.24, 0.2, 0.54]} /><meshStandardMaterial {...DARK} /></mesh>
      <mesh position={[0, -0.17, 0]}><boxGeometry args={[0.17, 0.05, 0.5]} /><meshStandardMaterial {...METAL} /></mesh>
      {[1, -1].map(side => (
        <group key={side} rotation={[0, 0, -side * Math.PI / 4]}>
          <mesh position={[0, 0.12, 0]} castShadow><boxGeometry args={[0.13, 0.2, 0.55]} /><meshStandardMaterial {...METAL} /></mesh>
          {CYLINDERS.map(z => <mesh key={z} position={[side * 0.07, 0.1, z]}><boxGeometry args={[0.02, 0.13, 0.1]} /><meshStandardMaterial {...DARK} /></mesh>)}
          <mesh position={[0, 0.235, 0]} castShadow><boxGeometry args={[0.145, 0.05, 0.56]} /><meshStandardMaterial {...RED} /></mesh>
          {[-1, 1].map(cam => <mesh key={cam} position={[cam * 0.037, 0.262, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.027, 0.027, 0.56, 24]} /><meshStandardMaterial {...RED} /></mesh>)}
          {[-0.26, -0.13, 0, 0.13, 0.26].map(z => [-1, 1].map(x => <mesh key={`${x}${z}`} position={[x * 0.074, 0.245, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.008, 0.008, 0.012, 6]} /><meshStandardMaterial {...METAL} /></mesh>))}
        </group>
      ))}
      {[1, -1].map(side => CYLINDERS.map(z => (
        <group key={`${side}${z}`} position={[side * 0.048, 0.2, z]} rotation={[0, 0, -side * 0.12]}>
          <mesh position={[0, 0.05, 0]}><cylinderGeometry args={[0.026, 0.024, 0.14, 24, 1, true]} /><meshStandardMaterial {...METAL} side={THREE.DoubleSide} /></mesh>
          <mesh position={[0, 0.135, 0]}><cylinderGeometry args={[0.043, 0.026, 0.035, 24, 1, true]} /><meshStandardMaterial {...METAL} side={THREE.DoubleSide} /></mesh>
          <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.025, 24]} /><meshStandardMaterial color="#050505" /></mesh>
        </group>
      )))}
      {pipes.map((geometry, i) => <mesh key={i} geometry={geometry} castShadow><meshStandardMaterial color="#a58b74" roughness={0.35} metalness={0.95} /></mesh>)}
      {[[0, -0.02, 0.075], [0.09, 0.05, 0.045], [-0.09, 0.05, 0.045], [0, -0.12, 0.05]].map(([x, y, r]) => (
        <mesh key={`${x}${y}`} position={[x, y, 0.295]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[r, r, 0.03, 40]} /><meshStandardMaterial {...METAL} /></mesh>
      ))}
    </group></group>
  )
}
