import * as T from 'three'
import { Spring } from '../physics/ClothSolver'
import { mat } from '../shaders/FabricShaders'
import { set } from '../store'
import { shade } from './decor'
import {
  PI,
  Parent,
  action,
  ball,
  beads,
  box,
  cos,
  cyl,
  frames,
  group,
  m,
  mergeFixture,
  ring,
  rod,
  sin,
  tau,
  tube,
} from './model'
export function accessories(root: Parent) {
  const g = group(root, -2.47, 0, -0.64)
  g.rotation.y = PI / 2
  shade(g, 0, 0, 1.75, 0.68)
  box(g, m.stone, 0, 0.871, 0, 2.53, 0.172, 0.64, 0.085)
  for (const s of [-1, 1]) cyl(g, m.stone, s * 0.844, 0.436, 0, 0.25, 0.868)
  const velvet = mat('#bc9073', { sheen: 1, sheenColor: 0xffe2b9 }),
    pink = mat('#c98280', { side: T.DoubleSide, sheen: 0.79, sheenColor: 0xfcd4ca })
  const names = ['Pearl Choker', 'Silver Bands', 'Tortoise Claw', 'Silk Bow', 'Oval Sunglasses']
  for (let j = 0; j < 5; j++) {
    const x = (j - 2) * 0.478,
      tray = group(g, x, 0.959, 0)
    cyl(tray, m.brass, 0, 0.011, 0, 0.215, 0.022)
    cyl(tray, velvet, 0, 0.023, 0, 0.203, 0.012)
    const item = group(tray, 0, 0.042, 0)
    if (j === 0)
      beads(item, m.pearl, 48, 0.009, (i) => [
        0.139 * sin((i * tau) / 48),
        0,
        0.12 * cos((i * tau) / 48),
      ])
    if (j === 1)
      for (let i = -1; i <= 1; i++) {
        ring(item, m.silver, i * 0.081, 0.012, 0, 0.032, 0.004)
        ball(item, m.pearl, 0.081 * i, 0.015, 0.032, 0.009)
      }
    if (j === 2) {
      for (let k = -5; k <= 5; k++)
        rod(item, velvet, [k * 0.021, 0.075, 0], [k * 0.021, 0.0, k % 2 ? 0.036 : -0.046], 0.003, 0.01)
      cyl(item, m.brass, 0, 0.081, 0, 0.012, 0.22).rotation.z = PI / 2
      for (const s of [-1, 1])
        box(item, velvet, 0, 0.099, s * 0.022, 0.14, 0.069, 0.015, 0.007).rotation.x = s * 0.65
    }
    if (j === 3) {
      for (const s of [-1, 1]) {
        tube(item, pink, 0.017, [
          [0, 0.02, 0],
          [s * 0.09, 0.05, -0.041],
          [s * 0.12, 0.019, 0.01],
          [0, 0.01, 0],
          [s * 0.07, 0, 0.115],
        ]).scale.y = 0.74
      }
      ball(item, pink, 0, 0.024, 0, 0.025)
    }
    if (j === 4) {
      for (const s of [-1, 1]) {
        ring(item, m.black, 0.066 * s, 0.028, 0, 0.054, 0.006).scale.y = 0.76
        ball(item, m.black, 0.066 * s, 0.026, 0, 0.054, 0.007, 0.041)
        rod(item, m.black, [s * 0.12, 0.028, 0], [s * 0.02, 0, -0.089], 0.004)
      }
      box(item, m.brass, 0, 0.031, 0, 0.036, 0.006, 0.006)
    }
    mergeFixture(item)
    const dome = group(tray)
    const cap = new T.Mesh(new T.SphereGeometry(0.196, 40, 22, 0, tau, 0, PI / 2), m.glass)
    cap.scale.y = 1.23
    cap.position.y = 0.031
    dome.add(cap)
    ring(dome, m.brass, 0, 0.034, 0, 0.197, 0.004)
    ball(dome, m.brass, 0, 0.281, 0, 0.021)
    const lift = new Spring(0, 93, 17)
    let up = false
    action(tray, {
      name: () => (up ? 'Lower cloche' : 'Lift cloche · ' + names[j]),
      click: () => (up = !up),
    })
    const product = { name: names[j], price: 38 + j * 6, shade: 'Atelier collection', size: 'One size' }
    action(item, {
      item: () => product,
      fabric: 'Accessories',
      info: 'Atelier collection  ·  One size',
      name: names[j],
      click: () => {
        if (!up) {
          up = true
          return
        }
        set({
          panel: 'product',
          product,
        })
      },
    })
    frames.push((dt) => (dome.position.y = lift.step(up ? 0.33 : 0, dt)))
  }
}
