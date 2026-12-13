import * as T from 'three'
import type { Action } from '../scene/model'

const blockSize = 96 * 3
// Partition in triangle order, preserving the original index, face ID,
// interpolated UV and normal. Refresh only buffers that have actually moved.
const cache = new WeakMap<T.BufferGeometry, { version: number; boxes: T.Box3[] }>()
function triangleBlocks(g: T.BufferGeometry) {
  const pos = g.attributes.position as T.BufferAttribute
  const index = g.index?.array
  const count = index?.length ?? pos.count
  const state = cache.get(g) ?? { version: -1, boxes: [] }
  if (state.version !== pos.version) {
    const p = pos.array
    for (let i = 0, b = 0; i < count; i += blockSize, b++) {
      const box = (state.boxes[b] ??= new T.Box3())
      const end = Math.min(count, i + blockSize)
      let x0 = Infinity,
        y0 = Infinity,
        z0 = Infinity,
        x1 = -Infinity,
        y1 = -Infinity,
        z1 = -Infinity
      for (let j = i; j < end; j++) {
        const k = (index ? index[j] : j) * 3
        x0 = Math.min(x0, p[k])
        y0 = Math.min(y0, p[k + 1])
        z0 = Math.min(z0, p[k + 2])
        x1 = Math.max(x1, p[k])
        y1 = Math.max(y1, p[k + 1])
        z1 = Math.max(z1, p[k + 2])
      }
      box.min.set(x0, y0, z0)
      box.max.set(x1, y1, z1)
    }
    state.version = pos.version
    cache.set(g, state)
  }
  return state.boxes
}

export function createPicker(root: T.Group, camera: T.Camera) {
  const caster = new T.Raycaster()
  const sphere = new T.Sphere()
  const pointer = new T.Vector2()
  const inverse = new T.Matrix4()
  const local = new T.Ray()
  const intersections: T.Intersection[] = []
  const instance = new T.Matrix4()
  const proxy = new T.Mesh()
  // Check each instance's local bounds before paying for its world
  // transform and full triangle test. This matters on the stitched hems.
  function instances(mesh: T.InstancedMesh) {
    const g = mesh.geometry
    if (!g.boundingSphere) g.computeBoundingSphere()
    proxy.geometry = g
    proxy.material = mesh.material
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, instance)
      sphere.copy(g.boundingSphere!).applyMatrix4(instance)
      if (!local.intersectsSphere(sphere)) continue
      proxy.matrixWorld.multiplyMatrices(mesh.matrixWorld, instance)
      const start = intersections.length
      proxy.raycast(caster, intersections)
      for (let j = start; j < intersections.length; j++) {
        intersections[j].instanceId = i
        intersections[j].object = mesh
      }
    }
  }
  function exact(mesh: T.Mesh) {
    local.copy(caster.ray).applyMatrix4(inverse.copy(mesh.matrixWorld).invert())
    if (mesh instanceof T.InstancedMesh) return instances(mesh)
    const g = mesh.geometry
    const count = g.index?.count ?? g.attributes.position.count
    const { start, count: length } = g.drawRange
    if (
      count < blockSize * 3 ||
      start !== 0 ||
      length !== Infinity ||
      mesh.raycast !== T.Mesh.prototype.raycast
    )
      return mesh.raycast(caster, intersections)
    const blocks = triangleBlocks(g)
    try {
      for (let i = 0; i < blocks.length; i++) {
        if (!local.intersectsBox(blocks[i])) continue
        g.setDrawRange(i * blockSize, blockSize)
        mesh.raycast(caster, intersections)
      }
    } finally {
      g.setDrawRange(start, length)
    }
  }

  return function pick(x: number, y: number) {
    caster.setFromCamera(pointer.set(x, y), camera)
    const ray = caster.ray
    const candidates: { mesh: T.Mesh; near: number }[] = []
    root.traverseVisible((mesh) => {
      if (!(mesh instanceof T.Mesh) || mesh.userData.ignorePick) return
      const bounds = mesh instanceof T.InstancedMesh ? mesh : mesh.geometry
      if (!bounds.boundingSphere) bounds.computeBoundingSphere()
      sphere.copy(bounds.boundingSphere!).applyMatrix4(mesh.matrixWorld)
      if (ray.intersectsSphere(sphere))
        candidates.push({ mesh, near: sphere.center.distanceTo(ray.origin) - sphere.radius })
    })
    candidates.sort((a, b) => a.near - b.near)
    let distance = Infinity
    let result: { a: Action; h: T.Intersection; direction: T.Vector3 } | undefined
    for (const { mesh, near } of candidates) {
      if (near > distance) break
      intersections.length = 0
      exact(mesh)
      if (!intersections.length) continue
      let action: Action | undefined
      for (let o: T.Object3D | null = mesh; o && !action; o = o.parent) action = o.userData.action
      if (!action && !Array.isArray(mesh.material) && mesh.material.transparent) continue
      for (const h of intersections) {
        if (h.distance >= distance) continue
        distance = h.distance
        result = action ? { a: action, h, direction: ray.direction } : undefined
      }
    }
    return result
  }
}
