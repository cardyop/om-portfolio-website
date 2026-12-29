import { Bloom, EffectComposer, SMAA, Vignette } from '@react-three/postprocessing'

/** Bloom only on things that really shine: the lamps, the light tubes and the streaks. */
export default function Effects() {
  return (
    <EffectComposer multisampling={0}>
      <Bloom luminanceThreshold={1} luminanceSmoothing={0.2} intensity={0.7} mipmapBlur resolutionScale={0.5} />
      <SMAA />
      <Vignette offset={0.25} darkness={0.7} />
    </EffectComposer>
  )
}
