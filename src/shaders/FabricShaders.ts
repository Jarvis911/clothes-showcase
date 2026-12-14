import * as T from 'three'
import { colors, get } from '../store'
import { fabricMaps, surface } from '../textures/ProceduralFabricMaps'
export const sun = { value: new T.Vector4(0.55, 0, 0.34, 1) }
// Project the window aperture and blind spacing in world space, retaining
// slat detail outside the finite resolution of the directional shadow map.
function sunlight(shader: any) {
  shader.uniforms.blind = sun
  shader.vertexShader =
    'varying vec3 roomPoint;\n' +
    shader.vertexShader.replace(
      '#include <project_vertex>',
      `
 #include <project_vertex>
 vec4 pt=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 pt=instanceMatrix*pt;
 #endif
 roomPoint=(modelMatrix*pt).xyz;`,
    )
  shader.fragmentShader =
    'uniform vec4 blind; varying vec3 roomPoint;\n' +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
 vec3 p=roomPoint;
 float wx=p.x+3.21;
 float wz=p.z+wx*.48;
 float wy=p.y+wx*blind.x;
 float edge=smoothstep(-3.8,-3.67,wz)*(1.-smoothstep(3.3,3.47,wz))*(1.-smoothstep(3.12,3.19,wy));
 float slat=abs(fract(wy/.089)-.5);
 float pen=.077+wx*.026;
 float band=smoothstep(blind.z-pen,blind.z+pen,slat);
 float win=mix(band,1.,1.-smoothstep(blind.y-.03,blind.y+.03,wy));
 // The skylight falls off away from the window. Keep the natural room
 // bounce in the shaded half, and let a warmer direct beam through.
 float zone=1.-smoothstep(2.64,3.52,wy+.28*cos(wz*2.4));
 float spill=1.-smoothstep(-3.1,1.55,p.x+.13*p.z);
 float penumbra=smoothstep(.07,.91,p.y);
 vec3 bounce=mix(vec3(.59,.573,.56),vec3(1.21,1.2,1.19),spill);
 bounce*=mix(.66,1.,penumbra);
 float hero=1.-smoothstep(.44,.95,length(p.xz));
 bounce=mix(bounce,vec3(1.02,1.048,1.064),hero);
 vec3 direct=mix(vec3(.67,.70,.73),vec3(1.74,1.61,1.42),win);
 // Soft interreflections around the coving, corners and baseboards.
 float wallDist=max(.0,min(4.48-abs(p.z),4.35-p.x));
 float wallShade=1.-.36*exp(-wallDist*4.)*exp(-max(p.y,0.)*2.);
 bounce*=wallShade*(1.-.18*smoothstep(2.65,3.31,p.y));
 outgoingLight*=mix(vec3(1.),bounce*mix(vec3(1.),direct,edge*zone*(1.-hero*.7)*(.4+.6*penumbra)),blind.w);
 
 #include <opaque_fragment>`,
    )
}
export function mat(color: T.ColorRepresentation, opts: T.MeshPhysicalMaterialParameters = {}) {
  const m = new T.MeshPhysicalMaterial({ color, roughness: 0.69, ...opts })
  m.onBeforeCompile = sunlight
  return m
}
// Twill roughness shares the denim normal map's UVs, filtering and mip
// chain. Sample it once and use the alpha byte for the original green value.
function denim(shader: T.WebGLProgramParametersWithUniforms) {
  sunlight(shader)
  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <roughnessmap_fragment>',
      `
      vec4 weave = texture2D(normalMap, vNormalMapUv);
      float roughnessFactor = roughness * weave.a;
    `,
    )
    .replace(
      '#include <normal_fragment_maps>',
      T.ShaderChunk.normal_fragment_maps.replaceAll('texture2D( normalMap, vNormalMapUv )', 'weave'),
    )
}
export function denimMaterial(options: T.MeshPhysicalMaterialParameters) {
  const material = mat('#9caabb', options)
  material.onBeforeCompile = denim
  return material
}
// Below the texel footprint of the garment maps, resolve each pair of
// crossing yarns analytically. Derivatives fade the twist before it aliases.
function yarns(material: T.MeshPhysicalMaterial, lace: boolean) {
  material.customProgramCacheKey = () => (lace ? 'floral-yarns' : 'denim-yarns')
  material.onBeforeCompile = (shader) => {
    if (lace) sunlight(shader)
    else denim(shader)
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    #ifdef USE_ALPHAMAP
    // Scattered light from the denser embroidered flowers.
    float petal=smoothstep(.59,.87,texture2D(alphaMap,vAlphaMapUv).g);
    outgoingLight+=petal*.22*sqrt(diffuseColor.rgb);
    #endif
    vec2 texels=vNormalMapUv*2048.;
    float macro=1.-smoothstep(.28,1.2,length(fwidth(texels)));
    if(macro>0.){
      vec2 xy=${lace ? 'vec2(texels.x-.8*texels.y,texels.x+.8*texels.y)/12.' : 'texels/8.'};
      xy+=.008*sin(xy.yx*5.)+.004*cos(xy.yx*13.);
      vec2 axis=fract(xy ${lace ? '+.5' : ''})-.5;
      float over=${lace ? 'mod(floor(xy.x+.5)+floor(xy.y+.5),2.)' : 'step(.5,mod(floor(xy.x)+floor(xy.y),4.))'};
      float halfWidth=${lace ? '.096' : '.486'};
      vec2 threads=1.-smoothstep(vec2(halfWidth*.75),vec2(halfWidth),abs(axis));
      float useX=mix(1.-threads.y,threads.x,over);
      float d=mix(axis.y,axis.x,useX)/halfWidth;
      float along=mix(xy.x,xy.y,useX);
      float twist=cos(16.*d+37.*along+.5*sin(along*13.));
      float fiber=sin(42.*d+92.*along)*.057;
      float relief=.87+.43*sqrt(max(0.,1.-d*d))-.23*d+.14*twist+fiber;
      float yarn=max(threads.x,threads.y);
      float shadow=mix(${lace ? '.72' : '.48'},relief,yarn);
      ${
        lace
          ? `
      #ifdef USE_ALPHAMAP
        diffuseColor.a*=mix(1.,.45+.55*yarn,macro);
      #endif
      `
          : ''
      }
      outgoingLight*=mix(1.,shadow,macro);
    }
    #include <opaque_fragment>`,
    )
  }
}

