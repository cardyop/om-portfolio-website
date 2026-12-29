// Turns the downloaded Sketchfab car into the one the site uses:
//   npm run model -- ~/Downloads/racing_car_for_website.glb           keeps the original team livery
//   npm run model -- ~/Downloads/racing_car_for_website.glb --plain   plain red and carbon, without any logos
//   npm run model -- --lite                                           the lighter one for phones, public/models/car-lite.glb
// It leaves out what cannot be seen, separates the parts that move
// (engine cover and four wheels) and compresses everything.
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions'
import { dedup, meshopt, prune, simplifyPrimitive, weldPrimitive } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'

const [input = `${process.env.HOME}/Downloads/racing_car_for_website.glb`, output = `public/models/car${process.argv.includes('--lite') ? '-lite' : ''}.glb`] = process.argv.slice(2).filter(a => !a.startsWith('--'))
const PLAIN = process.argv.includes('--plain'), LITE = process.argv.includes('--lite')
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready])
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder })
const doc = await io.read(input), root = doc.getRoot()

// The file stores x = side, y = forwards, z = down. The site uses x = side, y = up, z = forwards.
const place = ([x, y, z]) => [x, -z, y]
const WHEELS = { wheelFL: [0.84, 0.342, 1.225], wheelFR: [-0.84, 0.342, 1.225], wheelRL: [0.835, 0.349, -1.44], wheelRR: [-0.835, 0.349, -1.44] }
const PIVOTS = { body: [0, 0, 0], cover: [0, 0, 0], ...WHEELS }

// Outside materials to keep, and the share of triangles each one keeps.
const KEEP = {
  EXT_Carpaint_Inst: 0.8, EXT_Details: 0.6, EXT_Windows: 1, EXT_Banner: 1, EXT_Mechanics: 0.5, EXT_Grid: 1, EXT_RIM: 0.45, MI_Tyre_Flex_Dry_L: 0.8, EXT_Disc: 0.5,
  EXT_Emissive_Light_Front: 0.5, EXT_Emissive_Light_Rear: 0.7, EXT_Glass_Emissive_Front: 1, EXT_Glass_Emissive_Rear: 1, BORRACHA_CHASSIS: 1, METAL_CHASSIS: 0.5, Lamp: 0.4, RADIATOR: 1, Steel: 0.5,
}
const SKIP = /COCKPIT|CINTURE|RIM_BLUR|INT_|MIRROR_C|auxlight/

const pathOf = node => { const names = []; for (let n = node; n; n = n.getParentNode?.()) names.unshift(n.getName()); return names.join('/') }
const isCover = ([x, y, z]) => Math.abs(x) < 0.56 && z < -0.6 && z > -1.72 && y > 0.7

const parts = {}
for (const node of root.listNodes()) {
  const mesh = node.getMesh(), path = mesh && pathOf(node)
  if (!mesh || SKIP.test(path)) continue
  for (const prim of mesh.listPrimitives()) {
    const material = prim.getMaterial(), name = material.getName()
    if (!(name in KEEP)) continue
    const P = prim.getAttribute('POSITION'), N = prim.getAttribute('NORMAL'), UV = prim.getAttribute('TEXCOORD_0'), index = prim.getIndices().getArray()
    const wheel = path.match(/WHEEL_(LF|RF|LR|RR)/)?.[1], fixed = wheel && `wheel${wheel[1]}${wheel[0]}`
    for (let i = 0; i < index.length; i += 3) {
      const t = [index[i], index[i + 1], index[i + 2]], p = t.map(v => place(P.getElement(v, [])))
      const centre = [0, 1, 2].map(a => (p[0][a] + p[1][a] + p[2][a]) / 3)
      const part = fixed ?? (['EXT_Carpaint_Inst', 'EXT_Windows', 'EXT_Mechanics', 'EXT_Details', 'BORRACHA_CHASSIS'].includes(name) && isCover(centre) ? 'cover' : 'body')
      const list = ((parts[part] ??= new Map()).get(material) ?? parts[part].set(material, { p: [], n: [], uv: [] }).get(material))
      t.forEach((v, k) => { list.p.push(...p[k].map((q, a) => q - PIVOTS[part][a])); list.n.push(...place(N.getElement(v, []))); list.uv.push(...(UV ? UV.getElement(v, []) : [0, 0])) })
    }
  }
}

// --- Paint ---
const rawPixels = (texture, size) => sharp(texture.getImage()).resize(size, size, { fit: 'fill' }).ensureAlpha().raw().toBuffer()
async function setTexture(material, data, width, height, channels) {
  material.getBaseColorTexture().setImage(new Uint8Array(await sharp(data, { raw: { width, height, channels } }).png().toBuffer())).setMimeType('image/png')
}
const material = name => root.listMaterials().find(m => m.getName() === name)

