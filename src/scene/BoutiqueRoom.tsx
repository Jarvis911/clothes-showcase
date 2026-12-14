import camiLight from './camiLight.json'
import blouseLight from './blouseLight.json'
import visibility from './visibility.json'
import * as T from 'three'
import { mat } from '../shaders/FabricShaders'
import { get, say } from '../store'
import { rng } from '../textures/ProceduralFabricMaps'
import { accessories } from './AccessoryBar'
import { checkout } from './CheckoutCounter'
import { racks } from './ClothingRacks'
import { fittingRooms } from './FittingRooms'
import { mannequin } from './HeroMannequin'
import { pedestal } from './PedestalProps'
import { blinds } from './VenetianBlinds'
import { lounge, olive, shade } from './decor'
import { PI, Parent, action, batch, box, cyl, frames, group, init, m, merge } from './model'
function architecture(root: Parent) {
  const floor = group(root),
    rand = rng(9),
    planks: number[][] = []
  for (let i = -14; i <= 14; i++)
    for (let j = -36; j < 36; j++) {
      const x = i * 0.51 + j * 0.102,
        z = i * 0.51 - j * 0.102
      planks.push([x + 0.255, z + 0.051, 0], [x + 0.561, z + 0.255, 1])
    }
  const set = planks.filter(([x, z]) => Math.abs(x - z) < 7.4 && Math.abs(x + z) < 6.9)
  // The inlaid planks meet edge to edge. Only their upper faces and
  // chamfers are ever visible from inside the boutique.
  const plank = new T.BufferGeometry()
  const vertices: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  for (const bevel of [0, 0.001]) {
    for (const [u, v] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      vertices.push((u - 0.5) * (0.507 + 2 * bevel), 0.012 - bevel, (0.5 - v) * (0.0995 + 2 * bevel))
      uv.push(u, v)
    }
  }
  indices.push(0, 1, 2, 0, 2, 3)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    indices.push(i, i + 4, j + 4, i, j + 4, j)
  }
  plank.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  plank.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  plank.setIndex(indices)
  plank.computeVertexNormals()
  const boards = batch(
    floor,
    plank,
    mat('#edd2b1', { map: m.oak, roughness: 0.48 }),
    set.length,
    (o, i) => {
      const [x, z, r] = set[i]
      o.position.set(x, -0.012, z)
      o.rotation.y = (r * PI) / 2
    },
  )
  boards.userData.ignorePick = true
  boards.userData.staticBoards = true
  set.forEach((_, i) => boards.setColorAt(i, new T.Color().setScalar(0.71 + 0.34 * rand())))
  floor.rotation.y = PI / 4
  const room = group(root)
  box(room, m.wall, 0, -0.06, 0, 9, 0.08, 9.3)
  box(room, m.wall, 0, 3.28, 0, 9.4, 0.1, 9.3)
  for (const [x, z, a, w] of [
    [0.55, -4.5, 0, 7.65],
    [4.38, 0, -PI / 2, 9],
    [0.55, 4.5, PI, 7.65],
  ]) {
    const wall = group(room, x, 0, z)
    wall.rotation.y = a
    box(wall, m.wall, 0, 1.6, -0.05, w, 3.3, 0.1)
    for (const [y, h, d] of [
      [0.07, 0.14, 0.045],
      [0.148, 0.016, 0.058],
      [3.09, 0.046, 0.12],
      [3.18, 0.073, 0.19],
    ])
      box(wall, m.wall, 0, y, 0, w, h, d)
    for (let j = -2; j <= 2; j++) {
      for (let s of [-1, 1])
        box(wall, m.wall, 1.48 * j + s * 0.665, 1.6, 0.012, 0.022, 2.53, 0.026, 0.008)
      for (let y of [0.34, 2.86]) box(wall, m.wall, 1.48 * j, y, 0.012, 1.34, 0.024, 0.026, 0.008)
    }
    merge(wall)
  }
  for (const x of [-1.8, 2.2]) {
    box(room, m.brass, x, 3.18, 0, 0.035, 0.044, 7.9)
    for (const z of [-3, -1, 1, 3]) {
      const lamp = group(root, x, 3.1, z)
      lamp.rotation.z = -0.36 * Math.sign(x)
      cyl(lamp, m.brass, 0, 0, 0, 0.056, 0.176)
      const glow = new T.MeshBasicMaterial({ color: 0xfff4d4 })
      cyl(lamp, glow, 0, -0.09, 0, 0.05, 0.003)
      const spot = new T.SpotLight(0xffdeb0, 0, 4.8, 0.5, 0.68)
      spot.target.position.y = -2
      lamp.add(spot.target)
      spot.visible = false
      lamp.add(spot)
      let enabled = z === -1,
        manual = false
      action(lamp, {
        name: 'Spotlight · Toggle or drag',
        click: () => {
          manual = true
          enabled = !enabled
          say(enabled ? 'Spotlight on' : 'Spotlight off')
        },
        drag: (dx, dy) => {
          manual = true
          lamp.rotation.x += dy * 0.01
          lamp.rotation.z += dx * 0.01
        },
      })
      frames.push(() => {
        spot.visible = enabled && (get().night || manual)
        spot.intensity = enabled ? (get().night ? 8 : 5.4) : 0
        glow.color.set(enabled ? 0xfff4d4 : 0x4a3933)
      })
    }
  }
}
export function build(onFirstWear?: (group: T.Group) => void) {
  init()
  const root = new T.Group()
  architecture(root)
  // Draw opaque fixtures before the enclosing room. Early depth testing
  // rejects hidden walls and floor pixels before running their PBR shaders.
  root.traverse((o) => {
    if (o instanceof T.Mesh) o.renderOrder = 2
  })
  blinds(root)
  const form = group(root)
  // One scalar per vertex on the neutral form. Contact light follows
  // textile deformation. Direct light and reflections are still dynamic.
  function light(o: T.Mesh, encoded: string) {
    const bytes = atob(encoded)
    if (bytes.length !== o.geometry.attributes.position.count)
      throw new Error('Rebuild surface visibility with npm run bake')
    const color = new Float32Array(bytes.length * 3)
    for (let i = 0; i < bytes.length; i++) {
      const amount = bytes.charCodeAt(i) / 255
      const v = o.userData.poplin
        ? 0.44 + 0.56 * amount
        : o.material === m.jean
          ? 0.26 + 0.74 * amount
          : 0.14 + 0.86 * amount ** 1.6
      color[i * 3] = v
      color[i * 3 + 1] = v * (1 - 0.045 * (1 - amount))
      color[i * 3 + 2] = v * (1 - 0.08 * (1 - amount))
    }
    return new T.BufferAttribute(color, 3)
  }
  // visibility.json is baked in body, halter, shorts order. Loading shorts
  // before the halter must not shift the per-vertex data for either garment.
  const offsets = { body: 0, halter: 6, shorts: 10 }
  function finish(part: T.Group) {
    part.traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      if (!o.material.transparent && o.renderOrder === 0) o.renderOrder = -1
      if (o.userData.poplin) {
        o.material.vertexColors = true
        o.geometry.setAttribute('color', light(o, blouseLight[1]))
        return
      }
      if (![m.cotton, m.lined, m.ceramic, m.jean].includes(o.material)) return
      const kind = o.material === m.ceramic ? 'body' : o.material === m.jean ? 'shorts' : 'halter'
      const index = offsets[kind]++
      const original = light(o, visibility[index])
      o.material.vertexColors = true
      o.geometry.setAttribute('color', original)
      if (index === 0) {
        const dressed = light(o, blouseLight[0])
        const camisole = light(o, camiLight[0])
        let previous = 'halter'
        frames.push(() => {
          if (get().cut === previous) return
          previous = get().cut
          o.geometry.setAttribute(
            'color',
            previous === 'camisole' ? camisole : previous === 'halter' ? original : dressed,
          )
        })
      }
    })
  }
  const dress = mannequin(
    form,
    onFirstWear &&
      ((part) => {
        finish(part)
        onFirstWear(part)
      }),
  )
  finish(form)
  root.userData.prepareOutfit = dress
  pedestal(root)
  racks(root)
  olive(root, -2.36, -2.91)
  lounge(root)
  shade(root, -0.55, 0.08, 0.46, 0.4)
  shade(root, 0, 0, 0.45, 0.45)
  fittingRooms(root)
  accessories(root)
  checkout(root)
  return root
}
