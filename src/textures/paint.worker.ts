import { paint } from './paint'
const pixels = paint()
self.postMessage(pixels, { transfer: Object.values(pixels).map((bytes) => bytes.buffer) })
