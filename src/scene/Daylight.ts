import * as T from 'three'
// Linear HDR panorama of the studio. A bank of windows to the left, a
// ceiling bounce, and a narrow rim strip give metal and glass distinct
// reflections as the camera moves. All radiance values are linear.
export function daylight(gl: T.WebGLRenderer) {
  const width = 512,
    height = 256,
    data = new Float32Array(width * height * 4)
  for (let i = 0; i < height; i++)
    for (let j = 0; j < width; j++) {
      const yaw = (j / width - 0.5) * Math.PI * 2,
        pitch = (i / height - 0.5) * Math.PI
      const x = Math.cos(yaw) * Math.cos(pitch),
        z = Math.sin(yaw) * Math.cos(pitch),
        y = Math.sin(pitch)
      const windowU = z / -x,
        windowV = y / -x
      const outside = x < 0 && Math.abs(windowU - 0.24) < 1.48 && Math.abs(windowV - 0.16) < 0.8
      const panes = Math.abs(Math.sin(5.7 * (windowU + 0.16))) > 0.045
      const sky = outside && panes ? 3.7 + 2.6 * y : 0
      const strip =
        (z < -0.72 && Math.abs(x - 0.39) < 0.07 && y > -0.33) ||
        (z > 0.72 && Math.abs(x + 0.38) < 0.095 && y > -0.35 && y < 0.6)
          ? 4
          : 0
      const plaster = 0.105 + 0.18 * (1 - x) * 0.5 + 0.44 * Math.max(0, y) ** 2
      const floor = Math.max(0, -y) * 0.42
      data.set(
        [
          plaster + sky + floor + strip,
          plaster * 0.93 + sky * 0.984 + floor * 0.77 + strip * 0.97,
          plaster * 0.88 + sky * 0.996 + floor * 0.58 + strip * 0.93,
          1,
        ],
        4 * (i * width + j),
      )
    }
  const texture = new T.DataTexture(data, width, height, T.RGBAFormat, T.FloatType)
  texture.mapping = T.EquirectangularReflectionMapping
  texture.needsUpdate = true
  const pm = new T.PMREMGenerator(gl),
    env = pm.fromEquirectangular(texture)
  texture.dispose()
  pm.dispose()
  return env.texture
}
