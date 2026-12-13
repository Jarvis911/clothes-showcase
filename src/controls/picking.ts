import * as T from 'three'
import type { Action } from '../scene/model'

// A nearby opaque surface occludes the room behind it. Test candidate
// spheres front to back before spending time on triangles and instances.
export function createPicker(root: T.Group, camera: T.Camera) {
  const caster = new T.Raycaster()
  const sphere = new T.Sphere()
  const pointer = new T.Vector2()
  const intersections: T.Intersection[] = []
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
      mesh.raycast(caster, intersections)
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
