import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronUp,
  Eye,
  EyeOff,
  Gift,
  Leaf,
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
import { ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { testing } from '../controls/frameTest'
import { nameOf } from '../controls/InteractionRig'
import { hotspots } from '../scene/model'
import {
  add,
  chime,
  clasp,
  tops,
  bottoms,
  type Cut as TopCut,
  type Bottom,
  selectLook,
  matchesLook,
  selectTop,
  selectBottom,
  get,
  items,
  looks,
  mode,
  say,
  resetView,
  selectFabric,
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
function Cut({ name }: { name: string }) {
  return (
    <svg
      viewBox="0 0 36 34"
      width="32"
      height="30"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {name === 'Lace cami' ? (
        <>
          <path
            d="M7 3L10 11 18 16 26 11 29 3 M10 11L6 14 10 21 7 30Q18 33 29 30L26 21 30 14 26 11"
            fill="#352b2d"
          />
          <path d="M6 14L18 19 30 14M10 11L18 18 26 11M16 19L15 30M20 19L21 30" stroke="#efe6dc" />
          <path d="M10 11L7 3M26 11L29 3" />
        </>
      ) : name === 'Dot blouse' ? (
        <>
          <path
            d="M8 4 Q18 12 28 4 Q35 4 34 12 L29 13 L26 18 L31 29 Q18 33 5 29 L10 18 L7 13 L2 12 Q1 4 8 4Z"
            fill="#fffcf5"
          />
          <path d="M10 17 H26 V19 H10Z M18 18 Q9 20 13 23 L18 19 Q26 26 23 20 Z" fill="currentColor" />
          <path
            d="M8 8h.2 M14 11h.2 M19 12h.2 M25 9h.2 M10 13h.2 M23 14h.2 M27 24h.2 M11 26h.2 M20 28h.2 M29 8h.2"
            strokeWidth="2"
          />
        </>
      ) : name === 'Lace halter' ? (
        <>
          <path d="M11 8 Q12 1 18 1 Q24 1 25 8 M11 8 L18 16 L25 8 Q31 12 28 17 L31 27 L22 32 L18 17 L14 32 L5 27 L8 17 Q5 12 11 8Z" />
          <path d="M8 17 Q12 19 18 16 Q24 19 28 17 M12 18L9 27 M24 18L27 27" />
        </>
      ) : name === 'Button set' || name === 'Ruched' ? (
        <>
          <path
            d="M9 3Q15 13 18 14Q25 8 27 3Q34 4 34 12L28 15L26 14Q24 22 29 30Q18 33 7 30Q11 22 10 14L8 15L2 12Q2 5 9 3Z"
            fill={name === 'Ruched' ? '#fffdf7' : '#22324a'}
          />
          <path
            d="M18 14V31 M14 9L18 15L22 9 M6 6L4 11M30 6L32 11"
            stroke={name === 'Ruched' ? '#877871' : '#dcd9cd'}
          />
          {[16, 20, 24, 28].map((y) => (
            <circle key={y} cx="18" cy={y} r=".75" fill="#fff" strokeWidth=".6" />
          ))}
          {name === 'Button set' && (
            <path d="M8 3L5 19L1 19L1 29L8 30L8 19L5 19" fill="#171719" stroke="#171719" />
          )}
        </>
      ) : name === 'Sheer puff' || name === 'Dot sash' ? (
        <>
          <path d="M10 4Q18 16 26 4L28 13L25 17L32 29Q18 33 4 29L11 17L8 13Z" fill="#1d213e" />
          <path
            d="M10 4Q0 1 2 12L9 16ZM26 4Q36 1 34 12L27 16Z"
            fill="#22294b"
            fillOpacity={name === 'Sheer puff' ? 0.48 : 1}
          />
          <path
            d="M11 17H25M18 17Q8 12 14 20L18 17Q28 12 22 20ZM18 17L16 26M18 17L20 27"
            stroke="#c1b6b6"
            strokeWidth=".9"
          />
          {name === 'Dot sash' && (
            <path
              d="M12 10h.1M24 10h.1M15 13h.1M21 13h.1M10 23h.1M24 22h.1M13 26h.1M26 26h.1M22 28h.1M9 28h.1"
              stroke="#fff"
            />
          )}
        </>
      ) : name === 'Denim mini' ? (
        <path
          d="M6 6 Q18 8 30 6L33 28Q18 31 3 28Z M5 10Q18 12 31 10 M18 11V29 M5 15L14 16Q14 24 4 21 M31 15L22 16Q22 24 32 21 M4 26Q18 29 32 26"
          fill="#bbc7d0"
        />
      ) : name === 'Shorts' ? (
        <>
          <path d="M6 6 Q18 9 30 6 L33 27 L20 29 L18 22 L16 29 L3 27Z M6 10 Q18 13 30 10 M18 11V20 M5 17 Q12 16 12 11 M31 17 Q24 16 24 11 M4 25L16 27 M20 27L32 25" />
        </>
      ) : (
        <path d="M8 5 Q18 7 28 5 L34 28 Q18 32 2 28 Z M7 10 Q18 12 29 10 M12 11L9 29 M16 11L15 30 M20 11L21 30 M24 11L27 29" />
      )}
    </svg>
  )
}
function Swatches({ bottom = false }: { bottom?: boolean }) {
  const { cut, bottom: lower, shorts, top } = useShop()
  const blouse = cut === 'blouse' || cut === 'sash'
  const choice = bottom ? shorts : top
  const { shades: list, palette } = bottom ? bottoms[lower] : tops[cut]
  const cuts = bottom ? (Object.keys(bottoms) as Bottom[]) : (Object.keys(tops) as TopCut[])
  const options = { ...tops, ...bottoms }
  const item = items()[+bottom]
  return (
    <section className="choice">
      <div className="cuts" role="group" aria-label={bottom ? 'Bottom' : 'Top'}>
        {cuts.map((key) => (
          <button
            key={key}
            aria-pressed={key === (bottom ? lower : cut)}
            onClick={() => {
              if (key in bottoms) selectBottom(key as Bottom)
              else selectTop(key as TopCut)
              chime(581)
            }}
          >
            <Cut name={options[key].label} />
            {options[key].label}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-3 mt-3">
        {list.map((name, i) => (
          <button
            title={name}
            aria-label={name}
            aria-pressed={i === choice}
            key={name}
            className={
              'swatch ' +
              (bottom ? 'twill ' : cut === 'sash' ? 'polka reverse ' : blouse ? 'polka ' : '') +
              (choice === i ? 'chosen' : '')
            }
            style={{ backgroundColor: palette[i] }}
            onClick={() => {
              selectFabric(bottom ? 'shorts' : 'top', i)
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
  const state = useShop(),
    { look, top, shorts, cut, bottom } = state
  const blouse = cut === 'blouse'
  const custom = !matchesLook(look, state)
  function change(d: number) {
    const i = (look + d + looks.length) % looks.length
    selectLook(i)
    chime(581)
  }
  return (
    <footer>
      <div className="caption" aria-live="polite" aria-atomic="true">
        <div className="edition">
          {custom ? (
            <span>Custom</span>
          ) : (
            <>
              <span>Look {String(look + 1).padStart(2, '0')}</span>
              <i />
              {String(looks.length).padStart(2, '0')}
            </>
          )}
        </div>
        <h1 key={custom ? 'custom' : look}>{custom ? 'Your look' : looks[look][0]}</h1>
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
          <i
            className={cut === 'sash' ? 'polka reverse' : blouse ? 'polka' : ''}
            style={{
              backgroundColor: tops[cut].palette[top],
            }}
          />
          <i style={{ backgroundColor: bottoms[bottom].palette[shorts] }} />
        </span>
        Change outfit <ChevronUp size={16} />
      </button>
    </footer>
  )
}
function Bag() {
  const bag = useShop((s) => s.bag)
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
      <div role="status" className="text-center py-10">
        <Gift size={65} className={'mx-auto mb-6 ' + (wrapping === 1 ? 'gift' : '')} />
        <h2>{wrapping === 1 ? 'Wrapping your pieces…' : 'All wrapped'}</h2>
        <p>
          {wrapping === 1
            ? 'Folding tissue and tying the ribbon'
            : 'Your virtual gift is ready. No order was placed.'}
        </p>
        {wrapping === 2 && (
          <button className="cta w-full" onClick={() => mode('Studio')}>
            Continue exploring
          </button>
        )}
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
        <section key={i} className="bagRow" aria-label={item.name}>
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
                  aria-pressed={size === item.size}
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
      <div className="summary">
        <div aria-live="polite" className="flex justify-between my-4">
          <b>Subtotal</b>
          <b>${total}</b>
        </div>
        <button className="cta w-full" onClick={() => wrap(1)}>
          <Gift size={19} />
          Wrap at checkout
        </button>
      </div>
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
            aria-pressed={+night === i}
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
              {Math.round(v)}
              {key === 'blinds' ? '%' : '°'}
            </span>
          </div>
          <input
            className="w-full"
            type="range"
            min="0"
            aria-label={name}
            aria-valuetext={Math.round(v) + (key === 'blinds' ? '%' : '°')}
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
  style: 'Change outfit',
  light: 'Lighting',
  care: 'Garment care',
  help: 'Boutique guide',
  stylist: 'Atelier stylist',
  product: 'Piece details',
}
function closePanel() {
  set({ panel: '', tag: false })
}

// Keep keyboard focus inside the active sheet and return it to its opener
// even when a product sheet leads directly to the bag.
function useDialogFocus(panel: string) {
  const opener = useRef<HTMLElement | null>(null)
  useLayoutEffect(() => {
    if (!panel) {
      opener.current?.focus({ preventScroll: true })
      opener.current = null
      return
    }
    const dialog = document.querySelector<HTMLElement>('[role="dialog"]')
    if (!dialog) return
    if (!opener.current && document.activeElement instanceof HTMLElement)
      opener.current = document.activeElement
    dialog.scrollTop = 0
    const controls = () =>
      Array.from(dialog.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled])'))
    controls()[0]?.focus({ preventScroll: true })
    function handle(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault()
        closePanel()
      } else if (e.key === 'Tab') {
        const list = controls()
        if (!list.length) return
        const index = list.indexOf(document.activeElement as HTMLElement)
        if (index === -1 || (e.shiftKey ? index === 0 : index === list.length - 1)) {
          e.preventDefault()
          list[e.shiftKey ? list.length - 1 : 0].focus()
        }
      }
    }
    window.addEventListener('keydown', handle, true)
    return () => window.removeEventListener('keydown', handle, true)
  }, [panel])
}
function Panel() {
  const { panel, product } = useShop()
  if (!panel) return null
  return (
    <div
      className={'scrim ' + (panel === 'light' || panel === 'style' ? 'clear' : '')}
      onClick={closePanel}
    >
      <aside
        className="drawer glass"
        role="dialog"
        aria-modal="true"
        aria-label={titles[panel]}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sheetTitle flex justify-between items-center mb-4">
          <h2>{titles[panel]}</h2>
          <Icon label="Close" onClick={closePanel}>
            <X />
          </Icon>
        </div>
        {panel === 'style' && (
          <>
            <Swatches />
            <Swatches bottom />
            <div className="pieces">
              {items().map((item) => (
                <button key={item.name} className="option" onClick={() => add(item)}>
                  <Plus size={15} />
                  {item.name} · ${item.price}
                </button>
              ))}
            </div>
            <button className="cta w-full" onClick={() => add(...items())}>
              <ShoppingBag size={17} />
              Add look to bag <span className="divide" />$
              {items().reduce((total, item) => total + item.price, 0)}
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
                selectLook(looks.findIndex(([title]) => title === 'Rosewater'))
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
              Choose Change outfit to swap tops, bottoms and colors. Drag the room to orbit. Scroll to
              zoom and Shift-drag to pan. Click a white point to use a detail. Brush the lace or drag a
              strand of pearls. Battery saver lowers 3D resolution and lighting detail.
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
                ...(get().cut === 'halter' ? [['Clasp', clasp]] : []),
                ...(get().bottom === 'shorts'
                  ? [
                      ['Zipper', zip],
                      ['Care tag', tag],
                      [
                        'Button',
                        () => {
                          set({ button: !get().button })
                          say(get().button ? 'Button fastened' : 'Button undone')
                        },
                      ],
                    ]
                  : []),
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
          onPointerUp={() => key('wasd'[i], false)}
          onPointerCancel={() => key('wasd'[i], false)}
          onLostPointerCapture={() => key('wasd'[i], false)}
          onKeyDown={(e) => {
            if (e.key === ' ' || e.key === 'Enter') {
              e.preventDefault()
              if (!e.repeat) key('wasd'[i], true)
            }
          }}
          onKeyUp={(e) => {
            if (e.key === ' ' || e.key === 'Enter') key('wasd'[i], false)
          }}
          onBlur={() => key('wasd'[i], false)}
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
  useDialogFocus(panel)
  useEffect(() => {
    if (!s.fallback) return
    const poster = document.querySelector<HTMLImageElement>('#opening')
    if (!poster) return
    const key = s.cut + s.bottom[0].toUpperCase() + s.bottom.slice(1)
    const image = poster.dataset[key]
    if (image) poster.src = image
    poster.alt = items()
      .map((i) => i.name)
      .join(' with ')
  }, [s.fallback, s.cut, s.bottom])
  useEffect(() => {
    const fn = () => fullscreen(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', fn)
    return () => document.removeEventListener('fullscreenchange', fn)
  }, [])
  return (
    <div className={s.night || detail ? 'hud dim' : 'hud'}>
      <div id="tip" />
      {testing && ready && !s.fallback && (
        <output id="frame-test" className="glass">
          Warming up Studio…
        </output>
      )}
      {ready &&
        !s.fallback &&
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
        {!s.fallback && (
          <nav aria-label="View">
            {(['Studio', 'Walk', 'Inspect'] as const).map((name) => (
              <button key={name} aria-pressed={current === name} onClick={() => mode(name)}>
                {name}
              </button>
            ))}
          </nav>
        )}
        <div className="tools">
          {!s.fallback && (
            <Icon label="Lighting" onClick={() => set({ panel: 'light' })}>
              {s.night ? <Moon /> : <Sun />}
            </Icon>
          )}
          <button
            className="icon bag"
            aria-label={'Bag (' + bag.length + ')'}
            onClick={() => set({ panel: 'bag' })}
          >
            <ShoppingBag />
            {bag.length > 0 && <span>{bag.length}</span>}
          </button>
          {!s.fallback && (
            <Icon label="Menu" onClick={() => set({ panel: 'menu' })}>
              <Menu />
            </Icon>
          )}
        </div>
      </header>
      {panel === 'menu' && (
        <div className="scrim" onClick={closePanel}>
          <aside
            className="drawer glass secondary"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            onClick={(e) => e.stopPropagation()}
          >
            <button onClick={resetView}>
              <RotateCcw /> Reset view
            </button>
            <button
              onClick={() => {
                if (current !== 'Studio') mode('Studio')
                set({ hotspots: current !== 'Studio' || !s.hotspots, panel: '' })
              }}
            >
              {s.hotspots && current === 'Studio' ? <EyeOff /> : <Eye />}
              {s.hotspots && current === 'Studio' ? 'Hide' : 'Show'} details
            </button>
            <button
              onClick={() => {
                set({ audio: !s.audio })
                chime()
              }}
            >
              {s.audio ? <Volume2 /> : <VolumeX />}Sound {s.audio ? 'on' : 'off'}
            </button>
            <button aria-pressed={s.saver} onClick={() => set({ saver: !s.saver })}>
              <Leaf />
              Battery saver {s.saver ? 'on' : 'off'}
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
      {s.fallback && (
        <div role="status" className="catalogNotice glass">
          Still preview · Default colors{' '}
          <button className="link" onClick={() => location.reload()}>
            Retry
          </button>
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
      {current === 'Walk' && (
        <div className="hint glass">
          <span className="keys">WASD</span>
          <span className="touchKeys">Hold arrows</span> · Drag to look
        </div>
      )}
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
