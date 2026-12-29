import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { PACE, race } from '../../lib/race'
import { scene, stage } from '../../lib/stage'

const LAMPS = [-2, -1, 0, 1, 2]

/** The empty grid and the five red lights. It stays behind once the car launches, and is back when you scroll up again. */
export default function StartLine() {
  const group = useRef<THREE.Group>(null!), glow = useRef<THREE.PointLight>(null!), gone = useRef(0)
  const lamps = useMemo(() => LAMPS.map(() => new THREE.MeshBasicMaterial({ color: '#000', toneMapped: false })), [])
  const { frame, lamp, paint } = useMemo(() => {
    const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z)
    const disc = (y: number) => new THREE.CircleGeometry(0.2, 28).rotateY(Math.PI).translate(0, y, -0.2)
    // Grid boxes, one to the left, one to the right, as on a real grid
    const flat = (w: number, d: number, x: number, z: number) => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, 0.011, z)
    const slots = [-3, -2, -1, 0, 1].flatMap(n => { const x = n % 2 ? 4 : 0, z = n * 8 + 2.75; return [flat(2.5, 0.14, x, z), flat(0.14, 1.5, x - 1.18, z - 0.7), flat(0.14, 1.5, x + 1.18, z - 0.7)] })
    return {
      frame: mergeGeometries([box(0.35, 7, 0.35, -11.4, 3.5, 0), box(0.35, 7, 0.35, 12.2, 3.5, 0), box(24, 0.5, 0.5, 0.4, 6.6, 0), ...LAMPS.map(n => box(0.62, 1.35, 0.34, n * 0.95, 5.55, 0))]),
      lamp: mergeGeometries([disc(5.85), disc(5.28)]), paint: mergeGeometries([...slots, flat(12.6, 0.3, 0.5, 3.6)]),
    }
  }, [])

  useFrame((_, delta) => {
    if (stage.speed > 0.004) gone.current += Math.min(delta, 0.05) * stage.speed * PACE
    else if (gone.current > 0) { gone.current = gone.current > 120 ? 0 : Math.max(0, gone.current * 0.86 - 0.05); scene.redraw() }
    group.current.visible = gone.current < 110
    group.current.position.set(-race.x, 0, -gone.current)
    // One after the other they come on, then all go out at once.
    const lit = stage.start > 5.5 ? 0 : stage.start
    lamps.forEach((m, i) => { const on = lit >= i + 0.9 ? 1 : 0; m.color.setRGB(0.03 + on * 5, 0.004 + on * 0.1, 0.004 + on * 0.05) })
    glow.current.intensity = group.current.visible ? Math.floor(lit + 0.1) * 26 : 0
    glow.current.position.set(-race.x, 4.6, 11.4 - gone.current)
  })

  return (
    <>
    <group ref={group}>
      <mesh geometry={paint}><meshBasicMaterial color="#6d6f73" polygonOffset polygonOffsetFactor={-3} polygonOffsetUnits={-3} /></mesh>
      <group position={[0, 0, 13]}>
        <mesh geometry={frame}><meshStandardMaterial color="#0e0f12" roughness={0.6} metalness={0.3} /></mesh>
        {LAMPS.map((n, i) => <mesh key={n} geometry={lamp} material={lamps[LAMPS.length - 1 - i]} position={[n * 0.95, 0, 0]} />)}
      </group>
    </group>
    {/* Outside the group, because a light that disappears makes the graphics chip prepare every surface again */}
    <pointLight ref={glow} color="#ff1a10" distance={34} decay={1.6} intensity={0} />
    </>
  )
}
