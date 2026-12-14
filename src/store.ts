import type * as T from 'three'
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
export const dots = ['Porcelain White', 'Rose Mist', 'Powder Blue', 'Buttercream']
export const pleats = ['Onyx', 'Oat Milk', 'Mocha']
export const dotColors = ['#fffefa', '#f5c6d2', '#c0def0', '#ffebb0']
export const skirtColors = ['#25232b', '#eee5d5', '#926d5c']
export type Cut = 'camisole' | 'blouse' | 'halter'
export const silkColors = ['#15141e', '#58263d', '#232d51', '#75877c']
export const silk = ['Black Pearl', 'Bordeaux', 'Midnight', 'Sage']
export const looks = [
  ['Nocturne', 0, 0, 'camisole', false],
  ['Belle Époque', 0, 0, 'blouse', false],
  ['Sea Whisper', 0, 0, 'halter', false],
  ['Rosewater', 1, 1, 'halter', false],
  ['Café Crème', 3, 2, 'blouse', true],
  ['Vanilla Sky', 2, 0, 'halter', false],
  ['After Hours', 3, 2, 'halter', false],
] as const
type State = {
  mode: Mode
  night: boolean
  sun: number
  blinds: number
  tilt: number
  audio: boolean
  cut: Cut
  skirt: boolean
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
  fallback: boolean
  saver: boolean
  product: Item | null
}
const bagKey = 'rosee-bag'
export function parseBag(raw: string | null): Item[] {
  if (!raw) return []
  try {
    const rows = JSON.parse(raw)
    if (!Array.isArray(rows)) return []
    return rows.filter(
      (row) =>
        row &&
        typeof row.name === 'string' &&
        typeof row.shade === 'string' &&
        Number.isSafeInteger(row.price) &&
        row.price >= 0 &&
        ['XS', 'S', 'M', 'One size'].includes(row.size),
    )
  } catch {
    return []
  }
}
function readBag() {
  try {
    return parseBag(localStorage.getItem(bagKey))
  } catch {
    return []
  }
}
export const useShop = create<State>(() => ({
  mode: 'Studio',
  night: false,
  sun: 45,
  blinds: 0,
  tilt: 32,
  audio: false,
  cut: 'camisole',
  skirt: false,
  top: 0,
  shorts: 0,
  look: 0,
  panel: '',
  bag: readBag(),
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
  fallback: false,
  saver: false,
  product: null,
}))
export const get = useShop.getState,
  set = useShop.setState
export const items = (): Item[] => [
  get().cut === 'camisole'
    ? { name: 'Lace Cami', shade: silk[get().top], price: 92 }
    : get().cut === 'blouse'
      ? { name: 'Dot Blouse', shade: dots[get().top], price: 86 }
      : { name: 'Lace Halter', shade: lace[get().top], price: 86 },
  get().skirt
    ? { name: 'Pleated Skirt', shade: pleats[get().shorts], price: 72 }
    : { name: 'Denim Shorts', shade: denim[get().shorts], price: 62 },
]
let timeout = 0,
  ctx: AudioContext
export function chime(freq = 830) {
  if (!get().audio) return
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume().catch(() => set({ audio: false }))
  } catch {
    set({ audio: false })
    say('Sound unavailable')
    return
  }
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
  if (state.bag === prev.bag) return
  try {
    localStorage.setItem(bagKey, JSON.stringify(state.bag))
  } catch {
    say('Bag saved for this visit only')
  }
})
export function selectLook(look: number) {
  const [, top, shorts, cut, skirt] = looks[look]
  set({ look, top, shorts, cut, skirt })
}
export function matchesLook(
  look: number,
  { top, shorts, cut, skirt }: Pick<State, 'top' | 'shorts' | 'cut' | 'skirt'>,
) {
  const [, t, b, d, p] = looks[look]
  return top === t && shorts === b && cut === d && skirt === p
}
function style(changes: Partial<Pick<State, 'top' | 'shorts' | 'cut' | 'skirt'>>) {
  const outfit = { ...get(), ...changes }
  const match = looks.findIndex((_, i) => matchesLook(i, outfit))
  set({ ...changes, look: match < 0 ? get().look : match })
}
export function selectTop(cut: Cut) {
  if (get().cut !== cut) style({ cut, top: 0 })
}
export function selectSkirt(skirt: boolean) {
  if (get().skirt !== skirt) style({ skirt, shorts: 0 })
}
export function selectFabric(part: 'top' | 'shorts', index: number) {
  style({ [part]: index })
}
export function resetView() {
  const s = get()
  set({ reset: s.reset + 1, detail: null, panel: '', height: 0 })
}
export function mode(m: Mode) {
  const s = get(),
    fromWalk = s.mode === 'Walk' || s.inspectWalk
  set({
    mode: m,
    inspectWalk: m === 'Inspect' && fromWalk,
    detail: null,
    panel: '',
    reset: s.reset + +(m !== 'Inspect' && !(m === 'Walk' && s.inspectWalk)),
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
  set({ tag: true, panel: 'care' })
}
