import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronUp,
  Eye,
  EyeOff,
  Gift,
  Info,
  Maximize,
  Menu,
  Minimize,
  Moon,
  Plus,
  RotateCcw,
  ShoppingBag,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { ReactNode, useEffect, useState } from 'react'
import { nameOf } from '../controls/InteractionRig'
import { hotspots } from '../scene/model'
import {
  add,
  chime,
  clasp,
  colors,
  denim,
  get,
  items,
  lace,
  looks,
  mode,
  say,
  set,
  tag,
  useShop,
  zip,
} from '../store'
import './style.css'
function Bow() {
  return (
    <svg
      viewBox="0 0 58 51"
      width="48"
      height="44"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {[1, -1].map((s) => (
        <g key={s} transform={'translate(29 0) scale(' + s + ' 1)'}>
          <path d="M2 19C12 11 20 3 23 7C26 11 25 18 24 21C23 25 16 26 2 21M3 20C9 18 17 14 22 18C24 20 24 23 21 23M2 21C10 26 4 37 20 45L13 43L11 47C3 38 8 30 0 23" />
        </g>
      ))}
      <rect x="26.4" y="17.3" width="5.2" height="6.5" rx="2.2" fill="#f9efe5" />
    </svg>
  )
}
function Icon({
  label,
  onClick,
  children,
  active = false,
}: {
  label: string
  onClick: () => void
  children: ReactNode
  active?: boolean
}) {
  return (
    <button
      className={'icon grid place-items-center ' + (active ? 'picked' : '')}
      onClick={onClick}
      aria-label={label}
      title={label}
    >
      {children}
    </button>
  )
}
function Swatches({ bottom = false }: { bottom?: boolean }) {
  const choice = useShop((s) => (bottom ? s.shorts : s.top)),
    list = bottom ? denim : lace,
    item = items()[+bottom]
  return (
    <section className="choice">
      <div className="flex justify-between items-center">
        <b>{item.name}</b>
        <span>${item.price}</span>
      </div>
      <div className="flex items-center gap-3 mt-3">
        {list.map((name, i) => (
          <button
            title={name}
            aria-label={name}
            aria-pressed={i === choice}
            key={name}
            className={'swatch ' + (bottom ? 'twill ' : '') + (choice === i ? 'chosen' : '')}
            style={{ backgroundColor: colors[bottom ? i + 4 : i] }}
            onClick={() => {
              set(bottom ? { shorts: i } : { top: i })
              chime(562)
            }}
          />
        ))}
        <small className="ml-auto">{item.shade}</small>
      </div>
    </section>
  )
}
function Styling() {
  const { look, top, shorts } = useShop()
  function change(d: number) {
    const i = (look + d + looks.length) % looks.length
    set({ look: i, top: looks[i][1], shorts: looks[i][2] })
    chime(581)
  }
  return (
    <footer>
      <div className="caption">
        <div className="edition">
          <span>Look 0{look + 1}</span>
          <i />
          04
        </div>
        <h1 key={look}>{looks[look][0]}</h1>
      </div>
      <div className="paging">
        <Icon label="Previous look" onClick={() => change(-1)}>
          <ArrowLeft />
        </Icon>
        <Icon label="Next look" onClick={() => change(1)}>
          <ArrowRight />
        </Icon>
      </div>
      <button className="styleButton" onClick={() => set({ panel: 'style' })}>
        <span className="chips" aria-hidden>
          <i style={{ backgroundColor: colors[top] }} />
          <i style={{ backgroundColor: colors[4 + shorts] }} />
        </span>
        Style look <ChevronUp size={16} />
      </button>
    </footer>
  )
}
function Bag() {
  const { bag } = useShop()
  const [wrapping, wrap] = useState(0)
  const total = bag.reduce((s, i) => s + i.price, 0)
  useEffect(() => {
    if (wrapping === 1) {
      const id = setTimeout(() => {
        wrap(2)
        set({ bag: [] })
        chime(630)
      }, 1900)
      return () => clearTimeout(id)
    }
  }, [wrapping])
  if (wrapping)
    return (
      <div className="text-center py-10">
        <Gift size={65} className={'mx-auto mb-6 ' + (wrapping === 1 ? 'gift' : '')} />
        <h2>{wrapping === 1 ? 'Wrapping your pieces…' : 'All wrapped'}</h2>
        <p>
          {wrapping === 1
            ? 'Folding tissue and tying the ribbon'
            : 'Your virtual bag is ready for pickup.'}
        </p>
      </div>
    )
  if (!bag.length)
    return (
      <>
        <p>Your bag is empty. Choose a look or select a piece in the boutique.</p>
        <button className="cta w-full" onClick={() => mode('Studio')}>
          Browse looks
        </button>
      </>
    )
  return (
    <>
      {bag.map((item, i) => (
        <section key={i} className="bagRow">
          <div className="flex justify-between items-center">
            <b>{item.name}</b>
            <span>${item.price}</span>
          </div>
          <div className="muted">{item.shade}</div>
          <div className="flex gap-1 items-center mt-3">
            {item.size === 'One size' ? (
              <small>One size</small>
            ) : (
              ['XS', 'S', 'M'].map((size) => (
                <button
                  key={size}
                  className={'size ' + (size === item.size ? 'picked' : '')}
                  onClick={() => set({ bag: bag.map((j, k) => (i === k ? { ...j, size } : j)) })}
                >
                  {size}
                </button>
              ))
            )}
            <button className="link ml-auto" onClick={() => set({ bag: bag.filter((_, k) => k !== i) })}>
              Remove
            </button>
          </div>
        </section>
      ))}
      <div className="flex justify-between my-5">
        <b>Subtotal</b>
        <b>${total}</b>
      </div>
      <button className="cta w-full" onClick={() => wrap(1)}>
        <Gift size={19} />
        Wrap at checkout
      </button>
    </>
  )
}
function LightMenu() {
  const { night, sun, blinds, tilt } = useShop()
  return (
    <>
      <div className="flex gap-2 my-5">
        {['Morning', 'Night'].map((l, i) => (
          <button
            className={'option grow ' + (+night === i ? 'picked' : '')}
            key={l}
            onClick={() => set({ night: !!i })}
          >
            {i ? <Moon /> : <Sun />}
            {l}
          </button>
        ))}
      </div>
      {(
        [
          ['Sun angle', 'sun', sun, 85],
          ['Blind tilt', 'tilt', tilt, 90],
          ['Raise blinds', 'blinds', blinds, 100],
        ] as const
      ).map(([name, key, v, max]) => (
        <label className="block my-4" key={key}>
          <div className="flex justify-between">
            {name}
            <span>
              {v}
              {key === 'blinds' ? '%' : '°'}
            </span>
          </div>
          <input
            className="w-full"
            type="range"
            min="0"
            max={max}
            value={v}
            onChange={(e) => set({ [key]: +e.target.value })}
          />
        </label>
      ))}
    </>
  )
}
const titles: Record<string, string> = {
  bag: 'Your bag',
  style: 'Style look',
  light: 'Lighting',
  care: 'Garment care',
  help: 'Boutique guide',
  stylist: 'Atelier stylist',
  product: 'Piece details',
}
function Panel() {
  const { panel, product } = useShop()
  if (!panel) return null
  return (
    <div
      className={'scrim ' + (panel === 'light' || panel === 'style' ? 'clear' : '')}
      onClick={() => set({ panel: '' })}
    >
      <aside
        className="drawer glass"
        role="dialog"
        aria-label={titles[panel]}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-4">
          <h2>{titles[panel]}</h2>
          <Icon label="Close" onClick={() => set({ panel: '' })}>
            <X />
          </Icon>
        </div>
        {panel === 'style' && (
          <>
            <Swatches />
            <Swatches bottom />
            <button className="cta w-full" onClick={() => add(...items())}>
              <ShoppingBag size={17} />
              Add look to bag <span className="divide" />
              $148
            </button>
          </>
        )}
        {panel === 'bag' && <Bag />}
        {panel === 'light' && <LightMenu />}
        {panel === 'product' && product && (
          <>
            <section className="priceTag">
              <Bow />
              <h3>{product.name}</h3>
              <p>
                {product.shade} · {product.size || 'S'}
              </p>
              <b>${product.price}</b>
            </section>
            <button className="cta w-full" onClick={() => add(product)}>
              <Plus size={18} />
              Add to bag
            </button>
          </>
        )}
        {panel === 'care' && (
          <>
            <div className="priceTag">
              <Bow />
              <h3>Denim Shorts</h3>
              <p>99% cotton · 1% elastane</p>
              <p>Wash cold inside out with similar colors. Hang dry. Keep the raw edges loose.</p>
            </div>
            <button className="link" onClick={() => set({ panel: '', tag: false })}>
              Tuck label away
            </button>
          </>
        )}
        {panel === 'stylist' && (
          <>
            <p>
              Pair the blush lace halter with vintage indigo and a pearl choker for a softer evening
              look.
            </p>
            <button
              className="cta w-full"
              onClick={() => {
                mode('Studio')
                set({ top: 1, shorts: 1, look: 1 })
              }}
            >
              Try the pairing
            </button>
          </>
        )}
        {panel === 'help' && (
          <>
            <b>Studio</b>
            <p>
              Drag the room to orbit. Scroll to zoom and Shift-drag to pan. Click a white point to use a
              detail. Brush the lace or drag a strand of pearls.
            </p>
            <b>Walk</b>
            <p>
              Move with WASD or the arrows on screen. Drag to look around. Hold Alt while dragging to
              look past an object. Slide hangers, pull curtains and lift jewelry domes. Select a tag to
              shop.
            </p>
            <b>Inspect · M</b>
            <p>
              Select fabric or hardware to focus the loupe. Drag to orbit, scroll to magnify, and press
              Esc to step back. R resets the view.
            </p>
            <div className="grid grid-cols-2 gap-2">
              {[
                ['Clasp', clasp],
                ['Zipper', zip],
                ['Care tag', tag],
                [
                  'Button',
                  () => {
                    set({ button: !get().button })
                    say(get().button ? 'Button fastened' : 'Button undone')
                  },
                ],
              ].map(([text, f]) => (
                <button
                  key={text as string}
                  className="option"
                  onClick={() => {
                    set({ panel: '' })
                    ;(f as () => void)()
                  }}
                >
                  {text as string}
                </button>
              ))}
            </div>
          </>
        )}
      </aside>
    </div>
  )
}
function WalkPad() {
  function key(k: string, down: boolean) {
    window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { key: k }))
  }
  return (
    <div className="pad">
      {[ArrowUp, ArrowLeft, ArrowDown, ArrowRight].map((Icon, i) => (
        <button
          key={i}
          className="glass icon"
          aria-label={['Forward', 'Left', 'Back', 'Right'][i]}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            key('wasd'[i], true)
          }}
          onLostPointerCapture={() => key('wasd'[i], false)}
        >
          <Icon />
        </button>
      ))}
    </div>
  )
}
export function BoutiqueHUD() {
  const s = useShop(),
    { ready, mode: current, panel, bag, detail } = s
  const [full, fullscreen] = useState(false)
  useEffect(() => {
    const fn = () => fullscreen(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', fn)
    return () => document.removeEventListener('fullscreenchange', fn)
  }, [])
  return (
    <div className={s.night || detail ? 'hud dim' : 'hud'}>
      <div id="tip" />
      {ready &&
        hotspots.map(({ a }, i) => (
          <button
            hidden
            id={'pin' + i}
            key={i}
            title={nameOf(a)}
            aria-label={nameOf(a)}
            className="pin"
            onClick={() => {
              a.click?.()
              chime()
              window.dispatchEvent(new Event('atelier-motion'))
            }}
          />
        ))}
      {detail && (
        <div className="lens">
          <div>+</div>
          <span id="scale" />
        </div>
      )}
      <header className="flex items-center justify-between">
        <button className="brand" onClick={() => mode('Studio')}>
          Atelier <em>Rosée</em>
        </button>
        <nav aria-label="View">
          {(['Studio', 'Walk', 'Inspect'] as const).map((name) => (
            <button key={name} aria-pressed={current === name} onClick={() => mode(name)}>
              {name}
            </button>
          ))}
        </nav>
        <div className="tools">
          <Icon label="Lighting" onClick={() => set({ panel: 'light' })}>
            {s.night ? <Moon /> : <Sun />}
          </Icon>
          <button
            className="icon bag"
            aria-label={'Bag (' + bag.length + ')'}
            onClick={() => set({ panel: 'bag' })}
          >
            <ShoppingBag />
            {bag.length > 0 && <span>{bag.length}</span>}
          </button>
          <Icon label="Menu" onClick={() => set({ panel: 'menu' })}>
            <Menu />
          </Icon>
        </div>
      </header>
      {panel === 'menu' && (
        <div className="scrim" onClick={() => set({ panel: '' })}>
          <aside
            className="drawer glass secondary"
            role="dialog"
            aria-label="Menu"
            onClick={(e) => e.stopPropagation()}
          >
            <button onClick={() => mode(current)}>
              <RotateCcw /> Reset view
            </button>
            <button onClick={() => set({ hotspots: !s.hotspots, panel: '' })}>
              {s.hotspots ? <EyeOff /> : <Eye />}
              {s.hotspots ? 'Hide' : 'Show'} details
            </button>
            <button
              onClick={() => {
                set({ audio: !s.audio })
                chime()
              }}
            >
              {s.audio ? <Volume2 /> : <VolumeX />}Sound {s.audio ? 'on' : 'off'}
            </button>
            <button
              onClick={async () => {
                set({ panel: '' })
                try {
                  if (full) await document.exitFullscreen()
                  else await document.documentElement.requestFullscreen()
                } catch {
                  say('Fullscreen unavailable')
                }
              }}
            >
              {full ? <Minimize /> : <Maximize />}
              {full ? 'Exit fullscreen' : 'Fullscreen'}
            </button>
            <button onClick={() => set({ panel: 'help' })}>
              <Info /> Guide
            </button>
          </aside>
        </div>
      )}
      {current === 'Studio' && <Styling />}
      {current === 'Walk' && <WalkPad />}
      {detail && (
        <aside className="glass macro">
          <div className="eyebrow">{detail.fabric}</div>
          <h2>{detail.name}</h2>
          <p>{detail.info}</p>
          <label className="block my-4">
            <span className="flex justify-between">
              <span>Focus distance</span>
              <span>{(s.zoom * 100).toFixed(1)} cm</span>
            </span>
            <input
              className="w-full"
              type="range"
              aria-label="Focus distance"
              min="10"
              max="290"
              value={Math.round(s.zoom * 1000)}
              onChange={(e) => set({ zoom: +e.target.value / 1000 })}
            />
          </label>
          <div className="flex gap-2">
            {detail.item && (
              <button className="cta grow" onClick={() => add(detail.item!)}>
                Add to bag · ${detail.item.price}
              </button>
            )}
            <button className="option" onClick={() => mode('Inspect')}>
              Back
            </button>
          </div>
        </aside>
      )}
      {current === 'Inspect' && !detail && <div className="hint glass">Select a detail</div>}
      {current === 'Walk' && <div className="hint glass">WASD · Drag to look</div>}
      {s.message && (
        <div role="status" className="toast">
          {s.message}
        </div>
      )}
      {panel !== 'menu' && <Panel />}
      {!ready && (
        <div className="load" role="status" aria-label="Loading 3D boutique">
          <div className="progress" />
        </div>
      )}
    </div>
  )
}
