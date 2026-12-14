import * as T from 'three'
import { mat } from '../shaders/FabricShaders'
import { get, items, tops, bottoms } from '../store'
import { canvas } from '../textures/ProceduralFabricMaps'
import {
  P,
  Parent,
  Surface,
  PI,
  cos,
  sin,
  tau,
  lerp,
  group,
  action,
  tube,
  sheet,
  merge,
  ball,
  frames,
  pts,
  m,
  box,
  ring,
  cyl,
} from './model'
import { silverDrop } from './Wardrobe'
type Form = (y: number, a: number) => P
const bell = (x: number) => Math.exp(-x * x)
const ease = T.MathUtils.smoothstep
function fabric() {
  return mat('#ffffff', {
    side: T.DoubleSide,
    roughness: 0.78,
    bumpMap: m.knit,
    bumpScale: 0.00046,
    sheen: 0.22,
    sheenColor: 0x514961,
  })
}
function puff(g: Parent, cloth: T.MeshPhysicalMaterial, edge: T.MeshPhysicalMaterial, sheer = false) {
  for (const sign of [-1, 1]) {
    const sleeve: Surface = (u, v) => {
      const a = u * tau,
        k = sin(a),
        c = cos(a),
        lift = Math.max(k, 0),
        full = sin(v * PI)
      const crinkle =
        0.0046 * sin(a * 28 + 1.6 * v + sin(5 * a + 4 * v) + 0.6 * sin(11 * a - v * 7)) +
        0.0022 * sin(a * 39 + 6 * v) +
        0.0013 * sin(a * 67 - 3 * v)
      const r =
        0.024 * full +
        crinkle * (1 - 0.18 * full) +
        0.002 * sin(39 * v + 2.8 * sin(a * 5 + v * 1.5)) +
        0.0018 * sin(14 * v + sin(a * 9 + v * 3))
      return [
        sign * (0.135 + 0.103 * v + 0.042 * k - 0.015 * lift * v + 0.02 * full + r * k * 0.42),
        1.523 - 0.053 * v + (k > 0 ? 0.115 : 0.059) * k + r * k + 0.009 * full,
        -0.004 + (0.133 - 0.044 * v + r) * c,
      ]
    }
    const layer = sheet(g, cloth, 132, 26, sleeve, [3, 1])
    if (sheer) layer.renderOrder = 2
    for (const side of [0, 1]) {
      const seam: Surface = (u, v) => {
        const a = u * tau,
          [x, y, z] = sleeve(u, side)
        const wave = (0.011 + 0.006 * sin(37 * a + side) + 0.003 * sin(69 * a)) * v
        return [
          x + sign * (side ? 1 : -1) * (0.011 * v + 0.004 * sin(a * 41) * v),
          y + wave * sin(a) - 0.003 * v,
          z + wave * cos(a),
        ]
      }
      sheet(g, edge, 168, 5, seam)
      tube(
        g,
        edge,
        0.0025,
        pts(144, (u) => sleeve(u, side)),
        166,
        5,
      )
      tube(
        g,
        edge,
        0.0011,
        pts(164, (u) => seam(u, 1)),
        170,
        4,
      )
    }
  }
}
// A folded shoulder strap travels over the sleeve and meets the two side gussets.
function shoulderBag(parent: Parent) {
  const bag = group(parent)
  const leather = mat('#140f16', {
    roughness: 0.41,
    side: T.DoubleSide,
    clearcoat: 0.22,
    bumpMap: m.knit,
    bumpScale: 0.00015,
  })
  const welt = mat('#3e3335', { roughness: 0.52 })
  const path = new T.CatmullRomCurve3(
    [
      [-0.219, 1.214, 0.126],
      [-0.202, 1.42, 0.154],
      [-0.18, 1.564, 0.131],
      [-0.181, 1.646, 0.061],
      [-0.19, 1.653, -0.04],
      [-0.197, 1.589, -0.13],
      [-0.212, 1.413, -0.142],
      [-0.224, 1.21, -0.122],
    ].map(([x, y, z]) => new T.Vector3(x, y, z)),
  )
  const strap: Surface = (u, v) => {
    const p = path.getPoint(u)
    return [p.x + (v - 0.5) * 0.036, p.y, p.z]
  }
  sheet(bag, leather, 90, 6, strap)
  for (const v of [0.06, 0.94])
    tube(
      bag,
      welt,
      0.0012,
      pts(82, (u) => strap(u, v)),
      92,
      5,
    )
  for (let i = 0; i < 7; i++) {
    const [x, y, z] = strap(0.05 + i * 0.038, 0.5)
    ring(bag, m.silver, x, y, z + 0.002, 0.0042, 0.001, false)
  }
  const purse = group(bag, -0.22, 1.19, 0)
  box(purse, leather, 0, 0, 0, 0.082, 0.162, 0.268, 0.022)
  box(purse, leather, -0.034, 0.025, 0, 0.025, 0.117, 0.265, 0.011)
  for (const side of [-1, 1]) {
    ring(purse, m.silver, 0, 0.058, 0.136 * side, 0.021, 0.0024, false)
    box(purse, leather, 0, 0.03, 0.136 * side, 0.034, 0.065, 0.006, 0.003)
    ball(purse, m.silver, 0, 0.018, 0.14 * side, 0.004)
    tube(purse, welt, 0.0016, [
      [-0.036, 0.067, 0.123 * side],
      [-0.037, -0.054, 0.124 * side],
      [0, -0.074, 0.125 * side],
      [0.037, -0.059, 0.124 * side],
      [0.037, 0.068, 0.122 * side],
    ])
  }
  box(purse, m.silver, -0.05, -0.023, 0, 0.005, 0.018, 0.036, 0.003)
  merge(purse)
  merge(bag)
  action(bag, {
    name: 'Mini shoulder bag',
    fabric: 'Black leather',
    info: 'Silver eyelets  ·  Included with button set',
    item: () => items()[0],
  })
  return bag
}
export function buttonTop(g: Parent, body: Form) {
  const cloth = fabric(),
    trim = fabric()
  const outline = mat('#282426', { roughness: 0.42 })
  // The neckline opens into a V. Both overlapping facings use the same contour as the body.
  const neck = (a: number) =>
    1.495 + 0.018 * sin(a) ** 2 - 0.108 * bell(a / 0.173) + 0.016 * Math.max(0, -cos(a))
  function fit(a: number, y: number, pad = 0): P {
    const [x, , z] = body(y, a)
    const c = cos(a),
      s = sin(a),
      hip = 1 - ease(y, 1.071, 1.214),
      front = Math.max(0, c)
    const gather =
      bell((y - neck(a)) / 0.047) *
      (0.0039 * sin(54 * a + y * 18 + sin(7 * a)) + 0.0017 * sin(85 * a - y * 8))
    const tension = bell((y - 1.27) / 0.127) * sin(97 * y + 6 * cos(a * 3) + sin(41 * y)) * s * s
    const r =
      0.01 +
      pad +
      gather +
      0.0031 * tension +
      0.00057 * sin(33 * a + 11 * y + sin(5 * a + 19 * y)) +
      0.0014 * sin(123 * y + sin(9 * a + y * 19) + 13 * a) * bell((y - 1.236) / 0.115) +
      0.00055 * sin(67 * a - 6 * y)
    return [
      x + (r + 0.026 * hip) * s,
      y,
      z + (r + 0.049 * hip) * c + 0.031 * front ** 16 * bell((y - 1.414) / 0.078),
    ]
  }
  const hem = (a: number) => 1.047 + 0.019 * sin(a) ** 2
  const face: Surface = (u, v) => {
    const a = tau * (u - 0.5)
    return fit(a, lerp(neck(a), hem(a), v))
  }
  sheet(g, cloth, 228, 78, face)
  for (const v of [0, 1])
    tube(
      g,
      trim,
      0.0022,
      pts(220, (u) => face(u, v)),
      228,
      6,
    )
  for (const sign of [-1, 1]) {
    const front: Surface = (u, v) => {
      const a = sign * (0.14 + 0.018 * sin(8 * u)) * v
      const t = 1.49 - 0.443 * u
      const shift = 0.265 * ease(t, 1.385, 1.492)
      return fit(a + sign * shift, t, 0.004 + 0.0014 * sin(PI * v) + 0.0008 * sin(71 * u) * v)
    }
    sheet(g, trim, 86, 10, front)
    for (const v of [0.09, 0.93])
      tube(
        g,
        trim,
        0.001,
        pts(76, (u) => front(u, v)),
        86,
        5,
      )
    sheet(g, cloth, 126, 6, (u, v) => {
      const [x, y, z] = front(u, 1)
      return [x + sign * (0.009 + 0.003 * sin(117 * u)) * v, y, z + v * (0.004 + 0.005 * sin(139 * u))]
    })
    tube(
      g,
      trim,
      0.0011,
      pts(78, (u) => fit(sign * (0.76 - 0.17 * sin(u * PI)), lerp(1.452, 1.057, u), 0.001)),
      80,
      5,
    )
  }
  for (const y of [1.487, 1.44, 1.382, 1.313, 1.244, 1.175, 1.106]) {
    const a = y > 1.39 ? 0.265 * ease(y, 1.385, 1.492) + 0.065 : 0
    const [x, , z] = fit(a, y, 0.009)
    cyl(g, m.pearl, x, y, z, 0.009, 0.004, 0.009, 24).rotation.x = PI / 2
    ring(g, outline, x, y, z + 0.002, 0.0084, 0.0014, false)
    for (const side of [-1, 1]) ball(g, m.silver, x + side * 0.002, y, z + 0.0025, 0.00094)
  }
  puff(g, cloth, trim)
  merge(g)
  silverDrop(g, body)
  const bag = shoulderBag(g)
  action(g, {
    name: () => (get().cut === 'tailored' ? 'Button-front set' : 'Ruched button blouse'),
    fabric: 'Gathered cotton',
    info: 'Puff sleeves  ·  Rolled placket  ·  Pearl buttons',
    item: () => items()[0],
  })
  let last = ''
  frames.push(() => {
    const { cut, top } = get()
    if (last === cut + top) return
    last = cut + top
    bag.visible = cut === 'tailored'
    cloth.color.set(tops[cut].palette[top])
    trim.color.copy(cloth.color).multiplyScalar(cut === 'tailored' ? 1.52 : 0.94)
  })
}

