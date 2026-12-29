import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { glare, stage } from '../../lib/stage'
import { road } from './Track'

const LAMPS = [0.72, -0.72], LENGTH = 17

/** One pair of beams, starting at the lamps. */
export function beamGeometry() {
  return mergeGeometries(LAMPS.map(x => {
    const geometry = new THREE.CylinderGeometry(0.08, 1.45, LENGTH, 48, 24, true)
    geometry.translate(0, -LENGTH / 2, 0); geometry.rotateX(-Math.PI / 2) // starts at the lamp, opens forwards
    geometry.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.035, Math.sign(x) * 0.03, 0)).setPosition(x, 0.63, 1.95))
    return geometry
  }))
}

export const beamMaterial = () => new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
        uniforms: { strength: { value: 0 }, distance: { value: 0 } },
        vertexShader: `varying vec3 vNormal2; varying vec3 vView; varying vec3 vAt; varying float vAlong;
          void main() { vAlong = clamp((position.z - 1.95) / ${LENGTH}.0, 0.0, 1.0); vec4 p = modelViewMatrix * vec4(position, 1.0); vAt = (modelMatrix * vec4(position, 1.0)).xyz;
            vNormal2 = normalMatrix * normal; vView = -p.xyz; gl_Position = projectionMatrix * p; }`,
        fragmentShader: `uniform float strength; uniform float distance; varying vec3 vNormal2; varying vec3 vView; varying vec3 vAt; varying float vAlong;
          void main() {
            float soft = pow(abs(dot(normalize(vNormal2), normalize(vView))), 2.2);
            float fade = pow(1.0 - vAlong, 1.9) * smoothstep(0.0, 0.015, vAlong) * smoothstep(0.0, 0.5, vAt.y);
            float z = vAt.z + distance, mist = 0.86 + 0.14 * sin(z * 0.9 + sin(vAt.y * 3.0 + vAt.x) * 1.6);
            gl_FragColor = vec4(vec3(0.80, 0.90, 1.0) * soft * fade * mist * strength, 1.0);
          }`,
      })

/** The beams of the headlights, hanging in the damp night air. The light they throw on the road is part of the ground. */
export default function Headlights() {
  const group = useRef<THREE.Group>(null!)
  const geometry = useMemo(beamGeometry, []), material = useMemo(beamMaterial, [])

  useFrame(() => {
    const on = THREE.MathUtils.smoothstep(stage.lights, 0.05, 0.3)
    group.current.visible = on > 0.01 && stage.engine < 0.98
    material.uniforms.strength.value = on * glare() * (1 - stage.engine) * (0.36 + 0.75 * THREE.MathUtils.smoothstep(-stage.pz, 5, 9)) // seen from behind, the beams would nearly vanish
    material.uniforms.distance.value = road.distance
  })
  return <group ref={group}><mesh geometry={geometry} material={material} /></group>
}
