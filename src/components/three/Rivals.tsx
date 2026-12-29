import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { RIVALS } from '../../data/story'
import { loadRival } from '../../lib/loadModel'
import { quality } from '../../lib/quality'
import { gtPlace, hyperPlace, race, setPlan } from '../../lib/race'
import { stage } from '../../lib/stage'
import { warm } from '../../lib/warm'
import { beamGeometry, beamMaterial } from './Headlights'

const WHEELS = ['wheelFL', 'wheelFR', 'wheelRL', 'wheelRR']
interface Entry { group: THREE.Group; paints: THREE.MeshStandardMaterial[]; road: THREE.ShaderMaterial; beam?: THREE.ShaderMaterial; /** 0 is gone, 1 is fully there */ fade: number; wheels: THREE.Object3D[]; pushed: number }

/** Lets a car come out of the haze and go back into it: soft patches thin out like smoke instead of the whole car switching off. */
function hazy(material: THREE.MeshStandardMaterial) {
  material.transparent = true; material.forceSinglePass = true; material.opacity = 0
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBody;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBody = (modelMatrix * vec4(position, 1.0)).xyz - modelMatrix[3].xyz;')
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vBody;
      float puff(vec3 p) { return 0.5 + 0.25 * sin(p.x * 2.3 + sin(p.z * 1.7) * 1.4) + 0.25 * sin(p.z * 2.9 + p.y * 3.7 + sin(p.x * 3.1)); }`)
      .replace('#include <alphatest_fragment>', '#ifdef USE_ALPHATEST\nif (diffuseColor.a < alphaTest * opacity) discard;\n#endif')
      .replace('#include <opaque_fragment>', `float thin = puff(vBody) * 0.45;
      diffuseColor.a = opacity > 0.995 ? 1.0 : smoothstep(thin, thin + 0.55, opacity);
      outgoingLight = mix(vec3(0.012, 0.015, 0.021), outgoingLight, smoothstep(0.0, 0.8, opacity)); // first turns to haze
      #include <opaque_fragment>`)
  }
}

/** What each car does to the road: a shadow underneath, its headlights ahead and a red glow behind. */
function roadLight() {
  const geometry = new THREE.PlaneGeometry(9, 32); geometry.rotateX(-Math.PI / 2); geometry.translate(0, 0.012, 9)
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { on: { value: 0 }, fade: { value: 0 } },
    vertexShader: 'varying vec3 vAt; varying float vFar; void main() { vAt = position; vec4 p = modelViewMatrix * vec4(position, 1.0); vFar = -p.z; gl_Position = projectionMatrix * p; }',
    fragmentShader: `uniform float on; uniform float fade; varying vec3 vAt; varying float vFar;
      float pool(float x) { float d = vAt.z - 2.1, w = 0.4 + max(d, 0.0) * 0.12, o = (vAt.x - x) / w; return exp(-o * o) * smoothstep(-0.1, 3.0, d) * exp(-max(d, 0.0) / 9.0) * (1.0 - smoothstep(17.0, 23.0, d)); }
      void main() {
        float clear = exp(-vFar / 70.0), under = smoothstep(1.4, 0.7, length(pow(abs(vec2(vAt.x / 1.05, vAt.z / 2.45)), vec2(1.6))));
        vec3 light = vec3(0.88, 0.95, 1.0) * (pool(0.72) + pool(-0.72)) * 0.13 + vec3(0.5, 0.03, 0.015) * exp(-pow(vAt.x / 1.0, 2.0) - pow((vAt.z + 3.0) / 1.0, 2.0)) * 0.12;
        gl_FragColor = vec4(light * on * clear, under * 0.85) * fade;
        #include <colorspace_fragment>
      }`,
  })
  return { geometry, material }
}

