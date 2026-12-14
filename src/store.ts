import type * as T from 'three'
import { create } from 'zustand'
export type Item = { name: string; shade: string; price: number; size?: string }
export type Mode = 'Studio' | 'Walk' | 'Inspect'
export const cameraViews = {
  'Studio angle': { yaw: 0.26, pitch: 0.27, distance: 1.61, focus: 1.327 },
  'Full look': { yaw: 0.61, pitch: 0.115, distance: 1.93, focus: 1.238 },
  'Close-up': { yaw: 0.125, pitch: 0.305, distance: 1.005, focus: 1.399 },
  'Back view': { yaw: 0.61 - Math.PI, pitch: 0.13, distance: 1.86, focus: 1.255 },
}
type StudioView = keyof typeof cameraViews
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
export const silkColors = ['#15141e', '#58263d', '#232d51', '#75877c']
export const silk = ['Black Pearl', 'Bordeaux', 'Midnight', 'Sage']
const darks = ['Ink Navy', 'Black', 'Claret', 'Pine']
const darkColors = ['#182544', '#18161e', '#612440', '#214444']
export const tops = {
  camisole: { label: 'Lace cami', name: 'Lace Cami', price: 92, shades: silk, palette: silkColors },
  blouse: { label: 'Dot blouse', name: 'Dot Blouse', price: 86, shades: dots, palette: dotColors },
  halter: {
    label: 'Lace halter',
    name: 'Lace Halter',
    price: 86,
    shades: lace,
    palette: colors.slice(0, 4),
  },
  tailored: {
    label: 'Button set',
    name: 'Button Top + Bag',
    price: 118,
    shades: darks,
    palette: ['#1c2c49', ...darkColors.slice(1)],
  },
  organza: {
    label: 'Sheer puff',
    name: 'Organza Puff',
    price: 94,
    shades: darks,
    palette: ['#17193b', ...darkColors.slice(1)],
  },
  sash: {
    label: 'Dot sash',
    name: 'Dot Sash',
    price: 88,
    shades: darks,
    palette: ['#191933', ...darkColors.slice(1)],
  },
  ruche: {
    label: 'Ruched',
    name: 'Ruched Blouse',
    price: 88,
    shades: ['Chalk White', 'Rose Mist', 'Pistachio', 'Lilac'],
    palette: ['#fffef5', '#edc3cb', '#c7d7b4', '#c5b7e4'],
  },
}
export const bottoms = {
  shorts: { label: 'Shorts', name: 'Denim Shorts', price: 62, shades: denim, palette: colors.slice(4) },
  skirt: {
    label: 'Pleated skirt',
    name: 'Pleated Skirt',
    price: 72,
    shades: pleats,
    palette: skirtColors,
  },
  mini: {
    label: 'Denim mini',
    name: 'Denim Mini',
    price: 68,
    shades: ['Stonewash', 'Indigo', 'Charcoal'],
    palette: ['#96a6b2', '#486685', '#44424b'],
  },
}
export type Cut = keyof typeof tops
export type Bottom = keyof typeof bottoms
export const looks = [
  ['Nocturne', 0, 0, 'camisole', 'shorts'],
  ['Rive Gauche', 0, 0, 'tailored', 'skirt'],
  ['Minuit', 0, 0, 'organza', 'mini'],
  ['Étoile', 0, 0, 'sash', 'mini'],
  ['Lumière', 0, 0, 'ruche', 'shorts'],
  ['Belle Époque', 0, 0, 'blouse', 'shorts'],
  ['Sea Whisper', 0, 0, 'halter', 'shorts'],
  ['Rosewater', 1, 1, 'halter', 'shorts'],
  ['Café Crème', 3, 2, 'blouse', 'skirt'],
  ['Vanilla Sky', 2, 0, 'halter', 'shorts'],
  ['After Hours', 3, 2, 'halter', 'shorts'],
] as const satisfies ReadonlyArray<readonly [string, number, number, Cut, Bottom]>
type State = {
  mode: Mode
  night: boolean
  sun: number
  blinds: number
  tilt: number
  audio: boolean
  cut: Cut
  bottom: Bottom
  top: number
  shorts: number
  look: number
  panel: string
  bag: Item[]
  message: string
  ready: boolean
  detail: Detail | null
  view: StudioView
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
  bottom: 'shorts',
  top: 0,
  shorts: 0,
  look: 0,
  panel: '',
  bag: readBag(),
  message: '',
  ready: false,
  detail: null,
  view: 'Studio angle',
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
export function items(): Item[] {
  const { cut, bottom, top, shorts } = get()
  const product = (
    { name, price, shades }: (typeof tops)[Cut] | (typeof bottoms)[Bottom],
    i: number,
  ) => ({ name, price, shade: shades[i] })
  return [product(tops[cut], top), product(bottoms[bottom], shorts)]
}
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
  const [, top, shorts, cut, bottom] = looks[look]
  set({ look, top, shorts, cut, bottom })
}
export function matchesLook(
  look: number,
  { top, shorts, cut, bottom }: Pick<State, 'top' | 'shorts' | 'cut' | 'bottom'>,
) {
  const [, t, b, d, p] = looks[look]
  return top === t && shorts === b && cut === d && bottom === p
}
function style(changes: Partial<Pick<State, 'top' | 'shorts' | 'cut' | 'bottom'>>) {
  const outfit = { ...get(), ...changes }
  const match = looks.findIndex((_, i) => matchesLook(i, outfit))
  set({ ...changes, look: match < 0 ? get().look : match })
}
export function selectTop(cut: Cut) {
  if (get().cut !== cut) style({ cut, top: 0 })
}
export function selectBottom(bottom: Bottom) {
  if (get().bottom !== bottom) style({ bottom, shorts: 0 })
}
export function selectFabric(part: 'top' | 'shorts', index: number) {
  style({ [part]: index })
}
export function selectView(view: StudioView) {
  set({ view, reset: get().reset + 1, panel: '', detail: null })
}
export function resetView() {
  const s = get()
  set({ view: 'Studio angle', reset: s.reset + 1, detail: null, panel: '', height: 0 })
}
export function mode(m: Mode) {
  const s = get(),
    fromWalk = s.mode === 'Walk' || s.inspectWalk
  set({
    mode: m,
    view: m === 'Studio' ? 'Studio angle' : s.view,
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
