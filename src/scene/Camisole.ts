import * as T from 'three'
import { mat } from '../shaders/FabricShaders'
import { get, items, silkColors } from '../store'
import { canvas } from '../textures/ProceduralFabricMaps'
import { Spring } from '../physics/ClothSolver'
import { silverDrop } from './Wardrobe'
import {
  P,
  Parent,
  Surface,
  PI,
  cos,
  sin,
  lerp,
  group,
  action,
  tube,
  sheet,
  merge,
  ball,
  frames,
  pts,
} from './model'

// Each repeat contains two embroidered rosettes, their stems and openwork
// edging. All of the stitches share one alpha texture.
function embroidery() {
  return canvas(
    1536,
    1024,
    (c) => {
      c.scale(2, 2)
      c.fillStyle = 'black'
      c.fillRect(0, 0, 768, 512)
      c.strokeStyle = 'white'
      c.fillStyle = 'white'
      c.lineCap = 'round'
      function arc(x: number, y: number, r: number, width: number) {
        c.lineWidth = width
        c.beginPath()
        c.arc(x, y, r, 0, PI * 2)
        c.stroke()
      }
      function petal(x: number, y: number, a: number, length: number, width: number) {
        c.save()
        c.translate(x, y)
        c.rotate(a)
        for (let i = -4; i <= 4; i++) {
          const t = i / 4
          c.lineWidth = 3.35
          c.beginPath()
          c.moveTo(0, 0)
          c.bezierCurveTo(
            t * width,
            length * 0.41,
            t * width * 1.5,
            length * 0.84,
            t * width * 0.43,
            length * (1 - 0.2 * t * t),
          )
          c.stroke()
        }
        c.restore()
      }
      // A second yarn follows the petal perimeter. Tiny picots remain visible under the loupe.
      function tendril(x: number, y: number, theta: number, length: number) {
        c.save()
        c.translate(x, y)
        c.rotate(theta)
        c.lineWidth = 4
        c.beginPath()
        c.moveTo(0, 0)
        c.bezierCurveTo(18, -35, -8, -length * 0.66, 3, -length)
        c.stroke()
        for (let j = 0; j < 4; j++) {
          const yy = -length * (0.24 + 0.19 * j)
          for (const s of [-1, 1]) petal(4, yy, s * 2.36, 38 - 4 * j, 5.4)
        }
        arc(3, -length, 6, 5)
        c.restore()
      }
      function flower(x: number, y: number, r: number) {
        for (let i = 0; i < 8; i++) {
          const a = (i * PI) / 4
          petal(
            x - r * 0.36 * sin(a),
            y + r * 0.36 * cos(a),
            a,
            r * (0.62 + 0.06 * sin(i * 7)),
            r * 0.144,
          )
        }
        c.beginPath()
        c.arc(x, y, 0.32 * r, 0, 2 * PI)
        c.fillStyle = 'black'
        c.fill()
        c.fillStyle = 'white'
        arc(x, y, r * 0.33, 9)
        arc(x, y, r * 0.08, 6)
      }
      for (let i = -1; i < 5; i++) {
        const x = i * 192
        c.beginPath()
        c.moveTo(x, 80)
        c.bezierCurveTo(x + 55, 2, x + 141, 2, x + 192, 80)
        c.lineWidth = 11
        c.stroke()
        c.lineWidth = 5
        c.beginPath()
        c.moveTo(x, 95)
        c.bezierCurveTo(x + 55, 17, x + 141, 17, x + 192, 95)
        c.stroke()
        for (let j = 0; j < 12; j++) {
          const u = j / 12
          arc(x + u * 192, 69 - 57 * 4 * u * (1 - u), 5, 3)
        }
        for (const sign of [-1, 1]) {
          c.beginPath()
          c.moveTo(x, 86)
          c.bezierCurveTo(x + 88 * sign, 164, x + 112 * sign, 46, x + 53 * sign, 75)
          c.stroke()
        }
      }
      for (let i = 0; i < 2; i++) {
        const x = i * 384
        c.beginPath()
        c.lineWidth = 7
        c.moveTo(x, 235)
        c.bezierCurveTo(x + 104, 115, x + 259, 334, x + 384, 235)
        c.stroke()
        c.beginPath()
        c.moveTo(x + 119, 199)
        c.quadraticCurveTo(x + 181, 391, x + 302, 415)
        c.stroke()
        tendril(x + 95, 294, -2.82, 155)
        tendril(x + 289, 218, 0.64, 128)
        c.lineWidth = 5
        c.beginPath()
        c.moveTo(x + 8, 393)
        c.bezierCurveTo(x + 80, 260, x + 284, 458, x + 392, 393)
        c.stroke()
        flower(x + 100, 209, 113)
        flower(x + 259, 257, 84)
        flower(x + 18, 308, 48)
        for (let k = 0; k < 6; k++) {
          const u = k / 6
          petal(x + 143 + u * 153, 264 + u * 161, 0.85, 52 - 22 * u, 10)
          petal(x + 143 + u * 153, 264 + u * 161, -1.5, 47 - 15 * u, 10)
        }
        flower(x + 310, 418, 52)
        flower(x + 82, 392, 42)
        petal(x + 234, 191, -0.68, 82, 13)
        petal(x + 240, 185, -1.22, 79, 12)
        petal(x + 108, 279, 0.2, 68, 11)
      }
    },
    false,
  )
}

