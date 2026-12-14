import * as T from 'three'
import { Spring } from '../physics/ClothSolver'
import { mat } from '../shaders/FabricShaders'
import { say } from '../store'
import { canvas, rng } from '../textures/ProceduralFabricMaps'
import {
  P,
  PI,
  Parent,
  action,
  batch,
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
  tube,
} from './model'
let grad: T.CanvasTexture
export function shade(g: Parent, x: number, z: number, a: number, b: number, y = 0.003) {
  grad ??= canvas(256, 256, (c) => {
    const gradient = c.createRadialGradient(128, 128, 0, 128, 128, 128)
    gradient.addColorStop(0, 'rgba(44,19,8,.76)')
    gradient.addColorStop(0.5, 'rgba(64,30,16,.35)')
    gradient.addColorStop(1, 'rgba(81,52,42,0)')
    c.fillStyle = gradient
    c.fillRect(0, 0, 256, 256)
  })
  const o = new T.Mesh(
    new T.PlaneGeometry(2 * a, 2 * b),
    new T.MeshBasicMaterial({ map: grad, transparent: true, depthWrite: false }),
  )
  o.position.set(x, y, z)
  o.rotation.x = -PI / 2
  g.add(o)
  o.raycast = () => {}
}
export function olive(root: Parent, x: number, z: number) {
  const pot = group(root, x, 0, z),
    rand = rng(741)
  const bark = mat('#664838', { map: m.oak, bumpMap: m.oak, bumpScale: 0.006 })
  const leaves = mat('#abb27e', { side: T.DoubleSide, roughness: 0.8 })
  shade(pot, 0, 0, 0.55, 0.48)
  cyl(pot, m.stone, 0, 0.214, 0, 0.218, 0.428, 0.158)
  ring(pot, m.stone, 0, 0.42, 0, 0.207, 0.016)
  cyl(pot, bark, 0, 0.412, 0, 0.2, 0.012)
  pot.scale.setScalar(1.16)
  const tree = group(pot, 0, 0.41, 0),
    all: P[] = []
  tube(tree, bark, 0.028, [
    [0, 0, 0],
    [0.045, 0.3, 0],
    [-0.024, 0.65, 0.064],
    [0, 0.884, 0.008],
  ])
  for (let k = 0; k < 13; k++) {
    const a = k * 2.39,
      w = 0.19 + rand() * 0.37,
      h = 0.68 + k * 0.074 + rand() * 0.31
    const base: P = [0.018, 0.37 + rand() * 0.14, 0.014],
      mid: P = [cos(a) * w * 0.6, h * 0.71, sin(a) * w * 0.58]
    const end: P = [cos(a) * w, h, sin(a) * w]
    rod(tree, bark, base, mid, 0.007, 0.011)
    rod(tree, bark, mid, end, 0.005, 0.012)
    for (let j = 0; j < 10; j++) {
      const q = j / 10,
        b: P = [
          mid[0] * (1 - q) + end[0] * q,
          mid[1] * (1 - q) + end[1] * q,
          mid[2] * (1 - q) + end[2] * q,
        ]
      const e: P = [b[0] + (rand() - 0.54) * 0.42, b[1] + rand() * 0.24, b[2] + (rand() - 0.5) * 0.42]
      rod(tree, bark, b, e, 0.001, 0.004)
      for (let n = 0; n < 13; n++) {
        const t = rand()
        all.push([
          b[0] * (1 - t) + e[0] * t + 0.067 * (rand() - 0.5),
          b[1] * (1 - t) + e[1] * t,
          b[2] * (1 - t) + e[2] * t + 0.07 * (rand() - 0.5),
        ])
      }
    }
  }
  mergeFixture(tree)
  const geo = new T.SphereGeometry(1, 5, 4)
  const foliage = batch(tree, geo, leaves, all.length, (o, i) => {
    o.position.set(...all[i])
    o.rotation.set(rand() * PI, rand() * PI, rand() * PI)
    o.scale.set(0.008 + rand() * 0.005, 0.024 + rand() * 0.03, 0.002)
  })
  all.forEach((_, i) => foliage.setColorAt(i, new T.Color().setScalar(0.12 + rand() * 0.86)))
  foliage.castShadow = true
  const wind = new Spring(0, 32, 4)
  action(pot, {
    name: 'Olive tree',
    click: () => wind.kick(0.36),
    touch: () => wind.kick(0.035),
    pass: () => wind.kick(0.15),
  })
  frames.push((dt) => (tree.rotation.z = wind.step(0, dt)))
}
export function lounge(root: Parent) {
  const sofa = group(root, -2.39, 0, 2.38)
  sofa.rotation.y = 1.54
  shade(sofa, 0, 0, 1.58, 0.81)
  const cushion = group(sofa)
  box(cushion, m.cream, 0, 0.208, 0, 2.36, 0.394, 0.952, 0.19)
  tube(
    cushion,
    m.cream,
    0.206,
    [
      [-1, 0.462, 0.281],
      [-1, 0.61, -0.203],
      [-0.672, 0.65, -0.394],
      [0, 0.65, -0.427],
      [0.75, 0.65, -0.374],
      [1, 0.58, -0.21],
      [1, 0.46, 0.264],
    ],
    64,
    20,
  )
  mergeFixture(cushion)
  const bounce = new Spring(1)
  action(cushion, { name: 'Bouclé seat', click: () => bounce.kick(-0.7) })
  frames.push((dt) => (cushion.scale.y = bounce.step(1, dt)))
  for (const s of [-1, 1]) {
    const pillow = box(
      sofa,
      mat(s > 0 ? '#eeccbd' : '#ffeecd', { map: m.knit, bumpMap: m.knit, bumpScale: 0.006 }),
      s * 0.71,
      0.602,
      -0.06,
      0.47,
      0.46,
      0.226,
      0.112,
    )
    pillow.rotation.set(-0.24, -s * 0.36, 0.22 * s)
    const spring = new Spring(0.22 * s)
    action(pillow, {
      name: 'Knit cushion',
      click: () => spring.kick(2),
      drag: (dx) => (pillow.position.x = T.MathUtils.clamp(pillow.position.x + dx * 0.005, -1, 1)),
    })
    frames.push((dt) => (pillow.rotation.z = spring.step(0.22 * s, dt)))
  }
  const table = group(sofa, 0, 0, 1.32)
  shade(table, 0, 0, 0.83, 0.62)
  cyl(table, m.stone, 0, 0.393, 0, 0.54, 0.084).scale.z = 0.83
  cyl(table, m.stone, 0, 0.18, 0, 0.29, 0.36)
  const book = group(table, 0, 0.45, 0)
  const pages = ['Étoile', 'Rosée', 'Lumière', 'Seoul', 'Jardin', 'Soleil'].map((s, i) =>
    mat('white', {
      map: canvas(512, 706, (c) => {
        c.fillStyle = '#f8efe4'
        c.fillRect(0, 0, 512, 706)
        c.fillStyle = '#412b23'
        c.font = 'italic 82px Georgia'
        c.fillText(s, 48, 105)
        c.fillStyle = ['#c39289', '#8da7b1', '#cebb9e'][i % 3]
        c.fillRect(40, 150, 430, 463)
        c.fillStyle = '#f8e3d4'
        c.beginPath()
        c.moveTo(204, 180)
        c.lineTo(256, 235)
        c.lineTo(308, 180)
        c.lineTo(294, 311)
        c.lineTo(402, 539)
        c.lineTo(114, 539)
        c.lineTo(210, 311)
        c.fill()
        c.font = '22px Georgia'
        c.fillStyle = '#4a322a'
        c.fillText('ATELIER  ROSÉE     /     0' + (i + 1), 54, 665)
      }),
    }),
  )
  const page = (s: number) => {
    const o = box(book, pages[0], 0.117 * s, 0, 0, 0.232, 0.316, 0.029)
    o.rotation.x = -PI / 2
    return o
  }
  const left = page(-1),
    right = page(1),
    flip = group(book, 0, 0.016, 0)
  const leaf = box(flip, pages[1], 0.116, 0, 0, 0.232, 0.316, 0.002)
  leaf.rotation.x = -PI / 2
  let n = 0,
    t = 1
  action(table, {
    name: 'Turn lookbook page',
    click: () => {
      if (t === 1) {
        t = 0
        leaf.material = right.material
        n = (n + 2) % 6
        say('Lookbook  ·  ' + (n / 2 + 1) + ' / 3')
      }
    },
  })
  frames.push((dt) => {
    t = Math.min(1, t + dt * 1.6)
    right.material = pages[n + 1]
    if (t === 1) left.material = pages[n]
    flip.visible = t < 1
    flip.rotation.z = t * t * (3 - 2 * t) * PI
    if (t > 0.5) leaf.material = pages[n]
  })
}
