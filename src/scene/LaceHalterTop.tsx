import * as T from 'three'
import { ClothSolver, Spring } from '../physics/ClothSolver'
import { mat } from '../shaders/FabricShaders'
import { clasp, get, items } from '../store'
import {
  P,
  Parent,
  mesh,
  action,
  ball,
  batch,
  cos,
  refreshSheet,
  frames,
  group,
  lerp,
  m,
  merge,
  pts,
  ring,
  sin,
  stitches,
  tube,
} from './model'
type Section = (y: number) => readonly [number, number, number]
type Pattern = (u: number, v: number) => ReturnType<typeof point>

// The clasp changes only the angle around the form. Store all factors
// independent of that angle once, including the folds and seam offsets.
function point(
  section: Section,
  y: number,
  bodyY: number,
  u: number,
  v: number,
  angle: number,
  turn: number,
  r: number,
) {
  const [width, depth, offset] = section(bodyY)
  return {
    y,
    u,
    v,
    angle,
    turn,
    width,
    depth,
    offset,
    bodyY,
    r,
    dx: 0,
    dy: 0,
    dz: 0,
    shoulder: 0.012 * Math.exp(-(((bodyY - 1.593) / 0.046) ** 2)),
    chest: 0.082 * Math.exp(-(((bodyY - 1.421) / 0.075) ** 2)),
    sternum: 0.004 * Math.exp(-(((bodyY - 1.51) / 0.088) ** 2)),
    navel: 0.004 * Math.exp(-(((bodyY - 1.194) / 0.006) ** 2)),
    x: 0,
    z: 0,
    axisX: 0,
    axisZ: 0,
  }
}
function pose(p: ReturnType<typeof point>, opening: number) {
  const a = p.angle + opening * p.turn,
    sa = sin(a),
    ca = cos(a),
    x = p.width * sa
  let z = p.depth * ca + p.offset
  if (ca > 0) {
    const ax = Math.abs(x)
    const chest =
      p.chest * Math.exp(-(((Math.sqrt(x * x + 0.000169) - 0.079) / 0.075) ** 2)) * ca ** 0.36
    const collar =
      0.008 * Math.exp(-(((p.bodyY - 1.582 - 0.11 * ax) / 0.011) ** 2)) * Math.min(1, ax * 11)
    z +=
      chest +
      ca *
        (collar -
          p.sternum * Math.exp(-((x / 0.037) ** 2)) -
          p.navel * Math.exp(-((x / 0.01) ** 2)) +
          p.shoulder * sa * sa)
  }
  p.x = lerp(x, 0.202 * sa, p.v) + sa * (p.r + 0.007 * p.v) + p.dx
  p.z = lerp(z, 0.186 * ca, p.v) + p.r * ca + p.dz
  p.axisX = p.v * sa
  p.axisZ = p.v * ca
}