/** The lamps as seen from afar: a soft star at every corner, only visible from the side it shines to. */
function lampStars(count: number) {
  const geometry = new THREE.BufferGeometry(), n = count * 4
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage))
  geometry.setAttribute('facing', new THREE.BufferAttribute(Float32Array.from({ length: n }, (_, i) => (i % 4 < 2 ? 1 : -1)), 1))
  geometry.setAttribute('fade', new THREE.BufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage))
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { on: { value: 0 }, tall: { value: 800 } },
    vertexShader: `attribute float facing; attribute float fade; uniform float tall; varying float vShow; varying float vFacing;
      void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vec3 to = normalize(cameraPosition - position); vFacing = facing;
        vShow = smoothstep(0.1, 0.8, to.z * facing) * exp(p.z / 90.0) * fade; gl_Position = projectionMatrix * p;
        gl_PointSize = min(tall * 0.5, (facing > 0.0 ? 0.95 : 0.6) * projectionMatrix[1][1] * tall * 0.5 / max(-p.z, 0.1)); }`,
    fragmentShader: `uniform float on; varying float vShow; varying float vFacing;
      void main() { float d = length(gl_PointCoord - 0.5) * 2.0, soft = pow(max(0.0, 1.0 - d), 3.0), core = smoothstep(0.2, 0.0, d);
        vec3 c = vFacing > 0.0 ? vec3(0.85, 0.93, 1.0) * (soft * 0.75 + core * 1.6) : vec3(1.0, 0.07, 0.03) * (soft * 0.7 + core * 0.7);
        gl_FragColor = vec4(c * vShow * on, 1.0); }`,
  })
  return { geometry, material }
}

const load = { gt: RIVALS.filter(r => r.kind === 'gt'), hyper: RIVALS.filter(r => r.kind === 'hyper') }

