import * as T from 'three'
import { paint, type Pixels } from './paint'
export { rng } from './paint'
type Ctx = CanvasRenderingContext2D
export function canvas(w: number, h: number, draw: (c: Ctx) => void, color = true) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  draw(el.getContext('2d')!)
  const t = new T.CanvasTexture(el)
  if (color) t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 1
  return t
}
export function label(lines: string[], bg = '#fdf8f0', ink = '#231914', w = 512, h = 420) {
  return canvas(w, h, (c) => {
    c.fillStyle = bg
    c.fillRect(0, 0, w, h)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = ink
    lines.forEach((s, i) => {
      const f = Math.min((h / lines.length) * 0.7, w / (s.length * 0.61))
      c.font = i === 0 ? 'italic ' + f + 'px Georgia' : f * 0.83 + 'px sans-serif'
      c.fillText(s, w / 2, (h * (i + 0.5)) / lines.length)
    })
  })
}

function dataMap(size = 2048, color = false, height = size) {
  const texture = new T.DataTexture(null, size, height)
  texture.flipY = true
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.generateMipmaps = true
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  if (color) texture.colorSpace = T.SRGBColorSpace
  return texture
}
const maps = {
  lace: dataMap(),
  laceNormal: dataMap(),
  wash: dataMap(2048, true),
  denimNormal: dataMap(),
  seam: dataMap(2048, false, 128),
  oak: dataMap(1024, true),
  stone: dataMap(1024, true),
  plaster: dataMap(1024, true),
  knit: dataMap(1024, true),
}
export function fabricMaps() {
  return maps
}
export function surface(kind: 'oak' | 'stone' | 'plaster' | 'knit') {
  return maps[kind]
}

function populate(pixels: Pixels) {
  for (const key of Object.keys(maps) as (keyof Pixels)[]) {
    const map = maps[key]
    if (pixels[key].length !== map.image.width * map.image.height * 4)
      throw Error('Unexpected texture size')
    map.image.data = pixels[key]
    map.needsUpdate = true
  }
}
// Only publish a finished set of maps. A blocked worker or an older browser
// falls back to the very same painter on the main thread.
export async function prepareTextures(start: () => Worker) {
  if (typeof OffscreenCanvas !== 'undefined' && typeof Worker !== 'undefined') {
    let worker: Worker | undefined, timer: number | undefined
    try {
      const job = start()
      worker = job
      const pixels = await new Promise<Pixels>((resolve, reject) => {
        job.onmessage = (e) => resolve(e.data)
        job.onerror = (e) => {
          e.preventDefault()
          reject(e)
        }
        job.onmessageerror = reject
        timer = window.setTimeout(reject, 12000)
      })
      populate(pixels)
      return
    } catch {
      // Workers can be unavailable even when their constructors exist.
    } finally {
      window.clearTimeout(timer)
      worker?.terminate()
    }
  }
  populate(paint())
}
