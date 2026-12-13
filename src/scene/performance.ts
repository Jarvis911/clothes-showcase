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
    a.transmission = 0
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
      if (a === m.glass || (a.ior === 1.5 && a.opacity === 0.65)) b.opacity = 0.21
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
  m.cotton.userData.software = true
}
