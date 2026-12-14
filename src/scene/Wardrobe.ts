import * as T from 'three'
import { Spring } from '../physics/ClothSolver'
import { mat } from '../shaders/FabricShaders'
import { dotColors, get, items, skirtColors, tops } from '../store'
import { canvas } from '../textures/ProceduralFabricMaps'
import {
  P,
  Parent,
  Surface,
  PI,
  tau,
  sin,
  cos,
  lerp,
  sheet,
  group,
  frames,
  tube,
  pts,
  ball,
  action,
  merge,
  m,
} from './model'

// A repeat in physical fabric space. The rows stagger so the print stays
// evenly spaced along the bias, including the gathered parts of the sleeves.
function dotPrint(ground?: string) {
  return canvas(512, 512, (c) => {
    c.fillStyle = ground || '#fff'
    c.fillRect(0, 0, 512, 512)
    c.fillStyle = ground ? '#fff' : '#09070c'
    for (let row = 0; row < 8; row++)
      for (let i = 0; i < 6; i++) {
        c.beginPath()
        c.arc(((i + 0.25 + 0.5 * (row % 2)) * 512) / 6, (row + 0.5) * 64, ground ? 9 : 10.6, 0, tau)
        c.fill()
      }
    c.fillStyle = 'rgba(0,0,0,.028)'
    for (let i = 0; i < 512; i += 3) {
      c.fillRect(0, i, 512, 1)
      c.fillRect(i, 0, 1, 512)
    }
  })
}
function eyelet() {
  return canvas(
    512,
    128,
    (c) => {
      c.fillStyle = 'black'
      c.fillRect(0, 0, 512, 128)
      c.strokeStyle = 'white'
      c.fillStyle = 'white'
      c.lineWidth = 6
      c.fillRect(0, 92, 512, 36)
      for (let i = 0; i < 4; i++) {
        const x = i * 128 + 64
        c.beginPath()
        c.arc(x, 82, 60, PI, tau)
        c.stroke()
        for (let j = 0; j < 8; j++) {
          const a = (j / 7) * PI
          c.beginPath()
          c.arc(x + 60 * cos(a), 82 - 60 * sin(a), 9, 0, tau)
          c.stroke()
        }
        for (let j = 0; j < 6; j++) {
          const a = (j / 5) * PI
          c.beginPath()
          c.ellipse(x + 25 * cos(a), 86 - 25 * sin(a), 25, 8, -a, 0, tau)
          c.stroke()
        }
      }
    },
    false,
  )
}
function ribbon(g: Parent) {
  const silk = mat('#100e17', {
    side: T.DoubleSide,
    roughness: 0.55,
    sheen: 0.38,
    sheenColor: 0x403e48,
    sheenRoughness: 0.5,
  })
  const belt = group(g)
  const band: Surface = (u, v) => {
    const a = (u - 0.5) * tau,
      pinch = Math.exp(-a * a * 8),
      t = v - 0.5
    const r = 0.003 * cos(15 * t + 2 * sin(a * 3)) * (0.24 + 0.76 * pinch) + 0.004 * t * t
    return [
      (0.151 - 0.017 * t + r) * sin(a),
      1.294 - t * (0.079 - 0.042 * pinch) - 0.006 * pinch + 0.005 * sin(a * 2),
      (0.128 - 0.017 * t + r + 0.012 * pinch) * cos(a),
    ]
  }
  sheet(belt, silk, 160, 20, band)
  // Fold the top and bottom edges back into the fabric at the waist.
  for (const v of [0, 1])
    sheet(belt, silk, 160, 5, (u, t) => {
      const [x, y, z] = band(u, v)
      return [x * (1 - 0.18 * t), y + (v ? 1 : -1) * 0.008 * t * t, z * (1 - 0.24 * t)]
    })
  merge(belt)
  const bow = group(g, 0, 1.289, 0.146)
  for (const s of [-1, 1]) {
    // A continuous loop doubles back underneath itself. The bias folds
    // tighten at the knot and fan out towards the rounded end.
    sheet(bow, silk, 60, 18, (u, v) => {
      const t = sin(PI * u),
        w = v - 0.5,
        k = 0.031 + 0.053 * t
      const f = 0.025 * sin(t * PI) + 0.01 * t * t
      return [
        s * (0.007 + (0.12 + s * 0.008) * t + 0.047 * w * t - 0.067 * w * w * t ** 7),
        -(0.106 + s * 0.009) * t + f + k * w + 0.014 * sin(PI * 2 * u) * t,
        0.019 +
          0.025 * sin(PI * 2 * u) * t +
          0.036 * t +
          0.009 * cos(9 * v + s + 2 * t) * sin(PI * u) +
          0.003 * sin(15 * v),
      ]
    })
    sheet(bow, silk, 58, 16, (u, v) => {
      const w = v - 0.5
      return [
        s *
          (0.012 +
            u * (0.074 + s * 0.012) +
            0.009 * sin(6 * u + s * 0.5) +
            w * (0.038 + 0.027 * sin(u * 2))),
        -0.01 - (0.263 - s * 0.022) * u + 0.019 * w * u ** 4 + 0.007 * sin(PI * v) * u ** 5,
        0.005 +
          0.101 * u +
          0.016 * sin(PI * u) +
          0.009 * sin(8 * v + u * 4 + s) +
          0.004 * cos(12 * v + u * 2),
      ]
    })
  }
  sheet(bow, silk, 48, 18, (u, v) => {
    const a = u * tau,
      t = v - 0.5,
      r = 0.021 + 0.005 * cos(4 * t) + 0.0018 * sin(18 * t + a)
    return [t * 0.05 + 0.01 * sin(a), r * cos(a) - 0.009 * t, 0.016 + r * sin(a)]
  })
  merge(bow)
  const swing = new Spring(0, 65, 6)
  action(
    bow,
    {
      name: 'Satin bow',
      fabric: 'Satin ribbon',
      info: 'Hand-tied double loop  ·  Bias-cut tails',
      item: () => items()[0],
      click: () => swing.kick(1.6),
      touch: () => swing.kick(0.24),
    },
    [0, 0, 0.04],
  )
  frames.push((dt) => {
    bow.rotation.z = swing.step(0, dt)
    const sash = get().cut === 'sash'
    bow.scale.set(sash ? 0.8 : 1, sash ? 1.32 : 1, sash ? 1.18 : 1)
    if (sash) silk.color.set(tops.sash.palette[get().top]).multiplyScalar(1.37)
    else silk.color.set('#100e17')
  })
}
export function silverDrop(g: Parent, body: (y: number, a: number) => P) {
  const chain = group(g)
  const path = (t: number): P => {
    const a = (t - 0.5) * tau,
      k = Math.max(0, cos(a))
    const y = 1.668 - 0.123 * k ** 6
    // Keep the necklace close to the collar as the shoulder section widens.
    const radius = body(y, PI / 2)[0]
    const angle = k > 0 ? Math.asin(Math.min(1, 0.124 / radius) * sin(a)) : a
    const [x, , z] = body(y, angle)
    return [x + 0.003 * sin(angle), y, z + 0.004 * cos(angle)]
  }
  tube(chain, m.silver, 0.00088, pts(104, path), 160, 6)
  for (const s of [-1, 1])
    for (let i = 1; i <= 6; i++)
      ball(chain, i % 2 ? m.pearl : m.silver, ...path(0.5 + s * 0.029 * i), i % 2 ? 0.0034 : 0.0026)
  const drop = group(chain, 0, 1.545, body(1.545, 0)[2] + 0.007)
  for (let i = 0; i < 5; i++)
    ball(drop, m.pearl, 0.009 * sin((i * tau) / 5), 0.009 * cos((i * tau) / 5), 0, 0.0046, 0.005, 0.003)
  ball(drop, m.silver, 0, 0, 0.003, 0.0045)
  tube(drop, m.silver, 0.0011, [
    [0, -0.003, 0.001],
    [0.001, -0.017, 0.006],
    [0.002, -0.031, 0.012],
  ])
  ball(drop, m.pearl, 0.002, -0.034, 0.013, 0.0045, 0.007, 0.0045)
  merge(drop)
  merge(chain)
  action(chain, { name: 'Pearl drop pendant', info: 'Silver chain  ·  Five-petal pearl cluster' })
}

