import * as T from 'three'
import { indexFixture } from './scenery'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { materials } from '../shaders/FabricShaders'
import type { Item } from '../store'
export type Parent = T.Object3D
export type P = [number, number, number]
export type Action = {
  name: string | (() => string)
  click?: (hit?: T.Intersection) => void
  drag?: (dx: number, dy: number) => void
  touch?: (h: T.Intersection, force: number) => void
  info?: string
  fabric?: string
  item?: () => Item
  pass?: () => void
}
export const V = (...p: P) => new T.Vector3(...p)
export const { sin, cos, PI, abs, pow } = Math,
  tau = PI * 2
export const lerp = T.MathUtils.lerp
export type M = T.Material
export let m: ReturnType<typeof materials>
export const frames: ((dt: number, t: number) => void)[] = []
export const hotspots: { o: Parent; a: Action; p: P }[] = []
export const wind: { o: Parent; f: () => void }[] = []
export function init() {
  m = materials()
  frames.length = hotspots.length = wind.length = 0
}
export function group(g: Parent, x = 0, y = 0, z = 0) {
  const o = new T.Group()
  g.add(o)
  o.position.set(x, y, z)
  return o
}
export function action(o: Parent, a: Action, p?: P) {
  o.userData.action = a
  if (p) hotspots.push({ o, a, p })
  if (a.pass) wind.push({ o, f: a.pass })
  return o
}
export function mesh(g: Parent, geo: T.BufferGeometry, material: M, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(geo, material)
  o.position.set(x, y, z)
  g.add(o)
  o.castShadow = !material.transparent
  o.receiveShadow = true
  return o
}
const sphere = new T.SphereGeometry(1, 32, 20)
const bead = new T.SphereGeometry(1, 14, 10)
export function ball(g: Parent, ma: M, x: number, y: number, z: number, w: number, h = w, d = w) {
  const o = mesh(g, Math.max(w, h, d) < 0.011 ? bead : sphere, ma, x, y, z)
  o.scale.set(w, h, d)
  return o
}
export function box(
  g: Parent,
  ma: M,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0,
) {
  return mesh(g, r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d), ma, x, y, z)
}
export function cyl(
  g: Parent,
  ma: M,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  b = r,
  n = 48,
) {
  return mesh(g, new T.CylinderGeometry(r, b, h, n), ma, x, y, z)
}
export function rod(g: Parent, ma: M, a: P, b: P, r: number, r2 = r) {
  const start = V(...a),
    end = V(...b),
    dir = end.clone().sub(start)
  const o = cyl(g, ma, 0, 0, 0, r, dir.length(), r2, 12)
  o.position.lerpVectors(start, end, 0.5)
  o.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize())
  return o
}
export function ring(
  g: Parent,
  ma: M,
  x: number,
  y: number,
  z: number,
  r: number,
  d: number,
  horizontal = true,
) {
  const o = mesh(g, new T.TorusGeometry(r, d, 8, 52), ma, x, y, z)
  if (horizontal) o.rotation.x = PI / 2
  return o
}
export function pts(n: number, f: (t: number) => P) {
  return Array.from({ length: n + 1 }, (_, i) => f(i / n))
}
export function tube(g: Parent, ma: M, r: number, path: P[], n = Math.max(path.length * 2, 16), s = 7) {
  return mesh(g, new T.TubeGeometry(new T.CatmullRomCurve3(path.map((p) => V(...p))), n, r, s), ma)
}
export type Surface = (u: number, v: number) => P
export function sheet(g: Parent, ma: M, w: number, h: number, f: Surface, repeat = [1, 1]) {
  const geo = new T.PlaneGeometry(1, 1, w, h),
    uv = geo.attributes.uv
  for (let j = 0; j <= h; j++)
    for (let i = 0; i <= w; i++) uv.setXY(j * (w + 1) + i, (i / w) * repeat[0], (1 - j / h) * repeat[1])
  deform(geo, w, h, f)
  return mesh(g, geo, ma)
}
export function deform(geo: T.BufferGeometry, w: number, h: number, f: Surface) {
  const pos = geo.attributes.position
  for (let j = 0; j <= h; j++)
    for (let i = 0; i <= w; i++) pos.setXYZ(j * (w + 1) + i, ...f(i / w, j / h))
  refreshSheet(geo, w, h)
}

