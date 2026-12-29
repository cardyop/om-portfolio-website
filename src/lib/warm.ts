import * as THREE from 'three'

/** Draws everything once into a single pixel, hidden things included, so nothing stutters the first time it appears. */
export function warm(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, direct: boolean) {
  const hidden: THREE.Object3D[] = [], culled: THREE.Object3D[] = []
  scene.traverse(o => { if (!o.visible) { hidden.push(o); o.visible = true } if (o.frustumCulled) { culled.push(o); o.frustumCulled = false } })
  if (direct) gl.compile(scene, camera)
  // The same kind of picture the effects draw into, because the graphics chip prepares for each kind separately
  const pixel = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }), before = gl.getRenderTarget()
  gl.setRenderTarget(pixel); gl.render(scene, camera); gl.setRenderTarget(before); pixel.dispose()
  hidden.forEach(o => { o.visible = false }); culled.forEach(o => { o.frustumCulled = true })
}
