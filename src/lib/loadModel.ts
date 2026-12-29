import type { Object3D } from 'three'

const FOLDER = `${import.meta.env.BASE_URL}models`

const read = async (data: ArrayBuffer) => {
  const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([import('three/addons/loaders/GLTFLoader.js'), import('three/addons/libs/meshopt_decoder.module.js')])
  return (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data, '')).scene
}

/** One of the other cars. Without it the race simply has one car less. */
export async function loadRival(id: string, lite: boolean): Promise<Object3D | null> {
  try {
    const response = await fetch(`${FOLDER}/rivals/${lite ? 'lite/' : ''}${id}.glb`)
    return response.ok ? await read(await response.arrayBuffer()) : null
  } catch { return null }
}

/** Downloads the car while reporting real progress from 0 to 1. Gives null if there is no usable model. */
export async function loadModel(lite: boolean, onProgress: (share: number) => void): Promise<Object3D | null> {
  try {
    const response = await fetch(`${FOLDER}/car${lite ? '-lite' : ''}.glb`)
    if (!response.ok || !response.body) return null
    const size = Number(response.headers.get('content-length')) || (lite ? 850_000 : 1_900_000), reader = response.body.getReader(), chunks: Uint8Array<ArrayBuffer>[] = []
    for (let received = 0; ;) {
      const { done, value } = await reader.read()
      if (done) break
      chunks.push(value); received += value.length; onProgress(Math.min(1, received / size))
    }
    const data = await new Blob(chunks).arrayBuffer()
    if (new TextDecoder().decode(data.slice(0, 4)) !== 'glTF') return null // some servers send a web page for missing files
    return await read(data)
  } catch (error) {
    console.warn('The car model could not be loaded, so a simple one is shown.', error)
    return null
  }
}