// Area-weighted normals for the same indexed triangles as computeVertexNormals.
// Work in the packed buffers to avoid per-triangle attribute getter traffic.
export function refreshSheet(geo: T.BufferGeometry, w: number, h: number) {
  const pos = geo.attributes.position
  const p = pos.array,
    n = geo.attributes.normal.array,
    indices = geo.index!.array
  n.fill(0)
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i] * 3,
      b = indices[i + 1] * 3,
      c = indices[i + 2] * 3
    const x = p[c] - p[b],
      y = p[c + 1] - p[b + 1],
      z = p[c + 2] - p[b + 2]
    const u = p[a] - p[b],
      v = p[a + 1] - p[b + 1],
      t = p[a + 2] - p[b + 2]
    const nx = y * t - z * v,
      ny = z * u - x * t,
      nz = x * v - y * u
    n[a] += nx
    n[a + 1] += ny
    n[a + 2] += nz
    n[b] += nx
    n[b + 1] += ny
    n[b + 2] += nz
    n[c] += nx
    n[c + 1] += ny
    n[c + 2] += nz
  }
  for (let i = 0; i < n.length; i += 3) {
    const x = n[i],
      y = n[i + 1],
      z = n[i + 2]
    const inv = 1 / (Math.sqrt(x * x + y * y + z * z) || 1)
    n[i] = x * inv
    n[i + 1] = y * inv
    n[i + 2] = z * inv
  }
  pos.needsUpdate = true
  geo.attributes.normal.needsUpdate = true
  geo.boundingSphere = null
  geo.boundingBox = null
  // A periodic surface duplicates its boundary for the UV seam.
  const norm = geo.attributes.normal
  for (let row = 0; row <= h; row++) {
    const a = row * (w + 1),
      b = a + w
    if (
      Math.abs(pos.getX(a) - pos.getX(b)) +
        Math.abs(pos.getY(a) - pos.getY(b)) +
        Math.abs(pos.getZ(a) - pos.getZ(b)) <
      1e-6
    ) {
      const n = new T.Vector3()
        .fromBufferAttribute(norm, a)
        .add(new T.Vector3().fromBufferAttribute(norm, b))
        .normalize()
      norm.setXYZ(a, n.x, n.y, n.z)
      norm.setXYZ(b, n.x, n.y, n.z)
    }
  }
}
const dummy = new T.Object3D()
export function batch(
  g: Parent,
  geo: T.BufferGeometry,
  ma: M,
  n: number,
  fn: (o: T.Object3D, i: number) => void,
) {
  const o = new T.InstancedMesh(geo, ma, n)
  for (let i = 0; i < n; i++) {
    dummy.position.set(0, 0, 0)
    dummy.rotation.set(0, 0, 0)
    dummy.scale.setScalar(1)
    fn(dummy, i)
    dummy.updateMatrix()
    o.setMatrixAt(i, dummy.matrix)
  }
  g.add(o)
  o.receiveShadow = true
  return o
}
export function beads(g: Parent, ma: M, n: number, r: number, f: (i: number) => P) {
  return batch(g, new T.SphereGeometry(r, 12, 9), ma, n, (o, i) => o.position.set(...f(i)))
}
export function stitches(g: Parent, path: P[], ma = m.thread, gap = 0.004, thick = 0.00046) {
  const c = new T.CatmullRomCurve3(path.map((p) => V(...p))),
    n = Math.max(2, Math.floor(c.getLength() / gap))
  return batch(g, new T.CapsuleGeometry(thick, gap * 0.54, 2, 5), ma, n, (o, i) => {
    const t = (i + 0.5) / n
    o.position.copy(c.getPointAt(t))
    o.quaternion.setFromUnitVectors(V(0, 1, 0), c.getTangentAt(t))
  })
}
// Batch fixed pieces in the same local coordinate system without losing
// independent transforms or event handlers on articulated parts.
export function mergeFixture(g: Parent) {
  merge(g, undefined, true)
}
export function merge(g: Parent, include: (o: T.Mesh) => boolean = () => true, fixture = false) {
  const sets = new Map<M, T.Mesh[]>()
  for (const o of g.children)
    if (
      o instanceof T.Mesh &&
      !(o instanceof T.InstancedMesh) &&
      !o.userData.action &&
      include(o) &&
      !o.material.transparent
    ) {
      if (!sets.has(o.material)) sets.set(o.material, [])
      sets.get(o.material)!.push(o)
    }
  sets.forEach((list, ma) => {
    if (list.length < 2) return
    const geos = list.map((o) => {
      o.updateMatrix()
      // Retain shared vertices. Only create a sequential index for the
      // occasional unindexed part mixed into an indexed group.
      const geometry = o.geometry.clone().applyMatrix4(o.matrix)
      if (!geometry.index)
        geometry.setIndex(Array.from({ length: geometry.attributes.position.count }, (_, i) => i))
      return geometry
    })
    const geo = mergeGeometries(geos)
    if (geo) {
      if (fixture) indexFixture(geo, geos)
      g.remove(...list)
      mesh(g, geo, ma)
    }
  })
}

// Combine same-sized stitches in the same local coordinate system.
// Keep the stitches instanced and the garment as their interaction target.
export function combineStitches(parent: Parent) {
  const byMaterial = new Map<M, Map<string, T.InstancedMesh[]>>()
  for (const o of parent.children) {
    if (!(o instanceof T.InstancedMesh) || !(o.geometry instanceof T.CapsuleGeometry)) continue
    let sets = byMaterial.get(o.material)
    if (!sets) byMaterial.set(o.material, (sets = new Map()))
    const key = JSON.stringify(o.geometry.parameters)
    const group = sets.get(key) ?? []
    group.push(o)
    sets.set(key, group)
  }
  for (const sets of byMaterial.values())
    for (const list of sets.values()) {
      if (list.length < 2) continue
      const first = list[0]
      const combined = new T.InstancedMesh(
        first.geometry,
        first.material,
        list.reduce((n, o) => n + o.count, 0),
      )
      combined.receiveShadow = true
      let offset = 0
      for (const part of list) {
        combined.instanceMatrix.array.set(part.instanceMatrix.array, offset)
        offset += part.count * 16
        parent.remove(part)
      }
      parent.add(combined)
    }
}
