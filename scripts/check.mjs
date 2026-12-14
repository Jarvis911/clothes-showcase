import assert from 'node:assert/strict'
import { createServer } from 'vite'
import * as T from 'three'

// Exercise the actual scene graph without a GPU. Texture painting and
// shader compilation are exercised separately by the browser checks.
let saved = '{broken'
globalThis.localStorage = {
  getItem: () => saved,
  setItem: (_, value) => {
    saved = value
  },
}
globalThis.window = { setTimeout: () => 0 }
const server = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
  plugins: [
    {
      name: 'geometry-only',
      transform(code, id) {
        if (id.endsWith('ProceduralFabricMaps.ts'))
          return (
            code.slice(0, code.indexOf('export function canvas')) +
            'export const canvas=()=>null, label=()=>null, surface=()=>null, fabricMaps=()=>new Proxy({},{get:()=>null})'
          )
      },
    },
  ],
})
try {
  const store = await server.ssrLoadModule('/src/store.ts')
  const {
    get,
    set,
    mode,
    selectFabric,
    selectLook,
    selectTop,
    selectBottom,
    items,
    add,
    parseBag,
    resetView,
  } = store
  assert.deepEqual(get().bag, [])
  for (const raw of ['null', '{}', '[null,{},{"price":-1}]']) assert.deepEqual(parseBag(raw), [])
  assert.equal(items()[0].name, 'Lace Cami')
  for (const [i, [, top, shorts]] of store.looks.entries()) {
    selectLook(i)
    selectFabric('top', top)
    selectFabric('shorts', shorts)
    assert.equal(get().look, i)
  }
  selectLook(6)
  selectFabric('top', 0)
  selectFabric('shorts', 0)
  add(...items())
  assert.deepEqual(parseBag(saved), get().bag)
  assert.equal(
    get().bag.reduce((n, i) => n + i.price, 0),
    148,
  )
  selectFabric('top', 1)
  assert.equal(get().bag[0].shade, 'Ice Blue')
  mode('Walk')
  const start = get().reset
  mode('Inspect')
  assert.equal(get().inspectWalk, true)
  mode('Walk')
  assert.equal(get().reset, start)
  set({ height: 0.12 })
  resetView()
  assert.equal(get().height, 0)
  mode('Studio')
  const { build } = await server.ssrLoadModule('/src/scene/BoutiqueRoom.tsx')
  const model = await server.ssrLoadModule('/src/scene/model.ts')
  const { createPicker } = await server.ssrLoadModule('/src/controls/picking.ts')
  const { createViewFilter } = await server.ssrLoadModule('/src/scene/viewFilter.ts')
  const { detailFilter, motionBudget } = await server.ssrLoadModule('/src/scene/performance.ts')
  const root = build()
  const actions = []
  function step(count = 1) {
    for (let i = 0; i < count; i++) {
      model.m.update()
      for (const animate of model.frames) animate(1 / 60, i / 60)
    }
    root.updateMatrixWorld(true)
  }
  step()
  root.traverse((o) => {
    if (o.userData.action) actions.push(o.userData.action)
    if (o.material?.isMeshPhysicalMaterial) assert.equal(o.material.transmission, 0)
  })
  if (process.argv.includes('--profile')) {
    const { profile } = await import('./profile.mjs')
    profile({ root, step, createPicker, createViewFilter, actions, set, get })
  }
  const name = (a) => (typeof a.name === 'function' ? a.name() : a.name)
  function find(title) {
    const a = actions.find((a) => name(a) === title)
    assert.ok(a, title)
    return a
  }
  const products = new Set()
  const visibleActions = () => {
    const names = new Set()
    root.traverseVisible((o) => {
      const a = o.userData.action
      if (!a) return
      names.add(name(a))
      if (a.item) products.add(a.item().name)
    })
    return names
  }
  for (const cut of Object.keys(store.tops))
    for (const bottom of Object.keys(store.bottoms)) {
      selectTop(cut)
      selectBottom(bottom)
      step()
      const names = visibleActions()
      for (const [key, label] of Object.entries({
        camisole: 'Floral lace camisole',
        blouse: 'Off-shoulder dot blouse',
        halter: 'Swiss-dot lace halter',
        organza: 'Sheer puff top',
        sash: 'Polka-dot sash blouse',
        tailored: 'Button-front set',
        ruche: 'Ruched button blouse',
      }))
        assert.equal(names.has(label), cut === key, label)
      assert.equal(names.has('Mini shoulder bag'), cut === 'tailored')
      assert.equal(names.has('Satin bow'), cut === 'blouse' || cut === 'sash')
      assert.equal(names.has('Unfasten pearl clasp'), cut === 'halter')
      assert.equal(names.has('Pleated skirt'), bottom === 'skirt')
      assert.equal(names.has('Denim mini'), bottom === 'mini')
      assert.equal(names.has('Raw-hem denim shorts'), bottom === 'shorts')
      assert.equal(names.has('Unzip fly'), bottom === 'shorts')
      assert.equal(items()[0].name, store.tops[cut].name)
      assert.equal(items()[1].name, store.bottoms[bottom].name)
    }
  selectLook(5)
  step()
  assert.equal(products.size, 43)
  assert.equal(model.hotspots.length, 6)
  const camera = new T.PerspectiveCamera(38, 1160 / 750, 0.003, 30)
  const pose = store.cameraViews['Studio angle']
  const center = new T.Vector3(0, pose.focus, 0)
  camera.position.setFromSphericalCoords(pose.distance, Math.PI / 2 - pose.pitch, pose.yaw).add(center)
  camera.lookAt(center)
  camera.updateMatrixWorld()
  // Motion sampling never leaves a scaled-down still frame on screen.
  const moving = camera.clone()
  const quality = motionBudget()
  for (let i = 0; i < 5; i++) {
    moving.position.x += 0.02
    moving.updateMatrixWorld()
    assert.equal(quality(moving, 1 / 30, true), i >= 3)
  }
  assert.equal(quality(moving, 1 / 30, true), false)
  function advance(dt) {
    moving.position.x += 0.01
    moving.updateMatrixWorld()
    return quality(moving, dt, true)
  }
  assert.equal(advance(10), false) // first frame after a long idle
  for (const dt of [0.03, 0.03, 0.016, 0.03, 0.03]) assert.equal(advance(dt), false)
  assert.equal(advance(0.06), true)
  assert.equal(quality(moving, 1 / 30, false), false)
  const softwareBudget = motionBudget(true)
  assert.equal(softwareBudget(moving, 1, false), false)
  advance(0.016)
  assert.equal(softwareBudget(moving, 0.016, true), true)
  assert.equal(softwareBudget(moving, 0.016, true), false)
  const lod = detailFilter()
  const base = new Map()
  root.traverseVisible((o) => {
    if (o.isMesh) base.set(o, o.geometry)
  })
  lod.limit(root, camera)
  assert.ok([...base].some(([o, g]) => o.geometry !== g))
  lod.restore()
  for (const [o, g] of base) assert.equal(o.geometry, g)
  const grid = new T.Mesh(new T.PlaneGeometry(1, 1, 65, 21))
  grid.position.z = -3
  grid.updateMatrixWorld()
  const originalGrid = grid.geometry
  lod.limit(grid, camera, true)
  assert.equal(grid.geometry.index.count, 33 * 11 * 6)
  assert.equal(Math.max(...grid.geometry.index.array), 66 * 22 - 1)
  assert.equal(grid.geometry.attributes, originalGrid.attributes)
  lod.restore()
  assert.equal(grid.geometry, originalGrid)
  for (const cut of ['camisole', 'tailored', 'organza', 'ruche', 'sash', 'halter', 'blouse']) {
    selectTop(cut)
    step()
    const meshes = new Map()
    root.traverseVisible((o) => {
      if (o.isMesh) meshes.set(o, o.geometry)
    })
    const triangles = () =>
      [...meshes.keys()].reduce(
        (total, o) =>
          total +
          ((o.geometry.index?.count ?? o.geometry.attributes.position.count) *
            (o.isInstancedMesh ? o.count : 1)) /
            3,
        0,
      )
    lod.limit(root, camera)
    const still = triangles()
    lod.restore()
    lod.limit(root, camera, true)
    assert.ok(triangles() < still)
    lod.restore()
    for (const [o, g] of meshes) assert.equal(o.geometry, g)
  }
  const pick = createPicker(root, camera)
  assert.equal(name(pick(-0.08, 0.03).a), 'Off-shoulder dot blouse')
  selectLook(0)
  step()
  assert.equal(name(pick(-0.065, 0.02).a), 'Floral lace camisole')
  selectLook(6)
  step()
  assert.equal(name(pick(-0.08, 0.03).a), 'Swiss-dot lace halter')
  for (const { o, p, a } of model.hotspots) {
    if (['Satin bow', 'Ivory ribbon'].includes(name(a))) continue
    const point = o.localToWorld(new T.Vector3(...p)).project(camera)
    assert.ok(pick(point.x, point.y), name(a))
  }
  // Compare exact hits, including instanced details, with Three's complete
  // triangle traversal. Repeat on the animated geometry to test cache refresh.
  const all = []
  root.traverseVisible((o) => {
    if (o.isMesh && !o.userData.ignorePick) all.push(o)
  })
  // A portrait crop excludes the pedestal. Widening the view should bring
  // the pearls back without modifying visibility outside the render pass.
  const view = createViewFilter()
  const portrait = camera.clone()
  portrait.aspect = 390 / 844
  portrait.position
    .setFromSphericalCoords(pose.distance * 1.24, Math.PI / 2 - pose.pitch, pose.yaw)
    .add(center)
  portrait.lookAt(center)
  portrait.updateProjectionMatrix()
  portrait.updateMatrixWorld()
  const pearls = all.filter((o) => o.parent.userData.action === find('Draped pearls'))
  assert.equal(pearls.length, 3)
  function verifyView() {
    const visible = []
    root.traverseVisible((o) => visible.push(o.id))
    for (const eye of [portrait, camera]) {
      view.limit(root, eye)
      for (const chain of pearls) assert.equal(chain.visible, eye === camera)
      const projected = new T.Vector3()
      for (const o of all) {
        if (o.visible) continue
        const attr = o.geometry.attributes.position
        const transform = new T.Matrix4()
        for (let i = 0; i < (o.count ?? 1); i++) {
          if (o.isInstancedMesh) o.getMatrixAt(i, transform)
          for (let j = 0; j < attr.count; j += 13) {
            projected
              .fromBufferAttribute(attr, j)
              .applyMatrix4(transform)
              .applyMatrix4(o.matrixWorld)
              .project(eye)
            assert.ok(Math.max(Math.abs(projected.x), Math.abs(projected.y), Math.abs(projected.z)) >= 1)
          }
        }
      }
      view.restore()
      const restored = []
      root.traverseVisible((o) => restored.push(o.id))
      assert.deepEqual(restored, visible)
    }
  }
  verifyView()
  let boards
  root.traverse((o) => {
    if (o.userData.staticBoards) boards = o
  })
  const { instanceColor, instanceMatrix, count } = boards
  view.limit(root, camera)
  assert.ok(boards.count > 0 && boards.count < count)
  let board = 0
  for (let i = 0; i < boards.count; i++) {
    // A compacted run must retain the original grain shade for each plank.
    while (board < count && instanceColor.getX(board) !== boards.instanceColor.getX(i)) board++
    assert.ok(board < count)
    assert.deepEqual(
      instanceMatrix.array.slice(board * 16, board * 16 + 16),
      boards.instanceMatrix.array.slice(i * 16, i * 16 + 16),
    )
    board++
  }
  view.restore()
  assert.equal(boards.count, count)
  assert.equal(boards.instanceMatrix, instanceMatrix)
  assert.equal(boards.instanceColor, instanceColor)
  const ray = new T.Raycaster()
  const verifyPicking = () => {
    for (let i = 0; i < 36; i++) {
      const x = 0.17 * Math.sin(i * 5),
        y = 0.55 * Math.cos(i * 1.3)
      ray.setFromCamera(new T.Vector2(x, y), camera)
      let expected
      for (const h of ray.intersectObjects(all, false)) {
        let o = h.object
        while (o && !o.userData.action) o = o.parent
        if (o) {
          expected = h
          break
        }
        if (!h.object.material.transparent) break
      }
      const actual = pick(x, y)?.h
      assert.equal(actual?.object.id, expected?.object.id)
      assert.equal(actual?.instanceId, expected?.instanceId)
      if (actual) assert.ok(Math.abs(actual.distance - expected.distance) < 1e-7)
    }
  }
  verifyPicking()
  find('Unfasten pearl clasp').click()
  find('Draped pearls').click()
  step(6)
  verifyView()
  verifyPicking()
  find('Unzip fly').click()
  find('Undo waist button').click()
  assert.ok(!get().clasp && !get().zip && !get().button)
  find('Woven care label').click()
  assert.equal(get().panel, 'care')
  find('Raise blinds · Drag to adjust').drag(400, -900)
  assert.equal(get().blinds, 100)
  assert.equal(get().tilt, 90)
  find('Lift cloche · Pearl Choker').click()
  find('Pearl Choker').click()
  assert.equal(get().product.size, 'One size')
  find('Scan bag').click()
  assert.equal(get().panel, 'bag')
  find('Call stylist').click()
  assert.equal(get().panel, 'stylist')
  for (const a of actions) {
    a.pass?.()
    a.drag?.(5, -2)
    a.touch?.({ instanceId: 1, uv: new T.Vector2(0.2, 0.7) }, 0.25)
    a.click?.({ instanceId: 1 })
  }
  step(12)
  root.traverse((o) => {
    assert.ok(o.matrixWorld.elements.every(Number.isFinite))
    if (o.isInstancedMesh) assert.ok(o.instanceMatrix.array.every(Number.isFinite))
    if (o.isMesh) assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
  })
  // Compare late assembly with the complete scene used for lighting bakes.
  function inventory(scene) {
    let vertices = 0,
      meshes = 0,
      colors = 0
    scene.traverse((o) => {
      if (!o.isMesh) return
      meshes++
      const { position, color } = o.geometry.attributes
      vertices += position.count
      if (color) {
        assert.equal(color.count, position.count)
        colors += color.count
      }
    })
    return { vertices, meshes, colors }
  }
  const full = inventory(root)
  const pins = model.hotspots.length
  selectLook(0)
  const assembled = new Set()
  const lazy = build((part) => {
    assert.ok(!assembled.has(part))
    assembled.add(part)
  })
  const initial = inventory(lazy)
  assert.ok(initial.vertices < full.vertices && initial.meshes < full.meshes)
  for (let i = 0; i < 2; i++)
    for (const cut of Object.keys(store.tops))
      for (const bottom of Object.keys(store.bottoms)) {
        selectTop(cut)
        selectBottom(bottom)
        lazy.userData.prepareOutfit()
        model.m.update()
        for (const fn of model.frames) fn(1 / 60, 0)
        lazy.updateMatrixWorld(true)
      }
  assert.equal(assembled.size, 6)
  assert.equal(model.hotspots.length, pins)
  assert.deepEqual(inventory(lazy), full)
  console.log('Initial and full geometry', initial, full)
  console.log(
    'Passed shop, picking and scene checks for',
    products.size,
    'products and',
    actions.length,
    'interactive targets.',
  )
} finally {
  await server.close()
}