export function polkaBlouse(g: Parent, body: (y: number, a: number) => P) {
  const light = dotPrint(),
    dark = tops.sash.palette.map((c) => dotPrint(c))
  const cotton = mat('#fffefa', {
    map: light,
    side: T.DoubleSide,
    roughness: 0.82,
    sheen: 0.18,
    sheenColor: 0xd4cfd3,
  })
  const piping = mat('#fdfaf4', { roughness: 0.78 })
  const lace = mat('#fffefa', {
    alphaMap: eyelet(),
    alphaTest: 0.38,
    side: T.DoubleSide,
    roughness: 0.94,
  })
  const blouse = group(g)
  const bodice: Surface = (u, v) => {
    const a = (u - 0.5) * tau,
      c = cos(a),
      s = sin(a)
    const y = lerp(1.482 + 0.05 * s * s + 0.036 * Math.max(0, -c), 1.295, v)
    const [x, , z] = body(y, a)
    const folds =
      sin(54 * a + 1.5 * sin(7 * a) + 0.9 * v) + 0.44 * sin(87 * a + 2 * v) + 0.27 * sin(115 * a - v)
    const gather =
      (0.0046 * Math.exp(-v * 5) + 0.0036 * v ** 5) * folds + 0.0035 * sin(19 * a + v * 3) * sin(PI * v)
    const r = 0.012 + 0.012 * sin(v * PI) + gather + 0.0025 * cos(12 * a - v) - 0.013 * v ** 5
    const front = Math.max(c, 0)
    const fullness = 0.038 * front ** 12 * sin(PI * v) ** 0.6 + 0.009 * front * v
    return [x + r * s, y + 0.002 * sin(51 * a) * (1 - v) ** 6, z + r * c + fullness]
  }
  sheet(blouse, cotton, 256, 46, bodice, [9, 2.25])
  sheet(
    blouse,
    lace,
    256,
    6,
    (u, v) => {
      const [x, y, z] = bodice(u, 0)
      return [x, y + 0.021 * (1 - v) - 0.003, z + 0.002 * cos((u - 0.5) * tau)]
    },
    [11, 1],
  )
  tube(
    blouse,
    piping,
    0.0019,
    pts(260, (u) => bodice(u, 0)),
    360,
    5,
  )
  for (const s of [-1, 1]) {
    const cap: Surface = (u, v) => {
      const a = s * tau * u,
        k = sin(a),
        c = cos(a),
        puff = sin(v * PI),
        outer = Math.max(0, k)
      const crease =
        (0.0037 * sin(34 * a - 3 * v + 1.7 * sin(5 * a)) + 0.0017 * sin(57 * a - v)) * (1 - 0.5 * puff)
      const r = puff * 0.012 + crease
      return [
        s *
          (0.132 +
            0.112 * v +
            0.053 * k -
            0.019 * outer * v +
            0.012 * puff +
            0.001 * sin(27 * a) * (1 - puff)),
        1.515 - 0.038 * v + (k > 0 ? 0.12 : 0.052) * k + r * k + 0.012 * puff,
        -0.005 + (0.128 - 0.041 * v + 0.007 * puff + r) * c,
      ]
    }
    sheet(blouse, cotton, 160, 28, cap, [5.8, 1.13])
    for (const v of [0, 1])
      tube(
        blouse,
        piping,
        0.00175,
        pts(180, (u) => cap(u, v)),
        200,
        5,
      )
  }
  const flare: Surface = (u, v) => {
    const a = (u - 0.5) * tau
    const broad =
      sin(12 * a + v * 0.84 + 0.35 * sin(a * 8 + v)) +
      0.45 * sin(19 * a - 1.5 * v) +
      0.28 * sin(7 * a + 0.2)
    const r =
      0.014 * v ** 1.3 * broad +
      0.0016 * sin(36 * a + v * 4 + sin(a * 5 + v * 6)) * v +
      0.0026 * sin(49 * a + v * 2) * (1 - v) ** 3
    const w = 0.123 + 0.143 * v ** 1.09 + r,
      d = 0.099 + 0.12 * v + r
    return [
      w * sin(a),
      1.284 - 0.326 * v + (0.011 * sin(8 * a) + 0.008 * cos(13 * a) + 0.006 * sin(3 * a)) * v ** 3,
      d * cos(a) - 0.004 * v,
    ]
  }
  sheet(blouse, cotton, 192, 40, flare, [12, 3.25])
  tube(
    blouse,
    piping,
    0.0016,
    pts(200, (u) => flare(u, 1)),
    256,
    5,
  )
  merge(blouse)
  blouse.traverse((o) => {
    if (o instanceof T.Mesh && o.material === cotton) o.userData.poplin = true
  })
  action(blouse, {
    name: () => (get().cut === 'sash' ? 'Polka-dot sash blouse' : 'Off-shoulder dot blouse'),
    fabric: 'Cotton poplin',
    info: 'Gathered neckline  ·  Eyelet lace  ·  Satin sash',
    item: () => items()[0],
  })
  silverDrop(g, body)
  ribbon(g)
  let previous = -1
  frames.push(() => {
    const { top, cut } = get()
    const darkGround = cut === 'sash'
    const variant = top + (darkGround ? 4 : 0)
    if (variant === previous) return
    previous = variant
    cotton.map = darkGround ? dark[top] : light
    cotton.color.set(darkGround ? '#ffffff' : dotColors[top]).multiplyScalar(1.22)
    piping.color.set(darkGround ? tops.sash.palette[top] : dotColors[top])
  })
}

