import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { stage } from '../../lib/stage'

/** Height of the bodywork below a line of air: [z, height] from in front of the nose to behind the wing. */
const CENTRE = [[4.2, 0.42], [2.8, 0.36], [2.2, 0.44], [1.5, 0.62], [0.9, 0.74], [0.3, 0.84], [-0.2, 1.04], [-0.9, 1.08], [-1.6, 1.06], [-2.2, 1.16], [-3.2, 1.45], [-4.6, 1.7]]
const SHOULDER = [[4.2, 0.3], [2.8, 0.28], [2.3, 0.36], [1.5, 0.5], [0.9, 0.52], [0.3, 0.66], [-0.3, 0.72], [-0.9, 0.6], [-1.6, 0.66], [-2.2, 0.98], [-3.2, 1.3], [-4.6, 1.55]]
const OUTSIDE = [[4.2, 0.34], [2.8, 0.32], [2.3, 0.4], [1.6, 0.74], [1.1, 0.62], [0.3, 0.48], [-0.6, 0.46], [-1.1, 0.62], [-1.65, 0.76], [-2.3, 0.7], [-3.2, 0.8], [-4.6, 0.95]]

export default function Airflow({ mobile }: { mobile: boolean }) {
  const group = useRef<THREE.Group>(null!)
  const material = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { time: { value: 0 }, strength: { value: 0 } },
    vertexShader: 'attribute float seed; varying vec2 vUv; varying float vSeed; void main() { vUv = uv; vSeed = seed; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float time; uniform float strength; varying vec2 vUv; varying float vSeed;
      void main() {
        float pulse = fract(vUv.x * 1.3 - time * (0.42 + vSeed * 0.16) + vSeed * 7.0);
        float ends = smoothstep(0.06, 0.24, vUv.x) * (1.0 - smoothstep(0.7, 1.0, vUv.x));
        gl_FragColor = vec4(vec3(1.0, 0.95, 0.9), (0.1 + 0.75 * pow(pulse, 5.0)) * ends * strength);
      }`,
  }), [])
  const lines = useMemo(() => {
    const count = mobile ? 13 : 25
    return Array.from({ length: count }, (_, i) => {
      const x = ((i / (count - 1)) * 2 - 1) * 0.86, side = Math.abs(x), lift = 0.02 + ((i * 7) % 5) * 0.018
      const profile = side < 0.2 ? CENTRE : side < 0.52 ? SHOULDER : OUTSIDE
      const curve = new THREE.CatmullRomCurve3(profile.map(([z, y]) => new THREE.Vector3(x * (z > 2.4 ? 0.94 : 1 + Math.max(0, -z - 1.5) * 0.04), y + lift, z)))
      const geometry = new THREE.TubeGeometry(curve, 110, 0.0032, 5)
      geometry.setAttribute('seed', new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count).fill((i * 0.618) % 1), 1))
      return geometry
    })
  }, [mobile])

  useFrame((_, delta) => {
    group.current.visible = stage.airflow > 0.01
    material.uniforms.strength.value = stage.airflow
    material.uniforms.time.value += Math.min(delta, 0.05)
  })
  return <group ref={group}>{lines.map((geometry, i) => <mesh key={i} geometry={geometry} material={material} />)}</group>
}