export function halter(g: Parent, section: Section) {
  const open = new Spring(0, 85, 12),
    velvet = mat('#211d27', { sheen: 0.8 })
  frames.push((dt) => {
    open.step(get().clasp ? 0 : 1, dt)
  })
  for (const s of [-1, 1]) {
    const half = group(g)
    half.scale.x = s
    const wave = new ClothSolver()
    action(half, {
      name: 'Swiss-dot lace halter',
      fabric: 'Floral lace',
      info: '88% nylon  ·  12% elastane',
      item: () => items()[0],
      touch: (h, f) => wave.touch(((h.uv?.x || 0) / 2) % 1, f * 0.25),
      pass: () => wave.touch(0.4, 0.46),
      drag: (dx, dy) => wave.touch(0.35, Math.max(-0.5, Math.min(0.5, dx * 0.025 + dy * 0.01))),
    })
    const seam = (u: number) => 1.374 - 0.042 * sin(u * 2.84) + 0.008 * u
    const cup: Pattern = (u, v) => {
      const a = lerp(0.679 + 0.065 * (u - 0.5), 0.141 + u * 1.85, v ** 0.78)
      const y = lerp(1.56, seam(u), v) + 0.017 * sin(u * Math.PI) * sin(v * Math.PI)
      const r =
        0.006 +
        0.0058 * (1 + sin(57 * u + v * 3)) * v ** 3 +
        0.003 * sin(u * 21) * v ** 2 +
        0.016 * (1 - u) ** 6
      return point(section, y, y, u, 0, a, 0.34 * (1 - u) * v ** 0.78, r)
    }
    const panel: Pattern = (u, v) => {
      const a =
        0.141 +
        u * 1.85 +
        v * (0.071 + 0.071 * sin(v * 5 + s * 0.19) + 0.123 * u) +
        0.02 * cos(v * 85 + s) * (1 - u) ** 8
      const y =
        seam(u) -
        v *
          (0.228 +
            (0.226 - 0.019 * s) * (1 - Math.abs(u - 0.29 - 0.025 * s) * 1.57) +
            0.008 * sin(61 * u) +
            0.005 * cos(u * 104))
      const r =
        0.012 +
        (0.005 + 0.016 * v) * sin(u * 34 + s + v * 1.55 + 1.3 * sin(9 * u + v * 0.81)) +
        0.006 * sin(u * 82 + v * 5 + sin(v * 9 + u * 23)) * (0.6 + v) +
        0.009 * cos(u * 19 - v * 4) * v +
        0.008 * sin(107 * u + v) * v ** 5 +
        0.004 * sin(46 * v + u * 22) * v ** 3
      const p = point(section, y, seam(u), u, v, a, 0.34 * (1 - u), r)
      p.dx = 0.019 * v * s * sin(u * 5 + v * 3)
      p.dz = 0.015 * (1 - u) ** 5 + 0.021 * sin(v * 3)
      return p
    }
    const updates: ((changed: boolean) => void)[] = []
    function surface(
      material: T.Material,
      w: number,
      h: number,
      pattern: Pattern,
      flow: boolean,
      rx = 1,
      ry = 1,
    ) {
      const geometry = new T.PlaneGeometry(1, 1, w, h)
      const { position, normal, uv } = geometry.attributes
      ;(position as T.BufferAttribute).setUsage(T.DynamicDrawUsage)
      ;(normal as T.BufferAttribute).setUsage(T.DynamicDrawUsage)
      const points: ReturnType<typeof point>[] = []
      for (let j = 0; j <= h; j++)
        for (let i = 0; i <= w; i++) {
          uv.setXY(points.length, (i / w) * rx, (1 - j / h) * ry)
          points.push(pattern(i / w, j / h))
        }
      const coords = position.array
      function write(changed: boolean) {
        if (!changed && !flow) return
        for (let i = 0; i < points.length; i++) {
          const p = points[i]
          if (changed) pose(p, open.x)
          const d = flow ? wave.sample(p.u) : 0
          coords[i * 3] = p.x + d * p.axisX
          coords[i * 3 + 1] = p.y + p.dy
          coords[i * 3 + 2] = p.z + d * p.axisZ
        }
        refreshSheet(geometry, w, h)
      }
      write(true)
      updates.push(write)
      return mesh(half, geometry, material)
    }
    const fabric = surface(m.cotton, 104, 75, panel, true, 1.86, 2.36)
    fabric.renderOrder = s === 1 ? 4 : 3
    surface(m.lined, 92, 48, cup, false, 1.42, 1.16)
    function edge(f: Pattern, t: number, horizontal = false, width = 0.002) {
      const path: Pattern = (u, v) => {
        const p = horizontal ? f(u, t) : f(t, u)
        p.dx += (horizontal ? 0 : v - 0.5) * width * 1.8
        p.dy += (horizontal ? v - 0.5 : 0) * width * 1.8
        p.dz += 0.0015 + 0.0008 * sin(v * Math.PI)
        return p
      }
      surface(m.trim, 155, 3, path, f === panel)
      surface(
        m.pearl,
        384,
        1,
        (u, v) => {
          const p = path(u, Math.abs(((u * 96) % 1) - 0.5) * 1.4 + 0.1 + 0.12 * v)
          p.dz += 0.00046
          return p
        },
        f === panel,
      )
    }
    edge(panel, 0)
    edge(panel, 1)
    edge(panel, 1, true)
    edge(cup, 0)
    edge(cup, 1)
    edge(cup, 1, true, 0.0035)
    const mat4 = new T.Matrix4()
    function flock(f: Pattern, rows: number, isCup = false) {
      const uv: number[][] = []
      for (let j = 0; j < rows; j++) {
        const v = (j + 0.5) / rows,
          n = isCup ? Math.round(v * 14) + 1 : 15
        for (let i = 0; i < n; i++) {
          const u = (i + 0.28 + 0.44 * (j % 2)) / n
          uv.push([u, v + 0.018 * sin(11 * u + j * 0.7) + 0.004 * sin(i * 39 + j * 34)])
        }
      }
      const o = batch(half, new T.SphereGeometry(0.00181, 10, 7), velvet, uv.length, () => {})
      o.frustumCulled = false
      o.renderOrder = 6
      const points = uv.map(([u, v]) => f(u, v))
      function write(changed: boolean) {
        if (!changed && isCup) return
        for (let i = 0; i < points.length; i++) {
          const p = points[i]
          if (changed) pose(p, open.x)
          const d = wave.sample(p.u)
          o.setMatrixAt(
            i,
            mat4.makeTranslation(
              p.x + d * p.axisX + 0.0009 * sin(p.u * 2),
              p.y,
              p.z + d * p.axisZ + 0.0009 * cos(p.u * 2),
            ),
          )
        }
        o.instanceMatrix.needsUpdate = true
        o.boundingSphere = null
      }
      write(true)
      updates.push(write)
    }
    flock(cup, 8, true)
    flock(panel, 15)
    const anchor = cup(0.5, 0)
    pose(anchor, 0)
    const bindings = group(half),
      strap: P[] = [
        [anchor.x, anchor.y, anchor.z],
        [0.101, 1.586, 0.096],
        [0.078, 1.642, 0.049],
        [0.077, 1.664, -0.018],
        [0.054, 1.673, -0.055],
        [0, 1.671, -0.074],
      ]
    tube(bindings, m.trim, 0.0032, strap)
    stitches(bindings, strap, m.pearl, 0.0028, 0.00035)
    tube(
      bindings,
      m.trim,
      0.0035,
      pts(38, (u) => {
        const a = 1.85 + u * 1.31
        return [0.154 * sin(a), 1.364 - 0.01 * sin(3 * u), 0.116 * cos(a)]
      }),
    )
    tube(bindings, m.trim, 0.003, [
      [0, 1.671, -0.074],
      [0.03, 1.695, -0.078],
      [0.057, 1.676, -0.082],
      [0.01, 1.671, -0.073],
      [0.037, 1.587, -0.11],
      [0.015, 1.504, -0.123],
    ])
    merge(bindings)
    const clip = group(half)
    ring(clip, m.silver, 0.014, 0, 0, 0.008, 0.0015, false).scale.x = 1.24
    if (s === 1) {
      ball(clip, m.pearl, 0, 0, 0.002, 0.008)
      ring(clip, m.silver, 0, 0, 0, 0.009, 0.0014, false)
    }
    const hit = ball(clip, new T.MeshBasicMaterial({ visible: false }), 0.008, 0, 0, 0.018)
    hit.castShadow = false
    action(
      clip,
      {
        name: () => (get().clasp ? 'Unfasten pearl clasp' : 'Fasten pearl clasp'),
        click: clasp,
        info: 'Freshwater finish  ·  Silver eyelet',
      },
      s === 1 ? [0.002, 0, 0.01] : undefined,
    )
    const hinge = cup(0, 1)
    let last = 0,
      active = false
    frames.push((dt) => {
      wave.update(dt)
      const changed = Math.abs(last - open.x) > 0.00013
      const moving = changed || wave.nodes.some((n) => Math.abs(n.velocity) > 0.0008)
      if (moving || active) {
        for (const update of updates) update(changed)
        if (changed) last = open.x
      }
      active = moving
      pose(hinge, open.x)
      clip.position.set(open.x * 0.06, hinge.y, hinge.z + 0.002)
    })
  }
}
