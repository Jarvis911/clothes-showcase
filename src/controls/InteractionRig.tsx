import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as T from 'three'
import { Action, hotspots, V, wind } from '../scene/model'
import { chime, get, mode, set, useShop } from '../store'
export const nameOf = (a: Action) => (typeof a.name === 'function' ? a.name() : a.name)
const clamp = T.MathUtils.clamp
export function InteractionRig({ root }: { root: T.Group }) {
  const { gl, camera: cam, invalidate } = useThree()
  const camera = cam as T.PerspectiveCamera
  const rig = useMemo(
    () => ({
      yaw: 0,
      pitch: 0.102,
      distance: 2.119,
      focus: 1.292,
      walk: V(0, 1.52, 2.15),
      keys: new Set<string>(),
      savedYaw: 0,
      savedPitch: 0,
      reset: -1,
      awake: 0,
      last: V(0, 0, 0),
      pan: 0,
    }),
    [],
  )
  useEffect(() => {
    const el = gl.domElement,
      ray = new T.Raycaster(),
      tip = document.getElementById('tip')!,
      pointer = new T.Vector2()
    let down = false,
      dx = 0,
      dy = 0,
      total = 0,
      prev = 0,
      target: Action | undefined
    const wake = () => {
      rig.awake = performance.now() + 1650
      invalidate()
    }
    const touches = new Map<number, T.Vector2>()
    const pinch = () => {
      const [a, b] = [...touches.values()]
      return a.distanceTo(b)
    }
    const unsub = useShop.subscribe((s, p) => {
      if (s.ready !== p.ready) {
        invalidate()
        return
      }
      if (p.detail && !s.detail) {
        rig.yaw = rig.savedYaw
        rig.pitch = rig.savedPitch
      }
      if (s.panel !== p.panel || s.mode !== p.mode) tip.style.display = 'none'
      // A fabric recolor is complete in a single frame.
      if (s.top !== p.top || s.shorts !== p.shorts) invalidate()
      if (
        s.clasp !== p.clasp ||
        s.blinds !== p.blinds ||
        s.tilt !== p.tilt ||
        s.night !== p.night ||
        s.sun !== p.sun ||
        s.tag !== p.tag ||
        s.button !== p.button ||
        s.zip !== p.zip ||
        s.mode !== p.mode ||
        s.reset !== p.reset ||
        s.detail !== p.detail ||
        s.hotspots !== p.hotspots ||
        s.compact !== p.compact ||
        s.zoom !== p.zoom
      )
        wake()
    })
    function hit(e: PointerEvent) {
      pointer.set((e.clientX / el.clientWidth) * 2 - 1, 1 - (e.clientY / el.clientHeight) * 2)
      ray.setFromCamera(pointer, camera)
      const hits = ray.intersectObject(root)
      for (const h of hits) {
        let a: Action | undefined,
          visible = true
        for (let o: T.Object3D | null = h.object; o; o = o.parent) {
          if (!o.visible) visible = false
          a ??= o.userData.action
        }
        if (visible && a) return { a, h }
        if (visible && h.object instanceof T.Mesh && !h.object.material.transparent) break
      }
    }
    function start(e: PointerEvent) {
      wake()
      el.setPointerCapture(e.pointerId)
      down = true
      dx = e.clientX
      dy = e.clientY
      total = 0
      touches.set(e.pointerId, new T.Vector2(dx, dy))
      if (touches.size > 1) {
        total = 20
        return
      }
      target = hit(e)?.a
      tip.style.display = 'none'
    }
    function move(e: PointerEvent) {
      const s = get()
      if (touches.size > 1 && touches.has(e.pointerId)) {
        const before = pinch()
        touches.get(e.pointerId)!.set(e.clientX, e.clientY)
        const ratio = before / Math.max(2, pinch())
        if (s.detail) set({ zoom: clamp(s.zoom * ratio, 0.01, 0.29) })
        else rig.distance = clamp(rig.distance * ratio, 0.48, 3.76)
        wake()
        return
      }
      if (down) {
        const x = e.clientX - dx,
          y = e.clientY - dy
        dx = e.clientX
        dy = e.clientY
        total += Math.abs(x) + Math.abs(y)
        if (total < 4) return
        wake()
        if (target?.drag && (!s.detail || e.shiftKey) && s.mode !== 'Inspect' && !e.altKey)
          target.drag(x, y)
        else if (s.mode === 'Walk' || (s.inspectWalk && !s.detail)) {
          rig.yaw -= x * 0.0034
          rig.pitch = clamp(rig.pitch + y * 0.0034, -1.36, 1.36)
        } else if (e.shiftKey || e.buttons === 2) {
          rig.focus = clamp(rig.focus + y * 0.0015, 0.34, 1.9)
          rig.pan = clamp(rig.pan - x * 0.0015, -1, 1)
        } else {
          rig.yaw -= x * 0.006
          rig.pitch = clamp(rig.pitch + y * 0.005, -1.36, 1.36)
        }
        return
      }
      if (performance.now() - prev < 43 || e.pointerType === 'touch') return
      prev = performance.now()
      const result = hit(e)
      el.style.cursor = result ? 'pointer' : 'grab'
      tip.style.display = result ? 'block' : 'none'
      if (!result) return
      tip.textContent = (s.mode === 'Inspect' ? 'Inspect  ·  ' : '') + nameOf(result.a)
      tip.style.left = Math.min(window.innerWidth - tip.offsetWidth - 10, e.clientX + 14) + 'px'
      tip.style.top = Math.max(6, e.clientY - 43) + 'px'
      if (result.a.touch) {
        result.a.touch(result.h, 0.75)
        wake()
      }
    }
    function end(e: PointerEvent) {
      touches.delete(e.pointerId)
      if (!down) return
      down = false
      wake()
      if (total > 5) return
      const r = hit(e)
      if (!r) return
      const { a, h } = r
      if (get().mode === 'Inspect') {
        const normal =
          h.face?.normal.clone().transformDirection(h.object.matrixWorld) ??
          ray.ray.direction.clone().negate()
        if (normal.dot(ray.ray.direction) > 0) normal.negate()
        normal.lerp(ray.ray.direction.clone().negate(), 0.63).normalize()
        if (!get().detail) {
          rig.savedYaw = rig.yaw
          rig.savedPitch = rig.pitch
        }
        rig.yaw = Math.atan2(normal.x, normal.z)
        rig.pitch = Math.asin(normal.y)
        set({
          zoom: 0.045,
          detail: {
            point: h.point,
            normal,
            name: nameOf(a),
            fabric: a.fabric || 'Atelier detail',
            info: a.info || 'Hand-finished  ·  Atelier Rosée',
            item: a.item?.(),
          },
        })
      } else if (a.click) {
        a.click()
        chime(730)
      } else if (a.item) {
        set({ product: a.item(), panel: 'product' })
      }
    }
    function scroll(e: WheelEvent) {
      e.preventDefault()
      wake()
      if (get().detail) set({ zoom: clamp(get().zoom * Math.exp(e.deltaY * 0.0013), 0.01, 0.29) })
      else if (get().mode === 'Walk') walk(0, -Math.sign(e.deltaY) * 0.24)
      else rig.distance = clamp(rig.distance * Math.exp(e.deltaY * 0.0008), 0.48, 3.76)
    }
    function key(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement) return
      wake()
      const k = e.key.toLowerCase()
      if (e.type === 'keyup') {
        rig.keys.delete(k)
        return
      }
      if (k === 'escape') {
        if (get().panel) set({ panel: '' })
        else if (get().detail) mode('Inspect')
        else mode('Studio')
      }
      if (get().panel || e.repeat) return
      if (k === 'm') mode(get().mode === 'Inspect' ? 'Studio' : 'Inspect')
      if (k === '1') mode('Studio')
      if (k === '2') mode('Walk')
      if (k === 'r') {
        mode(get().mode)
        set({ reset: get().reset + 1 })
      }
      rig.keys.add(k)
    }
    function leave() {
      tip.style.display = 'none'
    }
    function blur() {
      touches.clear()
      rig.keys.clear()
      down = false
    }
    function menu(e: Event) {
      e.preventDefault()
    }
    el.addEventListener('pointerdown', start)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', end)
    el.addEventListener('pointercancel', blur)
    el.addEventListener('pointerleave', leave)
    el.addEventListener('wheel', scroll, { passive: false })
    el.addEventListener('contextmenu', menu)
    window.addEventListener('atelier-motion', wake)
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', key)
    window.addEventListener('blur', blur)
    return () => {
      unsub()
      window.removeEventListener('atelier-motion', wake)
      el.removeEventListener('pointerdown', start)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', end)
      el.removeEventListener('pointercancel', blur)
      el.removeEventListener('pointerleave', leave)
      el.removeEventListener('wheel', scroll)
      el.removeEventListener('contextmenu', menu)
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', key)
      window.removeEventListener('blur', blur)
    }
  }, [root])
  function walk(x: number, z: number) {
    const pos = rig.walk
    const nx = clamp(pos.x + x * Math.cos(rig.yaw) - z * Math.sin(rig.yaw), -2.97, 4.19),
      nz = clamp(pos.z - z * Math.cos(rig.yaw) - x * Math.sin(rig.yaw), -4.24, 4.14)
    function clear(a: number, b: number) {
      if (Math.hypot(a, b) < 0.4 || Math.hypot(a + 0.55, b - 0.09) < 0.34) return false
      if (b < -2.77 && [0.25, 2.17, 4.11].some((v) => Math.abs(a - v) < 0.14)) return false
      if (
        (Math.abs(a) < 1.23 && Math.abs(b - 3.39) < 0.49) ||
        (a < -2.02 && b < 0.72) ||
        (a < -1.82 && b > 1.2 && b < 3.61)
      )
        return false
      if (Math.abs(a + 1.14) < 0.58 && Math.abs(b - 2.38) < 0.62) return false
      if ((a > 3.32 && Math.abs(b) < 1.22) || (a > 1.62 && Math.abs(b - 3.82) < 0.34)) return false
      return !(Math.abs((b + 1.49) * 0.91 - (a - 1.41) * 0.41) < 0.31 && a > 0.35 && a < 2.88)
    }
    if (clear(nx, pos.z)) pos.x = nx
    if (clear(pos.x, nz)) pos.z = nz
    if (pos.distanceTo(rig.last) > 0.16) {
      for (const { o, f } of wind) if (o.getWorldPosition(new T.Vector3()).distanceTo(pos) < 1.57) f()
      rig.last.copy(pos)
    }
  }
  useFrame(({ size }, dt) => {
    const s = get(),
      now = performance.now(),
      k = rig.keys
    const snap = rig.reset === -1
    if (s.reset !== rig.reset) {
      rig.reset = s.reset
      rig.yaw = s.mode === 'Walk' ? 0 : 0.229
      rig.pitch = s.mode === 'Walk' ? 0.115 : 0.102
      rig.distance = 2.119
      rig.focus = 1.292
      rig.pan = 0
      rig.walk.set(0, 1.52, 2.15)
    }
    const desired = new T.Vector3(),
      look = new T.Vector3(),
      mobile = size.width < 730
    const ease = snap ? 1 : 1 - Math.exp(-Math.min(0.32, dt) * 10)
    let fov = 38
    if (s.mode === 'Walk' || (s.inspectWalk && !s.detail)) {
      const step = Math.min(0.1, dt) * 1.72
      if (!s.panel) walk((+k.has('d') - +k.has('a')) * step, (+k.has('w') - +k.has('s')) * step)
      rig.yaw += (+k.has('arrowleft') - +k.has('arrowright')) * step
      rig.pitch = clamp(rig.pitch + (+k.has('arrowdown') - +k.has('arrowup')) * step, -1.36, 1.36)
      desired.copy(rig.walk)
      look
        .setFromSphericalCoords(1, Math.PI / 2 - rig.pitch, rig.yaw)
        .negate()
        .add(desired)
      fov = 68
    } else {
      look.set(rig.pan, rig.focus + s.height * 0.76, 0)
      if (s.detail) look.copy(s.detail.point)
      desired
        .setFromSphericalCoords(
          s.detail ? s.zoom : rig.distance * (mobile ? 1.167 : 1),
          Math.PI / 2 - rig.pitch,
          rig.yaw,
        )
        .add(look)
      if (s.detail) fov = 45
    }
    camera.position.lerp(desired, ease)
    const matrix = new T.Matrix4().lookAt(desired, look, camera.up)
    camera.quaternion.slerp(new T.Quaternion().setFromRotationMatrix(matrix), ease)
    camera.fov = T.MathUtils.lerp(camera.fov, fov, ease)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const bar = document.getElementById('scale')
    if (s.detail && bar) {
      const millimeters = s.zoom < 0.02 ? 1 : s.zoom < 0.1 ? 5 : 10
      bar.style.width =
        (millimeters * 0.001 * size.height) /
          (2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.distanceTo(s.detail.point)) +
        'px'
      bar.textContent = millimeters + ' mm'
    }
    hotspots.forEach(({ o, p }, i) => {
      const el = document.getElementById('pin' + i)
      if (!el) return
      const point = o.localToWorld(V(...p)).project(camera)
      el.style.transform =
        'translate(' +
        ((point.x + 1) * size.width) / 2 +
        'px,' +
        ((1 - point.y) * size.height) / 2 +
        'px)'
      el.hidden = s.mode !== 'Studio' || !s.hotspots || point.z > 1 || Math.cos(rig.yaw) < 0.1
    })
    if (
      now < rig.awake ||
      k.size ||
      camera.position.distanceTo(desired) > 0.0002 ||
      camera.fov - fov > 0.01
    )
      invalidate()
  }, -0.5)
  return null
}
