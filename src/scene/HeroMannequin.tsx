import * as T from 'three'
import { Spring } from '../physics/ClothSolver'
import { mat } from '../shaders/FabricShaders'
import { get, say, set } from '../store'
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
  [0.95, 0.203, 0.134, -0.011],
  [1.035, 0.215, 0.142, -0.01],
  [1.1, 0.197, 0.128, -0.009],
  [1.18, 0.16, 0.108, 0],
  [1.24, 0.145, 0.099, 0],
  [1.31, 0.15, 0.107, 0],
  [1.36, 0.16, 0.115, 0.001],
  [1.42, 0.174, 0.123, 0.001],
  [1.47, 0.18, 0.12, 0],
  [1.53, 0.205, 0.118, -0.001],
  [1.575, 0.239, 0.102, -0.005],
  [1.601, 0.249, 0.084, -0.007],
  [1.616, 0.24, 0.077, -0.007],
  [1.632, 0.164, 0.072, -0.007],
  [1.644, 0.093, 0.063, -0.006],
  [1.658, 0.07, 0.062, -0.005],
  [1.695, 0.057, 0.056, 0],
  [1.76, 0.051, 0.05, 0],
  [1.86, 0.049, 0.049, 0],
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
    0.074 *
    Math.exp(-(((Math.abs(x) - 0.086) / 0.082) ** 2 + ((y - 1.43) / 0.068) ** 2)) *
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
      front * (0.005 * collar - 0.006 * sternum - 0.004 * navel + 0.012 * shoulder * sin(a) ** 2),
  ]
}
function jewelry(g: Parent) {
  const chain = group(g),
    turq = mat('#208d94', { roughness: 0.16, clearcoat: 1 })
  const pos = (t: number): P => {
    const a = (t - 0.5) * tau,
      k = Math.max(0, cos(a))
    const y = 1.653 - 0.16 * k ** 3 + 0.012 * Math.abs(sin(a * 2))
    const x = sin(a) * (0.069 + 0.079 * k),
      z = cos(a) * (0.068 + 0.089 * k ** 1.8)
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
export function mannequin(root: Parent) {
  const base = group(root)
  base.rotation.y = 0.433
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
  g.rotation.z = 0.052
  g.position.x = 0.058
  cyl(g, m.brass, 0, 0.717, 0, 0.015, 0.65)
  const torso = group(g)
  sheet(torso, m.ceramic, 112, 147, (u, v) => {
    const a = u * tau,
      y =
        1.815 -
        v * 0.855 -
        0.041 * cos(a) * Math.exp(-v * 20) -
        0.029 * Math.abs(sin(a)) ** 4 * Math.exp(-((v - 0.22) ** 2) / 0.003)
    return body(y, a)
  })
  sheet(torso, m.ceramic, 112, 8, (u, v) => {
    const a = -tau * u,
      r = 1 - v
    const [x, y, z] = body(1.815 - 0.041 * cos(a), a)
    return [x * r, 1.815 + (y - 1.815) * r + 0.001 * sin(v * Math.PI), z * r]
  })
  for (const s of [-1, 1]) {
    const thigh = group(torso, s * 0.101, 0.99, 0)
    thigh.rotation.z = s * 0.019
    sheet(thigh, m.ceramic, 64, 54, (u, v) => {
      const r = 1 - 0.27 * v ** 2.6 - 0.12 * v ** 26
      return [0.105 * r * sin(u * tau), -0.308 * v, 0.128 * r * cos(u * tau) - 0.005]
    })
    const end = cyl(thigh, m.ceramic, 0, -0.308, -0.005, 0.064, 0.001)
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
    blouse = group(g),
    skirt = group(g)
  // Keep each cut assembled between changes, but simulate only worn pieces.
  function piece(target: T.Group, build: () => void) {
    const start = frames.length
    build()
    const animate = frames.splice(start)
    frames.push((dt, t) => {
      if (target.visible) for (const f of animate) f(dt, t)
    })
  }
  frames.push(dress)
  piece(lace, () => {
    jewelry(lace)
    halter(lace, section)
  })
  piece(denim, () => shorts(denim))
  piece(blouse, () => polkaBlouse(blouse, body))
  piece(skirt, () => pleatedSkirt(skirt))
  function dress() {
    const outfit = get()
    lace.visible = !outfit.blouse
    blouse.visible = outfit.blouse
    denim.visible = !outfit.skirt
    skirt.visible = outfit.skirt
  }
  dress()
  frames.push((dt) => {
    g.position.y = T.MathUtils.damp(g.position.y, get().height, 10, dt)
  })
}
