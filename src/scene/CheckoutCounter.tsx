import { Spring } from '../physics/ClothSolver'
import { mat } from '../shaders/FabricShaders'
import { get, say, set } from '../store'
import { label } from '../textures/ProceduralFabricMaps'
import { shade } from './decor'
import { PI, Parent, action, box, cyl, frames, group, m, merge, ring, rod, tube } from './model'
export function checkout(root: Parent) {
  const g = group(root, 0.04, 0, 3.39)
  g.rotation.y = PI
  const checkout = () => set({ panel: 'bag' })
  box(g, m.stone, 0, 0.486, 0, 2.23, 0.972, 0.723, 0.151)
  box(g, m.brass, 0, 0.054, 0, 2.235, 0.081, 0.728, 0.041)
  shade(g, 0, 0, 1.68, 0.77)
  const print = mat('white', { map: label(['Atelier Rosée'], '#ffeedb', '#583229', 512, 148) })
  box(g, print, 0, 0.554, 0.364, 0.93, 0.264, 0.008)
  action(g, { name: 'Checkout · View bag', click: checkout })
  const pos = group(g, 0, 0.975, 0)
  cyl(pos, m.black, 0, 0.012, 0, 0.096, 0.018)
  rod(pos, m.black, [0, 0, 0], [0, 0.239, 0], 0.019)
  box(pos, m.black, 0, 0.229, 0, 0.414, 0.278, 0.03, 0.014).rotation.x = -0.32
  box(
    pos,
    mat('white', { map: label(['Rosée', 'VIEW BAG', '& CHECK OUT'], '#372927', '#f2e4d1') }),
    0,
    0.235,
    0.016,
    0.382,
    0.246,
    0.003,
  ).rotation.x = -0.32
  const scanner = group(g, 0.32, 1, 0)
  box(scanner, m.black, 0, 0.044, 0, 0.038, 0.128, 0.044, 0.01).rotation.z = 0.46
  box(scanner, m.black, -0.03, 0.103, 0, 0.084, 0.061, 0.103, 0.02)
  box(scanner, mat('#bc2521'), -0.03, 0.103, 0.052, 0.063, 0.013, 0.003)
  const scan = new Spring(),
    cut = new Spring(),
    fold = new Spring(0, 66, 14),
    unroll = new Spring(1)
  action(scanner, {
    name: 'Scan bag',
    click: () => {
      scan.kick(2)
      const count = get().bag.length
      say(count ? count + (count === 1 ? ' item scanned' : ' items scanned') : 'Your bag is empty')
      checkout()
    },
  })
  const paper = group(g, -0.491, 0.993, 0)
  for (let i = 0; i < 12; i++)
    box(paper, i % 2 ? m.cream : print, 0, i * 0.004, 0, 0.424, 0.004, 0.339).rotation.y = 0.025 * i
  merge(paper)
  action(paper, {
    name: 'Fold tissue',
    click: () => {
      fold.kick(3)
      say('Tissue folded')
    },
  })
  const spool = group(g, -0.829, 1.03, 0.097)
  cyl(spool, mat('#cf938c', { sheen: 1 }), 0, 0, 0, 0.069, 0.102)
  for (const s of [-1, 1]) cyl(spool, m.cream, 0, 0.05 * s, 0, 0.076, 0.006)
  const ribbon = tube(spool, m.cream, 0.007, [
    [0.04, 0, 0.051],
    [0.071, -0.04, 0.093],
    [0.17, -0.045, 0.114],
  ])
  let extended = false
  action(spool, {
    name: () => (extended ? 'Rewind ribbon' : 'Unroll ribbon'),
    click: () => (extended = !extended),
  })
  const tape = group(g, 0.49, 1.016, 0.18)
  box(tape, m.brass, 0, 0, 0, 0.171, 0.059, 0.062, 0.021)
  ring(tape, m.cream, -0.032, 0.058, 0, 0.049, 0.016, false)
  box(tape, m.brass, 0.062, 0.035, 0, 0.009, 0.078, 0.064)
  action(tape, {
    name: 'Cut tape',
    click: () => {
      cut.kick(2)
      say('Tape cut')
    },
  })
  frames.push((dt) => {
    scanner.rotation.z = scan.step(0, dt)
    tape.rotation.y = cut.step(0, dt)
    paper.rotation.y = fold.step(0, dt)
    ribbon.scale.x = unroll.step(extended ? 2 : 1, dt)
  })
  for (let j = 0; j < 3; j++) {
    const bag = group(g, 0.67 + j * 0.111, 0.979, -0.122 + j * 0.086)
    bag.rotation.y = 0.35
    box(bag, m.cream, 0, 0.167, 0, 0.286, 0.333, 0.119, 0.004)
    box(bag, print, 0, 0.176, 0.06, 0.235, 0.069, 0.001)
    for (const s of [-1, 1])
      tube(bag, m.brass, 0.004, [
        [-0.068, 0.316, s * 0.057],
        [0, 0.461, s * 0.057],
        [0.068, 0.316, s * 0.057],
      ])
    action(bag, {
      name: 'Wrap at checkout',
      click: checkout,
      drag: (dx) => (bag.rotation.y += dx * 0.018),
    })
  }
}