export function pleatedSkirt(g: Parent) {
  const fabric = mat('#25232b', { roughness: 0.72, side: T.DoubleSide, map: m.knit })
  const pleat: Surface = (u, v) => {
    const a = tau * u,
      fold = a * 26 + 0.36 * v
    const r = (0.008 * sin(fold) + 0.003 * sin(fold * 2) + 0.0016 * sin(fold * 3)) * Math.min(1, v * 6)
    const w = 0.147 + 0.108 * (1 - (1 - v) ** 2.3) + r
    const d = 0.113 + 0.079 * (1 - (1 - v) ** 2.2) + r
    return [w * sin(a), 1.164 - 0.346 * v + 0.003 * sin(13 * a) * v ** 4, d * cos(a) - 0.006]
  }
  sheet(g, fabric, 260, 32, pleat, [8, 3])
  sheet(
    g,
    fabric,
    104,
    6,
    (u, v) => [
      (0.142 + 0.022 * v) * sin(tau * u),
      1.18 - 0.038 * v,
      (0.111 + 0.014 * v) * cos(tau * u) - 0.006,
    ],
    [8, 0.3],
  )
  tube(
    g,
    fabric,
    0.0016,
    pts(260, (u) => pleat(u, 1)),
    300,
    5,
  )
  merge(g)
  action(g, {
    name: 'Pleated skirt',
    fabric: 'Knife pleats',
    info: 'High waist  ·  Fine knit  ·  Folded hem',
    item: () => items()[1],
  })
  frames.push(() => {
    if (g.visible) fabric.color.set(skirtColors[get().shorts]).multiplyScalar(1.36)
  })
}
