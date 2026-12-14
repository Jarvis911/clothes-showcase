import { useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useMemo } from 'react'
import * as T from 'three'
import { Action, hotspots, V, wind } from '../scene/model'
import { cameraViews, chime, get, mode, resetView, set, useShop } from '../store'
import { frameTest, testing } from './frameTest'
import { createPicker } from './picking'
export const nameOf = (a: Action) => (typeof a.name === 'function' ? a.name() : a.name)
const clamp = T.MathUtils.clamp
function isShown(o: T.Object3D) {
  for (let parent: T.Object3D | null = o; parent; parent = parent.parent)
    if (!parent.visible) return false
  return true
}
export function InteractionRig({ root }: { root: T.Group }) {
  const { gl, camera: cam, invalidate } = useThree()
  const camera = cam as T.PerspectiveCamera
  const rig = useMemo(
    () => ({
      test: testing ? frameTest() : null,
      yaw: 0,
      orbit: 0,
      pitch: 0.21,
      distance: 1.87,
      focus: 1.245,
      walk: V(0, 1.52, 2.15),
      keys: new Set<string>(),
      reduced: window.matchMedia('(prefers-reduced-motion: reduce)'),
      savedYaw: 0,
      savedPitch: 0,
      reset: -1,
      awake: 0,
      last: V(0, 0, 0),
      pan: 0,
    }),
    [],
  )
  useLayoutEffect(() => {
    const el = gl.domElement,
      pick = createPicker(root, camera),
      tip = document.getElementById('tip')!
    let draggedProp = false,
      down = false,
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
      if (s.cut !== p.cut || s.bottom !== p.bottom) {
        // Register new interaction pins before the wardrobe HUD commits.
        root.userData.prepareOutfit()
        gl.shadowMap.needsUpdate = true
        tip.style.display = 'none'
        invalidate()
      }
      if (p.detail && !s.detail) {
        rig.yaw = rig.savedYaw
        rig.pitch = rig.savedPitch
      }
      if (s.panel !== p.panel || s.mode !== p.mode || s.detail !== p.detail) {
        tip.style.display = 'none'
        blur()
      }
      if (
        s.clasp !== p.clasp ||
        s.zip !== p.zip ||
        s.button !== p.button ||
        s.height !== p.height ||
        s.tag !== p.tag
      ) {
        changed()
        wake()
      }
      // Most panels only change the DOM. The styling and light sheets
      // can reframe the camera on narrow screens and in landscape.
      const sheet = (panel: string) => panel === 'style' || panel === 'light'
      const reframe =
        s.mode === 'Studio' &&
        s.panel !== p.panel &&
        (sheet(s.panel) || sheet(p.panel)) &&
        (el.clientWidth < 1040 || el.clientHeight <= 540)
      if (
        reframe ||
        s.mode !== p.mode ||
        s.reset !== p.reset ||
        s.detail !== p.detail ||
        s.night !== p.night ||
        s.saver !== p.saver ||
        s.top !== p.top ||
        s.shorts !== p.shorts ||
        s.hotspots !== p.hotspots ||
        s.tilt !== p.tilt ||
        s.blinds !== p.blinds ||
        s.sun !== p.sun ||
        s.zoom !== p.zoom
      )
        invalidate()
    })
    // Refresh cached direct shadows once props have settled, instead of
    // retracing the shadow map on every frame of an orbit or drag.
    let settle = 0
    function changed() {
      window.clearTimeout(settle)
      settle = window.setTimeout(() => {
        gl.shadowMap.needsUpdate = true
        invalidate()
      }, 900)
    }
    function pinMotion() {
      wake()
      changed()
    }
    function hit(e: PointerEvent) {
      return pick((e.clientX / el.clientWidth) * 2 - 1, 1 - (e.clientY / el.clientHeight) * 2)
    }
    function start(e: PointerEvent) {
      el.setPointerCapture(e.pointerId)
      if (!down) draggedProp = false
      down = true
      dx = e.clientX
      dy = e.clientY
      total = 0
      touches.set(e.pointerId, new T.Vector2(dx, dy))
      if (touches.size > 1) {
        total = 20
        return
      }
      target =
        get().mode === 'Inspect' || e.shiftKey || e.button === 2 || e.altKey ? undefined : hit(e)?.a
      tip.style.display = 'none'
    }
    function move(e: PointerEvent) {
      const s = get()
      if (touches.size > 1 && touches.has(e.pointerId)) {
        const before = Math.max(2, pinch())
        touches.get(e.pointerId)!.set(e.clientX, e.clientY)
        const ratio = before / Math.max(2, pinch())
        if (s.detail) set({ zoom: clamp(s.zoom * ratio, 0.01, 0.29) })
        else if (s.mode !== 'Walk' && !s.inspectWalk)
          rig.distance = clamp(rig.distance * ratio, 0.48, 3.76)
        invalidate()
        return
      }
      if (down && touches.has(e.pointerId)) {
        const x = e.clientX - dx,
          y = e.clientY - dy
        dx = e.clientX
        dy = e.clientY
        total += Math.abs(x) + Math.abs(y)
        if (total < 4) return
        // Camera gestures only need frames until the pose converges. Cloth
        // and articulated props still need time to finish their spring motion.
        invalidate()
        if (target?.drag && !e.shiftKey && e.buttons !== 2 && s.mode !== 'Inspect' && !e.altKey) {
          draggedProp = true
          target.drag(x, y)
          wake()
        } else if (s.mode === 'Walk' || (s.inspectWalk && !s.detail)) {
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
      if (result.a.touch && s.mode !== 'Inspect') {
        result.a.touch(result.h, 0.75)
        wake()
      }
    }
    function end(e: PointerEvent) {
      if (!touches.delete(e.pointerId) || !down) return
      if (touches.size) {
        const point = touches.values().next().value!
        dx = point.x
        dy = point.y
        target = undefined
        total = 20
        return
      }
      down = false
      if (draggedProp) changed()
      if (total >= 4 || e.button === 2) return
      const r = hit(e)
      if (!r) return
      const { a, h, direction } = r
      if (get().mode === 'Inspect') {
        const transform = h.object.matrixWorld.clone()
        if (h.object instanceof T.InstancedMesh && h.instanceId !== undefined) {
          const instance = new T.Matrix4()
          h.object.getMatrixAt(h.instanceId, instance)
          transform.multiply(instance)
        }
        const normal =
          h.face?.normal.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(transform)) ??
          direction.clone().negate()
        if (normal.dot(direction) > 0) normal.negate()
        normal.lerp(direction.clone().negate(), 0.63).normalize()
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
        a.click(h)
        wake()
        changed()
        chime(730)
      } else if (a.item) {
        set({ product: a.item(), panel: 'product' })
      }
    }
    function scroll(e: WheelEvent) {
      e.preventDefault()
      leave()
      const dy = clamp(
        e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientHeight : 1),
        -200,
        200,
      )
      if (get().detail) set({ zoom: clamp(get().zoom * Math.exp(dy * 0.0013), 0.01, 0.29) })
      else if (get().mode === 'Walk' || get().inspectWalk) {
        walk(0, clamp(-dy * 0.0024, -0.18, 0.18))
        wake()
      } else rig.distance = clamp(rig.distance * Math.exp(dy * 0.0008), 0.48, 3.76)
      invalidate()
    }
    function key(e: KeyboardEvent) {
      const k = e.key.toLowerCase()
      if (e.type === 'keyup') {
        rig.keys.delete(k)
        return
      }
      const s = get()
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || s.panel) return
      if (k === 'escape') {
        mode(s.detail ? 'Inspect' : s.inspectWalk ? 'Walk' : 'Studio')
        return
      }
      if (e.target instanceof HTMLInputElement || e.repeat) return
      if (k === 'm') mode(s.mode === 'Inspect' ? (s.inspectWalk ? 'Walk' : 'Studio') : 'Inspect')
      else if (k === '1') mode('Studio')
      else if (k === '2') mode('Walk')
      else if (k === 'r') resetView()
      else if (
        (s.mode === 'Walk' || s.inspectWalk) &&
        !s.detail &&
        ['w', 'a', 's', 'd', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k)
      ) {
        rig.keys.add(k)
        wake()
      }
    }
    function leave() {
      tip.style.display = 'none'
    }
    function blur() {
      leave()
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
    window.addEventListener('atelier-motion', pinMotion)
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', key)
    window.addEventListener('blur', blur)
    document.addEventListener('visibilitychange', blur)
    const stopTest = () => rig.test?.cancel()
    const interruptions = ['keydown', 'pointerdown', 'wheel', 'resize', 'visibilitychange']
    if (rig.test) for (const event of interruptions) window.addEventListener(event, stopTest, true)
    return () => {
      if (rig.test) for (const event of interruptions) window.removeEventListener(event, stopTest, true)
      unsub()
      window.clearTimeout(settle)
      window.removeEventListener('atelier-motion', pinMotion)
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
      document.removeEventListener('visibilitychange', blur)
    }
  }, [root])
  function walk(x: number, z: number) {
    if (!x && !z) return
    const pos = rig.walk
    const nx = clamp(pos.x + x * Math.cos(rig.yaw) - z * Math.sin(rig.yaw), -2.97, 4.19),
      nz = clamp(pos.z - z * Math.cos(rig.yaw) - x * Math.sin(rig.yaw), -4.24, 4.14)
    function clear(a: number, b: number) {
      if (Math.hypot(a, b) < 0.4 || Math.hypot(a + 0.55, b - 0.09) < 0.34) return false
      if (Math.abs(a + 1.59) < 1.19 && Math.abs(b - 3.975) < 0.34) return false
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
      for (const { o, f } of wind)
        if (isShown(o) && o.getWorldPosition(new T.Vector3()).distanceTo(pos) < 1.57) f()
      rig.last.copy(pos)
    }
  }
  useFrame(({ size }, dt) => {
    const s = get(),
      now = performance.now(),
      k = rig.keys
    const testYaw = s.ready && rig.test ? rig.test.sample(now, invalidate) : 0
    const snap = rig.reset === -1
    if (s.reset !== rig.reset) {
      rig.reset = s.reset
      const walking = s.mode === 'Walk' || s.inspectWalk
      const pose = cameraViews[s.view]
      const next = walking ? 0 : pose.yaw
      const delta = rig.yaw + rig.orbit - next
      rig.orbit =
        snap || walking || rig.reduced.matches ? 0 : Math.atan2(Math.sin(delta), Math.cos(delta))
      rig.yaw = next
      rig.pitch = walking ? 0.115 : pose.pitch
      rig.distance = pose.distance
      rig.focus = pose.focus
      rig.pan = 0
      rig.walk.set(0, 1.52, 2.15)
    }
    // Move around the stand when flipping between front and back, so a
    // camera transition never cuts through the center of the garment.
    if (rig.orbit) {
      rig.orbit *= Math.exp(-8 * Math.min(dt, 0.055))
      if (Math.abs(rig.orbit) < 0.0005) rig.orbit = 0
      invalidate()
    }
    const desired = new T.Vector3(),
      look = new T.Vector3(),
      mobile = size.width < 730,
      sheet = s.mode === 'Studio' && (s.panel === 'style' || s.panel === 'light'),
      stacked = sheet && mobile && size.height > size.width,
      sheetHeight = Math.min(
        s.panel === 'style' ? (size.height <= 710 ? 439 : 515) : 365,
        size.height - 104,
      ),
      space = Math.max(160, size.height - sheetHeight - 55),
      landscape = size.height <= 540 && size.width > size.height
    const ease = snap || rig.reduced.matches ? 1 : 1 - Math.exp(-Math.min(0.32, dt) * 10)
    let fov = 38
    if (s.mode === 'Walk' || (s.inspectWalk && !s.detail)) {
      const step = Math.min(0.1, dt) * 1.72
      const x = +k.has('d') - +k.has('a'),
        z = +k.has('w') - +k.has('s')
      const stride = x && z ? step * Math.SQRT1_2 : step
      if (!s.panel) walk(x * stride, z * stride)
      rig.yaw += (+k.has('arrowleft') - +k.has('arrowright')) * step
      rig.pitch = clamp(rig.pitch + (+k.has('arrowdown') - +k.has('arrowup')) * step, -1.36, 1.36)
      desired.copy(rig.walk)
      look
        .setFromSphericalCoords(1, Math.PI / 2 - rig.pitch, rig.yaw)
        .negate()
        .add(desired)
      fov = 68
    } else {
      look.set(rig.pan, (stacked ? 1.245 : rig.focus) + s.height * 0.9, 0)
      if (s.detail) look.copy(s.detail.point)
      desired
        .setFromSphericalCoords(
          s.detail
            ? s.zoom
            : stacked
              ? Math.min(5.25, Math.max(2.96, (1.48 * size.height) / space))
              : rig.distance * (mobile ? Math.max(1.22, (0.572 * size.height) / size.width) : 1),
          Math.PI / 2 - rig.pitch,
          rig.yaw + rig.orbit + testYaw,
        )
        .add(look)
      if (s.detail) fov = 45
    }
    camera.position.lerp(desired, rig.orbit ? 1 : ease)
    const matrix = new T.Matrix4().lookAt(desired, look, camera.up)
    const rotation = new T.Quaternion().setFromRotationMatrix(matrix)
    camera.quaternion.slerp(rotation, rig.orbit ? 1 : ease)
    camera.fov = T.MathUtils.lerp(camera.fov, fov, ease)
    // Stop subpixel drift so the last full-resolution frame can go idle.
    const approaching =
      camera.position.distanceTo(desired) > 0.0002 ||
      camera.quaternion.angleTo(rotation) > 0.0002 ||
      Math.abs(camera.fov - fov) > 0.01
    if (!approaching) {
      camera.position.copy(desired)
      camera.quaternion.copy(rotation)
      camera.fov = fov
    }
    // Keep the model above the phone's color sheet. A view offset keeps
    // the inspection plane parallel to the screen in landscape, too.
    const offsetY = stacked ? Math.min(size.height * 0.34, (sheetHeight - 42) / 2) : 0
    const offsetX =
      (landscape && (sheet || s.detail)) || (sheet && !mobile && size.width < 1040)
        ? size.width * 0.19
        : 0
    if (offsetX || offsetY)
      camera.setViewOffset(size.width, size.height, offsetX, offsetY, size.width, size.height)
    else if (camera.view?.enabled) camera.clearViewOffset()
    else camera.updateProjectionMatrix()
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
      if (s.mode !== 'Studio' || !s.hotspots || !isShown(o) || Math.cos(rig.yaw) < 0.1) {
        el.hidden = true
        return
      }
      const label = nameOf(hotspots[i].a)
      if (el.title !== label) el.title = el.ariaLabel = label
      const point = o.localToWorld(V(...p)).project(camera)
      el.style.transform =
        'translate(' +
        ((point.x + 1) * size.width) / 2 +
        'px,' +
        ((1 - point.y) * size.height) / 2 +
        'px)'
      el.hidden = Math.abs(point.x) > 1 || Math.abs(point.y) > 1 || Math.abs(point.z) > 1
    })
    if (now < rig.awake || k.size || approaching) invalidate()
  }, -0.5)
  return null
}