// Refraction through the studio panorama avoids sampling a second scene
// framebuffer. Nearby objects remain visible through ordinary alpha blending.
export function crystalGlass(side: T.Side = T.FrontSide) {
  const glass = mat('#f8fbff', {
    ior: 1.5,
    roughness: 0.07,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    side,
    forceSinglePass: true,
  })
  glass.customProgramCacheKey = () => 'studio-glass'
  glass.onBeforeCompile = (shader) => {
    sunlight(shader)
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 eye = normalize(vViewPosition);
      float facing = clamp(abs(dot(normal,eye)),0.,1.);
      float rim = pow(1.-facing, 5.);
      #ifdef ENVMAP_TYPE_CUBE_UV
        vec3 bent = refract(-eye, normal, 1./ior);
        vec3 ray = envMapRotation * inverseTransformDirection(bent, viewMatrix);
        vec3 light = textureCubeUV(envMap,ray,roughness).rgb * envMapIntensity;
        outgoingLight = mix(outgoingLight,light,.56*(1.-rim));
      #endif
      diffuseColor.a = mix(diffuseColor.a,.78,rim);
      #include <opaque_fragment>`,
    )
  }
  return glass
}

export function materials() {
  const f = fabricMaps(),
    oak = surface('oak'),
    stone = surface('stone'),
    grain = surface('plaster'),
    knit = surface('knit')
  // The alpha map and individual yarns control openness without bending light.
  const cotton = mat('#b9dff4', {
    side: T.DoubleSide,
    alphaMap: f.lace,
    normalMap: f.laceNormal,
    normalScale: new T.Vector2(0.6, 0.6),
    transparent: true,
    opacity: 1,
    depthWrite: true,
    sheen: 1,
    sheenColor: 0xd9f4ff,
    sheenRoughness: 0.55,
    roughness: 0.62,
    forceSinglePass: true,
  })
  const lined = cotton.clone()
  lined.onBeforeCompile = sunlight
  lined.transparent = false
  lined.alphaMap = null
  lined.map = f.lace
  lined.depthWrite = true
  const jean = mat('#eeeeee', {
    side: T.DoubleSide,
    map: f.wash,
    normalMap: f.denimNormal,
    normalScale: new T.Vector2(0.57, 0.57),
    sheen: 0.14,
    sheenColor: 0xe5e1df,
  })
  yarns(cotton, true)
  yarns(lined, true)
  yarns(jean, false)
  const trim = mat('#c4d8e3'),
    ceramic = mat('#fffdfb', { clearcoat: 1, clearcoatRoughness: 0.28, roughness: 0.36 })
  const metal = (c: string) => mat(c, { metalness: 0.92, roughness: 0.26, anisotropy: 0.35 })
  const glass = crystalGlass()
  const pearl = mat('#fff5de', { roughness: 0.18, metalness: 0.23, iridescence: 0.27, clearcoat: 1 })
  const bind = mat('#dddddd', { bumpMap: f.seam, bumpScale: 0.0009 })
  const update = () => {
    const { top, shorts } = get()
    cotton.color.set(colors[top]).multiplyScalar(1.05)
    cotton.sheenColor.copy(cotton.color)
    lined.sheenColor.copy(cotton.color)
    lined.color.copy(cotton.color).multiplyScalar(1.62)
    trim.color.copy(cotton.color).multiplyScalar(1.13)
    jean.color.set(colors[shorts + 4]).multiplyScalar(1.94)
    bind.color.copy(jean.color).multiplyScalar(0.38)
  }
  update()
  return {
    f,
    cotton,
    lined,
    jean,
    trim,
    bind,
    update,
    ceramic,
    glass,
    pearl,
    brass: metal('#dcac64'),
    silver: metal('#efeae2'),
    black: mat('#211918'),
    thread: mat('#f4e4bd'),
    oak,
    knit,
    stone: mat('#f3dfc2', { map: stone, bumpMap: stone, bumpScale: 0.002 }),
    wall: mat('#fff4e5', { map: grain, bumpMap: grain, bumpScale: 0.002 }),
    cream: mat('#fff4df', {
      map: knit,
      bumpMap: knit,
      bumpScale: 0.003,
      sheen: 1,
      sheenColor: 0xffdfce,
    }),
  }
}
