// Turns the downloaded Sketchfab cars into the light ones that race against the main car:
//   npm run rivals                  all of them, from ~/Downloads
//   npm run rivals -- bmw porsche   only some
// It puts every car on its wheels in metres, throws away what cannot be seen from outside, packs all
// pictures into one, and keeps the wheels separate so they can turn.
import { NodeIO, Document } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions'
import { meshopt } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'

// base: real distance between the axles, in metres. front: which way the nose points in the file.
// glass turns black, drop is left out, front and rear are the lamps that light up.
const CARS = {
  bmw: { file: 'bmw_m4_gt3_evo', base: 2.917, front: [0, 0, 1], livery: /EXT_Carpaint/, tyre: /EXT_Tyre/, glass: /_Windows|Windshield/, drop: /^INT_(?!Win)|Glass_Emissive|MIRROR|LUMI/, lampF: /Emissive_Light_Front|refractrear\.001/, lampR: /refractrear\.002|Emissive_Light_Rear/ },
  mclaren: { file: '2020_mclaren_720s_gt3', base: 2.696, front: [0, 0, 1], livery: /EXT_Carpaint/, tyre: /^Tyre/, glass: /EXT_Windows|INT_Win|^windshield/, drop: /^INT_(?!Win)|_glass|Glass_Emissive|Blurred|COCKPIT|WorldGrid|aux_mask/, lampF: /^lights_emissive|Emissive_Light_Front|endu_lights_emissive/, lampR: /Emissive_Light_Rear|brakes_emissive/ },
  mustang: { file: 'ford_mustang_gt3', base: 2.785, front: [0, 0, 1], livery: /mat_607/, tyre: /mat_568/, glass: /^Window/, drop: /mat_804|mat_330|mat_347|Glass_Yellow/, lampF: /^$/, lampR: /mat_306|Light_Cool_White/ },
  porsche: { file: 'porsche_992_gt3_r_rexy_skeleton', base: 2.507, front: [0, 0, 1], livery: /^Body/, tyre: /^Tire/, glass: /^$/, drop: /^Interior/, lampF: /^$/, lampR: /^$/ },
  mercedes: { file: 'mercedes-amg_gt3_red_bull_racing', base: 2.665, front: [1, 0, 0], livery: /Livery/, tyre: /Tyre/, glass: /windows_Glass|Windows_Stickers/, drop: /Lights_Glass|WorldGrid|Screws|Net_Share/, lampF: /^$/, lampR: /^$/ },
  // --- Hypercars ---
  ferrari499p: { file: '2024_ferrari_499p', base: 3.15, front: [0, 0, 1], livery: /^Body$/, tyre: /EXT_Tyre/, glass: /^Glass$/, drop: /Blur|Body_emisive|INT_|sw_|kers|DISPLAY|TRANSPARENTE|dials|logo_cos|shift_lights|CLEARLED/, lampF: /SM_Light_Front/, lampR: /^GLOW/ },
  porsche963: { file: '2023_porsche_963_lmdh_racecar_no.5', base: 3.148, front: [0, 0, 1], livery: /PaintA/, tyre: /Wheel1A_3D/, glass: /WindowA/, drop: /InteriorA|^emis/, lampF: /^$/, lampR: /red_glass/ },
  cadillac: { file: '2023_cadillac_v-series.r', base: 3.148, front: [0, 0, 1], livery: /CARPAINT/, tyre: /EXT_Tyres/, glass: /EXT_GLASS|WINDOWS_BLACK/, drop: /^INT_|STEER|^LED|DISPLAY|LIGHTS_GLASS/, lampF: /LIGTHS_CHROME/, lampR: /^$/ },
  alpine: { file: '2024_alpine_racing_a424', base: 3.148, front: [0, 0, 1], livery: /mat_44/, tyre: /mat_63/, glass: /^Window/, drop: /mat_32|mat_13|mat_29/, lampF: /Light_Cool_White/, lampR: /Glowing_glass_red/ },
  bmwhybrid: { file: '2023_bmw_m_hybrid_v8', base: 3.148, front: [0, 0, -1], livery: /mm_ext/, tyre: /mm_tyre/, glass: /mm_windows/, drop: /scratches/, lampF: /^$/, lampR: /^$/ },
}
/** Every car is made twice: for computers, and much lighter for phones and slow machines. */
const SIZES = [{ folder: '', triangles: 24000, picture: 1536, error: 0.012 }, { folder: 'lite/', triangles: 7500, picture: 1024, error: 0.03 }], ATLAS = 1536, BIG = 1024

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready])
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder })
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => a.map((v, i) => v - b[i]), unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l) }
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]

