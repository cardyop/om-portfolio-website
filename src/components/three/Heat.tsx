import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { PACE, race } from '../../lib/race'
import { stage } from '../../lib/stage'

const SPARKS = 110, PUFFS = 90

/** Everything the car throws out behind it: smoke from spinning tyres at the start, sparks from the floor and flames from the exhaust. */
export default function Heat({ mobile }: { mobile: boolean }) {
  const sparks = useRef<THREE.InstancedMesh>(null!), flames = useRef<THREE.Group>(null!), points = useRef<THREE.Points>(null!)
  const kit = useMemo(() => {
    const puffs = new THREE.BufferGeometry()
    puffs.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PUFFS * 3), 3).setUsage(THREE.DynamicDrawUsage))
    puffs.setAttribute('age', new THREE.BufferAttribute(new Float32Array(PUFFS).fill(1), 1).setUsage(THREE.DynamicDrawUsage))
    puffs.setAttribute('seed', new THREE.BufferAttribute(Float32Array.from({ length: PUFFS }, (_, i) => (i * 0.618) % 1), 1))
    return {
      dummy: new THREE.Object3D(), puffs, next: 0, nextPuff: 0, owed: 0, owedPuffs: 0, burst: 0, wait: 1.2,
      spark: Array.from({ length: SPARKS }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, full: 1 })),
      puff: Array.from({ length: PUFFS }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, age: 1 })),
      smoke: new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, uniforms: { tall: { value: 800 } },
        vertexShader: `attribute float age; attribute float seed; uniform float tall; varying float vAge; varying float vSeed;
          void main() { vAge = age; vSeed = seed; vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p;
            gl_PointSize = age >= 1.0 ? 0.0 : min(tall * 0.9, (0.7 + age * 4.2) * projectionMatrix[1][1] * tall * 0.5 / max(-p.z, 0.4)); }`,
        fragmentShader: `varying float vAge; varying float vSeed;
          float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
          float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
          void main() { vec2 c = gl_PointCoord - 0.5; float d = length(c) * 2.0, n = noise(c * 5.0 + vSeed * 40.0) * 0.6 + noise(c * 11.0 - vSeed * 17.0) * 0.4;
            float a = smoothstep(1.0, 0.15, d + (n - 0.5) * 0.75) * (1.0 - vAge) * smoothstep(0.0, 0.08, vAge) * 0.25;
            gl_FragColor = vec4(mix(vec3(0.10, 0.10, 0.115), vec3(0.22, 0.225, 0.24), n), a);
            #include <colorspace_fragment>
          }`,
      }),
      fire: new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { power: { value: 0 }, time: { value: 0 } },
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform float power; uniform float time; varying vec2 vUv;
          void main() { float along = 1.0 - vUv.x, side = abs(vUv.y - 0.5) * 2.0, wave = sin(along * 21.0 - time * 60.0) * 0.12 + sin(along * 9.0 + time * 43.0) * 0.1;
            float shape = smoothstep(1.0, 0.0, side / max(0.05, (1.0 - along) * (0.55 + along) + wave * along)) * smoothstep(1.0, 0.55, along / max(power, 0.05));
            vec3 c = mix(vec3(1.0, 0.75, 0.45) * 5.0, vec3(1.0, 0.22, 0.03) * 2.6, smoothstep(0.05, 0.6, along)) + vec3(0.1, 0.25, 1.0) * 2.0 * smoothstep(0.14, 0.0, along);
            gl_FragColor = vec4(c * shape * smoothstep(0.0, 0.2, power), 1.0); }`,
      }),
    }
  }, [])

  useFrame(({ size, viewport, clock }, delta) => {
    const step = Math.min(delta, 0.05), wind = stage.speed * PACE, { dummy } = kit

    // Sparks: a shower each time the car pulls out, and a scrape over a bump now and then
    kit.wait -= step * stage.speed
    if (kit.wait < 0) { kit.wait = 1.6 + Math.random() * 2.6; kit.burst = 0.16 + Math.random() * 0.22 }
    kit.burst -= step
    kit.owed += stage.speed > 0.4 ? step * ((kit.burst > 0 ? 190 : 0) + race.attack * 130) * (mobile ? 0.5 : 1) : 0
    for (; kit.owed >= 1; kit.owed--) {
      const s = kit.spark[kit.next = (kit.next + 1) % SPARKS], side = Math.random() > 0.5 ? 1 : -1
      Object.assign(s, { x: side * (0.35 + Math.random() * 0.45), y: 0.04, z: -2 - Math.random() * 0.5, vx: side * Math.random() * 1.6 + (Math.random() - 0.5), vy: 0.6 + Math.random() * 3, vz: -wind * (0.16 + Math.random() * 0.3), full: 0.3 + Math.random() * 0.5 })
      s.life = s.full
    }
    let alive = false
    kit.spark.forEach((s, i) => {
      if (s.life > 0) {
        alive = true
        s.life -= step; s.vy -= 9.8 * step; s.x += s.vx * step; s.y += s.vy * step; s.z += s.vz * step
        if (s.y < 0.02) { s.y = 0.02; s.vy *= -0.45 }
        const thick = 0.011 * Math.max(0.15, s.life / s.full)
        dummy.position.set(s.x, s.y, s.z); dummy.rotation.set(Math.atan2(s.vy, -s.vz), 0, 0); dummy.scale.set(thick, thick, Math.min(0.75, -s.vz * 0.016))
      } else dummy.scale.setScalar(0)
      dummy.updateMatrix(); sparks.current.setMatrixAt(i, dummy.matrix)
    })
    sparks.current.visible = alive; sparks.current.instanceMatrix.needsUpdate = true

    // Flames: short bangs out of the exhaust when lifting and going back on the power
    const beat = Math.sin(clock.elapsedTime * 31) * Math.sin(clock.elapsedTime * 12.7), power = Math.max(race.attack, stage.smoke * 0.8) * (beat > 0.05 ? 0.55 + beat * 0.6 : 0)
    flames.current.visible = power > 0.05 && stage.cover < 0.2
    kit.fire.uniforms.power.value = power; kit.fire.uniforms.time.value = clock.elapsedTime

    // Smoke from the rear tyres
    kit.owedPuffs += step * stage.smoke * 62
    for (; kit.owedPuffs >= 1; kit.owedPuffs--) {
      const p = kit.puff[kit.nextPuff = (kit.nextPuff + 1) % PUFFS], side = Math.random() > 0.5 ? 1 : -1
      Object.assign(p, { x: side * 0.85, y: 0.18, z: -1.75, vx: side * (0.3 + Math.random() * 1.5), vy: 0.4 + Math.random() * 0.8, age: 0 })
    }
    const at = kit.puffs.attributes.position as THREE.BufferAttribute, age = kit.puffs.attributes.age as THREE.BufferAttribute
    let smoking = false
    kit.puff.forEach((p, i) => {
      if (p.age < 1) { smoking = true; p.age += step / 1.7; p.x += p.vx * step; p.y += p.vy * step; p.z -= (wind * 0.8 + 1.6) * step }
      at.setXYZ(i, p.x, p.y, p.z); age.setX(i, Math.min(1, p.age))
    })
    points.current.visible = smoking; at.needsUpdate = age.needsUpdate = true
    kit.smoke.uniforms.tall.value = size.height * viewport.dpr
  })

  return (
    <>
      <instancedMesh ref={sparks} args={[undefined, undefined, SPARKS]} frustumCulled={false} visible={false}>
        <boxGeometry /><meshBasicMaterial color={[7, 2.6, 0.7]} toneMapped={false} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </instancedMesh>
      <group ref={flames} visible={false}>
        {[0.24, -0.24].map(x => [0, Math.PI / 2].map(turn => <mesh key={`${x}${turn}`} material={kit.fire} position={[x, 0.5, -2.68]} rotation={[turn, Math.PI / 2, 0, 'YXZ']}><planeGeometry args={[0.8, 0.26]} /></mesh>))}
      </group>
      <points ref={points} geometry={kit.puffs} material={kit.smoke} frustumCulled={false} visible={false} />
    </>
  )
}
