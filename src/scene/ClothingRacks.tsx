import * as T from 'three'
import { Spring } from '../physics/ClothSolver'
import { mat } from '../shaders/FabricShaders'
import { chime, say, set } from '../store'
import { label } from '../textures/ProceduralFabricMaps'
import { shade } from './decor'
import {
  PI,
  Parent,
  Surface,
  action,
  ball,
  batch,
  box,
  cos,
  cyl,
  frames,
  group,
  lerp,
  m,
  mergeFixture,
  pts,
  ring,
  rod,
  sheet,
  sin,
  tau,
  tube,
} from './model'
const names = [
  'Silk Slip',
  'Lace Cardigan',
  'Pleated Mini',
  'Knit Bolero',
  'Denim Jacket',
  'Satin Corset',
  'Bias Gown',
]
const styles = ['Seoul', 'Jardin', 'Lumière', 'Étoile']
const palettes = [
  ['#f7e7d6', '#f8f1e3', '#dfb8a1', '#f7ded0', '#88a0af', '#fff9ee', '#be8083'],
  ['#7a8799', '#eae3d2', '#e4bfaa', '#eeeada', '#707983', '#eec7af', '#f4dec7'],
  ['#9c9893', '#ddbdaa', '#c48d88', '#c5d3c4', '#586d81', '#ebe5dc', '#763843'],
  ['#5c393c', '#dfceb9', '#43383b', '#9d9994', '#4e535b', '#bbb69c', '#eadaca'],
]
export function racks(root: Parent) {
  const wood = mat('#b78251', { map: m.oak }),
    paper = mat('#fff8e9')
  for (const [index, [x, z, a]] of [
    [1.41, -1.49, -0.42],
    [-1.59, 3.975, 3.14],
    [3.71, -0.08, -PI / 2],
    [2.79, 3.82, PI],
  ].entries()) {
    const rack = group(root, x, 0, z)
    rack.rotation.y = a
    const frame = group(rack)
    for (const sign of [-1, 1]) {
      const xx = sign * 1.06
      box(frame, m.stone, xx, 0.045, 0, 0.182, 0.09, 0.52, 0.028)
      cyl(frame, m.brass, xx, 0.94, 0, 0.017, 1.75)
      cyl(frame, m.brass, xx, 0.11, 0, 0.037, 0.08)
      ball(frame, m.brass, xx, 1.808, 0, 0.026)
      ring(frame, m.brass, xx, 1.76, 0, 0.019, 0.003)
      shade(rack, xx, 0, 0.26, 0.42)
    }
    rod(frame, m.brass, [-1.07, 1.808, 0], [1.07, 1.808, 0], 0.017)
    rod(frame, m.brass, [-1.06, 0.153, 0], [1.06, 0.153, 0], 0.013)
    mergeFixture(frame)
    action(frame, {
      name: styles[index] + ' collection',
      click: () => say(styles[index] + '  ·  Select a garment to see its tag'),
    })
    const positions = Array.from({ length: 7 }, (_, j) => (j - 3) * 0.237)
    const hook = new T.TubeGeometry(
      new T.CatmullRomCurve3(
        pts(18, (u) => [0.029 * cos(u * PI * 1.64), 0.03 * sin(u * PI * 1.64), 0]).map(
          (p) => new T.Vector3(...p),
        ),
      ),
      20,
      0.0034,
      6,
    )
    const hooks = batch(rack, hook, m.brass, 7, () => {})
    const temp = new T.Object3D()
    const spin = Array(7).fill(0)

    action(hooks, {
      name: 'Turn hanger hook',
      click: (hit) => (spin[hit?.instanceId ?? 0] += PI),
    })
    for (let i = 0; i < 7; i++) {
      const j = (i + index * 2 + (index === 0 ? 6 : 0)) % 7
      const hanger = group(rack, positions[i], 1.808, 0),
        cloth = group(hanger)
      hanger.rotation.y = -0.96 + 0.1 * sin(i)
      const swing = new Spring(0, 39, 5),
        turn = new Spring(0, 66, 7),
        ticket = new Spring(0, 62, 4)
      const k = group(hanger)
      rod(k, m.brass, [0, -0.018, 0], [0, -0.088, 0], 0.003)
      tube(k, wood, 0.015, [
        [-0.212, -0.16, 0],
        [-0.18, -0.132, 0],
        [0, -0.084, 0],
        [0.18, -0.132, 0],
        [0.212, -0.16, 0],
      ])
      rod(k, wood, [-0.203, -0.153, 0], [0.203, -0.153, 0], 0.006)
      mergeFixture(k)
      const shades = [
        ['Pearl', 'Ivory', 'Shell', 'Petal', 'Mist', 'Ivory', 'Dusk'],
        ['Slate', 'Ivory', 'Sand', 'Bone', 'Ash', 'Apricot', 'Champagne'],
        ['Stone', 'Clay', 'Dahlia', 'Sage', 'Indigo', 'Shell', 'Berry'],
        ['Fig', 'Cream', 'Noir', 'Pewter', 'Midnight', 'Flax', 'Almond'],
      ]
      const item = {
        name: styles[index] + ' ' + names[j],
        shade: shades[index][i],
        price: [124, 89, 72, 84, 138, 98, 164][j] + 4 * index,
        size: ['XS', 'S', 'M'][i % 3],
      }
      const open = () => set({ product: item, panel: 'product' })
      let touchingStop = false
      const manipulate = (dx: number) => {
        const desired = positions[i] + dx * 0.003,
          move = T.MathUtils.clamp(
            desired,
            (positions[i - 1] ?? -1.12) + 0.192,
            (positions[i + 1] ?? 1.12) - 0.192,
          )
        if (desired !== move && !touchingStop) chime(1312)
        touchingStop = desired !== move
        positions[i] = move
        swing.kick(dx * 0.022)
        turn.kick(dx * 0.045)
      }
      const fluid = j === 0 || j === 6,
        mini = j === 2,
        corset = j === 5
      const material = mat(palettes[index][i], {
        side: T.DoubleSide,
        sheen: 1,
        sheenColor: 0xffefe8,
        sheenRoughness: 0.48,
        roughness: fluid || corset ? 0.32 : 0.72,
        ...(j === 1
          ? { map: m.f.lace, normalMap: m.f.laceNormal, alphaMap: m.f.lace, alphaTest: 0.56 }
          : j === 4
            ? { map: m.f.wash, normalMap: m.f.denimNormal }
            : j === 3
              ? { map: m.knit, bumpMap: m.knit, bumpScale: 0.002 }
              : {}),
      })
      const ripple = new T.Uniform(0)
      const lighting = material.onBeforeCompile
      material.onBeforeCompile = (shader, renderer) => {
        lighting.call(material, shader, renderer)
        shader.uniforms.sway = ripple
        shader.vertexShader =
          'uniform float sway;\n' +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            `
 #include <begin_vertex>
 float weight=smoothstep(.14,.78,-position.y);
 transformed.z+=sway*weight*sin(position.x*27.+position.y*10.)*.037;
 transformed.y+=sway*weight*sin(position.x*16.)*.009;`,
          )
      }
      const length = [1.24, 0.68, 0.548, 0.51, 0.67, 0.49, 1.43][j] + index * 0.019
      const cut: Surface = (u, v) => {
        const a = u * tau + 0.07 * sin(v * 4 + index),
          d = sin(a)
        const y = mini
          ? 0.16
          : fluid || corset
            ? 0.17 + 0.122 * (1 - Math.abs(d))
            : 0.113 + 0.045 * Math.abs(d) + 0.074 * Math.max(0, cos(a)) ** 4
        const fold =
          (0.018 + 0.021 * v) * sin(a * (mini ? 21 : 9) + v * 1.7) + 0.012 * cos(a * 16 + v * 2)
        const w =
          fluid || mini
            ? 0.165 - 0.032 * sin(v * PI * 1.39) + 0.16 * v * v
            : corset
              ? 0.166 - 0.03 * sin(v * PI)
              : 0.201 + 0.03 * cos(v * 6)
        return [
          d * (w + fold),
          -lerp(y, length, v) + 0.024 * v * sin(7 * a),
          cos(a) * (0.052 + fold + 0.034 * v * v),
        ]
      }
      sheet(cloth, material, 64, 22, cut, [4, 5])
      for (const s of [-1, 1]) {
        if (fluid || corset)
          tube(cloth, material, 0.005, [
            [s * 0.117, -0.205, 0.04],
            [s * 0.126, -0.114, 0],
            [s * 0.123, -0.205, -0.044],
          ])
        else if (mini) box(cloth, m.brass, s * 0.134, -0.161, 0, 0.024, 0.051, 0.019, 0.005)
        else
          sheet(
            cloth,
            material,
            24,
            16,
            (u, v) => [
              s * (0.19 + 0.085 * v + (0.072 - 0.016 * v) * sin(tau * u)),
              -0.155 - v * (j === 3 ? 0.38 : 0.61) + 0.015 * sin(17 * u),
              0.015 + cos(u * tau) * (0.083 + 0.01 * sin(7 * v + u * 31)),
            ],
            [2, 4],
          )
      }
      if (!fluid && !mini)
        for (let n = 0; n < 5; n++) ball(cloth, m.pearl, 0, -0.228 - 0.057 * n, 0.076, 0.006)
      if (j === 4)
        for (const s of [-1, 1]) box(cloth, material, 0.093 * s, -0.3, 0.068, 0.119, 0.115, 0.01, 0.008)
      if (corset)
        for (let n = 0; n < 9; n++)
          tube(
            cloth,
            m.cream,
            0.0019,
            pts(8, (t) => cut(n / 8, t)),
            8,
            4,
          )
      tube(
        cloth,
        material,
        0.0025,
        pts(68, (u) => cut(u, 0.004)),
        82,
        4,
      )
      for (const u of [0.25, 0.75])
        tube(
          cloth,
          material,
          0.002,
          pts(15, (v) => cut(u, v)),
          22,
          4,
        )
      if (index === 1 || index === 3)
        tube(
          cloth,
          m.cream,
          0.0022,
          pts(68, (u) => cut(u, mini ? 0.12 : 0.981)),
          76,
          5,
        )
      const hem = pts(72, (u) => cut(u, 0.993))
      if (j === 4) {
        const line = new T.CatmullRomCurve3([
          new T.Vector3(),
          new T.Vector3(0.002, -0.009, 0.003),
          new T.Vector3(-0.001, -0.018, 0.005),
        ])
        batch(cloth, new T.TubeGeometry(line, 4, 0.00048, 4), m.cream, 285, (o, n) => {
          o.position.set(...cut(n / 285, 0.997))
          o.rotation.y = n * 1.618
          o.scale.y = 0.25 + 0.75 * sin(n * 3.25) ** 2
        })
      }
      tube(cloth, material, mini ? 0.008 : 0.003, hem, 80, 5)
      const thread = new T.CatmullRomCurve3(hem.map((p) => new T.Vector3(...p)))
      batch(cloth, new T.BoxGeometry(0.0036, 0.001, 0.001), m.thread, 190, (o, n) => {
        o.position.copy(thread.getPointAt(n / 190))
        o.position.y -= 0.003
        o.quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), thread.getTangentAt(n / 190))
      })
      mergeFixture(cloth)
      // Include the maximum vertex shader displacement in the view test.
      for (const part of cloth.children)
        if (part instanceof T.Mesh && part.material === material) part.userData.sway = ripple
      const size = mat('#fffdf9', { map: label([item.size], '#fff8ed', '#34211d', 128, 96) })
      const neck = cut(0.5, 0.01)
      box(cloth, size, neck[0], neck[1] - 0.008, neck[2] + 0.003, 0.039, 0.023, 0.004)
      const tagString = pts(11, (t) => [
        0.11 + 0.005 * sin(t * PI),
        -0.194 - 0.025 * t,
        0.091 - 0.049 * t,
      ])
      tube(cloth, paper, 0.00083, tagString, 12, 4)
      const card = group(cloth, 0.11, -0.194, 0.093)
      rod(card, paper, [0, 0, 0], [0, -0.083, 0.004], 0.0009)
      ring(card, m.brass, 0, 0.002, 0, 0.006, 0.001, false).scale.x = 0.51
      box(
        card,
        mat('#fff', {
          map: label(['Rosée', item.size, '$' + item.price], '#fdf5e9', '#5c4433', 192, 312),
        }),
        0,
        -0.12,
        0.005,
        0.048,
        0.084,
        0.002,
      )
      action(card, {
        name: item.name + '  ·  $' + item.price,
        click: open,
        touch: () => ticket.kick(0.68),
        item: () => item,
      })
      action(hanger, {
        name: item.name,
        click: open,
        drag: manipulate,
        touch: (_, force) => swing.kick(0.13 * force),
        pass: () => swing.kick(0.58),
        item: () => item,
        info: [
          '100% silk',
          'Floral mesh',
          'Woven cotton',
          'Merino wool',
          'Cotton denim',
          'Silk satin',
          '100% silk',
        ][j],
        fabric: names[j],
      })

      action(k, { name: 'Turn hanger · Drag to slide', click: () => (spin[i] += PI), drag: manipulate })
      let lastX = Infinity,
        lastAngle = Infinity
      frames.push((dt, t) => {
        hanger.position.x = T.MathUtils.damp(hanger.position.x, positions[i], 15, dt)
        hanger.rotation.y =
          T.MathUtils.damp(hanger.rotation.y, -0.96 + 0.1 * sin(i) + spin[i], 10, dt) +
          turn.step(0, dt) * dt
        cloth.rotation.x = swing.step(0.004 * sin(t * 1.4 + i), dt)
        ripple.value = cloth.rotation.x * 3
        card.rotation.z = ticket.step(0.14, dt)
        if (
          Math.abs(hanger.position.x - lastX) < 0.00005 &&
          Math.abs(hanger.rotation.y - lastAngle) < 0.0002
        )
          return
        lastX = hanger.position.x
        lastAngle = hanger.rotation.y
        temp.position.copy(hanger.position)
        temp.rotation.y = hanger.rotation.y
        temp.updateMatrix()
        hooks.setMatrixAt(i, temp.matrix)
        hooks.instanceMatrix.needsUpdate = true
        hooks.boundingSphere = null
      })
    }
  }
}
