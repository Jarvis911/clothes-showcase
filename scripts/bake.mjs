// Trace diffuse contact lighting on the dress form in its neutral pose.
// Only geometry is needed here. Canvas textures are created in the browser.
import fs from 'node:fs'
import { createServer } from 'vite'
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
globalThis.localStorage = { getItem: () => null }
globalThis.window = { innerWidth: 1280 }
const server = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
  plugins: [
    {
      name: 'geometry-only',
      transform(code, id) {
        if (id.endsWith('ProceduralFabricMaps.ts')) {
          return (
            code.slice(0, code.indexOf('export function canvas')) +
            'export const canvas=()=>null, label=()=>null, surface=()=>null, fabricMaps=()=>new Proxy({},{get:()=>null})'
          )
        }
      },
    },
  ],
})
try {
  const { mannequin } = await server.ssrLoadModule('/src/scene/HeroMannequin.tsx')
  const model = await server.ssrLoadModule('/src/scene/model.ts')
  // The original bake belongs to the lace and denim set.
  const { set } = await server.ssrLoadModule('/src/store.ts')
  const blouse = process.argv.includes('--blouse')
  const cami = process.argv.includes('--camisole')
  set({ cut: cami ? 'camisole' : blouse ? 'blouse' : 'halter', bottom: 'shorts' })
  model.init()
  const root = new T.Group()
  mannequin(root)
  for (const f of model.frames) f(0.01, 0)
  root.updateMatrixWorld(true)
  const targets = [],
    all = [],
    lace = []
  const { m } = model
  root.traverseVisible((o) => {
    if (!o.isMesh || o.isInstancedMesh || !o.material.visible) return
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld)
    if (
      cami
        ? o.material === m.ceramic && targets.length === 0
        : blouse
          ? o.userData.poplin || (o.material === m.ceramic && targets.length === 0)
          : [m.ceramic, m.jean, m.lined, m.cotton].includes(o.material)
    )
      targets.push({
        g,
        id: o.userData.poplin
          ? 'poplin'
          : o.material === m.cotton
            ? 'sheer'
            : o.material === m.lined
              ? 'cup'
              : o.material === m.ceramic
                ? 'form'
                : 'denim',
      })
    const geom = g.index ? g.toNonIndexed() : g
    for (const key of Object.keys(geom.attributes)) if (key !== 'position') geom.deleteAttribute(key)
    if (o.userData.trim) return
    if (o.material === m.cotton || o.material.transparent) lace.push(geom)
    else all.push(geom)
  })
  const bvh = new MeshBVH(mergeGeometries(all)),
    gauze = !lace.length ? null : new MeshBVH(mergeGeometries(lace))
  const ray = new T.Ray(),
    n = new T.Vector3(),
    q = new T.Quaternion(),
    axis = new T.Vector3(0, 0, 1)
  const N = 84,
    results = []
  const directions = Array.from({ length: N }, (_, i) => {
    const a = i * 2.39996323,
      r = Math.sqrt((i + 0.5) / N)
    return new T.Vector3(r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - r * r))
  })
  for (const { g, id } of targets) {
    const { position, normal } = g.attributes
    const data = Buffer.alloc(position.count)
    for (let i = 0; i < position.count; i++) {
      n.fromBufferAttribute(normal, i).normalize()
      q.setFromUnitVectors(axis, n)
      ray.origin.fromBufferAttribute(position, i).addScaledVector(n, 0.00035)
      let visible = 0,
        total = 0
      for (const d of directions) {
        ray.direction.copy(d).applyQuaternion(q)
        const weight = 1 - 0.39 * ray.direction.x + 0.25 * ray.direction.y
        const solid = bvh.raycastFirst(ray, T.DoubleSide, 0.00008, 0.235)
        const sheer = gauze?.raycastFirst(ray, T.DoubleSide, 0.00008, 0.14)
        const occlusion = solid ? Math.exp(-solid.distance / 0.093) : 0
        const attenuation = sheer ? 0.57 * Math.exp(-sheer.distance / 0.073) : 0
        visible += weight * (1 - occlusion) * (1 - attenuation)
        total += weight
      }
      data[i] = Math.round((255 * visible) / total)
    }
    results.push(data.toString('base64'))
    console.log(id, data.length, Math.round(data.reduce((a, b) => a + b, 0) / data.length))
  }
  fs.writeFileSync(
    cami
      ? 'src/scene/camiLight.json'
      : blouse
        ? 'src/scene/blouseLight.json'
        : 'src/scene/visibility.json',
    JSON.stringify(results),
  )
} finally {
  await server.close()
}