/** Every triangle of the file in its final place in the file's own space, sorted by material. */
function collect(root, car) {
  const groups = new Map()
  for (const node of root.listNodes()) {
    const mesh = node.getMesh(); if (!mesh) continue
    const m = node.getWorldMatrix(), flip = dot(cross(m.slice(0, 3), m.slice(4, 7)), m.slice(8, 11)) < 0
    for (const prim of mesh.listPrimitives()) {
      const material = prim.getMaterial(), name = material?.getName() ?? ''
      if (car.drop.test(name)) continue
      const g = groups.get(material) ?? groups.set(material, { material, name, p: [], n: [], uv: [] }).get(material)
      const info = material.getBaseColorTextureInfo(), move = info?.getExtension('KHR_texture_transform'), o = move?.getOffset() ?? [0, 0], s = move?.getScale() ?? [1, 1]
      const P = prim.getAttribute('POSITION'), N = prim.getAttribute('NORMAL'), UV = prim.getAttribute(`TEXCOORD_${move?.getTexCoord() ?? info?.getTexCoord() ?? 0}`), index = prim.getIndices()?.getArray() ?? Uint32Array.from({ length: P.getCount() }, (_, i) => i)
      const v = [0, 0, 0], t = [0, 0]
      for (let i = 0; i < index.length; i += 3) for (const k of flip ? [0, 2, 1] : [0, 1, 2]) {
        const at = index[i + k]
        P.getElement(at, v); g.p.push(m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12], m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13], m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14])
        N.getElement(at, v); g.n.push(...unit([m[0] * v[0] + m[4] * v[1] + m[8] * v[2], m[1] * v[0] + m[5] * v[1] + m[9] * v[2], m[2] * v[0] + m[6] * v[1] + m[10] * v[2]]))
        if (UV) { UV.getElement(at, t); g.uv.push(t[0] * s[0] + o[0], t[1] * s[1] + o[1]) } else g.uv.push(0, 0)
      }
    }
  }
  for (const { p, n, uv } of groups.values()) for (let i = 0, t = 0; i < p.length; i += 9, t += 6) { // some files wind their triangles against their own normals
    const a = p.slice(i, i + 3), face = cross(sub(p.slice(i + 3, i + 6), a), sub(p.slice(i + 6, i + 9), a))
    if (dot(face, [0, 1, 2].map(k => n[i + k] + n[i + 3 + k] + n[i + 6 + k])) >= 0) continue
    for (let k = 0; k < 3; k++) { [p[i + 3 + k], p[i + 6 + k]] = [p[i + 6 + k], p[i + 3 + k]]; [n[i + 3 + k], n[i + 6 + k]] = [n[i + 6 + k], n[i + 3 + k]] }
    for (let k = 0; k < 2; k++) [uv[t + 2 + k], uv[t + 4 + k]] = [uv[t + 4 + k], uv[t + 2 + k]]
  }
  return [...groups.values()]
}

/** Finds the four tyres and builds the car's own directions from them, so a tilted or tiny file still ends up level and life size. */
function stand(groups, car) {
  const p = groups.filter(g => car.tyre.test(g.name)).flatMap(g => g.p), side = cross([0, 1, 0], car.front)
  const range = axis => { let lo = Infinity, hi = -Infinity; for (let i = 0; i < p.length; i += 3) { const d = dot(axis, [p[i], p[i + 1], p[i + 2]]); lo = Math.min(lo, d); hi = Math.max(hi, d) } return (lo + hi) / 2 }
  const midF = range(car.front), midS = range(side), box = {}
  for (let i = 0; i < p.length; i += 3) {
    const v = [p[i], p[i + 1], p[i + 2]], key = (dot(v, car.front) > midF ? 'F' : 'R') + (dot(v, side) > midS ? 'L' : 'R'), b = box[key] ??= { lo: [...v], hi: [...v] }
    v.forEach((q, a) => { b.lo[a] = Math.min(b.lo[a], q); b.hi[a] = Math.max(b.hi[a], q) })
  }
  const c = Object.fromEntries(Object.entries(box).map(([k, b]) => [k, b.lo.map((q, a) => (q + b.hi[a]) / 2)])), mean = (a, b) => a.map((q, i) => (q + b[i]) / 2)
  const front = mean(c.FL, c.FR), rear = mean(c.RL, c.RR), scale = car.base / Math.hypot(...sub(front, rear))
  const z = unit(sub(front, rear)), y = unit(cross(z, unit(sub(mean(c.FL, c.RL), mean(c.FR, c.RR))))), x = cross(y, z), middle = mean(front, rear)
  const radius = (box.RL.hi[1] - box.RL.lo[1]) / 2 * scale
  for (const g of groups) for (let i = 0; i < g.p.length; i += 3) {
    const d = sub([g.p[i], g.p[i + 1], g.p[i + 2]], middle), n = [g.n[i], g.n[i + 1], g.n[i + 2]];
    [x, y, z].forEach((axis, a) => { g.p[i + a] = dot(axis, d) * scale + (a === 1 ? radius : 0); g.n[i + a] = dot(axis, n) })
  }
  const place = Object.fromEntries(Object.entries(c).map(([k, v]) => { const d = sub(v, middle); return [k, [dot(x, d) * scale, dot(y, d) * scale + radius, dot(z, d) * scale]] }))
  return { place, radius }
}

