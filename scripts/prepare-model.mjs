// Turns the downloaded Sketchfab model into the one the site uses:
//   node scripts/prepare-model.mjs ~/Downloads/2008_ferrari_f2008.glb
// It cuts the car into parts that can move (engine cover, four wheels, steering wheel),
// drops unused data, thins out the tyres and compresses everything.
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, meshopt, prune, simplifyPrimitive, textureCompress, weldPrimitive } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'

const [input = `${process.env.HOME}/Downloads/2008_ferrari_f2008.glb`, output = 'public/models/f1-car.glb'] = process.argv.slice(2)
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready])
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder })
const doc = await io.read(input)
const root = doc.getRoot()

// The file stores x = side, y = forwards, z = down. The site uses x = side, y = up, z = forwards, with the ground at 0.
const GROUND = 0.03
const place = ([x, y, z]) => [x, GROUND - z, y]
const turn = ([x, y, z]) => [x, -z, y]
const WHEELS = { wheelFL: [0.712, 0.331, 1.525], wheelFR: [-0.712, 0.331, 1.525], wheelRL: [0.696, 0.331, -1.646], wheelRR: [-0.696, 0.331, -1.646] }
// In the download these two were stretched for a tiled carbon pattern, which hid the dials and belts. This undoes it.
const STRETCHED = { cockpit: 40, steeringwheel: 150 }
const PIVOTS = { body: [0, 0, 0], cover: [0, 0, 0], steering: [0, 0.52, 0.45], ...WHEELS }

// Splits a mesh into its unconnected pieces, so that whole panels can be picked out.
function pieces(positions, index) {
  const ids = new Map(), vertex = positions.map(p => { const k = p.map(v => v.toFixed(4)).join(); if (!ids.has(k)) ids.set(k, ids.size); return ids.get(k) })
  const parent = Array.from({ length: ids.size }, (_, i) => i)
  const find = i => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i }
  for (let i = 0; i < index.length; i += 3) { parent[find(vertex[index[i]])] = find(vertex[index[i + 1]]); parent[find(vertex[index[i + 1]])] = find(vertex[index[i + 2]]) }
  const box = new Map()
  positions.forEach((p, i) => { const r = find(vertex[i]), b = box.get(r) ?? box.set(r, { min: [9, 9, 9], max: [-9, -9, -9] }).get(r); p.forEach((v, a) => { b.min[a] = Math.min(b.min[a], v); b.max[a] = Math.max(b.max[a], v) }) })
  return i => box.get(find(vertex[i]))
}

function partOf(material, centre, box) {
  if (['steeringwheel', 'steer_carbon'].includes(material)) return 'steering'
  const [x, y, z] = centre
  // The callipers are fixed to the car; everything else in the wheels turns.
  if (['side', 'tread.002', 'material', 'cover', 'carbon'].includes(material)) return `wheel${z > 0 ? 'F' : 'R'}${x > 0 ? 'L' : 'R'}`
  if (['susbody', 'tcam'].includes(material)) return 'cover'
  if (['side_left', 'side_right'].includes(material) && box.max[1] > 0.95 && box.min[1] > 0.4 && box.max[2] < 0) return 'cover'
  if (material === 'front_nose' && y > 0.6 && z < -0.12 && z > -1.35) return 'cover'
  return 'body'
}

const parts = {}
for (const mesh of root.listMeshes()) for (const prim of mesh.listPrimitives()) {
  const material = prim.getMaterial(), name = material.getName(), P = prim.getAttribute('POSITION'), N = prim.getAttribute('NORMAL'), UV = prim.getAttribute('TEXCOORD_0')
  const index = [...prim.getIndices().getArray()], positions = Array.from({ length: P.getCount() }, (_, i) => place(P.getElement(i, [])))
  const boxOf = pieces(positions, index)
  for (let i = 0; i < index.length; i += 3) {
    const t = index.slice(i, i + 3), centre = [0, 1, 2].map(a => (positions[t[0]][a] + positions[t[1]][a] + positions[t[2]][a]) / 3)
    const part = partOf(name, centre, boxOf(t[0])), list = ((parts[part] ??= new Map()).get(material) ?? parts[part].set(material, { p: [], n: [], uv: [] }).get(material))
    for (const v of t) { list.p.push(...positions[v].map((q, a) => q - PIVOTS[part][a])); list.n.push(...turn(N.getElement(v, []))); const [u, w] = UV.getElement(v, []), k = STRETCHED[name] ?? 1; list.uv.push(u / k, 1 - (1 - w) / k) }
  }
}

root.listScenes().forEach(s => s.dispose()); root.listNodes().forEach(n => n.dispose()); root.listMeshes().forEach(m => m.dispose())
const scene = doc.createScene('car'), buffer = root.listBuffers()[0]
const accessor = (type, a) => doc.createAccessor().setType(type).setArray(new Float32Array(a)).setBuffer(buffer)
for (const [part, materials] of Object.entries(parts)) {
  const mesh = doc.createMesh(part)
  for (const [material, d] of materials) {
    const prim = doc.createPrimitive().setMaterial(material).setAttribute('POSITION', accessor('VEC3', d.p)).setAttribute('NORMAL', accessor('VEC3', d.n)).setAttribute('TEXCOORD_0', accessor('VEC2', d.uv))
    weldPrimitive(prim)
    if (['side', 'tread.002'].includes(material.getName())) simplifyPrimitive(prim, { simplifier: MeshoptSimplifier, ratio: 0.3, error: 0.002 })
    mesh.addPrimitive(prim)
  }
  scene.addChild(doc.createNode(part).setMesh(mesh).setTranslation(PIVOTS[part]))
}
for (const m of root.listMaterials()) m.setExtension('KHR_materials_specular', null)

await doc.transform(prune(), dedup(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [2048, 2048], quality: 82 }), meshopt({ encoder: MeshoptEncoder, level: 'high' }))
await io.write(output, doc)
const count = root.listMeshes().map(m => `${m.getName()} ${m.listPrimitives().reduce((n, p) => n + p.getIndices().getCount() / 3, 0)}`)
console.log(count.join('\n'))
