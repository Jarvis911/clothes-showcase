import * as T from 'three'

// A second index buffer for distant fixtures. Reuse the original positions,
// normals and material coordinates, including UV seams at the last column.
const coarse = new WeakMap<T.BufferGeometry, T.BufferGeometry>()
export function distantFixture(g: T.BufferGeometry) {
  return coarse.get(g)
}

export function indexFixture(merged: T.BufferGeometry, parts: T.BufferGeometry[]) {
  const indices: number[] = []
  let offset = 0
  function grid(w: number, h: number, dx: number, dy: number, reverse = false) {
    for (let y = 0; y < h; y += dy) {
      const row = offset + y * (w + 1),
        next = offset + Math.min(y + dy, h) * (w + 1)
      for (let x = 0; x < w; x += dx) {
        const right = Math.min(x + dx, w)
        if (reverse) indices.push(next + x, row + x, next + right, row + x, row + right, next + right)
        else indices.push(row + x, next + x, row + right, next + x, next + right, row + right)
      }
    }
  }
  for (const part of parts) {
    if (part instanceof T.SphereGeometry) {
      const { widthSegments: w, heightSegments: h } = part.parameters
      grid(w, h, w >= 24 ? 3 : 2, h >= 16 ? 3 : 2)
    } else if (part instanceof T.TubeGeometry) {
      const { radialSegments: w, tubularSegments: h } = part.parameters
      grid(w, h, w >= 6 ? 2 : 1, h >= 16 ? 2 : 1)
    } else if (part instanceof T.TorusGeometry) {
      const { tubularSegments: w, radialSegments: h } = part.parameters
      grid(w, h, 2, 2, true)
    } else if (part instanceof T.PlaneGeometry && part.parameters.widthSegments >= 32) {
      const { widthSegments: w, heightSegments: h } = part.parameters
      grid(w, h, 2, h >= 12 ? 2 : 1)
    } else {
      for (const index of part.index!.array) indices.push(index + offset)
    }
    offset += part.attributes.position.count
  }
  if (indices.length >= merged.index!.count) return
  const preview = new T.BufferGeometry()
  preview.attributes = merged.attributes
  preview.setIndex(indices)
  coarse.set(merged, preview)
}