if (PLAIN) { // Body: keep only where paint meets bare carbon. Blurring that border away swallows the lettering.
  const m = material('EXT_Carpaint_Inst'), S = 2048, px = await rawPixels(m.getBaseColorTexture(), S), mask = Buffer.alloc(S * S)
  for (let i = 0; i < S * S; i++) { const [r, g, b] = [px[i * 4], px[i * 4 + 1], px[i * 4 + 2]]; mask[i] = (i % S) < S * 0.66 && Math.max(r, g, b) > 46 ? 255 : 0 }
  // The race numbers on the doors, and round stickers on bare carbon, are too big to blur away.
  const fill = (x0, y0, x1, y1, value) => { for (let y = y0 * S | 0; y < y1 * S; y++) mask.fill(value, y * S + (x0 * S | 0), y * S + (x1 * S | 0)) }
  fill(0.016, 0.25, 0.085, 0.325, 255); fill(0.425, 0.25, 0.49, 0.325, 255)
  fill(0.03, 0.08, 0.1, 0.14, 0); fill(0.43, 0.08, 0.51, 0.14, 0)
  const soft = await sharp(mask, { raw: { width: S, height: S, channels: 1 } }).blur(7).extractChannel(0).raw().toBuffer(), out = Buffer.alloc(S * S * 3)
  for (let i = 0; i < S * S; i++) { const k = Math.min(1, Math.max(0, (soft[i] - 112) / 32)); out[i * 3] = 13 + k * 175; out[i * 3 + 1] = 13 + k * 0; out[i * 3 + 2] = 14 - k * 6 }
  await setTexture(m, out, S, S, 3)
  m.setBaseColorFactor([1, 1, 1, 1]).setNormalTexture(null)
}
if (PLAIN) { // Badges and lettering in the details sheet become see-through. Bolts and plates stay.
  const m = material('EXT_Details'), S = 1024, px = await rawPixels(m.getBaseColorTexture(), S)
  const logos = [[0, 140, 460, 262], [0, 255, 300, 640], [30, 636, 280, 1024], [775, 0, 1024, 382], [700, 380, 1024, 800], [400, 800, 1000, 893]]
  for (const [x0, y0, x1, y1] of logos) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) px[(y * S + x) * 4 + 3] = 0
  await setTexture(m, px, S, S, 4)
  m.setAlphaMode('MASK').setAlphaCutoff(0.5).setNormalTexture(null)
}
if (PLAIN) { // Tyre: taking the darkest channel turns the yellow lettering black.
  const m = material('MI_Tyre_Flex_Dry_L'), px = await sharp(m.getBaseColorTexture().getImage()).resize(1024, 256, { fit: 'fill' }).removeAlpha().raw().toBuffer()
  for (let i = 0; i < px.length; i += 3) px[i] = px[i + 1] = px[i + 2] = Math.min(40, px[i], px[i + 1], px[i + 2])
  await setTexture(m, px, 1024, 256, 3)
}
if (!PLAIN) {
  // The livery as it was made, a little brighter because the download dims it for its own lighting.
  material('EXT_Carpaint_Inst').setBaseColorFactor([1, 1, 1, 1])
  material('EXT_Details').setBaseColorFactor([1, 1, 1, 1]).setAlphaMode('MASK').setAlphaCutoff(0.5).setMetallicFactor(0.3).setRoughnessFactor(0.35)
}
for (const name of PLAIN ? ['EXT_Banner', 'EXT_Windows'] : ['EXT_Windows']) material(name).setBaseColorTexture(null).setBaseColorFactor([0.006, 0.006, 0.008, 1]).setAlphaMode('OPAQUE').setRoughnessFactor(0.08).setMetallicFactor(0)
material('EXT_Glass_Emissive_Front').setBaseColorTexture(null).setBaseColorFactor([0.8, 0.85, 0.9, 0.12])
material('EXT_Glass_Emissive_Rear').setBaseColorTexture(null).setBaseColorFactor([0.35, 0, 0, 0.45])
material('EXT_Grid').setAlphaMode('MASK')
for (const m of root.listMaterials()) {
  for (const e of m.listExtensions()) m.setExtension(e.extensionName, null)
  m.setEmissiveFactor([0, 0, 0]).setEmissiveTexture(null)
  if (m.getName() !== 'EXT_RIM') m.setNormalTexture(null)
}

root.listScenes().forEach(s => s.dispose()); root.listNodes().forEach(n => n.dispose()); root.listMeshes().forEach(m => m.dispose())
const scene = doc.createScene('car'), buffer = root.listBuffers()[0]
const accessor = (type, a) => doc.createAccessor().setType(type).setArray(new Float32Array(a)).setBuffer(buffer)
for (const [part, materials] of Object.entries(parts)) {
  const mesh = doc.createMesh(part)
  for (const [m, d] of materials) {
    const prim = doc.createPrimitive().setMaterial(m).setAttribute('POSITION', accessor('VEC3', d.p)).setAttribute('NORMAL', accessor('VEC3', d.n))
    if (m.getBaseColorTexture() || m.getNormalTexture()) prim.setAttribute('TEXCOORD_0', accessor('VEC2', d.uv))
    weldPrimitive(prim)
    const keep = KEEP[m.getName()] * (LITE ? 0.3 : 1)
    if (keep < 1) simplifyPrimitive(prim, { simplifier: MeshoptSimplifier, ratio: keep, error: (m.getName() === 'EXT_Carpaint_Inst' ? 0.0003 : 0.0015) * (LITE ? 6 : 1), lockBorder: part === 'cover' || m.getName() === 'EXT_Carpaint_Inst' })
    mesh.addPrimitive(prim)
  }
  scene.addChild(doc.createNode(part).setMesh(mesh).setTranslation(PIVOTS[part]))
}

await doc.transform(prune(), dedup())
for (const texture of root.listTextures()) { // the livery needs more detail than the rest, so its lettering stays sharp
  const livery = texture === material('EXT_Carpaint_Inst').getBaseColorTexture(), size = LITE ? (livery ? 2048 : 512) : livery && !PLAIN ? 4096 : livery ? 2048 : 1024
  texture.setImage(new Uint8Array(await sharp(texture.getImage()).resize(size, size, { fit: 'inside', withoutEnlargement: true }).webp({ quality: livery ? 86 : 80 }).toBuffer())).setMimeType('image/webp')
}
doc.createExtension(EXTTextureWebP).setRequired(true)
await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high' }))
await io.write(output, doc)
for (const m of root.listMeshes()) console.log(m.getName(), m.listPrimitives().reduce((n, p) => n + p.getIndices().getCount() / 3, 0), m.listPrimitives().map(p => p.getMaterial().getName()).join(' '))
