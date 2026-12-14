import * as T from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import { Spring } from '../physics/ClothSolver'
import { mat } from '../shaders/FabricShaders'
import { get, set } from '../store'
import { mirrorWindow } from './mirror'
import { shade } from './decor'
import {
  P,
  PI,
  Parent,
  action,
  ball,
  batch,
  box,
  cos,
  cyl,
  deform,
  frames,
  group,
  m,
  mergeFixture,
  pts,
  rod,
  sheet,
  sin,
  tau,
  tube,
} from './model'
export function fittingRooms(root: Parent) {
  let reflecting = false
  const linen = mat('#dfbcae', {
    side: T.DoubleSide,
    map: m.knit,
    bumpMap: m.knit,
    bumpScale: 0.002,
    sheen: 0.9,
    sheenColor: 0xffddcc,
  })
  for (const x of [1.21, 3.16]) {
    const g = group(root, x, 0, -3.66),
      walls = group(g)
    for (const s of [-1, 1]) {
      box(walls, m.wall, 0.955 * s, 1.38, 0, 0.074, 2.76, 1.64, 0.03)
      rod(walls, m.brass, [0.92 * s, 0.05, 0.816], [0.92 * s, 2.72, 0.816], 0.016)
      const light = new T.MeshBasicMaterial({ color: 0xfff3d7 })
      const strip = box(g, light, 0.558 * s, 1.164, -0.78, 0.037, 1.87, 0.054, 0.017)
      action(strip, {
        name: 'Vanity light',
        click: () => light.color.set(light.color.r === 1 ? '#ad9178' : '#fff3d7'),
      })
      const hook = group(g, 0.88 * s, 1.62, -0.074)
      tube(hook, m.brass, 0.011, [
        [0.05 * s, 0, 0],
        [-0.053 * s, 0, 0],
        [-0.071 * s, 0.042, 0],
      ])
      ball(hook, m.brass, -0.071 * s, 0.043, 0, 0.016)
      const robe = group(hook, -0.071 * s, 0.04, 0)
      sheet(robe, m.cream, 40, 22, (u, v) => [
        (0.045 + 0.077 * v) * sin(u * tau),
        -v * 0.75,
        (0.034 + 0.12 * v) * cos(u * tau) + 0.026 * v * cos(31 * u),
      ])
      robe.visible = false
      action(hook, { name: 'Hang or remove wrap', click: () => (robe.visible = !robe.visible) })
    }
    const arch = new T.Shape()
    arch.moveTo(-0.454, 0.102)
    arch.lineTo(0.454, 0.102)
    arch.lineTo(0.454, 1.81)
    arch.absarc(0, 1.81, 0.454, 0, PI, false)
    arch.closePath()
    tube(
      walls,
      m.brass,
      0.018,
      [
        [0.454, 0.105, -0.753],
        [0.454, 1.55, -0.753],
        ...pts(40, (u) => [0.454 * cos(u * PI), 1.81 + 0.454 * sin(u * PI), -0.753]),
        [-0.454, 1.55, -0.753],
        [-0.454, 0.105, -0.753],
      ],
      100,
    )
    rod(walls, m.brass, [-0.456, 0.105, -0.753], [0.456, 0.105, -0.753], 0.018)
    const mirror = new Reflector(new T.ShapeGeometry(arch), {
      textureWidth: 512,
      textureHeight: 768,
      clipBias: 0.002,
      color: 0xece8e6,
      multisample: 0,
    })
    const reflect = mirror.onBeforeRender
    const bounds = mirrorWindow(mirror)
    mirror.onBeforeRender = function (...args) {
      if (reflecting) return
      reflecting = true
      try {
        if (bounds.limit(args[1], args[2])) reflect.apply(this, args)
      } finally {
        bounds.restore()
        reflecting = false
      }
    }
    mirror.position.z = -0.766
    g.add(mirror)
    action(mirror, {
      name: 'Tilt mirror',
      click: () => (mirror.rotation.x = mirror.rotation.x ? 0 : -0.051),
    })
    const seat = group(g, 0.553, 0, -0.297)
    shade(seat, 0, 0, 0.418, 0.418)
    cyl(seat, m.brass, 0, 0.044, 0, 0.221, 0.086)
    cyl(seat, m.cream, 0, 0.24, 0, 0.262, 0.34)
    for (let i = 0; i < 18; i++)
      ball(
        seat,
        m.cream,
        0.222 * sin((i * tau) / 18),
        0.242,
        0.222 * cos((i * tau) / 18),
        0.061,
        0.18,
        0.065,
      )
    ball(seat, m.cream, 0, 0.401, 0, 0.264, 0.066, 0.264)
    mergeFixture(seat)
    action(seat, {
      name: 'Move ottoman',
      drag: (dx) => (seat.position.x = T.MathUtils.clamp(seat.position.x + dx * 0.004, -0.6, 0.61)),
      click: () => (seat.position.x *= -1),
    })
    const bell = group(g, 0.907, 1.205, 0.31)
    cyl(bell, m.brass, 0, 0, 0, 0.065, 0.045).rotation.z = PI / 2
    ball(bell, m.pearl, -0.026, 0, 0, 0.033)
    action(bell, { name: 'Call stylist', click: () => set({ panel: 'stylist' }) })
    const rail = (u: number): P => [1.84 * (u - 0.5), 2.63, 0.776 + 0.254 * sin(PI * u)]
    tube(walls, m.brass, 0.013, pts(32, rail))
    mergeFixture(walls)
    const curtain = group(g),
      open = new Spring(x < 2 ? 1 : 0.24, 77, 16),
      flutter = new Spring(0, 41, 5)
    let target = open.x,
      last = -1
    const fabric = (u: number, v: number): P => {
      const [a, , b] = rail(u * (1 - 0.88 * open.x))
      return [
        a + 0.03 * v * sin(u * 31 + v),
        2.587 - v * 2.56,
        b + 0.056 * cos(u * 32 * PI) + v * 0.025 * sin(u * 51 + v) + flutter.x * v * sin(8 * u + v * 7),
      ]
    }
    const drape = sheet(curtain, linen, 130, 28, fabric, [6, 8])
    const rings = batch(curtain, new T.TorusGeometry(0.039, 0.005, 5, 16), m.brass, 17, () => {})
    const matrix = new T.Matrix4()
    action(curtain, {
      name: 'Slide linen curtain',
      click: () => (target = target > 0.5 ? 0 : 1),
      drag: (dx) => (target = T.MathUtils.clamp(target - dx * 0.003, 0, 1)),
      touch: () => flutter.kick(0.08),
      pass: () => flutter.kick(0.31),
    })
    frames.push((dt) => {
      mirror.visible = (get().mode === 'Walk' || get().inspectWalk) && !get().detail
      open.step(target, dt)
      flutter.step(0, dt)
      if (Math.abs(last - open.x) > 0.0001 || Math.abs(flutter.velocity) > 0.0003) {
        deform(drape.geometry, 130, 28, fabric)
        for (let j = 0; j < 17; j++)
          rings.setMatrixAt(
            j,
            matrix.makeRotationY(PI / 2).setPosition(...rail((j / 16) * (1 - open.x * 0.88))),
          )
        rings.instanceMatrix.needsUpdate = true
        rings.boundingSphere = null
        last = open.x
      }
    })
  }
}
