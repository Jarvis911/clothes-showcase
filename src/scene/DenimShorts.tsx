import * as T from 'three'
import { Spring } from '../physics/ClothSolver'
import { mat } from '../shaders/FabricShaders'
import { get, items, say, set, tag, zip } from '../store'
import { label, rng } from '../textures/ProceduralFabricMaps'
import {
  P,
  PI,
  Parent,
  Surface,
  action,
  ball,
  batch,
  box,
  combineStitches,
  merge,
  cos,
  cyl,
  frames,
  group,
  m,
  pts,
  ring,
  sheet,
  sin,
  stitches,
  tube,
} from './model'
export function shorts(g: Parent) {
  const pants = group(g),
    rand = rng(928),
    cotton = mat('#f5eede')
  action(pants, {
    name: 'Raw-hem denim shorts',
    fabric: '3 × 1 cotton twill',
    info: '99% cotton  ·  1% elastane',
    item: () => items()[1],
  })
  const twill = (u: number, v: number, r = 0.0): P => {
    const a = u * PI,
      w = 0.145 + 0.054 * sin(v * 2.14) + 0.009 * v,
      d = 0.109 + 0.032 * sin(v * 2.29) + 0.007 * v
    const ripple =
      0.002 * cos(a * 16 + v * 9) * v +
      0.0028 * sin(v * 40 + a * 8 + sin(a * 13)) * v * (1 - u) ** 3 +
      0.0021 * cos(52 * v + a * 9) * v * v
    const y =
      1.159 -
      0.225 * v -
      0.014 * cos(a) -
      v ** 5 * (0.037 * sin(a * 2.7) + 0.006 * sin(18 * a) + 0.002 * sin(40 * a))
    return [
      (w + r + ripple) * sin(a),
      y,
      (d + r + ripple) * cos(a) - 0.005 - 0.062 * Math.abs(cos(a)) ** 18 * v ** 4,
    ]
  }
  const patch = (u: number, v: number, r = 0.0) => twill(u, v, r)
  function seam(o: Parent, f: (t: number) => P) {
    const p = pts(40, f)
    tube(o, m.bind, 0.00125, p, 50)
    stitches(
      o,
      p.map(([x, y, z], i) => [x + 0.0016 * sin(i * 0.078), y, z + 0.0016 * Math.sign(z)]),
      m.thread,
      0.0031,
      0.00034,
    )
  }
  for (const s of [-1, 1]) {
    const side = group(pants)
    side.scale.x = s
    sheet(side, m.jean, 128, 52, twill, [2.45, 1.2])
    sheet(side, m.jean, 80, 9, (u, v) => twill(u, v * 0.139, 0.003), [2.25, 0.2])
    for (const v of [0.011, 0.028, 0.112, 0.131]) seam(side, (t) => twill(t, v, 0.0045))
    for (const u of [0.48, 0.489, 0.501]) seam(side, (t) => twill(u, 0.14 + 0.86 * t, 0.001))
    for (const u of s === 1 ? [0.135, 0.59, 0.991] : [0.135, 0.59]) {
      sheet(
        side,
        m.jean,
        7,
        18,
        (i, j) => patch(u + 0.019 * i, j * 0.18, 0.006 + 0.004 * sin(PI * j)),
        [0.08, 0.2],
      )
      for (const i of [0.002, 0.017])
        stitches(
          side,
          pts(14, (j) => twill(u + i, j * 0.18, 0.0068 + 0.004 * sin(PI * j))),
        )
    }
    // Scoop pocket facing and coin pocket
    const pocket: Surface = (u, v) =>
      patch(0.192 + 0.286 * u, 0.142 + v * (0.235 * sin(u * PI * 0.62) ** 0.6), 0.003)
    sheet(side, m.jean, 40, 10, pocket, [0.64, 0.3])
    for (const v of [1, 0.92]) seam(side, (t) => pocket(t, v))
    if (s === 1) {
      sheet(
        side,
        m.jean,
        18,
        10,
        (u, v) => twill(0.287 + u * 0.13, 0.222 + v * 0.138, 0.006),
        [0.36, 0.21],
      )
      for (const v of [0.228, 0.249]) seam(side, (t) => twill(0.287 + t * 0.13, v, 0.007))
    }
    for (const [u, v] of [
      [0.199, 0.167],
      [0.46, 0.36],
      [0.32, 0.24],
    ]) {
      const p = twill(u, v, 0.008)
      ball(side, m.brass, ...p, 0.004)
      ball(side, m.silver, ...twill(u, v, 0.01), 0.0025)
    }
    const back: Surface = (u, v) =>
      patch(0.634 + 0.269 * u, 0.293 + v * (0.4 + 0.09 * (1 - Math.abs(2 * u - 1))), 0.003)
    sheet(side, m.jean, 28, 20, back, [0.74, 0.6])
    for (const d of [0.01, 0.05]) {
      for (const i of [d, 1 - d]) seam(side, (t) => back(i, t))
      seam(side, (t) => back(t, 1 - d))
      seam(side, (t) => back(t, d))
    }
    seam(side, (t) => patch(0.5 + 0.5 * t, 0.16 + 0.11 * t, 0.002))
    for (let j = 0; j < 5; j++) {
      const thread = new T.CatmullRomCurve3([
        new T.Vector3(),
        new T.Vector3(0.09, -0.35, 0.15),
        new T.Vector3(-0.11 * rand(), -0.75, 0.23),
        new T.Vector3(rand() * 0.52 - 0.26, -0.98, 0.28),
      ])
      const b = batch(
        side,
        new T.TubeGeometry(thread, 6, 0.012, 4),
        j % 3 ? cotton : m.bind,
        172,
        (o, i) => {
          const u = rand(),
            v = i < 25 ? 0.96 + rand() * 0.04 : 1
          const len = 0.004 + rand() ** 2 * (0.009 + 0.043 * sin(17 * u) ** 4)
          o.position.set(...twill(u, v, 0.001))
          o.rotation.y = u * PI
          o.rotateZ((rand() - 0.5) * (i < 40 ? 2.9 : 0.87))
          o.scale.set(0.032, len, 0.032)
        },
      )
      b.castShadow = true
    }
    for (let i = 0; i < 11; i++)
      tube(
        side,
        cotton,
        0.00048,
        pts(12, (t) =>
          twill(0.2 + 0.12 * t, 0.81 + 0.026 * sin(3 * t) + i * 0.005 + rand() * 0.006, 0.0025),
        ),
        14,
        4,
      )
    // Keep the baked denim vertex order intact.
    merge(side, (o) => o.material !== m.jean)
    combineStitches(side)
  }
  const fly = group(pants),
    slide = new Spring(1, 118, 19)
  const cover = sheet(
    fly,
    m.jean,
    12,
    30,
    (u, v) => twill(0.002 + 0.061 * u, 0.14 + 0.48 * v, 0.004),
    [0.16, 0.57],
  )
  for (const u of [0.05, 0.058])
    seam(fly, (t) => twill(u * Math.min(1, Math.sqrt(1 - t) * 2.1), 0.14 + 0.48 * t, 0.006))
  const flyFacing = sheet(
    fly,
    m.jean,
    10,
    19,
    (u, v) => [(u - 0.5) * 0.029, 1.111 - 0.111 * v, 0.137 + 0.012 * sin(v * 2.46)],
    [0.16, 0.51],
  )
  const pull = group(fly)
  box(pull, m.brass, 0, -0.007, 0.003, 0.008, 0.017, 0.004, 0.0015)
  ring(pull, m.silver, 0, -0.016, 0.003, 0.003, 0.001, false)
  const teeth = batch(fly, new T.BoxGeometry(0.003, 0.0016, 0.002), m.brass, 86, () => {})
  const button = group(pants, 0, 1.128, 0.121)
  cyl(button, m.silver, 0, 0, 0, 0.01, 0.006).rotation.x = PI / 2
  ring(button, m.brass, 0, 0, 0.003, 0.0083, 0.0007, false)
  const logo = mat('#ded9cf', { map: label(['R'], '#dbcdbb', '#59493c', 128, 128), metalness: 0.55 })
  meshLogo()
  function meshLogo() {
    const o = box(button, logo, 0, 0, 0.0031, 0.01, 0.01, 0.0005)
    o.castShadow = false
  }
  action(button, {
    name: () => (get().button ? 'Undo waist button' : 'Fasten waist button'),
    click: () => {
      set({ button: !get().button })
      say(get().button ? 'Button fastened' : 'Button undone')
    },
  })
  action(
    fly,
    {
      name: () => (get().zip ? 'Unzip fly' : 'Zip fly'),
      click: zip,
      info: 'Brass teeth  ·  Twin needle J-stitch',
    },
    [0.013, 1.076, 0.157],
  )
  const matrix = new T.Matrix4()
  let previousSlide = -1
  frames.push((dt) => {
    const t = slide.step(+get().zip, dt)
    button.position.x = T.MathUtils.damp(button.position.x, get().button ? 0 : 0.028, 11, dt)
    if (Math.abs(previousSlide - t) < 0.0001) return
    previousSlide = t
    cover.position.x = (1 - t) * 0.018
    flyFacing.position.x = (1 - t) * 0.035
    for (let j = 0; j < 86; j++) {
      const v = j / 86,
        split = Math.max(0, 1 - t - v)
      matrix.makeTranslation(
        (j % 2 ? 1 : -1) * (0.0019 + 0.017 * split),
        1.108 - v * 0.113,
        0.134 + 0.008 * sin(v * 2.8),
      )
      teeth.setMatrixAt(j, matrix)
    }
    teeth.instanceMatrix.needsUpdate = true
    teeth.boundingSphere = null
    pull.position.set(-0.005, 1.108 - (1 - t) * 0.112, 0.14 + 0.008 * sin((1 - t) * 2.8))
  })
  const care = group(pants, 0, 1.175, -0.114)
  const satin = mat('#ffffff', {
    map: label(['Atelier Rosée', 'S    /    36', '99% COTTON', '1% ELASTANE', 'WASH COLD']),
    side: T.DoubleSide,
  })
  box(care, satin, 0, 0.029, 0, 0.054, 0.058, 0.0015).rotation.y = PI
  stitches(care, [
    [-0.026, 0.005, -0.001],
    [0.026, 0.005, -0.001],
  ])
  let hover = 0
  action(care, { name: 'Woven care label', click: tag, touch: () => (hover = 1.7) })
  frames.push((dt) => {
    hover -= dt
    care.visible = get().cut !== 'camisole'
    care.rotation.x = T.MathUtils.damp(care.rotation.x, get().tag || hover > 0 ? -0.1 : -2.93, 10, dt)
  })
}
