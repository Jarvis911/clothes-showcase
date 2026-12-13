import * as T from 'three'
import type { Reflector } from 'three/examples/jsm/objects/Reflector.js'

// A mirror sees only the bundle of reflected rays through its frame. Use
// the same resolution and texture coordinates as a full reflection, with
// a guard band for bilinear filtering. Keep the full view at the near plane.
export function mirrorWindow(mirror: Reflector) {
  const projection = new T.Matrix4(),
    local = new T.Matrix4(),
    crop = new T.Matrix4()
  const reflect = new T.Matrix4(),
    inverse = new T.Matrix4()
  const corner = new T.Vector4(),
    frustum = new T.Frustum()
  const hidden: T.Mesh[] = []
  const target = mirror.getRenderTarget()
  const geometry = mirror.geometry
  geometry.computeBoundingBox()
  const { min, max } = geometry.boundingBox!
  function limit(scene: T.Scene, camera: T.Camera) {
    target.scissorTest = false
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    local.multiplyMatrices(projection, mirror.matrixWorld)
    let l = 1,
      r = -1,
      b = 1,
      t = -1
    for (let i = 0; i < 4; i++) {
      corner.set(i & 1 ? min.x : max.x, i & 2 ? min.y : max.y, 0, 1).applyMatrix4(local)
      if (corner.w < 0.01) return true
      const x = corner.x / corner.w,
        y = corner.y / corner.w
      l = Math.min(l, x)
      r = Math.max(r, x)
      b = Math.min(b, y)
      t = Math.max(t, y)
    }
    if (l >= r || b >= t) return false
    const { width: w, height: h } = target
    const left = Math.max(0, Math.floor(((1 - r) * w) / 2) - 2),
      right = Math.min(w, Math.ceil(((1 - l) * w) / 2) + 2)
    const bottom = Math.max(0, Math.floor(((b + 1) * h) / 2) - 2),
      top = Math.min(h, Math.ceil(((t + 1) * h) / 2) + 2)
    // The reflected camera reverses horizontal coordinates in a symmetric view.
    if (camera.projectionMatrix.elements[8] !== 0) return true
    target.scissor.set(left, bottom, right - left, top - bottom)
    target.scissorTest = true
    // Clip the *reflected scene* against the original camera. This keeps
    // meshes intersecting the frame, even if their centers lie outside.
    reflect
      .makeScale(1, 1, -1)
      .premultiply(mirror.matrixWorld)
      .multiply(inverse.copy(mirror.matrixWorld).invert())
    const sx = w / (right - left),
      sy = h / (top - bottom)
    crop
      .makeScale(sx, sy, 1)
      .setPosition((left + right - w) / (right - left), (h - top - bottom) / (top - bottom), 0)
    projection.multiply(reflect).premultiply(crop)
    frustum.setFromProjectionMatrix(projection)
    scene.traverseVisible((o) => {
      if (o instanceof T.Mesh && !frustum.intersectsObject(o)) {
        hidden.push(o)
        o.visible = false
      }
    })
    return true
  }
  function restore() {
    for (const o of hidden) o.visible = true
    hidden.length = 0
  }
  return { limit, restore }
}
