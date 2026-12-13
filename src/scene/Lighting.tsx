import { useFrame, useThree } from '@react-three/fiber'
import {
  BlendFunction,
  Effect,
  EffectAttribute,
  EffectComposer,
  EffectPass,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
} from 'postprocessing'
import { useEffect, useMemo } from 'react'
import * as T from 'three'
import { get, set, useShop } from '../store'
import { software } from './performance'
import { createViewFilter } from './viewFilter'
const fragment = `
uniform float focus;
uniform float aperture;
uniform float power;
uniform float economy;
void mainImage(const in vec4 inputColor,const in vec2 uv,const in float depth,out vec4 outColor){
 float viewZ=-getViewZ(depth);
 float blur=aperture*smoothstep(.32,1.96,abs(viewZ-focus));
 vec3 c=inputColor.rgb;
 float w=1.0;
 float ao=0.;
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 vec2 dir=vec2(sin(grain*6.28),cos(grain*6.28));
 // In-focus pixels need only a small depth kernel for contact shadows.
 int taps=blur>.2 ? 16 : 8;
 if (economy>.5) taps/=2;
 for(int i=0;i<taps;i++){
  dir=mat2(-.737,.676,-.676,-.737)*dir;
  float r=sqrt((float(i)+.5)/float(taps));
  vec2 q=uv+dir*texelSize*r*max(blur,5.);
  float z=-getViewZ(readDepth(q));
  float d=(viewZ-z)/max(.05,viewZ);
  ao+=smoothstep(.002,.016,d)*(1.-smoothstep(.03,.13,d));
  if(blur>.2){
   float a=smoothstep(.13,.42,abs(z-focus));
   c+=texture2D(inputBuffer,q).rgb*a;
   w+=a;
  }
 }
 c/=w;
 c*=1.-ao*(.572/float(taps));
 c*=1.-.39*dot(uv-.5,uv-.5);
 c*=power*(.977+.046*grain);
 // Film toe and gentle highlight desaturation.
 c=mix(c,vec3(dot(c,vec3(.2126,.7152,.0722))),.065);
 c+=vec3(.006,.006,.0065);
 outColor=vec4(c,1.);
}`
export function Lighting() {
  const { gl, camera, scene, size, viewport } = useThree()
  const saver = useShop((s) => s.saver)
  const night = useShop((s) => s.night),
    sun = useShop((s) => s.sun)
  const post = useMemo(() => {
    gl.toneMapping = T.NoToneMapping
    const focus = new T.Uniform(2),
      aperture = new T.Uniform(4),
      power = new T.Uniform(1),
      economy = new T.Uniform(0)
    const fx = new Effect('AtelierLens', fragment, {
      blendFunction: BlendFunction.NORMAL,
      attributes: EffectAttribute.DEPTH | EffectAttribute.CONVOLUTION,
      uniforms: new Map([
        ['focus', focus],
        ['aperture', aperture],
        ['power', power],
        ['economy', economy],
      ]),
    })
    const composer = new EffectComposer(gl, {
      frameBufferType:
        gl.extensions.has('EXT_color_buffer_float') || gl.extensions.has('EXT_color_buffer_half_float')
          ? T.HalfFloatType
          : T.UnsignedByteType,
      multisampling: software(gl) ? 0 : 2,
    })
    const room = new RenderPass(scene, camera)
    const lens = new EffectPass(camera, fx, new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }))
    composer.addPass(room)
    composer.addPass(lens)
    // The only consumer of depth is the final pass to the screen. It can
    // sample the resolved scene depth directly, with no second depth copy.
    if (composer.inputBuffer.depthTexture && lens.renderToScreen) {
      lens.setDepthTexture(composer.inputBuffer.depthTexture)
      room.needsDepthBlit = false
    }
    return { composer, focus, aperture, power, economy, filter: createViewFilter() }
  }, [gl, camera])
  useEffect(() => {
    post.economy.value = saver ? 1 : 0
    post.composer.multisampling = saver || software(gl) ? 0 : 2
    post.composer.setSize(size.width, size.height)
  }, [size, viewport.dpr, post, saver, gl])
  useEffect(() => () => post.composer.dispose(), [post])
  useEffect(() => {
    gl.shadowMap.needsUpdate = true
  }, [gl, night, sun])
  useFrame((_, dt) => {
    const { mode } = get()
    scene.environmentIntensity = night ? 0.24 : 0.71
    post.focus.value = Math.hypot(
      camera.position.x,
      camera.position.y - 1.25 - get().height,
      camera.position.z,
    )
    post.aperture.value = mode === 'Studio' ? Math.min(12, size.height * 0.0118) : 0
    post.power.value = night ? 0.84 : 1
    // Shadows and mirrors need their own views of offscreen objects.
    const filter =
      (mode === 'Studio' || !!get().detail) &&
      !gl.shadowMap.needsUpdate &&
      !gl.shadowMap.autoUpdate &&
      scene.matrixWorldAutoUpdate
    if (filter) {
      scene.updateMatrixWorld()
      scene.matrixWorldAutoUpdate = false
      try {
        post.filter.limit(scene, camera)
        post.composer.render(dt)
      } finally {
        post.filter.restore()
        scene.matrixWorldAutoUpdate = true
      }
    } else post.composer.render(dt)
    if (!get().ready && !get().fallback)
      requestAnimationFrame(() => {
        if (get().fallback || get().ready) return
        const poster = document.getElementById('opening')
        if (poster) poster.hidden = true
        set({ ready: true })
      })
  }, 1)
  return (
    <>
      <hemisphereLight args={[night ? '#eed7d7' : '#fff5eb', '#efcdbe', night ? 0.42 : 0.35]} />
      <directionalLight
        position={[-5, 5 * (0.23 + sun * 0.006), 2.4]}
        intensity={night ? 0.42 : 2.25}
        color={night ? '#ffc490' : '#fff2dc'}
        castShadow
        shadow-mapSize={software(gl) ? [1024, 1024] : [2048, 2048]}
        shadow-bias={-0.00008}
        shadow-normalBias={0.0015}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
      />
      {night && <pointLight position={[0, 2.51, 1]} intensity={4.4} color="#ffd1a0" />}
    </>
  )
}
