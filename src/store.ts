import * as T from 'three'
import { create } from 'zustand'
export type Item = { name: string; shade: string; price: number; size?: string }
export type Mode = 'Studio' | 'Walk' | 'Inspect'
export type Detail = {
  name: string
  info: string
  fabric: string
  point: T.Vector3
  normal: T.Vector3
  item?: Item
}
export const lace = ['Ice Blue', 'Blush Pearl', 'Ivory Cream', 'Noir Lace']
export const denim = ['Light Acid Grey', 'Vintage Indigo', 'Faded Black']
export const colors = ['#a6d5eb', '#edb8c5', '#fff0ce', '#322b36', '#a8abb0', '#54729a', '#3a383d']
export const looks = [
  ['Sea Whisper', 0, 0],
  ['Rosewater', 1, 1],
  ['Vanilla Sky', 2, 0],
  ['After Hours', 3, 2],
] as const
type State = {
  mode: Mode
  night: boolean
  sun: number
  blinds: number
  tilt: number
  audio: boolean
  top: number
  shorts: number
  look: number
  panel: string
  bag: Item[]
  message: string
  ready: boolean
  detail: Detail | null
  reset: number
  clasp: boolean
  zip: boolean
  button: boolean
  tag: boolean
  height: number
  inspectWalk: boolean
  zoom: number
  hotspots: boolean
  compact: boolean
  product: Item | null
}
export const useShop = create<State>(() => ({
  mode: 'Studio',
  night: false,
  sun: 45,
  blinds: 0,
  tilt: 32,
  audio: false,
  top: 0,
  shorts: 0,
  look: 0,
  panel: '',
  bag: JSON.parse(localStorage.getItem('rosee-bag') || '[]'),
  message: '',
  ready: false,
  detail: null,
  reset: 0,
  clasp: true,
  zip: true,
  button: true,
  tag: false,
  height: 0,
  inspectWalk: false,
  zoom: 0.045,
  hotspots: false,
  compact: true,
  product: null,
}))
export const get = useShop.getState,
  set = useShop.setState
export const items = (): Item[] => [
  { name: 'Lace Halter', shade: lace[get().top], price: 86 },
  { name: 'Denim Shorts', shade: denim[get().shorts], price: 62 },
]
let timeout = 0,
  ctx: AudioContext
export function chime(freq = 830) {
  if (!get().audio) return
  ctx ??= new AudioContext()
  for (const n of [1, 1.51, 2.02]) {
    const osc = ctx.createOscillator(),
      g = ctx.createGain()
    osc.frequency.value = freq * n
    g.gain.setValueAtTime(0.029 / n, ctx.currentTime)
    g.gain.exponentialRampToValueAtTime(0.00001, ctx.currentTime + 0.42)
    osc.connect(g).connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.45)
  }
}
export function say(message: string) {
  set({ message })
  clearTimeout(timeout)
  timeout = window.setTimeout(() => set({ message: '' }), 2400)
}
export function add(...list: Item[]) {
  const bag = [...get().bag, ...list.map((i) => ({ size: 'S', ...i }))]
  set({ bag, panel: 'bag', product: null })
  chime()
}
useShop.subscribe((state, prev) => {
  if (state.bag !== prev.bag) localStorage.setItem('rosee-bag', JSON.stringify(state.bag))
})
export function mode(m: Mode) {
  const s = get(),
    fromWalk = s.mode === 'Walk' || s.inspectWalk
  set({
    mode: m,
    inspectWalk: m === 'Inspect' && fromWalk,
    detail: null,
    panel: '',
    reset: s.reset + +(m !== 'Inspect' && !(m === 'Walk' && s.inspectWalk)),
    compact: true,
  })
}
export function clasp() {
  set({ clasp: !get().clasp })
  say(get().clasp ? 'Pearl clasp fastened' : 'Pearl clasp released')
}
export function zip() {
  set({ zip: !get().zip })
  say(get().zip ? 'Zipped up' : 'Unzipped')
}
export function tag() {
  set({ tag: !get().tag })
  if (get().tag) set({ panel: 'care' })
}
