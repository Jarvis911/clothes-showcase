import * as T from 'three'

// Three's sphere can surround a lot of empty space around long objects like
// the pearl strands. Reject a draw only when its actual bounds miss the view.
// Work in mesh space so rotating a long narrow prop doesn't inflate its box.
export function createViewFilter() {
  const projection = new T.Matrix4(),
    local = new T.Matrix4(),
    instance = new T.Matrix4()
  const frustum = new T.Frustum(),
    world = new T.Frustum()
  const hidden: T.Mesh[] = []
  const bounds = new WeakMap<T.InstancedMesh, { version: number; boxes: T.Box3[] }>()
  const box = new T.Box3()
  function inView(mesh: T.Mesh) {
    const g = mesh.geometry
    if (!g.boundingBox) g.computeBoundingBox()
    local.multiplyMatrices(projection, mesh.matrixWorld)
    frustum.setFromProjectionMatrix(local)
    if (!(mesh instanceof T.InstancedMesh)) {
      const sway = mesh.userData.sway
      return frustum.intersectsBox(
        sway ? box.copy(g.boundingBox!).expandByScalar(0.037 * Math.abs(sway.value)) : g.boundingBox!,
      )
    }
    // Reuse local bounds until the instances move. Check small runs together
    // without changing instance IDs, picking, or GPU buffers.
    let entry = bounds.get(mesh)
    if (!entry) {
      entry = { version: -1, boxes: [] }
      bounds.set(mesh, entry)
    }
    if (entry.version !== mesh.instanceMatrix.version) {
      for (let i = 0; i < mesh.count; i++) {
        const run = (entry.boxes[i >> 4] ??= new T.Box3())
        if ((i & 15) === 0) run.makeEmpty()
        mesh.getMatrixAt(i, instance)
        run.union(box.copy(g.boundingBox!).applyMatrix4(instance))
      }
      entry.version = mesh.instanceMatrix.version
    }
    for (const run of entry.boxes) if (frustum.intersectsBox(run)) return true
    return false
  }
  function limit(root: T.Object3D, camera: T.Camera) {
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    world.setFromProjectionMatrix(projection)
    root.traverseVisible((o) => {
      if (!(o instanceof T.Mesh) || o.children.length || !o.frustumCulled) return
      if (!world.intersectsObject(o) || !inView(o)) {
        o.visible = false
        hidden.push(o)
      }
    })
  }
  function restore() {
    for (const o of hidden) o.visible = true
    hidden.length = 0
  }
  return { limit, restore }
}