/** Looks at the car from all around and from above, and marks every triangle that shows up. */
function look(groups) {
  const S = 1300, total = groups.reduce((n, g) => n + g.p.length / 9, 0), seen = new Uint8Array(total), depth = new Float32Array(S * S), id = new Int32Array(S * S)
  const views = []
  for (const up of [-4, 14, 38]) for (let a = 0; a < 360; a += 30) views.push([a + up, up])
  views.push([0, 89])
  for (const [turn, up] of views) {
    const a = turn * Math.PI / 180, e = up * Math.PI / 180, f = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)], r = unit(cross([0, 1, 0], f)), u = cross(f, r), k = S / 5.6
    depth.fill(-Infinity); id.fill(-1)
    let n = 0
    for (const { p } of groups) for (let i = 0; i < p.length; i += 9, n++) {
      const X = [], Y = [], Z = []
      for (let j = 0; j < 9; j += 3) { const q = [p[i + j], p[i + j + 1] - 0.6, p[i + j + 2]]; X.push(dot(q, r) * k + S / 2); Y.push(dot(q, u) * k + S / 2); Z.push(dot(q, f)) }
      const area = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0]); if (Math.abs(area) < 1e-6) continue
      const x0 = Math.max(0, Math.ceil(Math.min(...X))), x1 = Math.min(S - 1, Math.floor(Math.max(...X))), y0 = Math.max(0, Math.ceil(Math.min(...Y))), y1 = Math.min(S - 1, Math.floor(Math.max(...Y)))
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const w1 = ((x - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (y - Y[0])) / area, w2 = ((X[1] - X[0]) * (y - Y[0]) - (x - X[0]) * (Y[1] - Y[0])) / area
        if (w1 < 0 || w2 < 0 || w1 + w2 > 1) continue
        const d = Z[0] + w1 * (Z[1] - Z[0]) + w2 * (Z[2] - Z[0]), at = y * S + x
        if (d > depth[at]) { depth[at] = d; id[at] = n }
      }
    }
    for (const n of id) if (n >= 0) seen[n] = 1
  }
  let n = 0
  for (const g of groups) { // neighbours of what shows stay too, so no tiny holes appear
    const count = g.p.length / 9, key = v => `${Math.round(g.p[v * 3] * 2e3)},${Math.round(g.p[v * 3 + 1] * 2e3)},${Math.round(g.p[v * 3 + 2] * 2e3)}`, near = new Set()
    for (let t = 0; t < count; t++) if (seen[n + t]) for (const k of [0, 1, 2]) near.add(key(t * 3 + k))
    const out = { p: [], n: [], uv: [] }
    for (let t = 0; t < count; t++) if (seen[n + t] || [0, 1, 2].some(k => near.has(key(t * 3 + k)))) { for (let k = t * 9; k < t * 9 + 9; k++) { out.p.push(g.p[k]); out.n.push(g.n[k]) } for (let k = t * 6; k < t * 6 + 6; k++) out.uv.push(g.uv[k]) }
    Object.assign(g, out); n += count
  }
}

/** Joins equal corners, then takes away triangles that hardly change the shape. */
function thin(g, share, error, loose) {
  const map = new Map(), index = [], p = [], n = [], uv = []
  for (let v = 0; v < g.p.length / 3; v++) {
    const key = [...g.p.slice(v * 3, v * 3 + 3).map(q => Math.round(q * 1e4)), ...g.n.slice(v * 3, v * 3 + 3).map(q => Math.round(q * 12)), ...g.uv.slice(v * 2, v * 2 + 2).map(q => Math.round(q * 4096))].join()
    let at = map.get(key)
    if (at === undefined) { map.set(key, at = p.length / 3); p.push(...g.p.slice(v * 3, v * 3 + 3)); n.push(...g.n.slice(v * 3, v * 3 + 3)); uv.push(...g.uv.slice(v * 2, v * 2 + 2)) }
    index.push(at)
  }
  const goal = Math.floor(index.length * share / 3) * 3
  const [less] = share < 1 ? MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(index), new Float32Array(p), 3, new Float32Array(uv), 2, [0.4, 0.4], null, goal, error, loose ? ['Permissive'] : []) : [index]
  return { p, n, uv, index: less }
}