function tulle() {
  const mesh = canvas(
    384,
    384,
    (c) => {
      c.fillStyle = '#929292'
      c.fillRect(0, 0, 384, 384)
      for (let i = 0; i < 384; i += 3) {
        c.fillStyle = '#a3a3a3'
        c.fillRect(i, 0, 1, 384)
        c.fillRect(0, i, 384, 1)
      }
      c.fillStyle = '#fff'
      for (let j = 0; j < 8; j++)
        for (let i = 0; i < 7; i++) {
          c.beginPath()
          c.arc(((i + 0.25 + 0.5 * (j % 2)) * 384) / 7, 24 + j * 48, 8, 0, tau)
          c.fill()
        }
    },
    false,
  )
  return mat('#14182d', {
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.95,
    alphaMap: mesh,
    depthWrite: true,
    forceSinglePass: true,
    roughness: 0.82,
  })
}
export function organza(g: Parent, body: Form) {
  const cloth = fabric(),
    sheer = tulle(),
    satin = mat('#161323', { side: T.DoubleSide, roughness: 0.38, sheen: 0.34, sheenColor: 0x343046 })
  const join = (a: number) => 1.349 - 0.012 * cos(2 * a)
  const yoke: Surface = (u, v) => {
    const a = tau * (u - 0.5),
      c = cos(a),
      s = sin(a)
    const y = lerp(1.494 + 0.012 * s * s - 0.083 * bell(a / 0.46), join(a), v)
    const [x, , z] = body(y, a)
    const ruching = 0.003 * sin(22 * v + 9 * Math.abs(a) + 0.55 * sin(a * 6)) * bell(a / 0.94)
    const r = 0.012 + ruching + 0.002 * sin(24 * a + 3 * v)
    return [x + s * r, y, z + r * c + 0.023 * Math.max(c, 0) ** 14 * (1 - v)]
  }
  sheet(g, cloth, 186, 38, yoke)
  for (const v of [0, 1])
    tube(
      g,
      satin,
      0.0022,
      pts(190, (u) => yoke(u, v)),
      200,
      5,
    )
  const flare = (u: number, v: number, pad = 0): P => {
    const a = tau * (u - 0.5),
      w = sin(a),
      c = cos(a)
    const r =
      (0.006 + 0.009 * v) *
        (0.68 * sin(18 * a + 0.68 * sin(5 * a + v) + v) +
          0.43 * sin(11 * a - v) +
          0.28 * sin(28 * a + 2 * v + sin(a * 7 - v))) +
      0.003 * sin(a * 59 + v * 3) * (1 - v) ** 3 +
      pad
    const [x, , z] = yoke(u, 1)
    const f = ease(v, 0, 0.16)
    return [
      lerp(x, (0.157 + 0.105 * v + r) * w, f),
      join(a) - 0.351 * v + (0.007 * sin(12 * a) + 0.014 * w * w) * v ** 3,
      lerp(z, (0.128 + 0.091 * v + r) * c, f),
    ]
  }
  sheet(g, cloth, 196, 54, flare)
  tube(
    g,
    satin,
    0.0017,
    pts(196, (u) => flare(u, 1)),
    216,
    5,
  )
  sheet(
    g,
    sheer,
    202,
    9,
    (u, v) => {
      const [x, y, z] = flare(u, 1, 0.004 * sin(70 * tau * u) * v - 0.002)
      return [x, y - 0.022 * v + 0.006 * sin(34 * tau * u) * v, z]
    },
    [13, 0.34],
  )
  puff(g, sheer, satin, true)
  const [, y, z] = yoke(0.5, 0)
  const tie = group(g, 0, y - 0.008, z + 0.009)
  for (const sign of [-1, 1]) {
    sheet(tie, satin, 32, 6, (u, v) => {
      const t = sin(u * PI)
      return [
        sign * (0.004 + 0.042 * t),
        t * 0.012 + (v - 0.5) * (0.009 + 0.009 * t),
        0.004 + 0.009 * sin(tau * u),
      ]
    })
    sheet(tie, satin, 36, 7, (u, v) => [
      sign * (0.003 + 0.06 * u + 0.013 * (v - 0.5)),
      -(0.072 + sign * 0.008) * u + 0.006 * v * u ** 3,
      0.007 + 0.01 * sin(5 * u) - 0.023 * u * u + 0.002 * sin(6 * v),
    ])
  }
  ball(tie, satin, 0, 0, 0.004, 0.009, 0.009, 0.007)
  merge(tie)
  tube(
    g,
    satin,
    0.003,
    pts(180, (u) => yoke(u, 1)),
    192,
    5,
  )
  merge(g)
  silverDrop(g, body)
  action(g, {
    name: 'Sheer puff top',
    fabric: 'Swiss-dot organza',
    info: 'Gathered empire seam  ·  Satin bow  ·  Sheer flounce',
    item: () => items()[0],
  })
  let last = -1
  frames.push(() => {
    const { top } = get()
    if (top === last) return
    last = top
    cloth.color.set(tops.organza.palette[top])
    sheer.color.copy(cloth.color)
    satin.color.copy(cloth.color).multiplyScalar(0.6)
  })
}
export function denimMini(g: Parent) {
  const jean = mat('#9caabb', {
    side: T.DoubleSide,
    map: m.f.wash,
    normalMap: m.f.denimNormal,
    normalScale: new T.Vector2(0.68, 0.68),
    roughnessMap: m.f.twill,
  })
  const thread = mat('#ead7b2'),
    binding = mat('#616171')
  const fit = (a: number, v: number, pad = 0): P => {
    const r =
      0.0017 * sin(17 * a + 6 * v) +
      0.0014 * sin(36 * a - v) +
      0.002 * sin(60 * v + sin(a * 6)) * v * v +
      pad
    const h = 1 - (1 - v) ** 2.6
    return [
      (0.153 + 0.058 * h + r) * sin(a),
      1.145 - 0.258 * v - 0.012 * cos(a) + 0.003 * sin(15 * a) * v ** 5,
      (0.119 + 0.037 * h + r) * cos(a) - 0.006,
    ]
  }
  sheet(g, jean, 152, 54, (u, v) => fit(tau * u, v), [5, 1.42])
  for (const [lo, hi] of [
    [0, 0.124],
    [0.94, 1],
  ]) {
    sheet(g, jean, 152, 7, (u, v) => fit(tau * u, lerp(lo, hi, v), 0.003), [5, 0.15])
    for (const t of [lo, hi]) {
      tube(
        g,
        binding,
        0.002,
        pts(150, (u) => fit(tau * u, t, 0.003)),
        156,
        5,
      )
      tube(
        g,
        thread,
        0.00065,
        pts(150, (u) => fit(tau * u, t + (t === lo ? 0.012 : -0.012), 0.004)),
        156,
        4,
      )
    }
  }
  for (const sign of [-1, 1]) {
    for (const a of [0.017, 0.042])
      tube(
        g,
        thread,
        0.00078,
        pts(68, (v) => fit(sign * a, v, 0.002)),
        80,
        4,
      )
    for (const back of [false, true]) {
      const pocket = (u: number, v: number, pad = 0): P =>
        fit(
          sign * ((back ? 2.14 : 0.48) + u * 0.75),
          0.27 + 0.025 * sin(u * PI) + v * (0.48 - 0.07 * (2 * u - 1) ** 4),
          pad,
        )
      sheet(g, jean, 35, 17, (u, v) => pocket(u, v, 0.003), [0.72, 0.66])
      sheet(g, jean, 35, 6, (u, v) => pocket(u, 0.26 * v, 0.008), [0.72, 0.16])
      for (const v of [0.015, 0.26, 0.98]) {
        tube(
          g,
          binding,
          0.0022,
          pts(36, (u) => pocket(u, v, v > 0.5 ? 0.004 : 0.009)),
          44,
          5,
        )
        tube(
          g,
          thread,
          0.00078,
          pts(36, (u) => pocket(u, v - 0.028, v > 0.5 ? 0.005 : 0.009)),
          44,
          4,
        )
      }
      for (const u of [0, 1])
        tube(
          g,
          thread,
          0.0009,
          pts(26, (v) => pocket(u, v, 0.005)),
          28,
          4,
        )
      ball(g, m.brass, ...pocket(0.5, 0.16, 0.011), 0.006)
    }
  }
  ball(g, m.brass, ...fit(0, 0.059, 0.006), 0.007)
  merge(g)
  action(g, {
    name: 'Denim mini',
    fabric: 'Washed cotton twill',
    info: 'Patch pockets  ·  Double-stitched hem',
    item: () => items()[1],
  })
  frames.push(() => {
    jean.color.set(bottoms.mini.palette[get().shorts]).multiplyScalar(1.86)
    binding.color.copy(jean.color).multiplyScalar(0.31)
  })
}