/** The other cars. They load after the main car, one at a time, and only the few near us are ever drawn. */
export default function Rivals({ lite }: { lite: boolean }) {
  const { gl, scene, camera, invalidate } = useThree()
  const list = useMemo(() => {
    const gts = load.gt.slice(0, setPlan(lite)).map((car, n) => ({ ...car, n })), hypers = load.hyper.slice(0, lite ? 3 : 5).map((car, n) => ({ ...car, n }))
    return { all: [...gts, ...hypers], order: gts.flatMap((_, n) => [n, gts.length + n]).filter(k => k < gts.length + hypers.length), hypers: hypers.length }
  }, [lite])
  const root = useRef<THREE.Group>(null!), stars = useRef<THREE.Points>(null!), entries = useRef<(Entry | undefined)[]>([]), [paints] = useState<THREE.MeshStandardMaterial[]>(() => [])
  const kit = useMemo(() => ({ road: roadLight(), stars: lampStars(list.all.length), beam: { geometry: beamGeometry(), material: beamMaterial() } }), [list])

  useEffect(() => {
    let current = true
    const pause = (time: number) => new Promise(r => setTimeout(r, time))
    ;(async () => {
      await pause(lite ? 1200 : 200) // the page itself comes first
      for (const [turn, k] of list.order.entries()) {
        const model = await loadRival(list.all[k].id, lite)
        if (!current) return
        if (!model) continue
        const own: THREE.MeshStandardMaterial[] = [], road = kit.road.material.clone(), beam = lite ? undefined : kit.beam.material.clone()
        model.traverse(o => {
          if (!(o instanceof THREE.Mesh)) return
          const m = o.material as THREE.MeshStandardMaterial
          if (paints.includes(m)) return
          if (m.name === 'lampF') m.emissive.set('#dfeaff')
          else if (m.name === 'lampR') m.emissive.set('#ff1a0c')
          else { m.emissive.set('#ffffff'); m.emissiveMap = m.map; if (m.map) { m.map.anisotropy = lite ? 2 : 4; gl.initTexture(m.map) } }
          hazy(m); m.emissiveIntensity = 0; paints.push(m); own.push(m)
        })
        const group = new THREE.Group()
        group.add(model, new THREE.Mesh(kit.road.geometry, road)); if (beam) group.add(new THREE.Mesh(kit.beam.geometry, beam))
        group.visible = false
        entries.current[k] = { group, paints: own, road, beam, fade: 0, wheels: WHEELS.map(name => model.getObjectByName(name)).filter(o => !!o), pushed: 0 }
        root.current.add(group)
        if (turn < 2) warm(gl, scene, camera, lite) // the later ones are made of the same materials
        invalidate()
        await pause(lite ? 500 : 150) // lets the page breathe between two cars
      }
    })()
    const holder = root.current
    return () => { current = false; entries.current = []; paints.length = 0; holder.clear() }
  }, [list, lite, gl, scene, camera, invalidate, kit, paints])

  useFrame(({ size, viewport }, delta) => {
    const step = Math.min(delta, 0.05), on = THREE.MathUtils.smoothstep(stage.lights, 0.05, 0.3), at = kit.stars.geometry.attributes.position as THREE.BufferAttribute, glow = kit.stars.geometry.attributes.fade as THREE.BufferAttribute
    const eye = { x: camera.position.x + race.x, z: camera.position.z }, reach = quality.level ? 34 : undefined
    root.current.visible = stars.current.visible = stage.pack > 0.02 // alone on the grid until the race is on
    // Never more than five cars with ours, or four on phones: the furthest ones wait, until another has faded away.
    const places = list.all.map(car => (car.kind === 'gt' ? gtPlace(car.n, reach) : hyperPlace(car.n, list.hypers, reach)))
    const most = lite || quality.level ? 3 : 4, still = stage.speed < 0.01, far = reach ?? (lite ? 46 : 52)
    places.filter(p => p.shown).sort((a, b) => Math.abs(a.ahead) - Math.abs(b.ahead)).slice(most).forEach(p => { p.shown = false })
    let there = entries.current.filter(e => e && e.fade > 0).length
    list.all.forEach((car, i) => {
      const entry = entries.current[i]
      const gone = () => { for (let n = 0; n < 4; n++) { at.setXYZ(i * 4 + n, 0, -99, 0); glow.setX(i * 4 + n, 0) } }
      if (!entry) return gone()
      const { ahead, side, x, yaw, shown } = places[i], was = entry.fade > 0
      // Thins out with distance, sooner behind us than in front, and never changes faster than the eye can follow.
      const edge = ahead < 0 ? far * 0.9 : far, aim = shown ? 1 - THREE.MathUtils.smoothstep(Math.abs(ahead), edge * 0.5, edge) : 0
      if (was || (aim > 0 && there < most)) { if (!was) there++; entry.fade = still ? aim : entry.fade + THREE.MathUtils.clamp(aim - entry.fade, -step * 1.5, step * 1.5) }
      entry.group.visible = entry.fade > 0
      if (!entry.group.visible) return gone()
      for (const m of entry.paints) m.opacity = entry.fade
      entry.road.uniforms.on.value = on; entry.road.uniforms.fade.value = entry.fade
      if (entry.beam) entry.beam.uniforms.strength.value = quality.level ? 0 : on * 0.12 * entry.fade
      // Nobody drives through the camera: a car about to do that moves over, away from us.
      const near = eye.x * side - x * side, blocked = Math.abs(ahead - eye.z) < 9 && near > -2.2 && near < 1.9 && camera.position.y < 3
      const push = blocked ? Math.min(3.8, near + 2.3) : 0
      entry.pushed += (push - entry.pushed) * (stage.speed > 0.01 && was ? 1 - Math.exp(-step * (car.kind === 'gt' ? 3.5 : 6)) : 1)
      entry.group.position.set(x + entry.pushed * side - race.x, 0, ahead)
      entry.group.rotation.y = yaw
      for (const wheel of entry.wheels) wheel.rotation.x += step * stage.spin * Math.PI * 1.9
      const g = entry.group.position
      for (const [n, lamp] of [car.front, car.front, car.rear, car.rear].entries()) at.setXYZ(i * 4 + n, g.x + (n % 2 ? -lamp[0] : lamp[0]), lamp[1], g.z + lamp[2])
      for (let n = 0; n < 4; n++) glow.setX(i * 4 + n, entry.fade)
    })
    at.needsUpdate = glow.needsUpdate = true
    for (const m of paints) m.emissiveIntensity = m.name === 'lampF' ? on * 2.4 : m.name === 'lampR' ? on * 1.6 : on * 0.13 * (1 - stage.dim * 0.5)
    kit.stars.material.uniforms.on.value = on; kit.stars.material.uniforms.tall.value = size.height * viewport.dpr
  }, 0)

  return <><group ref={root} /><points ref={stars} geometry={kit.stars.geometry} material={kit.stars.material} frustumCulled={false} /></>
}
