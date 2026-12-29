import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { stage } from '../../lib/stage'

// A long straight in a park at night, in the spirit of Monza. The car never leaves z = 0: the circuit rolls
// past underneath it, and repeats every LOOP metres. The edges of the track are at x = -6 and x = 7.
const LOOP = 240, FROM = -170, TO = 420, MAST = 40
const WALL = { left: 13, right: -12.6 }

/** How far the car has driven. The floodlights on the car follow the same number. */
export const road = { distance: 0 }
/** 1 under a floodlight mast, 0 between two of them */
export const underMast = () => 0.5 + 0.5 * Math.cos((road.distance / MAST) * Math.PI * 2)

function random(seed: number) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647 }

function canvas(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void) {
  const element = document.createElement('canvas')
  element.width = width; element.height = height; draw(element.getContext('2d')!)
  const texture = new THREE.CanvasTexture(element)
  texture.colorSpace = THREE.SRGBColorSpace; texture.wrapS = THREE.RepeatWrapping; texture.anisotropy = 8
  return texture
}

/** Tall park trees, drawn as a dark wall of leaves */
const trees = (seed: number, tone: string[]) => canvas(1024, 256, c => {
  const r = random(seed)
  for (let i = 0; i < 26; i++) {
    const x = r() * 1024, top = 20 + r() * 90, wide = 34 + r() * 34
    for (let n = 0; n < 330; n++) {
      const up = r(), a = r() * Math.PI * 2, reach = wide * Math.sqrt(Math.sin(Math.PI * (0.12 + up * 0.8))) * Math.sqrt(r())
      c.fillStyle = tone[Math.floor(r() * tone.length)]
      for (const wrap of [-1024, 0, 1024]) { c.beginPath(); c.arc(x + wrap + Math.cos(a) * reach, top + up * (240 - top), 2 + r() * 5, 0, 7); c.fill() }
    }
  }
  c.fillStyle = tone[0]; c.fillRect(0, 200, 1024, 56)
})

const crowd = () => canvas(1024, 256, c => {
  const r = random(11), shirts = ['#8d2a22', '#a8382c', '#6f6a66', '#8b8580', '#3a4660', '#5a5148', '#94803a', '#2c2c31']
  c.fillStyle = '#0d0e12'; c.fillRect(0, 0, 1024, 256)
  for (let row = 0; row < 12; row++) for (let x = 0; x < 1024; x += 9) {
    if (r() < 0.2) continue
    const y = row * 21.3 + 6 + r() * 3
    c.fillStyle = shirts[Math.floor(r() * shirts.length)]; c.fillRect(x + r() * 3, y + 5, 7, 9)
    c.fillStyle = '#8a6a55'; c.fillRect(x + 2 + r() * 2, y, 4, 5)
  }
})

const fence = () => {
  const texture = canvas(64, 64, c => {
    c.strokeStyle = 'rgba(170,178,190,0.75)'; c.lineWidth = 3
    for (const d of [-64, 0, 64]) { c.beginPath(); c.moveTo(d, 0); c.lineTo(d + 64, 64); c.moveTo(d + 64, 0); c.lineTo(d, 64); c.stroke() }
  })
  texture.wrapT = THREE.RepeatWrapping
  return texture
}

const sign = () => canvas(1024, 128, c => {
  c.fillStyle = '#0c0e14'; c.fillRect(0, 0, 1024, 128)
  ;['#1d7a44', '#d8d4cc', '#b5241b'].forEach((colour, i) => { c.fillStyle = colour; c.fillRect(0, 104 + i * 8, 1024, 8) })
  c.fillStyle = '#f3eee7'; c.font = '800 78px "Archivo Variable", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('M O N Z A', 512, 54)
})

