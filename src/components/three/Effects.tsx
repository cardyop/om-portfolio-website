import { useFrame } from '@react-three/fiber'
import { Bloom, EffectComposer, SMAA, Vignette } from '@react-three/postprocessing'
import { Effect, EffectAttribute } from 'postprocessing'
import { useMemo } from 'react'
import * as THREE from 'three'
import { PACE, race } from '../../lib/race'
import { quality } from '../../lib/quality'
import { stage } from '../../lib/stage'

/**
 * Motion blur as a camera travelling with the cars would see it: the cars stay sharp and the world streaks past.
 * The depth of each point tells where it is on the circuit, and so which way it runs across the picture.
 */
class Rush extends Effect {
  constructor() {
    super('Rush', `
      uniform mat4 toWorld; uniform mat4 toScreen; uniform float travel; uniform float across;
      vec3 place(vec2 at, float depth) { vec4 p = toWorld * vec4(vec3(at, depth) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
      // Anything standing on the asphalt is a car, and moves with us.
      bool isCar(vec3 p) { float x = p.x + across; return p.y > 0.035 && p.y < 1.75 && x > -6.6 && x < 7.6; }
      void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
        outputColor = inputColor;
        if (abs(travel) < 0.01) return;
        vec3 p = place(uv, depth);
        if (depth > 0.99999 || isCar(p)) return;
        vec4 q = toScreen * vec4(p.xy, p.z + travel, 1.0);
        vec2 run = q.xy / q.w * 0.5 + 0.5 - uv; float size = length(run);
        if (size < 0.0008) return;
        run *= min(1.0, 0.075 / size);
        float shift = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
        vec3 sum = inputColor.rgb; float n = 1.0;
        for (int i = 0; i < 9; i++) {
          vec2 at = uv + run * ((float(i) + 0.5 + shift) / 9.0 - 0.5) * 2.0;
          if (at.x < 0.0 || at.x > 1.0 || at.y < 0.0 || at.y > 1.0 || isCar(place(at, readDepth(at)))) continue;
          sum += min(texture2D(inputBuffer, at).rgb, vec3(12.0)); n += 1.0;
        }
        outputColor = vec4(sum / n, inputColor.a);
      }`, {
      attributes: EffectAttribute.DEPTH | EffectAttribute.CONVOLUTION,
      uniforms: new Map<string, THREE.Uniform>([['toWorld', new THREE.Uniform(new THREE.Matrix4())], ['toScreen', new THREE.Uniform(new THREE.Matrix4())], ['travel', new THREE.Uniform(0)], ['across', new THREE.Uniform(0)]]),
    })
  }
}

/** Bloom only on things that really shine: the lamps, the light tubes, the sparks and the flames. */
export default function Effects() {
  const rush = useMemo(() => new Rush(), [])
  useFrame(({ camera }) => {
    camera.updateMatrixWorld()
    const get = (name: string) => rush.uniforms.get(name)!, screen = get('toScreen').value as THREE.Matrix4
    screen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    (get('toWorld').value as THREE.Matrix4).copy(screen).invert()
    // Away from the camera, so the point never ends up behind it
    get('travel').value = quality.level ? 0 : (stage.speed * PACE / 60) * 0.5 * (camera.matrixWorld.elements[10] > 0 ? -1 : 1)
    get('across').value = race.x
  })
  return (
    <EffectComposer multisampling={0}>
      <primitive object={rush} />
      <Bloom luminanceThreshold={1} luminanceSmoothing={0.2} intensity={0.8} mipmapBlur resolutionScale={0.5} />
      <SMAA />
      <Vignette offset={0.22} darkness={0.78} />
    </EffectComposer>
  )
}