const only = process.argv.slice(2)
await mkdir('public/models/rivals/lite', { recursive: true })
for (const [key, car] of Object.entries(CARS)) {
  if (only.length && !only.includes(key)) continue
  const source = await io.read(`${process.env.HOME}/Downloads/${car.file}.glb`)
  const groups = collect(source.getRoot(), car).filter(g => g.p.length), { place, radius } = stand(groups, car)
  look(groups)
  const kept = groups.filter(g => g.p.length), total = kept.reduce((n, g) => n + g.p.length / 9, 0)

  // --- One picture for the whole car: the livery large, everything else small, plain colours as little squares ---
  const textures = source.getRoot().listTextures(), layers = [], pictures = new Map()
  let small = 0
  const cells = []
  for (let y = 0; y < ATLAS; y += 256) for (let x = 0; x < ATLAS; x += 256) if (x >= BIG || y >= BIG) cells.push([x, y])
  let quarters = []
  const slot = (half = false) => {
    if (half && quarters.length) return quarters.pop()
    if (!cells[small]) throw new Error('No room left in the picture')
    const [x, y] = cells[small++]
    if (!half) return { x, y, size: 256 }
    quarters = [[128, 128], [0, 128], [128, 0]].map(([a, b]) => ({ x: x + a, y: y + b, size: 128 }))
    return { x, y, size: 128 }
  }
  let swatches, used = 0
  const swatch = () => { swatches ??= slot(); const i = used++; return { x: swatches.x + (i % 8) * 32, y: swatches.y + (i >> 3) * 32, size: 32 } }
  const big = kept.filter(g => car.livery.test(g.name)).sort((a, b) => b.p.length - a.p.length)[0]
  for (const g of kept.sort((a, b) => b.p.length - a.p.length)) {
    const texture = car.glass.test(g.name) ? null : g.material.getBaseColorTexture(), factor = car.glass.test(g.name) ? [0.006, 0.006, 0.008, 1] : g.material.getBaseColorFactor()
    const light = car.livery.test(g.name) ? [1, 1, 1] : factor, id = texture ? `${textures.indexOf(texture)}/${light.slice(0, 3)}` : `c${factor}`
    if (!pictures.has(id)) {
      const spot = g === big ? { x: 0, y: 0, size: BIG }  : texture ? slot(pictures.size > 11) : swatch(), srgb = v => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055))
      let image, mean
      if (texture) {
        const raw = sharp(texture.getImage()).resize(spot.size, spot.size, { fit: 'fill' }).ensureAlpha(), dim = light.slice(0, 3).map(v => v ** (1 / 2.2))
        const px = await raw.raw().toBuffer(), soft = g.material.getAlphaMode() !== 'OPAQUE' && !/^(Body|Chassis|Glass)$/.test(g.name)
        for (let i = 0; i < px.length; i += 4) { px[i] *= dim[0]; px[i + 1] *= dim[1]; px[i + 2] *= dim[2]; px[i + 3] = soft && px[i + 3] < 128 ? 0 : 255 }
        image = await sharp(px, { raw: { width: spot.size, height: spot.size, channels: 4 } }).png().toBuffer()
      } else image = await sharp({ create: { width: spot.size, height: spot.size, channels: 4, background: { r: srgb(factor[0]), g: srgb(factor[1]), b: srgb(factor[2]), alpha: 1 } } }).png().toBuffer()
      layers.push({ input: image, left: spot.x, top: spot.y }); pictures.set(id, { ...spot, plain: !texture })
    }
    g.spot = pictures.get(id)
  }
  const full = await sharp({ create: { width: ATLAS, height: ATLAS, channels: 4, background: { r: 10, g: 10, b: 12, alpha: 1 } } }).composite(layers).png().toBuffer()

  // --- Put it together ---
  for (const { folder, triangles, picture: side, error } of SIZES) {
  const atlas = await sharp(full).resize(side, side).webp({ quality: 80, alphaQuality: 60 }).toBuffer()
  const doc = new Document(), root = doc.getRoot(), buffer = doc.createBuffer(), scene = doc.createScene(key)
  const { title, author, license, source: from } = source.getRoot().getAsset().extras
  root.getAsset().extras = { title, author, license, source: from, changes: 'Simplified, interior removed, textures packed into one' }
  const picture = doc.createTexture('atlas').setImage(new Uint8Array(atlas)).setMimeType('image/webp')
  const paints = {
    body: doc.createMaterial('body').setBaseColorTexture(picture).setAlphaMode('MASK').setAlphaCutoff(0.5).setRoughnessFactor(0.36).setMetallicFactor(0.12).setDoubleSided(true),
    lampF: doc.createMaterial('lampF').setBaseColorFactor([0.8, 0.85, 0.9, 1]).setRoughnessFactor(0.3).setMetallicFactor(0), lampR: doc.createMaterial('lampR').setBaseColorFactor([0.3, 0.01, 0.01, 1]).setRoughnessFactor(0.3).setMetallicFactor(0),
  }
  const parts = {}, share = Math.min(1, triangles / total)
  for (const g of kept) {
    const lamp = car.lampF.test(g.name) ? 'lampF' : car.lampR.test(g.name) ? 'lampR' : 'body'
    const keep = Math.min(1, share * (car.livery.test(g.name) ? 1.5 : lamp !== 'body' ? 0.35 : car.tyre.test(g.name) ? 1.4 : 0.8)), t = thin(g, keep, error, folder === 'lite/'), { x, y, size, plain } = g.spot
    const inset = 1.5 / size
    for (let i = 0; i < t.index.length; i += 3) {
      const v = [t.index[i], t.index[i + 1], t.index[i + 2]], at = v.map(q => t.p.slice(q * 3, q * 3 + 3))
      const wheel = Object.entries(place).find(([k, c]) => at.every(q => Math.hypot(q[1] - c[1], q[2] - c[2]) < radius + 0.012 && Math.abs(q[0] - c[0]) < 0.24))
      const part = wheel ? `wheel${wheel[0]}` : 'body', o = wheel ? wheel[1] : [0, 0, 0], list = ((parts[part] ??= {})[lamp] ??= { p: [], n: [], uv: [], index: [], map: new Map() })
      const base = [0, 1].map(a => Math.floor(Math.min(...v.map(q => t.uv[q * 2 + a])) + 1e-4))
      v.forEach((q, k) => {
        const id = `${g.name}/${q}/${base}`; let to = list.map.get(id)
        if (to === undefined) {
          list.map.set(id, to = list.p.length / 3); list.p.push(...at[k].map((c, a) => c - o[a])); list.n.push(...t.n.slice(q * 3, q * 3 + 3))
          const uv = [0, 1].map(a => plain ? 0.5 : Math.min(1 - inset, Math.max(inset, t.uv[q * 2 + a] - base[a])))
          list.uv.push((x + uv[0] * size) / ATLAS, (y + uv[1] * size) / ATLAS)
        }
        list.index.push(to)
      })
    }
  }
  const accessor = (type, a, Kind = Float32Array) => doc.createAccessor().setType(type).setArray(new Kind(a)).setBuffer(buffer)
  let count = 0
  const lamps = {}
  for (const [part, lists] of Object.entries(parts)) {
    const mesh = doc.createMesh(part)
    for (const [kind, d] of Object.entries(lists)) {
      const prim = doc.createPrimitive().setMaterial(paints[kind]).setIndices(accessor('SCALAR', d.index, Uint32Array)).setAttribute('POSITION', accessor('VEC3', d.p)).setAttribute('NORMAL', accessor('VEC3', d.n))
      if (kind === 'body') prim.setAttribute('TEXCOORD_0', accessor('VEC2', d.uv))
      mesh.addPrimitive(prim); count += d.index.length / 3
      if (kind !== 'body') { const xs = d.p.filter((_, i) => i % 3 === 0).map(Math.abs), avg = a => d.p.filter((_, i) => i % 3 === a).reduce((q, w) => q + w, 0) / xs.length; lamps[kind] = [xs.reduce((a, b) => a + b, 0) / xs.length, avg(1), avg(2)].map(q => +q.toFixed(2)) }
    }
    // The holder keeps the name and the turning point; compression moves the mesh inside it.
    scene.addChild(doc.createNode(part).setTranslation(part === 'body' ? [0, 0, 0] : place[part.slice(5)]).addChild(doc.createNode(`${part}-mesh`).setMesh(mesh)))
  }
  doc.createExtension(EXTTextureWebP).setRequired(true)
  await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high' }))
  await io.write(`public/models/rivals/${folder}${key}.glb`, doc)
  console.log(folder + key, 'from', total, 'visible to', count, 'triangles, pictures', pictures.size, 'radius', radius.toFixed(3), JSON.stringify(lamps), Object.entries(place).map(([k, v]) => k + v.map(q => q.toFixed(2))).join(' '))
  }
}