/** Everything solid along the track, joined into one object with its shading already painted in. */
function build() {
  const solid: THREE.BufferGeometry[] = [], lit: THREE.BufferGeometry[] = [], colour = new THREE.Color()
  const box = (size: number[], at: number[], paint: string, glow = 0, tilt = 0) => {
    const g = new THREE.BoxGeometry(size[0], size[1], size[2])
    if (tilt) g.rotateZ(tilt)
    g.translate(at[0], at[1], at[2]); g.deleteAttribute('uv')
    const normal = g.attributes.normal, colours = new Float32Array(normal.count * 3)
    colour.set(paint)
    for (let i = 0; i < normal.count; i++) {
      // Light falls from above, and faces towards the track catch the most of it.
      const shade = glow || 0.32 + 0.6 * Math.max(0, normal.getY(i)) + 0.45 * Math.max(0, -normal.getX(i) * Math.sign(at[0])) + 0.12 * Math.abs(normal.getZ(i))
      colours.set([colour.r * shade, colour.g * shade, colour.b * shade], i * 3)
    }
    g.setAttribute('color', new THREE.BufferAttribute(colours, 3));
    (glow ? lit : solid).push(g)
  }
  const every = (step: number, start: number, put: (z: number) => void) => { for (let z = Math.ceil((FROM - start) / step) * step + start; z < TO; z += step) put(z) }
  const middle = (FROM + TO) / 2, length = TO - FROM

  // Steel barriers with a fence on top, on both sides
  for (const x of [WALL.left, WALL.right]) {
    for (const y of [0.32, 0.66, 1.0]) box([0.08, 0.26, length], [x, y, middle], '#7d838c')
    every(4, 0, z => { box([0.1, 3.6, 0.1], [x + Math.sign(x) * 0.12, 1.8, z], '#5b616a') })
    // Coloured panels break up the steel, so you can feel the speed
    every(LOOP / 10, 6, z => { const n = Math.round((((z % LOOP) + LOOP) % LOOP - 6) / 24); box([0.04, 0.72, 9], [x - Math.sign(x) * 0.07, 0.68, z], ['#1b6b3c', '#c9c5bd', '#a3231a', '#1d2f63', '#c9c5bd'][n % 5]) })
  }
  // Floodlight masts
  every(MAST, 0, z => {
    for (const x of [WALL.left + 1.6, WALL.right - 1.6]) {
      const inward = -Math.sign(x)
      box([0.2, 11, 0.2], [x, 5.5, z], '#4a4f58')
      box([1.7, 0.14, 0.2], [x + inward * 0.8, 11, z], '#4a4f58')
      for (const n of [0, 1, 2]) box([0.42, 0.1, 0.7], [x + inward * (0.35 + n * 0.55), 10.86, z], '#fff1dc', 2.4)
    }
  })
  // The main grandstand: steps, a roof, pillars and a strip of light
  const stands: number[] = []
  every(LOOP, 20, z => {
    stands.push(z)
    box([0.4, 2.4, 100], [16.2, 1.2, z], '#6d6a68')
    box([13, 0.3, 102], [21.5, 10.6, z], '#565b66', 0, 0.09)
    box([0.4, 9.6, 100], [27.4, 4.8, z], '#33363e')
    for (let n = -5; n <= 5; n++) box([0.24, 9.6, 0.24], [17.2, 5.2, z + n * 9.8], '#596070')
    for (let n = -5; n < 5; n++) box([0.2, 0.08, 7], [18.4, 10, z + 4.9 + n * 9.8], '#ffe2b8', 1.5)
  })
  // A low pit building opposite, with lit windows
  every(LOOP, 40, z => {
    box([7, 5.4, 76], [-20, 2.7, z], '#3c404a'); box([9, 0.3, 78], [-19, 5.6, z], '#7a7f89')
    for (let n = -6; n <= 6; n++) { box([0.08, 2.5, 4.2], [-16.46, 1.4, z + n * 5.7], '#ffd9a6', n % 3 === 0 ? 0.55 : 0.16); box([0.08, 1, 4.6], [-16.46, 4.2, z + n * 5.7], '#a9c6ff', n % 2 ? 0.3 : 0.12) }
  })
  // The bridge over the track
  const bridges: number[] = []
  every(LOOP, 150, z => {
    bridges.push(z)
    for (const x of [WALL.left + 0.7, WALL.right - 0.7]) box([0.5, 8, 0.8], [x, 4, z], '#565b66')
    box([28, 1.9, 0.9], [0.2, 7.4, z], '#1a1d25')
    box([26, 0.05, 0.1], [0.2, 6.4, z - 0.3], '#ffe9cf', 1.8)
  })
  return { solid: mergeGeometries(solid), lit: mergeGeometries(lit), stands, bridges, middle, length }
}

