import * as T from 'three'
import { Spring } from '../physics/ClothSolver'
import { mat } from '../shaders/FabricShaders'
import { get, say, set } from '../store'
import { buttonTop, organza, denimMini } from './Collection'
import { camisole } from './Camisole'
import { polkaBlouse, pleatedSkirt } from './Wardrobe'
import { shorts } from './DenimShorts'
import { halter } from './LaceHalterTop'
import {
  P,
  PI,
  Parent,
  action,
  ball,
  batch,
  cos,
  cyl,
  frames,
  group,
  m,
  merge,
  mesh,
  pts,
  ring,
  sheet,
  sin,
  tau,
} from './model'
// Cross sections control the shoulder, sternum, rib cage and hip contours.
const profile = [
  [0.95, 0.186, 0.127, -0.01],
  [1.01, 0.193, 0.131, -0.013],
  [1.055, 0.182, 0.125, -0.012],
  [1.105, 0.158, 0.112, -0.009],
  [1.158, 0.132, 0.097, -0.003],
  [1.215, 0.116, 0.086, 0],
  [1.25, 0.117, 0.087, 0.001],
  [1.305, 0.125, 0.094, 0.002],
  [1.352, 0.141, 0.105, 0.004],
  [1.414, 0.162, 0.116, 0.005],
  [1.47, 0.171, 0.115, 0.002],
  [1.511, 0.185, 0.11, -0.002],
  [1.542, 0.206, 0.105, -0.004],
  [1.586, 0.232, 0.094, -0.006],
  [1.601, 0.234, 0.083, -0.007],
  [1.615, 0.222, 0.076, -0.008],
  [1.627, 0.168, 0.07, -0.008],
  [1.64, 0.106, 0.067, -0.006],
  [1.655, 0.079, 0.064, -0.005],
  [1.68, 0.068, 0.061, -0.003],
  [1.708, 0.064, 0.06, -0.002],
  [1.77, 0.061, 0.059, -0.001],
]
function section(y: number) {
  let i = 0
  while (i < profile.length - 2 && profile[i + 1][0] < y) i++
  const l = profile[i],
    r = profile[i + 1],
    u = (y - l[0]) / (r[0] - l[0])
  function at(k: number) {
    const b = l[k],
      c = r[k],
      d = profile[Math.min(i + 2, profile.length - 1)][k],
      a = profile[Math.max(i - 1, 0)][k]
    return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)))
  }
  return [at(1), at(2), at(3)] as const
}
export function body(y: number, a: number): P {
  const [width, depth, offset] = section(y)
  const x = width * sin(a),
    z = depth * cos(a) + offset
  const chest =
    0.082 *
    Math.exp(-(((Math.hypot(x, 0.013) - 0.079) / 0.075) ** 2 + ((y - 1.421) / 0.075) ** 2)) *
    Math.max(0, cos(a)) ** 0.36
  const shoulder = Math.exp(-(((y - 1.593) / 0.046) ** 2))
  const collar =
    Math.exp(-(((y - 1.582 - 0.11 * Math.abs(x)) / 0.011) ** 2)) * Math.min(1, Math.abs(x) * 11)
  const sternum = Math.exp(-((x / 0.037) ** 2) - ((y - 1.51) / 0.088) ** 2)
  const front = Math.max(0, cos(a))
  const navel = Math.exp(-((x / 0.01) ** 2) - ((y - 1.194) / 0.006) ** 2)
  return [
    x,
    y,
    z +
      chest +
      front * (0.008 * collar - 0.004 * sternum - 0.004 * navel + 0.012 * shoulder * sin(a) ** 2),
  ]
}
function jewelry(g: Parent) {
  const chain = group(g),
    turq = mat('#208d94', { roughness: 0.16, clearcoat: 1 })
  const pos = (t: number): P => {
    const a = (t - 0.5) * tau,
      k = Math.max(0, cos(a))
    const y = 1.653 - 0.16 * k ** 3 + 0.012 * Math.abs(sin(a * 2))
    const x = sin(a) * (0.081 + 0.067 * k),
      z = cos(a) * (0.075 + 0.082 * k ** 1.8)
    return [x, y, z]
  }
  const path = new T.CatmullRomCurve3(pts(130, pos).map((p) => new T.Vector3(...p)))
  batch(chain, new T.TorusGeometry(0.00225, 0.00052, 6, 10), m.silver, 152, (o, i) => {
    o.position.copy(path.getPointAt(i / 152))
    o.quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), path.getTangentAt(i / 152))
    o.rotateX(PI * 0.5 * (i % 2))
    o.scale.x = 1.55
  })
  for (const s of [-1, 1]) {
    for (let j = 1; j <= 7; j++) {
      const p = pos(0.5 + s * j * 0.024)
      ball(chain, j % 3 === 1 ? turq : j % 2 ? m.silver : m.pearl, ...p, j % 3 === 1 ? 0.0045 : 0.0032)
    }
    for (const n of [0.043, 0.082]) {
      const [x, y, z] = pos(0.5 + s * n),
        shape = new T.Shape()
      for (let j = 0; j < 10; j++) {
        const r = j % 2 ? 0.003 : 0.007
        shape[j ? 'lineTo' : 'moveTo'](r * sin((j * PI) / 5), r * cos((j * PI) / 5))
      }
      shape.closePath()
      mesh(
        chain,
        new T.ExtrudeGeometry(shape, { depth: 0.001, bevelSize: 0.0005, bevelThickness: 0.0006 }),
        m.silver,
        x,
        y - 0.005,
        z,
      )
    }
  }
  const pendant = group(chain, 0, 1.494, 0.157),
    swing = new Spring(0, 68, 4)
  ring(pendant, m.silver, 0, -0.003, 0, 0.004, 0.001, false)
  const shell = mat('#ffedd1', { roughness: 0.29, iridescence: 0.5, side: T.DoubleSide })
  sheet(pendant, shell, 94, 18, (u, v) => {
    const a = (u - 0.5) * 1.85,
      r = (0.004 + v * 0.026) * (1 + 0.028 * cos(u * tau * 12))
    return [
      r * sin(a),
      -0.003 - r * cos(a),
      0.003 + (0.002 * cos(u * tau * 12) + 0.007) * sin(v * 2.5) * cos(a),
    ]
  })
  merge(chain)
  action(chain, {
    name: 'Scallop pendant',
    info: 'Fluted shell  ·  Turquoise  ·  Silver cable chain',
    click: () => swing.kick(3),
    touch: () => swing.kick(0.45),
    pass: () => swing.kick(0.7),
  })
  frames.push((dt) => {
    pendant.rotation.z = swing.step(0, dt)
  })
}
export function mannequin(root: Parent, onFirstWear?: (group: T.Group) => void) {
  const base = group(root)
  base.rotation.y = 0.61
  const stand = group(base)
  cyl(stand, m.stone, 0, 0.035, 0, 0.245, 0.07)
  ring(stand, m.brass, 0, 0.06, 0, 0.236, 0.009)
  cyl(stand, m.brass, 0, 0.302, 0, 0.022, 0.5)
  cyl(stand, m.brass, 0, 0.566, 0, 0.029, 0.056)
  ring(stand, m.silver, 0, 0.59, 0, 0.022, 0.004)
  merge(stand)
  action(stand, {
    name: 'Adjust stand height',
    click: () => {
      set({ height: get().height === 0 ? 0.085 : 0 })
      say('Stand height adjusted')
    },
    drag: (_, dy) => set({ height: T.MathUtils.clamp(get().height - dy * 0.002, -0.09, 0.17) }),
  })
  const g = group(base)
  // Offset the upper body from the hips for a natural dress-form tilt.
  g.rotation.z = 0.096
  g.position.x = 0.115
  // The stand stays plumb as the dress form tilts and slides up its post.
  const post = cyl(base, m.brass, 0, 0.704, 0, 0.014, 0.58)

  const torso = group(g)
  // A short, obliquely cut neck with a rolled rim and a planar cap.
  const neckY = 1.714,
    slope = 0.029
  const lip = (a: number) => body(neckY - slope * cos(a), a)
  sheet(torso, m.ceramic, 112, 147, (u, v) => {
    const a = tau * u
    const y = neckY - (neckY - 0.96) * v - slope * cos(a) * Math.exp(-v * 12)
    const [x, , z] = body(y, a)
    const drop = 0.018 * Math.abs(sin(a)) ** 4 * Math.exp(-(((y - 1.59) / 0.06) ** 2))
    return [x, y - drop, z]
  })
  sheet(torso, m.ceramic, 112, 8, (u, v) => {
    const a = -tau * u
    const [x, y, z] = lip(a)
    const r = 1 - v ** 1.8
    return [x * r, neckY + (y - neckY) * r + 0.0019 * Math.min(1, v * 6), z * r]
  })
  for (const s of [-1, 1]) {
    const thigh = group(torso, s * 0.092, 0.99, 0)
    thigh.rotation.z = s * 0.019
    sheet(thigh, m.ceramic, 64, 54, (u, v) => {
      const r = 1 - 0.27 * v ** 2.6 - 0.12 * v ** 26
      return [0.094 * r * sin(u * tau), -0.269 * v, 0.116 * r * cos(u * tau) - 0.005]
    })
    const end = cyl(thigh, m.ceramic, 0, -0.269, -0.005, 0.057, 0.001)
    end.scale.z = 1.22
  }
  // Keep indexed cross sections for the diffuse visibility bake.
  action(torso, {
    name: 'Satin porcelain form',
    click: () => {
      set({ height: get().height === 0 ? 0.085 : 0 })
      say('Dress form height adjusted')
    },
  })
  const lace = group(g),
    denim = group(g),
    cami = group(g),
    blouse = group(g),
    buttons = group(g),
    puff = group(g),
    mini = group(g),
    skirt = group(g)
  // Bake tools request the complete form. In the browser, construct each
  // garment once, and keep its animation state when it goes back on the rail.
  const pending = new Map<T.Group, () => void>()
  function piece(target: T.Group, build: () => void) {
    function assemble() {
      const start = frames.length
      build()
      const animate = frames.splice(start)
      if (target === buttons || target === puff || target === mini)
        target.traverse((o) => {
          if (o instanceof T.Mesh) o.userData.collection = true
        })
      frames.push((dt, t) => {
        if (target.visible) for (const f of animate) f(dt, t)
      })
    }
    if (onFirstWear && !target.visible) pending.set(target, assemble)
    else assemble()
  }
  let lastCut = '',
    lastBottom = ''
  dress()
  frames.push(dress)
  piece(lace, () => {
    jewelry(lace)
    halter(lace, section)
  })
  piece(denim, () => shorts(denim))
  piece(blouse, () => polkaBlouse(blouse, body))
  piece(cami, () => camisole(cami, body))
  piece(skirt, () => pleatedSkirt(skirt))
  piece(buttons, () => buttonTop(buttons, body))
  piece(puff, () => organza(puff, body))
  piece(mini, () => denimMini(mini))
  function dress() {
    const outfit = get()
    if (lastCut === outfit.cut && lastBottom === outfit.bottom) return
    lastCut = outfit.cut
    lastBottom = outfit.bottom
    lace.visible = outfit.cut === 'halter'
    blouse.visible = outfit.cut === 'blouse' || outfit.cut === 'sash'
    buttons.visible = outfit.cut === 'tailored' || outfit.cut === 'ruche'
    puff.visible = outfit.cut === 'organza'
    mini.visible = outfit.bottom === 'mini'
    cami.visible = outfit.cut === 'camisole'
    denim.visible = outfit.bottom === 'shorts'
    skirt.visible = outfit.bottom === 'skirt'
    for (const [target, assemble] of pending) {
      if (!target.visible) continue
      pending.delete(target)
      assemble()
      onFirstWear?.(target)
    }
    // The fitted top is worn over a lower waistband. Keep the raw hem and
    // the skirt hem in place as the rise changes.
    const low = cami.visible || buttons.visible
    denim.scale.y = low ? 0.87 : 1
    denim.scale.x = low ? 1.025 : 1
    denim.scale.z = low ? 1.035 : 1
    denim.position.y = low ? 0.115 : 0
    mini.scale.y = low ? 0.86 : 1
    mini.position.y = low ? 0.124 : 0
    skirt.scale.y = lace.visible ? 1 : 0.875
    skirt.position.y = lace.visible ? 0 : 0.102
  }
  frames.push((dt) => {
    g.position.y = T.MathUtils.damp(g.position.y, get().height, 10, dt)
    post.position.y = 0.704 + g.position.y
  })
  return dress
}
