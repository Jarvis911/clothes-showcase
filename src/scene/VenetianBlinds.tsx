import * as T from 'three'
import { Spring } from '../physics/ClothSolver'
import { mat, sun } from '../shaders/FabricShaders'
import { get, set } from '../store'
import { action, ball, batch, box, cos, frames, group, m, merge, Parent, rod, sheet, tau } from './model'
export function blinds(root: Parent) {
  const wall = group(root, -3.22, 0, 0)
  wall.rotation.y = Math.PI / 2
  const light = new T.MeshBasicMaterial({ color: '#fffcf1' })
  box(wall, light, 0, 1.64, -0.11, 9.4, 3.4, 0.02).castShadow = false

  for (let x = -4.5; x <= 4.6; x += 1.5) box(wall, m.wall, x, 1.6, 0, 0.066, 3.2, 0.13)
  box(wall, m.wall, 0, 0.09, 0, 9, 0.18, 0.17)
  box(wall, m.wall, 0, 3.17, 0, 9, 0.12, 0.16)
  merge(wall)
  const slats = batch(wall, new T.BoxGeometry(9, 0.007, 0.094), m.wall, 34, () => {})
  const cord = group(wall, 1.78, 0, 0.18)
  rod(cord, m.brass, [0, 3.2, 0], [0, 1.36, 0], 0.003)
  ball(cord, m.brass, 0, 1.36, 0, 0.019, 0.055, 0.019)
  const interact = {
    name: 'Raise blinds · Drag to adjust',
    click: () => set({ blinds: get().blinds > 40 ? 0 : 85 }),
    drag: (dx: number, dy: number) =>
      set({
        blinds: T.MathUtils.clamp(get().blinds - dy * 0.32, 0, 100),
        tilt: T.MathUtils.clamp(get().tilt + dx * 0.24, 0, 90),
      }),
  }
  action(cord, interact)
  action(slats, interact)
  for (let j = -2; j <= 2; j++) {
    const folds = group(wall, 1.5 * j, 0, 0.17),
      spring = new Spring()
    const fabric = mat('#fff9eb', {
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.79,
      roughness: 0.88,
      sheen: 0.8,
      sheenColor: 0xfff2df,
    })
    sheet(folds, fabric, 96, 25, (u, v) => [
      (u - 0.5) * (0.79 + 0.48 * v),
      3.21 - v * 3.19,
      0.094 * cos(u * tau * 9 + v + 0.4 * cos(u * 27)) + 0.021 * cos(u * tau * 13) + v * v * 0.114,
    ])
    action(folds, {
      name: 'Sheer linen drape',
      touch: () => spring.kick(0.19),
      click: () => spring.kick(1),
      pass: () => spring.kick(0.3),
    })
    frames.push((dt) => (folds.position.x = 1.5 * j + spring.step(0, dt)))
  }
  const matrix = new T.Matrix4()
  let lastTilt = -1,
    lastBlinds = -1
  frames.push(() => {
    const { night, sun: angle, blinds, tilt } = get()
    sun.value.set(0.23 + 0.006 * angle, (3.18 * blinds) / 100, 0.18 + tilt * 0.0033, +!night)
    light.color.set(night ? '#282638' : '#fffcf1')
    if (lastTilt === tilt && lastBlinds === blinds) return
    lastTilt = tilt
    lastBlinds = blinds
    for (let i = 0; i < 34; i++)
      slats.setMatrixAt(
        i,
        matrix
          .makeRotationX(-tilt * 0.016)
          .setPosition(0, 3.1 - i * 0.089 * (1 - (0.94 * blinds) / 100), 0.072),
      )
    slats.instanceMatrix.needsUpdate = true
    slats.boundingSphere = null
    cord.position.y = blinds * 0.008
  })
}