/** Asphalt, kerbs and grass, painted by the graphics chip, with the light of the headlights and masts on top. */
function groundMaterial() {
  const uniforms = { distance: { value: 0 }, beam: { value: 0 }, flood: { value: 0 }, smear: { value: 0 } }
  const material = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.92, metalness: 0, envMapIntensity: 0.12 })
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGround;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = (modelMatrix * vec4(position, 1.0)).xyz;')
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vGround; uniform float distance; uniform float beam; uniform float flood; uniform float smear;
      float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      float band(float x, float a, float b, float e) { return smoothstep(a - e, a + e, x) * (1.0 - smoothstep(b - e, b + e, x)); }
      // Light from one headlight on the road: starts at the nose, widens and fades
      float pool(float x) { float d = vGround.z - 2.1, w = 0.38 + max(d, 0.0) * 0.115, o = (vGround.x - x * (1.0 + max(d, 0.0) * 0.035)) / w;
        return exp(-o * o) * smoothstep(-0.1, 3.0, d) * exp(-max(d, 0.0) / 22.0); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float gx = vGround.x, gz = mod(vGround.z + distance, ${LOOP * 4}.0), e = max(fwidth(gx), 0.012), ez = fwidth(vGround.z);
      float close = 1.0 - smoothstep(0.02, 0.16, max(ez, fwidth(gx)));
      float grain = mix(0.5, noise(vec2(gx * 46.0, gz * 46.0)), close * (1.0 - smear));
      float patches = noise(vec2(gx * 0.7, gz * 0.09)), streaks = noise(vec2(gx * 7.0, gz * 0.05));
      vec3 asphalt = vec3(0.052, 0.054, 0.06) * (0.62 + 0.5 * grain + 0.35 * patches + 0.2 * streaks);
      // Rubber laid down by the cars, along the line they all take
      asphalt *= 1.0 - 0.34 * (exp(-pow((gx - 0.84) / 0.3, 2.0)) + exp(-pow((gx + 0.84) / 0.3, 2.0)));
      float seam = band(abs(gx - 3.4), 0.0, 0.018, e); asphalt *= 1.0 - 0.4 * seam;
      vec3 grass = vec3(0.014, 0.03, 0.012) * (0.5 + 0.7 * noise(vec2(gx * 9.0, gz * mix(9.0, 0.5, smear))) + 0.5 * noise(vec2(gx * 0.8, gz * 0.2)));
      vec3 ground = mix(grass, asphalt, band(gx, -6.0, 7.0, e));
      float stripe = smoothstep(-0.5, 0.5, (abs(fract(gz / 3.0) - 0.5) - 0.25) * 3.0 / max(ez, 0.02));
      stripe = mix(stripe, 0.5, clamp(smear * 0.45 + smoothstep(0.8, 2.6, ez), 0.0, 1.0));
      vec3 kerb = mix(vec3(0.36, 0.022, 0.014), vec3(0.46, 0.45, 0.43), stripe) * (0.75 + 0.3 * grain);
      ground = mix(ground, kerb, band(gx, 7.0, 8.0, e) + band(gx, -7.0, -6.0, e));
      ground = mix(ground, vec3(0.42) * (0.75 + 0.3 * grain), band(gx, 6.72, 6.9, e) + band(gx, -5.9, -5.72, e));
      diffuseColor.rgb = ground;`)
      .replace('#include <opaque_fragment>', `
      float mast = 0.5 + 0.5 * cos(gz / ${MAST}.0 * 6.28318);
      float side = 0.55 + 0.45 * smoothstep(0.0, 9.0, abs(gx - 0.5));
      vec3 night = vec3(0.30, 0.38, 0.56) * 0.36 + vec3(1.0, 0.92, 0.8) * flood * (0.16 + 0.8 * mast * mast) * side;
      float lamps = pool(0.72) + pool(-0.72);
      vec2 body = vec2(gx / 1.05, (vGround.z + 0.05) / 2.45); float under = smoothstep(1.35, 0.75, length(pow(abs(body), vec2(1.6))));
      outgoingLight = outgoingLight * 0.45 + diffuseColor.rgb * night * (1.0 - under * 0.85);
      outgoingLight += (diffuseColor.rgb * 8.0 + 0.012) * vec3(0.88, 0.95, 1.0) * lamps * beam;
      // The car's own soft light on the road: cool at the sides, red behind the tail lamps
      float around = exp(-pow(max(length(vec2(gx / 1.5, vGround.z / 2.9)) - 0.72, 0.0) * 3.4, 2.0)) * (1.0 - under);
      outgoingLight += vec3(0.05, 0.10, 0.30) * around * beam * 0.3;
      outgoingLight += vec3(0.5, 0.03, 0.015) * exp(-pow(gx / 1.1, 2.0) - pow((vGround.z + 3.0) / 1.0, 2.0)) * beam * 0.22;
      #include <opaque_fragment>`)
  }
  return { material, uniforms }
}