function bow(g: Parent, fit: (a: number, y: number, pad?: number) => P) {
  const satin = mat('#fff9eb', { side: T.DoubleSide, roughness: 0.36, sheen: 0.6, sheenColor: 0xfff2e4 })
  const centerZ = fit(0, 1.344, 0.009)[2]
  const tie = group(g, 0, 1.344, centerZ)
  for (const s of [-1, 1]) {
    sheet(tie, satin, 42, 10, (u, v) => {
      const t = sin(u * PI),
        w = v - 0.5
      return [
        s * (0.003 + 0.046 * t + w * 0.006),
        (0.005 + s * 0.003) * t + (0.01 + 0.014 * t) * w - 0.004 * t * t,
        0.003 + 0.008 * sin(u * PI * 2) + 0.002 * sin(6 * v) * t,
      ]
    })
    sheet(tie, satin, 48, 9, (u, v) => {
      const w = v - 0.5
      const x = 0.005 + 0.019 * sin(1.8 * u) + 0.005 * u + 0.017 * w + 0.002 * sin(11 * u + s)
      const y = 1.344 - (0.259 + 0.014 * s) * u + 0.004 * w * u ** 6
      const a = Math.asin(x / fit(PI / 2, y)[0])
      return [s * x, y - 1.344, fit(a, y, 0.007)[2] - centerZ + 0.001 * sin(5 * v + 7 * u)]
    })
  }
  ball(tie, satin, 0, 0, 0.006, 0.008, 0.007, 0.006)
  merge(tie)
  const spring = new Spring(0, 62, 6)
  frames.push((dt) => {
    tie.rotation.z = spring.step(0, dt)
  })
  action(
    tie,
    {
      name: 'Ivory ribbon',
      fabric: 'Satin',
      info: 'Folded bow  ·  Bias-cut tails',
      item: () => items()[0],
      touch: () => spring.kick(0.25),
      click: () => spring.kick(0.55),
    },
    [0, 0, 0.012],
  )
}
export function camisole(parent: Parent, body: (y: number, a: number) => P) {
  const g = group(parent)
  const rib = canvas(
    512,
    512,
    (c) => {
      c.fillStyle = 'white'
      c.fillRect(0, 0, 512, 512)
      for (let j = 0; j < 512; j += 8) {
        c.fillStyle = '#b8b8b8'
        c.fillRect(j, 0, 2, 512)
        c.fillStyle = '#d8d8d8'
        c.fillRect(j + 2, 0, 2, 512)
      }
    },
    false,
  )
  const mesh = canvas(
    512,
    512,
    (c) => {
      c.fillStyle = '#bdbdbd'
      c.fillRect(0, 0, 512, 512)
      c.strokeStyle = '#fff'
      c.lineWidth = 1.85
      c.beginPath()
      for (let i = -512; i <= 1024; i += 16) {
        c.moveTo(i, 0)
        c.lineTo(i + 512, 512)
        c.moveTo(i, 0)
        c.lineTo(i - 512, 512)
      }
      c.stroke()
    },
    false,
  )
  const knit = mat('#15141e', {
    side: T.DoubleSide,
    bumpMap: rib,
    bumpScale: 0.00065,
    map: rib,
    roughness: 0.82,
    sheen: 0.29,
    sheenColor: 0x372c3f,
  })
  const voile = mat('#12121a', {
    roughness: 0.85,
    transparent: true,
    opacity: 0.89,
    alphaMap: mesh,
    side: T.DoubleSide,
    depthWrite: true,
    forceSinglePass: true,
  })
  const thread = embroidery()
  const lace = mat('#fffaf1', {
    alphaMap: thread,
    bumpMap: thread,
    bumpScale: 0.00032,
    alphaTest: 0.26,
    emissive: 0xaaa195,
    emissiveIntensity: 0.31,
    side: T.DoubleSide,
    roughness: 0.73,
  })
  const binding = mat('#fff9ef', { roughness: 0.46 })
  // The underbust seam is shared between both cups and the rib-knit panels.
  const edge = 1.3
  function under(a: number) {
    const u = Math.min(1, Math.abs(a) / edge)
    return 1.344 + 0.074 * u * u - 0.014 * sin(u * PI) + 0.01 * Math.max(0, -cos(a))
  }
  function fit(a: number, y: number, pad = 0): P {
    const [x, , z] = body(y, a)
    const hip = T.MathUtils.smoothstep(y, 1.085, 1.195)
    const chest = T.MathUtils.smoothstep(y, 1.31, 1.42)
    const ripple =
      0.0006 * sin(34 * a + 12 * y + sin(13 * a)) +
      0.00038 * sin(79 * a + y * 7) +
      0.0024 *
        sin(97 * y - 3 * a + sin(a * 5 + 14 * y)) *
        sin(a) ** 2 *
        Math.exp(-(((y - 1.21) / 0.09) ** 2))
    const margin = 0.006 + ripple + pad
    return [
      x + sin(a) * (margin + (0.018 + 0.007 * cos(a) ** 2) * (1 - hip)),
      y,
      z + cos(a) * (margin + 0.047 * (1 - hip)) + 0.016 * Math.max(0, cos(a)) ** 15 * chest,
    ]
  }
  const panel = (a: number, v: number, pad = 0) =>
    fit(a, lerp(under(a), 1.032 + 0.037 * sin(a) ** 2 + 0.002 * sin(a * 4), v), pad)
  for (const side of [-1, 1]) {
    const half = group(g)
    half.scale.x = side
    const width = (v: number) => 0.485 + 0.056 * sin(v * PI) - 0.112 * v
    const solid: Surface = (u, v) => panel(lerp(width(v), PI, u), v)
    sheet(half, knit, 116, 62, solid, [2.9, 2])
    const inset: Surface = (u, v) => panel(width(v) * u, v)
    sheet(half, voile, 24, 54, inset, [2.5, 10])
    sheet(half, lace, 102, 18, (u, v) => panel(width(u) + (0.51 - v) * 0.49, u, 0.0036), [3.65, 1])
    tube(
      half,
      knit,
      0.0015,
      pts(96, (u) => solid(u, 1)),
      110,
      5,
    )
    // Plunge at center front and rise to the narrow shoulder straps.
    const cup = (u: number, v: number, pad = 0): P => {
      const a = edge * u
      const peak =
        u < 0.734 ? 1.368 + 0.126 * (u / 0.734) ** 1.18 : lerp(1.494, under(edge), (u - 0.734) / 0.266)
      return fit(a, lerp(peak, under(a), v), pad)
    }
    sheet(half, voile, 84, 24, cup, [7.6, 3.9])
    const flowers = sheet(
      half,
      lace,
      128,
      24,
      (u, v) => {
        const t = u * 0.739
        const span = 0.084 / (cup(t, 0)[1] - under(edge * t))
        const w = Math.min(1, span) * v
        const y = cup(t, w)[1] + 0.016 * (1 - v)
        return fit(edge * t, y, 0.0036)
      },
      [1.72, 1],
    )
    // Bias the stitches across the sloping neckline to keep the rosettes round.
    const uv = flowers.geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) + 0.35 * uv.getY(i))
    tube(
      half,
      binding,
      0.0038,
      pts(84, (u) => cup(u, 1, 0.001)),
      116,
      7,
    )
    tube(
      half,
      binding,
      0.0027,
      pts(36, (u) => cup(0.734 + 0.266 * u, 0, 0.001)),
      38,
      7,
    )
    tube(
      half,
      binding,
      0.003,
      pts(74, (u) => panel(lerp(edge, PI, u), 0, 0.001)),
      78,
      7,
    )
    const apex = cup(0.734, 0)
    const strap = [
      apex,
      [0.141, 1.551, 0.09],
      [0.148, 1.595, 0.075],
      [0.151, 1.616, 0.054],
      [0.15, 1.629, 0.017],
      [0.15, 1.629, -0.023],
      [0.15, 1.616, -0.067],
      [0.146, 1.589, -0.091],
      [0.144, 1.54, -0.089],
      [0.135, 1.48, -0.083],
      panel(2.18, 0),
    ] as P[]
    tube(half, binding, 0.00335, strap, 70, 8)
    merge(half)
  }
  g.traverse((o) => {
    if (o instanceof T.Mesh) {
      o.userData.camisole = true
      if (o.material === lace) {
        o.castShadow = false
        o.receiveShadow = false
        o.userData.trim = true
      }
    }
  })
  action(g, {
    name: 'Floral lace camisole',
    fabric: 'Ribbed knit & embroidered tulle',
    info: 'Scalloped ivory lace  ·  Satin straps  ·  Ribbon tie',
    item: () => items()[0],
  })
  bow(parent, fit)
  silverDrop(parent, body)
  let last = -1
  frames.push(() => {
    if (get().top === last) return
    last = get().top
    knit.color.set(silkColors[last])
    voile.color.copy(knit.color)
  })
}
