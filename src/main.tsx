import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useMemo, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import * as T from 'three'
import { daylight } from './scene/Daylight'
import { InteractionRig } from './controls/InteractionRig'
import { build } from './scene/BoutiqueRoom'
import { Lighting } from './scene/Lighting'
import { frames, m } from './scene/model'
import { reduceCost, software } from './scene/performance'
import { BoutiqueHUD } from './ui/BoutiqueHUD'
function Scene() {
  const { scene, gl, camera } = useThree()
  const root = useMemo(() => {
    scene.environment = daylight(gl)
    gl.shadowMap.autoUpdate = false
    gl.shadowMap.needsUpdate = true
    const r = build()
    if (software(gl)) reduceCost(r)
    camera.position.set(0, 1.55, 2.256)
    camera.lookAt(0, 1.25, 0)
    return r
  }, [])
  useFrame(({ clock }, dt) => {
    m.update()
    for (const f of frames) f(dt, clock.elapsedTime)
  }, -1)
  return (
    <>
      <primitive object={root} />
      <InteractionRig root={root} />
      <Lighting />
    </>
  )
}
function onResize(notify: () => void) {
  window.addEventListener('resize', notify)
  return () => window.removeEventListener('resize', notify)
}
function maxDpr() {
  // Bound the multisampled color and depth buffers on high-density displays.
  return Math.min(1.5, Math.sqrt(2_250_000 / (window.innerWidth * window.innerHeight)))
}
function App() {
  const limit = useSyncExternalStore(onResize, maxDpr)
  return (
    <div style={{ position: 'fixed', inset: 0 }}>
      <Canvas
        frameloop="demand"
        dpr={[Math.min(1, limit), limit]}
        camera={{ fov: 38, near: 0.003, far: 30 }}
        shadows="soft"
        gl={{ antialias: false, toneMapping: T.NoToneMapping }}
      >
        <Scene />
      </Canvas>
      <BoutiqueHUD />
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