export default function Track({ mobile }: { mobile: boolean }) {
  const world = useRef<THREE.Group>(null!), line = useRef<THREE.Group>(null!)
  const ground = useMemo(groundMaterial, []), scenery = useMemo(build, [])
  const paint = useMemo(() => {
    const repeat = (texture: THREE.Texture, x: number, y = 1) => { texture.repeat.set(x, y); return texture }
    const { length } = scenery
    return {
      solid: new THREE.MeshBasicMaterial({ vertexColors: true }), lit: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
      near: new THREE.MeshBasicMaterial({ map: repeat(trees(5, ['#0a130d', '#0f1c12', '#16271a', '#1d3120']), length / 60), alphaTest: 0.5, side: THREE.DoubleSide }),
      far: new THREE.MeshBasicMaterial({ map: repeat(trees(23, ['#080d0d', '#0b1312', '#0f1a18']), length / 80), alphaTest: 0.5, side: THREE.DoubleSide }),
      crowd: new THREE.MeshBasicMaterial({ map: repeat(crowd(), 3) }), sign: new THREE.MeshBasicMaterial({ map: sign() }),
      fence: new THREE.MeshBasicMaterial({ map: repeat(fence(), length / 0.28, 9), transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide }),
    }
  }, [scenery])
  const sky = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vDir; void main() { float h = max(normalize(vDir).y, 0.0);
      vec3 c = mix(vec3(0.0105, 0.0125, 0.019), vec3(0.0025, 0.003, 0.006), smoothstep(0.0, 0.45, h)); gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  }), [])
  const checks = useMemo(() => {
    const texture = new THREE.DataTexture(new Uint8Array([232, 226, 218, 255, 14, 13, 13, 255, 14, 13, 13, 255, 232, 226, 218, 255]), 2, 2)
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.repeat.set(14, 1); texture.colorSpace = THREE.SRGBColorSpace; texture.needsUpdate = true
    return texture
  }, [])

  useFrame((_, delta) => {
    road.distance = (road.distance + Math.min(delta, 0.05) * stage.speed * 62) % (LOOP * 4)
    world.current.position.z = -(road.distance % LOOP)
    const on = stage.lights * (1 - stage.dim * 0.45), u = ground.uniforms
    u.distance.value = road.distance; u.flood.value = on; u.smear.value = Math.min(1, stage.speed * 1.1)
    u.beam.value = THREE.MathUtils.smoothstep(stage.lights, 0.05, 0.3)
    // The circuit wakes up with the lights
    const dawn = 0.14 + on * 0.38
    for (const m of [paint.solid, paint.near, paint.far, paint.crowd, paint.sign]) m.color.setScalar(dawn)
    paint.lit.color.setScalar(0.04 + on * 0.96)
    line.current.visible = stage.finish > 0.01
    line.current.position.z = 2.75 + (1 - stage.finish) * 34 // rolls in and stops just ahead of the nose
  })

  const { middle, length, stands, bridges } = scenery
  return (
    <>
      <mesh material={sky} renderOrder={-1} frustumCulled={false}><sphereGeometry args={[230, 24, 16]} /></mesh>
      <mesh rotation-x={-Math.PI / 2} receiveShadow material={ground.material}><planeGeometry args={[120, 420]} /></mesh>
      <group ref={line} visible={false}>
        <mesh rotation-x={-Math.PI / 2} position={[0.5, 0.008, 0]}><planeGeometry args={[12.4, 0.9]} /><meshStandardMaterial map={checks} roughness={0.9} transparent opacity={0.7} polygonOffset polygonOffsetFactor={-2} /></mesh>
      </group>
      <group ref={world}>
        <mesh geometry={scenery.solid} material={paint.solid} />
        <mesh geometry={scenery.lit} material={paint.lit} />
        {[1, -1].map(side => (
          <group key={side}>
            <mesh material={paint.near} position={[side * 31, 7, middle]} rotation-y={-side * Math.PI / 2}><planeGeometry args={[length, 15]} /></mesh>
            <mesh material={paint.far} position={[side * 42, 10, middle]} rotation-y={-side * Math.PI / 2}><planeGeometry args={[length, 22]} /></mesh>
            {!mobile && <mesh material={paint.fence} position={[(side > 0 ? WALL.left : WALL.right) + side * 0.1, 2.4, middle]} rotation-y={-side * Math.PI / 2}><planeGeometry args={[length, 2.5]} /></mesh>}
          </group>
        ))}
        {stands.map(z => <group key={z} position={[21.8, 5.6, z]} rotation-y={-Math.PI / 2}><mesh material={paint.crowd} rotation-x={-0.95}><planeGeometry args={[100, 12]} /></mesh></group>)}
        {bridges.map(z => [1, -1].map(face => <mesh key={`${z}${face}`} material={paint.sign} position={[0.5, 7.45, z + face * 0.47]} rotation-y={face > 0 ? 0 : Math.PI}><planeGeometry args={[13, 1.62]} /></mesh>))}
      </group>
    </>
  )
}
