import { MeshReflectorMaterial } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { stage } from '../../lib/stage'

const LENGTH = 60

/** The garage floor, and the streaks that turn it into a track once the car launches. */
export default function Track({ mobile }: { mobile: boolean }) {
  const streaks = useRef<THREE.InstancedMesh>(null!), line = useRef<THREE.Mesh>(null!), count = mobile ? 70 : 170
  const { data, dummy } = useMemo(() => {
    let seed = 7
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    return {
      dummy: new THREE.Object3D(),
      data: Array.from({ length: count }, (_, i) => {
        const ground = i % 3 !== 0, side = random() > 0.5 ? 1 : -1
        return { x: ground ? side * (1.05 + random() * 5) : 4 + random() * 6, y: ground ? 0.012 : 0.4 + random() * 3.4, z: (random() - 0.5) * LENGTH, pace: 0.75 + random() * 0.5, size: 0.5 + random(), red: random() > 0.72 }
      }),
    }
  }, [count])
  const colors = useMemo(() => new Float32Array(data.flatMap(d => (d.red ? [1.5, 0.16, 0.06] : [0.9, 0.86, 0.82]))), [data])

  const checks = useMemo(() => {
    const texture = new THREE.DataTexture(new Uint8Array([232, 226, 218, 255, 14, 13, 13, 255, 14, 13, 13, 255, 232, 226, 218, 255]), 2, 2)
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.repeat.set(10, 1); texture.colorSpace = THREE.SRGBColorSpace; texture.needsUpdate = true
    return texture
  }, [])

  useFrame((_, delta) => {
    line.current.visible = stage.finish > 0.01
    line.current.position.z = 2.75 + (1 - stage.finish) * 34 // rolls in and stops just ahead of the nose
    const mesh = streaks.current, speed = stage.speed
    mesh.visible = speed > 0.01
    if (!mesh.visible) return
    data.forEach((d, i) => {
      d.z -= Math.min(delta, 0.05) * speed * 62 * d.pace
      if (d.z < -LENGTH / 2) d.z += LENGTH
      dummy.position.set(d.x, d.y, d.z)
      dummy.scale.set(0.028 * d.size, 0.012, 0.15 + speed * speed * 5.5 * d.size)
      dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true;
    (mesh.material as THREE.MeshBasicMaterial).opacity = Math.min(1, speed * 2)
  })

  return (
    <>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[70, 70]} />
        {mobile
          ? <meshStandardMaterial color="#171514" roughness={1} metalness={0} envMapIntensity={0.15} />
          : <MeshReflectorMaterial resolution={512} blur={[280, 90]} mixBlur={1} mixStrength={5} mirror={0.55} depthScale={0.9} minDepthThreshold={0.3} maxDepthThreshold={1.3} color="#121010" roughness={1} metalness={0} envMapIntensity={0.12} />}
      </mesh>
      <mesh ref={line} rotation-x={-Math.PI / 2} position-y={0.008} visible={false}>
        <planeGeometry args={[9, 0.9]} />
        <meshStandardMaterial map={checks} roughness={0.9} transparent opacity={0.85} />
      </mesh>
      <instancedMesh ref={streaks} args={[undefined, undefined, count]} frustumCulled={false}>
        <boxGeometry><instancedBufferAttribute attach="attributes-color" args={[colors, 3]} /></boxGeometry>
        <meshBasicMaterial vertexColors transparent depthWrite={false} toneMapped={false} />
      </instancedMesh>
    </>
  )
}
