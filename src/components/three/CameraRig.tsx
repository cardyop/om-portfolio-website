import { useFrame, useThree } from '@react-three/fiber'
import { useMemo } from 'react'
import * as THREE from 'three'
import { race } from '../../lib/race'
import { stage } from '../../lib/stage'

/** Moves the camera to where the scroll timeline says, and keeps the car clear of the text. */
export default function CameraRig() {
  const camera = useThree(s => s.camera) as THREE.PerspectiveCamera, size = useThree(s => s.size), scene = useThree(s => s.scene)
  const { target, offset } = useMemo(() => ({ target: new THREE.Vector3(), offset: new THREE.Vector3() }), [])

  useFrame(() => {
    const aspect = size.width / size.height
    const late = race.cameraX - race.x // still on its way to our lane
    target.set(stage.tx + late, stage.ty, stage.tz)
    offset.set(stage.px + late, stage.py, stage.pz).sub(target)
    // Tall screens step back so the car still fits, except up close, where a wider lens does the job.
    const narrow = Math.max(1, 1.45 / aspect), close = offset.length() < 1.6
    offset.multiplyScalar(close ? 1 : 1 + (narrow - 1) * 0.62)
    camera.position.copy(target).add(offset)
    camera.position.y = Math.max(0.12, camera.position.y)
    camera.position.x = THREE.MathUtils.clamp(camera.position.x, -11.8 - race.x, 12.2 - race.x) // stays between the barriers
    const wanted = offset.length(), room = Math.max(1, wanted / camera.position.distanceTo(target)) // a barrier in the way: a wider lens instead
    camera.lookAt(target)
    camera.rotateZ(THREE.MathUtils.degToRad(stage.roll))
    if (scene.fog instanceof THREE.Fog) { scene.fog.near = offset.length() + 10; scene.fog.far = offset.length() + 135 }
    const fov = stage.fov * (close ? 1 + (narrow - 1) * 0.14 : 1)
    camera.fov = Math.min(78, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(fov / 2)) * room)))
    camera.setViewOffset(size.width, size.height, -stage.shiftX * size.width, stage.shiftY * size.height, size.width, size.height)
    camera.updateProjectionMatrix()
  })
  return null
}
