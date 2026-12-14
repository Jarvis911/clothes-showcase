import * as T from 'three'
import { Spring } from '../physics/ClothSolver'
import { crystalGlass, mat } from '../shaders/FabricShaders'
import { say } from '../store'
import { label, rng } from '../textures/ProceduralFabricMaps'
import {
  P,
  Parent,
  action,
  ball,
  batch,
  beads,
  box,
  cos,
  cyl,
  frames,
  group,
  m,
  mergeFixture,
  pts,
  ring,
  sheet,
  sin,
  tau,
  tube,
} from './model'
export function pedestal(root: Parent) {
  const g = group(root, -0.514, 0, 0.148)
  const porcelain = mat('#fff9ee', { roughness: 0.84 }),
    onyx = mat('#271f1d', { roughness: 0.29, clearcoat: 0.94 })
  const base = group(g)
  porcelain.onBeforeCompile = (shader, renderer) => {
    m.wall.onBeforeCompile(shader, renderer)
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
     vec2 local=roomPoint.xz-vec2(-.514,.148);
     float underTray=smoothstep(.166,.212,length(local))*smoothstep(.98,.986,roomPoint.y);
     float rim=exp(-abs(.985-roomPoint.y)*55.);
     outgoingLight*=.92-.39*rim*(1.-underTray);
     #include <opaque_fragment>`,
    )
  }
  cyl(base, porcelain, 0, 0.493, 0, 0.217, 0.986, 0.217, 88)
  cyl(base, m.brass, 0, 0.018, 0, 0.218, 0.03)
  ring(base, porcelain, 0, 0.984, 0, 0.212, 0.005)
  mergeFixture(base)
  const tray = group(g, 0, 0.992, 0)
  cyl(tray, onyx, 0, 0, 0, 0.179, 0.012, 0.173, 8)
  cyl(tray, onyx, 0, 0.009, 0, 0.183, 0.009, 0.181, 8)
  const rim = pts(8, (u) => [0.178 * sin(u * tau), 0.017, 0.178 * cos(u * tau)])
  for (let i = 0; i < 8; i++) tube(tray, onyx, 0.005, rim.slice(i, i + 2))
  mergeFixture(tray)
  let angle = 0
  const turn = {
    name: 'Rotate tray',
    click: () => (angle += 0.64),
    drag: (dx: number) => (angle += dx * 0.012),
  }
  action(base, turn)
  action(tray, turn)
  const glass = group(tray, 0.061, 0.016, -0.037)
  cyl(glass, onyx, 0, 0.004, 0, 0.045, 0.005)
  cyl(glass, onyx, 0, 0.057, 0, 0.0045, 0.105, 0.007)
  ball(glass, onyx, 0, 0.104, 0, 0.012)
  const crystal = crystalGlass(T.DoubleSide)
  sheet(glass, crystal, 192, 36, (u, v) => {
    const r = 0.061 - 0.036 * v ** 0.46 - 0.022 * v ** 8 + 0.0012 * cos(u * tau * 24)
    return [r * sin(u * tau), 0.23 - 0.124 * v, r * cos(u * tau)]
  })
  ring(glass, m.silver, 0, 0.23, 0, 0.061, 0.0011)
  const ribs = group(glass)
  const glint = mat('#fbf8ee', { metalness: 0.48, roughness: 0.11 })
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24
    tube(
      ribs,
      glint,
      0.00054,
      pts(18, (v) => {
        const r = 0.061 - 0.036 * v ** 0.46 - 0.022 * v ** 8 + 0.0012
        return [r * sin(a), 0.23 - 0.124 * v, r * cos(a)]
      }),
      18,
      4,
    )
  }
  mergeFixture(ribs)
  const cherries = group(glass),
    red = mat('#ac001c', { clearcoat: 1, roughness: 0.19, metalness: 0.12 }),
    stem = mat('#5e5b1d')
  for (const s of [-1, 1]) {
    const p: P = [0.027 + s * 0.026, 0.191 - s * 0.009, 0.006 * s + 0.038]
    ball(cherries, red, ...p, 0.017, 0.016, 0.017)
    tube(cherries, stem, 0.0013, [
      p,
      [0.048, 0.231, 0.026],
      [0.058, 0.247, 0.014],
      [0.068, 0.255, 0.012],
    ])
  }
  mergeFixture(cherries)
  const lift = new Spring(),
    fruit = new Spring()
  let raised = 0,
    picked = 0
  action(glass, {
    name: () => (raised ? 'Lower cocktail glass' : 'Lift cocktail glass'),
    click: () => (raised = raised ? 0 : 0.11),
  })
  action(
    cherries,
    {
      name: () => (picked ? 'Return cherries' : 'Pick up cherries'),
      click: () => (picked = picked ? 0 : 0.105),
      drag: (dx) => (cherries.rotation.y += dx * 0.02),
    },
    [0.062, 0.199, 0.055],
  )
  const perfume = group(tray, -0.063, 0.016, 0.049)
  perfume.rotation.y = 0.36
  box(perfume, m.glass, 0, 0.053, 0, 0.09, 0.105, 0.055, 0.009)
  box(
    perfume,
    mat('#e9ab56', { roughness: 0.17, transparent: true, opacity: 0.61, depthWrite: false }),
    0,
    0.044,
    0,
    0.079,
    0.075,
    0.043,
    0.006,
  )
  box(
    perfume,
    mat('white', { map: label(['Rosée', 'EAU DE PARFUM', 'N° 01   ·   PARIS']) }),
    0,
    0.057,
    0.028,
    0.064,
    0.054,
    0.0007,
  )
  cyl(perfume, m.brass, 0, 0.11, 0, 0.018, 0.019)
  cyl(perfume, onyx, 0, 0.129, 0, 0.011, 0.02)
  const cap = cyl(perfume, onyx, 0, 0.136, 0, 0.024, 0.042)
  let off = false,
    age = 2
  const rand = rng(),
    particles = Array.from({ length: 92 }, () => [rand() - 0.5, rand(), rand()])
  const mist = batch(
    perfume,
    new T.SphereGeometry(0.0013, 6, 4),
    new T.MeshBasicMaterial({ color: 0xffffff, transparent: true }),
    particles.length,
    () => {},
  )
  mist.frustumCulled = false
  action(
    perfume,
    {
      name: () => (off ? 'Replace magnetic cap' : 'Spritz Rosée perfume'),
      click: () => {
        off = !off
        if (off) {
          age = 0
          say('Rosée N° 01  ·  Pear, jasmine & white musk')
        }
      },
    },
    [0, 0.089, 0.031],
  )
  const chains: T.InstancedMesh[] = [],
    pearls = group(tray),
    sway = new Spring(0, 55, 4)
  for (let j = 0; j < 3; j++) {
    const p: P[] = [
      [-0.115, 0.019, -0.032],
      [-0.047, 0.023, -0.066],
      [0.048, 0.023, 0.013],
      [0.107, 0.023, 0.089],
      [0.115, 0.021, 0.143],
      [0.121, 0.001, 0.184],
      [0.115, -0.092 - j * 0.026, 0.215],
      [0.075, -0.166 - j * 0.037, 0.217],
      [0.017, -0.13 - j * 0.035, 0.223],
      [-0.018 - j * 0.023, -0.004, 0.22],
      [-0.018 - j * 0.023, 0.01, 0.18],
      [-0.069, 0.023, 0.124],
      [-0.147, 0.021, 0.036],
      [-0.115, 0.019, -0.032],
    ]
    const curve = new T.CatmullRomCurve3(
      p.map(([x, y, z]) => new T.Vector3(x + j * 0.004, y + j * 0.002, z + j * 0.003)),
    )
    const n = Math.floor(curve.getLength() / 0.009)
    chains.push(beads(pearls, m.pearl, n, 0.0048, (i) => curve.getPointAt(i / n).toArray()))
  }
  action(pearls, {
    name: 'Draped pearls',
    click: () => sway.kick(2),
    drag: (dx, dy) => sway.kick(T.MathUtils.clamp((dx + dy * 0.25) * 0.07, -1, 1)),
    pass: () => sway.kick(0.5),
    touch: () => sway.kick(0.35),
  })
  const rest = chains.map((c) => Array.from(c.instanceMatrix.array))
  const matrix = new T.Matrix4()
  let lastSwing = 0
  frames.push((dt) => {
    tray.rotation.y = T.MathUtils.damp(tray.rotation.y, angle, 10, dt)
    glass.position.y = 0.016 + lift.step(raised, dt)
    cherries.position.y = fruit.step(picked, dt)
    const swing = sway.step(0, dt)
    if (Math.abs(swing - lastSwing) > 0.0001) {
      lastSwing = swing
      chains.forEach((c, k) => {
        const attr = c.instanceMatrix
        for (let j = 0; j < c.count; j++) {
          const i = j * 16 + 12,
            y = Math.min(0, rest[k][i + 1])
          attr.array[i] = rest[k][i] + Math.sin(swing * (1 + k * 0.16)) * y
          attr.array[i + 2] = rest[k][i + 2] + 0.016 * Math.abs(swing) * Math.sin(y * 13) ** 2
        }
        attr.needsUpdate = true
        c.boundingSphere = null
      })
    }
    cap.position.y = T.MathUtils.damp(cap.position.y, off ? 0.185 : 0.136, 12, dt)
    cap.position.x = T.MathUtils.damp(cap.position.x, off ? -0.046 : 0, 12, dt)
    age += dt
    mist.visible = age < 1.3
    if (mist.visible) {
      particles.forEach(([x, y, z], i) =>
        mist.setMatrixAt(
          i,
          matrix.makeTranslation(age * x * 0.114, 0.13 + age * (0.02 + y * 0.09), age * z * 0.134),
        ),
      )
      mist.instanceMatrix.needsUpdate = true
      mist.boundingSphere = null
      ;(mist.material as T.MeshBasicMaterial).opacity = 1 - age / 1.3
    }
  })
}
