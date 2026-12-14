import * as T from 'three'
type Ctx = CanvasRenderingContext2D
export function rng(seed = 413) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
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
function normal(t: T.Texture, strength: number) {
  const data = t.image.getContext('2d').getImageData(0, 0, 2048, 2048).data
  return canvas(
    2048,
    2048,
    (c) => {
      const a = c.createImageData(2048, 2048),
        d = a.data
      for (let j = 0; j < d.length; j += 4) {
        const x = (data[(j - 4) & 16777215] - data[(j + 4) & 16777215]) * strength
        const y = (data[(j + 8192) & 16777215] - data[(j - 8192) & 16777215]) * strength
        // Gradients are bounded byte differences, so the squared length is safe.
        const z = 127 / Math.sqrt(x * x + y * y + 1)
        d[j] = 128 + x * z
        d[j + 1] = 128 + y * z
        d[j + 2] = 128 + z
        d[j + 3] = 255
      }
      c.putImageData(a, 0, 0)
    },
    false,
  )
}
export function fabricMaps() {
  const rand = rng()
  const lace = canvas(
    2048,
    2048,
    (c) => {
      c.fillStyle = '#787878'
      c.fillRect(0, 0, 2048, 2048)
      c.strokeStyle = '#bdbdbd'
      c.lineWidth = 2
      c.beginPath()
      for (let i = -2048; i < 4096; i += 12) {
        c.moveTo(i, 0)
        c.lineTo(i + 1640, 2048)
        c.moveTo(i, 0)
        c.lineTo(i - 1640, 2048)
      }
      c.stroke()
      function petal(x: number, y: number, a: number, l: number, w: number) {
        c.save()
        c.translate(x, y)
        c.rotate(a)
        c.beginPath()
        c.moveTo(0, 0)
        c.bezierCurveTo(-w, -l * 0.35, -w * 0.68, -l, 0, -l)
        c.bezierCurveTo(w * 0.68, -l, w, -l * 0.35, 0, 0)
        c.fillStyle = '#e0e0e0'
        c.fill()
        c.lineWidth = 5
        c.strokeStyle = 'white'
        c.stroke()
        for (let j = 7; j < l * 0.92; j += 5) {
          const b = Math.sin((j / l) * Math.PI) ** 0.65 * w * 0.57
          c.beginPath()
          c.moveTo(-b, -j)
          c.lineTo(b, 6 - j)
          c.strokeStyle = '#fafafa'
          c.lineWidth = 2
          c.stroke()
        }
        c.restore()
      }
      for (let i = -1; i <= 4; i++)
        for (let j = -1; j <= 4; j++) {
          c.save()
          c.translate(i * 512 + 128, (j + (i % 2) * 0.5) * 512 + 128)
          c.strokeStyle = '#f9f9f9'
          c.lineWidth = 8
          c.beginPath()
          c.moveTo(0, 0)
          c.bezierCurveTo(310, -126, -310, -386, 0, -512)
          c.stroke()
          for (let k = 0; k < 3; k++) {
            petal(72 - k * 17, -117 - k * 42, 0.48 + k * 0.49, 88, 31)
            petal(-72 + k * 17, -395 + k * 42, 3.62 + k * 0.49, 88, 31)
          }
          for (let k = 0; k < 7; k++) petal(0, 0, (k * Math.PI * 2) / 7 + 0.2, 102, 45)
          for (let k = 0; k < 5; k++) petal(247, -65, (k * Math.PI * 2) / 5, 58, 28)
          for (const [x, y, r] of [
            [0, 0, 18],
            [247, -65, 9],
            [175, 131, 12],
            [169, 170, 7],
            [148, 198, 5],
          ]) {
            c.beginPath()
            c.arc(x, y, r, 0, Math.PI * 2)
            c.fillStyle = '#fff'
            c.fill()
            c.strokeStyle = '#ccc'
            c.lineWidth = 4
            c.stroke()
          }
          c.restore()
        }
    },
    false,
  )
  const thread = Array.from({ length: 8 }, (_, i) => 110 + 65 * Math.sin((i * Math.PI) / 8))
  const twill = canvas(
    2048,
    2048,
    (c) => {
      const p = c.createImageData(2048, 2048),
        a = p.data
      for (let y = 0; y < 2048; y++)
        for (let x = 0; x < 2048; x++) {
          let j = (y * 2048 + x) * 4
          const warp = ((x >> 3) + (y >> 3)) % 4 !== 0
          const val = thread[(warp ? x : y) & 7] + (warp ? 20 : -48) + rand() * 40
          a[j] = a[j + 1] = a[j + 2] = val
          a[j + 3] = 255
        }
      c.putImageData(p, 0, 0)
    },
    false,
  )
  const wash = canvas(2048, 2048, (c) => {
    c.fillStyle = '#eaeaea'
    c.fillRect(0, 0, 2048, 2048)
    for (let size = 8; size <= 2048; size *= 2) {
      const n = canvas(size, size, (b) => {
        const data = b.createImageData(size, size)
        for (let i = 0; i < data.data.length; i += 4) {
          const v = rand() * 255
          data.data[i] = data.data[i + 1] = data.data[i + 2] = v
          data.data[i + 3] = 255
        }
        b.putImageData(data, 0, 0)
      })
      c.globalAlpha = size === 2048 ? 0.28 : size <= 32 ? 0.077 : 0.148
      c.drawImage(n.image, 0, 0, 2048, 2048)
      n.image.width = 0
    }
    // Slubs and lighter warp ends are elongated along the grain of the twill.
    const noise = rng(78)
    for (let i = 0; i < 24000; i++) {
      c.fillStyle = i % 3 ? '#f6f4e9' : '#293341'
      c.globalAlpha = 0.035 + noise() * 0.145
      c.fillRect(noise() * 2048, noise() * 2048, 1 + noise() * 3, 3 + noise() ** 2 * 61)
    }
    c.globalAlpha = 0.28
    c.drawImage(twill.image, 0, 0)
  })
  const dots = canvas(512, 512, (c) => {
    c.fillStyle = 'white'
    c.fillRect(0, 0, 512, 512)
    c.fillStyle = '#121115'
    for (const x of [128, 384]) {
      c.beginPath()
      c.arc(x, x, 17, 0, Math.PI * 2)
      c.fill()
    }
  })
  const seam = canvas(
    2048,
    128,
    (c) => {
      c.fillStyle = '#777'
      c.fillRect(0, 0, 2048, 128)
      for (let i = 0; i < 2048; i += 64)
        for (let y of [28, 100]) {
          c.beginPath()
          c.ellipse(i + 29, y, 26, 6, 0, 0, 7)
          c.fillStyle = '#eee'
          c.fill()
        }
    },
    false,
  )
  return {
    lace,
    laceNormal: normal(lace, 0.013),
    dots,
    twill,
    wash,
    denimNormal: normal(twill, 0.014),
    seam,
  }
}
export function surface(kind: 'oak' | 'stone' | 'plaster' | 'knit') {
  const rand = rng()
  return canvas(1024, 1024, (c) => {
    const d = c.createImageData(1024, 1024)
    const grain = kind === 'oak' || kind === 'stone'
    const bend = grain ? Array.from({ length: 1024 }, (_, x) => 0.5 * Math.sin(x / 60)) : []
    // The knit repeats every eight rows.
    const loops =
      kind === 'knit'
        ? Array.from(
            { length: 8192 },
            (_, i) => 202 + 30 * Math.cos((i % 1024) * 0.8 + Math.abs(4 - (i >> 10)) * 0.66),
          )
        : []
    for (let y = 0; y < 1024; y++)
      for (let x = 0; x < 1024; x++) {
        const i = 4 * (y * 1024 + x),
          t = grain ? y + bend[x] + 7 * Math.sin(y * 0.02 + x * 0.007) : 0
        const v =
          kind === 'oak'
            ? 222 + 10 * Math.sin(t * 0.43) + 8 * Math.sin(t * 0.075) + 6 * Math.cos(t * 2) + rand() * 15
            : kind === 'stone'
              ? 226 + 8 * Math.sin(t * 0.04) + rand() * 20 - (rand() < 0.034 ? 60 : 0)
              : kind === 'knit'
                ? loops[(y % 8) * 1024 + x] + rand() * 22
                : 233 + rand() * 22
        d.data[i] = d.data[i + 1] = d.data[i + 2] = v
        d.data[i + 3] = 255
      }
    c.putImageData(d, 0, 0)
  })
}
