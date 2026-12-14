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
import { detailFilter, motionBudget, software } from './performance'
import { createViewFilter } from './viewFilter'
const fragment = `
uniform float focus;
uniform float aperture;
uniform float power;
uniform float economy;
uniform vec2 renderScale;
void mainImage(const in vec4 inputColor,const in vec2 uv,const in float depth,out vec4 outColor){
 vec2 center=uv*renderScale;
 bool moving=renderScale.x<.999;
 float viewZ=-getViewZ(moving?readDepth(center):depth);
 float blur=aperture*smoothstep(.32,1.96,abs(viewZ-focus));
 vec3 c=moving?texture2D(inputBuffer,center).rgb:inputColor.rgb;
 float w=1.0;
 float ao=0.;
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 float angle=1.38+grain*.65;
 vec2 dir=vec2(sin(angle),cos(angle));
 // In-focus pixels need only a small depth kernel for contact shadows.
 int taps=blur>.2 ? 16 : 8;
 if (economy>.5) taps/=2;
 if(moving)taps=blur>.2?4:0;
 for(int i=0;i<taps;i++){
  dir=mat2(-.737,.676,-.676,-.737)*dir;
  float r=sqrt((float(i)+.5)/float(taps));
  vec2 q=clamp(center+dir*texelSize*r*max(blur,5.)*renderScale,texelSize,renderScale-texelSize);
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
 c*=1.-ao*(.49/max(float(taps),1.));
 c*=1.-.39*dot(uv-.5,uv-.5);
 c*=power*(.987+.026*grain);
 // Film toe and gentle highlight desaturation.
 c=mix(c,vec3(dot(c,vec3(.2126,.7152,.0722))),.045);
 c+=vec3(.003,.003,.0034);
 outColor=vec4(c,1.);
}`
export function Lighting() {
  const { gl, camera, scene, size, viewport, invalidate } = useThree()
  const saver = useShop((s) => s.saver)
  const night = useShop((s) => s.night),
    sun = useShop((s) => s.sun)
  const post = useMemo(() => {
    gl.toneMapping = T.NoToneMapping
    const focus = new T.Uniform(2),
      aperture = new T.Uniform(4),
      power = new T.Uniform(1),
      economy = new T.Uniform(0)
    const renderScale = new T.Uniform(new T.Vector2(1, 1))
    const fx = new Effect('AtelierLens', fragment, {
      blendFunction: BlendFunction.NORMAL,
      attributes: EffectAttribute.DEPTH | EffectAttribute.CONVOLUTION,
      uniforms: new Map<string, T.Uniform>([
        ['renderScale', renderScale],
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
    return {
      composer,
      focus,
      aperture,
      power,
      economy,
      renderScale,
      filter: createViewFilter(),
      lod: detailFilter(),
      motion: motionBudget(),
    }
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
    scene.environmentIntensity = night ? 0.24 : 0.65
    post.focus.value = Math.hypot(
      camera.position.x,
      camera.position.y - 1.25 - get().height,
      camera.position.z,
    )
    post.aperture.value = mode === 'Studio' ? Math.min(12, size.height * viewport.dpr * 0.0093) : 0
    post.power.value = night ? 0.84 : 1
    // Shadows and mirrors need their own views of offscreen objects.
    const filter =
      (mode === 'Studio' || !!get().detail) &&
      !gl.shadowMap.needsUpdate &&
      !gl.shadowMap.autoUpdate &&
      scene.matrixWorldAutoUpdate
    // Use a subregion of the existing render target while orbiting on slower
    // devices. The final pass upscales that subregion without reallocating buffers.
    const scale = post.motion(camera, dt, get().ready && !get().detail && !get().panel)
    const target = post.composer.inputBuffer
    const w = Math.round(target.width * scale),
      h = Math.round(target.height * scale)
    target.viewport.set(0, 0, w, h)
    target.scissor.set(0, 0, w, h)
    target.scissorTest = scale < 1
    post.renderScale.value.set(w / target.width, h / target.height)
    if (scale < 1) invalidate()
    if (filter) {
      scene.updateMatrixWorld()
      scene.matrixWorldAutoUpdate = false
      try {
        post.filter.limit(scene, camera)
        if (!get().detail) post.lod.limit(scene, camera)
        post.composer.render(dt)
      } finally {
        post.lod.restore()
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
        intensity={night ? 0.42 : 2.62}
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
