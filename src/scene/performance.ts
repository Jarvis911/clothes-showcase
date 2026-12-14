import * as T from 'three'
import { distantFixture } from './scenery'
import { get } from '../store'
import { frames, m } from './model'
export function software(gl: T.WebGLRenderer) {
  const gpu = gl.getContext(),
    ext = gpu.getExtension('WEBGL_debug_renderer_info')
  return !!ext && /swiftshader|llvmpipe/i.test(gpu.getParameter(ext.UNMASKED_RENDERER_WEBGL))
}
export function reduceCost(root: T.Group) {
  // Preserve hero materials, use one specular lobe for peripheral surfaces.
  const variants = new Map<T.MeshPhysicalMaterial, T.MeshPhongMaterial>()
  root.traverse((o) => {
    if (!(o instanceof T.Mesh) || !(o.material instanceof T.MeshPhysicalMaterial)) return
    const a = o.material
    if (a.transparent || o.userData.poplin || o.userData.camisole || o.userData.collection) return
    if (a.metalness > 0.15 || a.clearcoat >= 0.9) return
    if ([m.cotton, m.lined, m.jean, m.ceramic, m.brass, m.silver, m.pearl, m.trim].includes(a)) return
    if (!variants.has(a)) {
      const b = new T.MeshPhongMaterial({
        map: a.map,
        alphaMap: a.alphaMap,
        opacity: a.opacity,
        transparent: a.transparent,
        alphaTest: a.alphaTest,
        side: a.side,
        depthWrite: a.depthWrite,
        shininess: 6 + 100 * (1 - a.roughness),
        specular: a.roughness < 0.4 ? 0x664e3e : 0x161213,
      })
      b.emissive.copy(a.color)
      b.emissiveMap = a.map
      b.emissiveIntensity = 0.48
      b.onBeforeCompile = a.onBeforeCompile
      b.color = a.color
      b.forceSinglePass = true
      variants.set(a, b)
    }
    o.material = variants.get(a)
  })
  if (!variants.size) return
  frames.push(() =>
    variants.forEach((v, a) => {
      v.emissive.copy(a.color)
      v.emissiveIntensity = get().night ? 0.049 : 0.37
    }),
  )
}

// Keep the full geometry for picking and close inspection. Only the color
// pass uses proxies. Preserve every instance, including individual stitches.
export function detailFilter() {
  const proxies = new WeakMap<T.BufferGeometry, T.BufferGeometry>()
  const motionProxies = new WeakMap<T.BufferGeometry, T.BufferGeometry>()
  const swapped: [T.Mesh, T.BufferGeometry][] = []
  // Reuse the live positions, normals, UVs and baked colors. Only the index
  // changes, including the last row and column on odd-sized cloth grids.
  function motionProxy(g: T.BufferGeometry) {
    const prior = motionProxies.get(g)
    if (prior) return prior
    let reduced
    if (g instanceof T.PlaneGeometry) {
      const { widthSegments: w, heightSegments: h } = g.parameters
      if (w < 48 || h < 16) return
      const indices = []
      for (let y = 0; y < h; y += 2) {
        for (let x = 0; x < w; x += 2) {
          const a = y * (w + 1) + x,
            b = Math.min(h, y + 2) * (w + 1) + x
          const step = Math.min(w - x, 2)
          indices.push(a, b, a + step, b, b + step, a + step)
        }
      }
      reduced = new T.BufferGeometry()
      reduced.attributes = g.attributes
      reduced.setIndex(indices)
    } else if (g instanceof T.SphereGeometry) {
      const { radius, widthSegments } = g.parameters
      reduced =
        widthSegments <= 5 ? new T.OctahedronGeometry(radius) : new T.SphereGeometry(radius, 5, 3)
    } else if (g instanceof T.TubeGeometry && g.parameters.tubularSegments === 6) {
      const { path, radius } = g.parameters
      reduced = new T.TubeGeometry(path, 2, radius, 3)
    } else if (g instanceof T.CapsuleGeometry) {
      const { radius, height } = g.parameters
      reduced = new T.CylinderGeometry(radius, radius, height + radius * 2, 3, 1, true)
    }
    if (reduced) motionProxies.set(g, reduced)
    return reduced
  }
  function proxy(g: T.BufferGeometry) {
    const prior = proxies.get(g)
    if (prior) return prior
    let reduced
    if (g instanceof T.CapsuleGeometry) {
      const { radius, height } = g.parameters
      reduced = new T.CapsuleGeometry(radius, height, 1, 3)
    } else if (g instanceof T.TubeGeometry && g.parameters.tubularSegments === 6) {
      const { path, radius } = g.parameters
      reduced = new T.TubeGeometry(path, 3, radius, 3)
    } else if (g instanceof T.SphereGeometry && g.parameters.widthSegments >= 10) {
      reduced = new T.SphereGeometry(g.parameters.radius, 8, 6)
    }
    if (reduced) proxies.set(g, reduced)
    return reduced
  }
  const point = new T.Vector3()
  return {
    limit(root: T.Object3D, eye: T.Camera, moving = false) {
      root.traverseVisible((o) => {
        if (!(o instanceof T.Mesh)) return
        const batch = o instanceof T.InstancedMesh
        const fixture = moving && !batch ? distantFixture(o.geometry) : undefined
        if (batch ? o.count < 20 : !fixture && (!moving || !(o.geometry instanceof T.PlaneGeometry)))
          return
        const bounds = batch ? o : o.geometry
        if (!bounds.boundingSphere) bounds.computeBoundingSphere()
        const sphere = bounds.boundingSphere!
        const distance =
          point.copy(sphere.center).applyMatrix4(o.matrixWorld).distanceTo(eye.position) -
          sphere.radius * o.matrixWorld.getMaxScaleOnAxis()
        if (distance < 0.68) return
        const simplified = fixture ?? (moving ? motionProxy(o.geometry) : proxy(o.geometry))
        if (simplified) {
          if (!batch) simplified.boundingSphere = sphere
          swapped.push([o, o.geometry])
          o.geometry = simplified
        }
      })
    },
    restore() {
      for (const [mesh, g] of swapped) mesh.geometry = g
      swapped.length = 0
    },
  }
}

// Measure consecutive moving frames only. The first stationary frame always
// redraws the entire target so a demand-rendered scene never rests at low resolution.
export function motionBudget(cpuRenderer = false) {
  const last = new T.Matrix4()
  let moving = 0,
    slow = 0
  return (camera: T.Camera, dt: number, enabled: boolean) => {
    if (!enabled || last.equals(camera.matrixWorld)) {
      moving = slow = 0
    } else {
      moving++
      // The first delta includes the idle time before the gesture.
      if (moving > 1 && slow < 3) slow = dt > 0.024 ? slow + (dt > 0.055 ? 3 : 1) : 0
    }
    last.copy(camera.matrixWorld)
    return moving > 0 && (cpuRenderer || slow >= 3)
  }
}
