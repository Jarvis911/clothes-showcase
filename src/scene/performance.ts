import * as T from 'three'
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
  frames.push(() =>
    variants.forEach((v, a) => {
      v.emissive.copy(a.color)
      v.emissiveIntensity = get().night ? 0.049 : 0.37
    }),
  )
}

// Keep the full geometry for picking and close inspection. Switch only the
// small repeated elements in the color pass, preserving every instance.
export function detailFilter() {
  const proxies = new WeakMap<T.BufferGeometry, T.BufferGeometry>()
  const swapped: [T.InstancedMesh, T.BufferGeometry][] = []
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
    limit(root: T.Object3D, eye: T.Camera) {
      root.traverseVisible((o) => {
        if (!(o instanceof T.InstancedMesh) || o.count < 20) return
        if (!o.boundingSphere) o.computeBoundingSphere()
        const sphere = o.boundingSphere!
        const distance =
          point.copy(sphere.center).applyMatrix4(o.matrixWorld).distanceTo(eye.position) -
          sphere.radius * o.matrixWorld.getMaxScaleOnAxis()
        if (distance < 0.68) return
        const simplified = proxy(o.geometry)
        if (simplified) {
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
export function motionBudget() {
  const last = new T.Matrix4()
  let moving = 0,
    slow = 0
  return (camera: T.Camera, dt: number, enabled: boolean) => {
    if (!enabled || last.equals(camera.matrixWorld)) {
      moving = slow = 0
    } else {
      moving++
      if (moving > 1 && dt > 0.024) slow++
    }
    last.copy(camera.matrixWorld)
    return slow >= 3 ? 0.68 : 1
  }
}
