import * as T from 'three'

// Fixed camera, gestures and 60 Hz simulation steps. These timings measure
// CPU work only. The browser can exercise the actual GPU with ?benchmark=1.
export function profile({ root, step, createPicker, createViewFilter, actions, set, get }) {
  const camera = new T.PerspectiveCamera(38, 1365 / 703, 0.003, 30)
  const center = new T.Vector3(0, 1.292, 0)
  camera.position.setFromSphericalCoords(2.119, Math.PI / 2 - 0.102, 0.229).add(center)
  camera.lookAt(center)
  camera.updateMatrixWorld()
  const frustum = new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
  )
  const pick = createPicker(root, camera)

  const actionName = (a) => (typeof a.name === 'function' ? a.name() : a.name)
  let draws = 0,
    prims = 0,
    vertices = 0
  root.traverseVisible((o) => {
    if (!o.isMesh || !o.material.visible || (o.frustumCulled && !frustum.intersectsObject(o))) return
    const g = o.geometry
    const tri = ((g.index?.count ?? g.attributes.position.count) * (o.count ?? 1)) / 3
    const vs = g.attributes.position.count * (o.count ?? 1)
    draws++
    prims += tri
    vertices += vs
  })
  console.log({ draws, prims, vertices })

  function bench(name, fn, n = 120) {
    let a = []
    for (let i = 0; i < n + 20; i++) {
      const t = performance.now()
      fn(i)
      a.push(performance.now() - t)
    }
    a = a.slice(20).sort((a, b) => a - b)
    console.log(name, 'median', a[n / 2].toFixed(3), 'p95', a[Math.floor(0.95 * n)].toFixed(3))
  }
  bench('orbit CPU', () => step())
  const view = createViewFilter()
  bench('view filter CPU', () => {
    view.limit(root, camera)
    view.restore()
  })
  bench('picking', (i) => pick(0.15 * Math.sin(i), 0.4 * Math.cos(i * 31)))
  const lace = actions.filter((a) => actionName(a) === 'Swiss-dot lace halter')
  const wave = (i) => {
    if (i % 3 === 0) for (const a of lace) a.drag(i % 2 ? 3 : -3, 1)
    step()
  }
  bench('brushing both sides', wave)
  const original = get().clasp
  bench(
    'clasp',
    (i) => {
      if (i % 42 === 0) set({ clasp: !get().clasp })
      step()
    },
    80,
  )
  set({ clasp: original })
  step(90)
}
