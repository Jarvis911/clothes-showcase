import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Component, ReactNode, useEffect, useMemo, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import * as T from 'three'
import { daylight } from './scene/Daylight'
import { InteractionRig } from './controls/InteractionRig'
import { build } from './scene/BoutiqueRoom'
import { Lighting } from './scene/Lighting'
import { frames, m } from './scene/model'
import { reduceCost, software } from './scene/performance'
import { BoutiqueHUD } from './ui/BoutiqueHUD'
import { set, useShop } from './store'

function showCatalog() {
  const poster = document.getElementById('opening')
  if (poster) poster.hidden = false
  set({
    fallback: true,
    ready: true,
    mode: 'Studio',
    detail: null,
    inspectWalk: false,
    night: false,
    panel: '',
  })
}

class SceneBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    showCatalog()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}
function hasWebGL() {
  try {
    const context = document.createElement('canvas').getContext('webgl2')
    if (!context) return false
    context.getExtension('WEBGL_lose_context')?.loseContext()
    return true
  } catch {
    return false
  }
}
if (!hasWebGL()) showCatalog()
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
  useEffect(() => {
    const canvas = gl.domElement
    canvas.addEventListener('webglcontextlost', showCatalog)
    return () => canvas.removeEventListener('webglcontextlost', showCatalog)
  }, [gl])
  useFrame(({ clock }, dt) => {
    // A demand-rendered frame can follow minutes of idle time. Advance the
    // new interaction by a single step instead of skipping the animation.
    dt = Math.min(0.1, dt)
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
function maxDpr(saver = false) {
  // Bound the multisampled color and depth buffers on high-density displays.
  const pixels = saver ? 1_050_000 : 2_250_000
  return Math.min(saver ? 1 : 1.5, Math.sqrt(pixels / (window.innerWidth * window.innerHeight)))
}
function App() {
  const saver = useShop((s) => s.saver)
  const limit = useSyncExternalStore(onResize, () => maxDpr(saver))
  const fallback = useShop((s) => s.fallback)
  return (
    <div style={{ position: 'fixed', inset: 0 }}>
      {!fallback && (
        <SceneBoundary>
          <Canvas
            frameloop="demand"
            dpr={[Math.min(1, limit), limit]}
            camera={{ fov: 38, near: 0.003, far: 30 }}
            shadows="soft"
            gl={{ antialias: false, toneMapping: T.NoToneMapping, powerPreference: 'high-performance' }}
          >
            <Scene />
          </Canvas>
        </SceneBoundary>
      )}
      <BoutiqueHUD />
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
