// The kit in ./kit is Stageshow (MIT, its LICENSE beside it), copied as it was, less its brand marks.
// The Figma mark in ./marks is from svgl (its license beside it).
import { ArrowsDownUp, ArrowsLeftRight, ChatCircle, Check, CursorClick, DotsThree, FrameCorners, Hash, PenNib, Square, TextT } from '@phosphor-icons/react'
import { Fragment, useEffect, useState, type ReactNode } from 'react'
import { Stage } from './kit/stage'
import { Window, Bar, Text } from './kit/window'
import { Roll } from './kit/motion/Roll'
import { Swap } from './kit/motion/Swap'
import { Popover } from './kit/motion/Popover'
import { Menu } from './kit/parts/Menu'
import type { Act } from './kit/act'
import type { Theme } from './kit/looks'
import './hero.css'
import figmaMark from './marks/figma.svg'

// The home page's scene: both directions of one change, as the tool makes them.
// A designer picks another variable for the Badge's padding in Figma, and sync
// writes it into the contract and the stylesheet; an engineer puts it back in
// code, and sync writes the contract and redraws the set. Nothing rewinds: the
// second run is the first one's reverse, and the loop ends on the screen it
// opened on.

/** The fixture's space tokens (fixtures/ui/src/tokens.css) and their pixels, as Figma lists its variables */
const SPACE = [
  ['1', 4],
  ['2', 8],
  ['3', 12],
] as const

/** The token the padding stands at: space-3 at rest, space-2 after the designer's pick */
type Token = '3' | '2'
const PX = { '3': 12, '2': 8 } as const

const COMMAND = 'npx dsc sync --apply'

// What `dsc sync --apply` prints on the fixture, letter for letter. Whole lines are left out
// (the first, which names the Figma file; the one for the last agreed copy; the facts under
// them). None is reworded.
const REPORTS = {
  // After the pick in Figma: the contract and the stylesheet are written
  picked: [
    'Written',
    '  Badge',
    '    wrote contracts/badge.contract.json',
    '    src/Badge/Badge.module.css: now uses --space-2 in place of --space-3 (line 29)',
    '1 component: all in agreement',
  ],
  // After the change in code: the contract is written and the set is redrawn
  back: [
    'Written',
    '  Badge',
    '    wrote contracts/badge.contract.json',
    '    Figma: draw or change the look of 5 variants',
    '1 component: all in agreement',
  ],
} as const

/** Lines 28 to 32 of the fixture's src/Badge/Badge.module.css. Line 29 names the token. */
const SHEET: [number, string][] = [
  [28, '.md {'],
  [29, '  padding: var(--space-1) var(--space-3);'],
  [30, '  font-size: var(--font-size-sm);'],
  [31, '  line-height: var(--line-height-normal);'],
  [32, '}'],
]

/**
 * Lines 39 to 43 of contracts/badge.contract.json, the contract the tool keeps for the fixture's
 * Badge. Lines 41 and 43 name the token.
 */
const CONTRACT: [number, string][] = [
  [39, '        "gap": "{space-1}",'],
  [40, '        "padding-top": "{space-1}",'],
  [41, '        "padding-right": "{space-3}",'],
  [42, '        "padding-bottom": "{space-1}",'],
  [43, '        "padding-left": "{space-3}",'],
]

/**
 * The status line's titles, in the playground's words. The count is the tool's own: `dsc status`
 * says "Badge: 10 differ" after the pick in Figma and after the change in code alike.
 */
const TITLES = {
  figma: 'Carried to the contract and Figma',
  code: 'Carried to the contract and code',
  syncing: 'Syncing',
  differsFigma: '10 values differ: changed in Figma',
  differsCode: '10 values differ: changed in code',
} as const

type S = {
  /** Figma: the variable on the md variants' horizontal padding */
  figma: Token
  /** The field's list of variables is open */
  list: boolean
  /** Figma shows the padding of the selected variants: while the list is open, and a second after */
  overlay: boolean
  /** The md variants change one after another, as a sync redraws them, not together as a pick does */
  wave: boolean
  /** The stylesheet: the token on line 29. Empty for the moment it is being retyped */
  css: Token | ''
  /** The caret stands in line 29 */
  caret: boolean
  /** Line 29's mark: sync wrote it, or a hand changed it and it is not carried yet */
  lit: 'sync' | 'hand' | null
  /** The dot on the stylesheet's tab: written by sync, or not saved yet */
  cssDot: 'sync' | 'unsaved' | null
  /** The contract: the token on lines 41 and 43 */
  contract: Token
  /** Sync wrote the contract and the sides still agree: lights its two lines, and its tab has a dot */
  written: boolean
  /** The tab in front */
  tab: 'css' | 'contract'
  /** The terminal: its caret, what is typed, which report shows and how many of its lines */
  prompt: boolean
  typed: string
  report: keyof typeof REPORTS | null
  lines: number
  /** The report is of an earlier state: the sides differ again */
  stale: boolean
  /** The status line: its title, and a letter each for code, the contract and Figma:
   * g for agrees, a for changed, a dot for neither */
  title: keyof typeof TITLES
  marks: string
}

const initial: S = {
  figma: '3',
  list: false,
  overlay: false,
  wave: false,
  css: '3',
  caret: false,
  lit: null,
  cssDot: null,
  contract: '3',
  written: true,
  tab: 'css',
  prompt: false,
  typed: COMMAND,
  report: 'back',
  lines: REPORTS.back.length,
  stale: false,
  title: 'figma',
  marks: 'ggg',
}

// The still: the first sync has landed, and the same word, space-2, is in Figma's field and on line 29
const POSTER: S = { ...initial, figma: '2', css: '2', lit: 'sync', cssDot: 'sync', contract: '2', report: 'picked', lines: REPORTS.picked.length, title: 'code' }

/** A free end of the prompt's row, past the command: where a click gives the terminal the keyboard */
const TERMINAL = { at: 'prompt', x: 0.93, y: 0.5 } as const

async function script(a: Act<S>) {
  const wide = a.layout === 'wide'

  // 0. The finished screen, as the last run left it
  await a.wait(400)

  // 1. In Figma, the designer picks another variable for the padding of the md badges
  a.mark('figma')
  // The press lands in the pill's lower right corner, clear of the name it is about to change
  await a.click({ at: 'pad-var', x: 0.93, y: 0.85 })
  await a.set({ list: true, overlay: true })
  await a.wait(440)
  // Between the variable's name and its pixels, so that both read whole as it is picked
  await a.move({ at: 'var-2', x: wide ? 0.6 : 0.72, y: 0.56 })
  await a.wait(120)
  await a.click()
  await a.set({ list: false, figma: '2', stale: true, written: false, title: 'differsFigma', marks: '..a' })
  // Figma's overlay stays on the narrower badges for a second, then goes
  await a.wait(850)
  await a.set({ overlay: false })
  await a.wait(60)

  // 2. Sync writes the contract and the stylesheet, each as its line prints
  a.mark('sync')
  await a.click(TERMINAL)
  await a.key('cmd+k')
  await a.set({ typed: '', report: null, lines: 0, stale: false, prompt: true })
  await a.wait(60)
  await a.type('typed', COMMAND, { interval: 21 })
  await a.wait(90)
  await a.key('enter')
  await a.set({ prompt: false, report: 'picked', title: 'syncing' })
  await a.wait(240)
  await a.set({ lines: 1 })
  await a.wait(130)
  await a.set({ lines: 2 })
  await a.wait(180)
  // "wrote contracts/badge.contract.json": the contract comes to the front for a good second
  await a.set({ lines: 3, tab: 'contract', marks: '.ga' })
  await a.wait(240)
  await a.set({ contract: '2', written: true })
  await a.wait(400)
  // The pointer goes where the next line will land: beside line 29's number, in the gutter
  await a.move({ at: 'gutter', x: wide ? -0.12 : -0.56, y: 0.5 }, { duration: 340 })
  await a.set({ lines: 4, tab: 'css', marks: 'gga' })
  await a.wait(180)
  await a.set({ css: '2', lit: 'sync', cssDot: 'sync' })
  await a.wait(400)
  await a.set({ lines: 5, title: 'code', marks: 'ggg' })

  // 3. The same word, space-2, in Figma's field and on line 29
  await a.wait(1700)

  // 4. An engineer puts it back in code: a click after the 2, Backspace, 3, save
  a.mark('code')
  await a.click('token-end')
  await a.set({ caret: true })
  // The pointer steps off the token before the keys, to the free end of the line below
  await a.move({ at: 'below', x: 0.93, y: 0.55 }, { duration: 260 })
  await a.wait(60)
  await a.key('backspace')
  await a.set({ css: '', lit: 'hand', cssDot: 'unsaved' })
  await a.wait(130)
  await a.set({ css: '3' })
  await a.wait(260)
  await a.key('cmd+s')
  await a.set({ cssDot: null, stale: true, written: false, title: 'differsCode', marks: 'a..' })
  await a.wait(340)

  // 5. Sync again: the command is recalled, not typed; the contract is written and the set redrawn
  a.mark('back')
  await a.click(TERMINAL)
  await a.set({ caret: false })
  await a.key('cmd+k')
  await a.set({ typed: '', report: null, lines: 0, stale: false, prompt: true })
  await a.wait(80)
  await a.key('up')
  await a.set({ typed: COMMAND })
  await a.wait(110)
  await a.key('enter')
  await a.set({ prompt: false, report: 'back', title: 'syncing' })
  await a.wait(240)
  await a.set({ lines: 1 })
  await a.wait(130)
  await a.set({ lines: 2 })
  await a.wait(180)
  await a.set({ lines: 3, tab: 'contract', marks: 'ag.' })
  await a.wait(240)
  await a.set({ contract: '3', written: true })
  await a.wait(380)
  // The pointer goes where the next line will land: the md column in Figma
  await a.move('rest', { duration: 480 })
  // "Figma: draw or change the look of 5 variants": the five widen one after another
  await a.set({ lines: 4, tab: 'css', figma: '3', wave: true, marks: 'agg' })
  await a.wait(760)
  await a.set({ lines: 5, wave: false, lit: null, title: 'figma', marks: 'ggg' })

  // 6. The screen it opened on
  await a.wait(1400)
}

/** The fixture's Badge, as Figma draws its variants */
export const TONES = ['neutral', 'info', 'success', 'warning', 'danger'] as const

export function Badge({ tone, size, pad }: { tone: (typeof TONES)[number]; size: 'sm' | 'md'; pad?: number }) {
  return (
    <span className={`hx-badge hx-${tone}`} data-size={size} style={pad === undefined ? undefined : { paddingInline: pad }}>
      {tone}
    </span>
  )
}

export function useTheme(): Theme {
  const read = (): Theme => {
    const set = document.documentElement.dataset.theme
    if (set === 'light' || set === 'dark') return set
    return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }
  const [theme, setTheme] = useState<Theme>(read)
  useEffect(() => {
    const update = () => setTheme(read())
    const seen = new MutationObserver(update)
    seen.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    const media = matchMedia('(prefers-color-scheme: dark)')
    media.addEventListener('change', update)
    return () => (seen.disconnect(), media.removeEventListener('change', update))
  }, [])
  return theme
}

export const ICON = { size: 15, weight: 'regular' as const, className: 'hx-icon' }

/** Where the pointer rests: beside the md variants, at a spot that stays put as they change */
const REST = { at: 'rest' } as const

/**
 * How many times fonts have finished loading. The kit's Roll measures its text once, as it mounts:
 * on a page whose fonts arrive after the scene, that is the width in a stand-in face, and it
 * would hold until the first roll (for good on the still). A Roll keyed on this count mounts
 * again and measures in the face the page ends up with. The scene keys each Roll on the layout
 * too: a stage mounts wide and then turns compact, where the same text is set smaller.
 */
function useFontsLoaded() {
  const [count, setCount] = useState(0)
  useEffect(() => {
    const fonts = document.fonts
    if (!fonts?.addEventListener) return
    const loaded = () => setCount((n) => n + 1)
    fonts.addEventListener('loadingdone', loaded)
    return () => fonts.removeEventListener('loadingdone', loaded)
  }, [])
  return count
}

/**
 * The scene. `playing` false holds it still on its poster, with no pointer; true again
 * starts the loop from the top.
 */
export function Hero({ playing = true }: { playing?: boolean }) {
  const theme = useTheme()
  const fonts = useFontsLoaded()
  return (
    <Stage
      width={1120}
      height={540}
      compact={{ below: 640, width: 350, height: 600 }}
      initial={initial}
      poster={POSTER}
      script={playing ? script : undefined}
      theme={theme}
      accent="#0D99FF"
      cursor={playing ? REST : undefined}
      keys="bottom-right"
      className="hx hx-hero"
    >
      {(s, rect, layout) => {
        const wide = layout === 'wide'
        // What a Roll is keyed on: it measures again when the layout or the fonts change
        const measured = `${layout}-${fonts}`
        const field = rect('pad-field')
        const report = s.report ? REPORTS[s.report] : []
        return (
          <>
            <div className="hx-status">
              <span className="hx-marks">
                {[0, 1, 2].map((i) => (
                  <i key={i} data-s={s.marks[i]} />
                ))}
              </span>
              <Swap id={s.title}>{TITLES[s.title]}</Swap>
            </div>

            <Window
              className="hx-figma"
              data-layout={layout}
              lead={
                <span className="hx-tools">
                  <img src={figmaMark} alt="" className="hx-mark" width={10} height={15} />
                  <span className="hx-tool" data-active>
                    <CursorClick {...ICON} />
                  </span>
                  <span className="hx-tool"><Hash {...ICON} /></span>
                  <span className="hx-tool"><Square {...ICON} /></span>
                  <span className="hx-tool"><PenNib {...ICON} /></span>
                  <span className="hx-tool"><TextT {...ICON} /></span>
                  {wide && <span className="hx-tool"><ChatCircle {...ICON} /></span>}
                </span>
              }
              toolbar={wide ? <span className="hx-share">Share</span> : undefined}
            >
              <div className="hx-body">
                {wide && (
                  <aside className="hx-layers" data-crop>
                    <div className="hx-file">
                      <Bar w={64} h={6} tone={4} />
                    </div>
                  </aside>
                )}

                <div className="hx-canvas" data-crop>
                  <div className="hx-set-wrap">
                    <span className="hx-set-label">
                      <FrameCorners size={12} weight="bold" />
                      Badge
                    </span>
                    {/* A set is a grid of variants, not a list of rows */}
                    <div className="hx-set" data-grid>
                      {wide && (
                        <div className="hx-col">
                          {TONES.map((t) => (
                            <Badge key={t} tone={t} size="sm" />
                          ))}
                        </div>
                      )}
                      <div className="hx-col hx-md" data-target="md" data-overlay={s.overlay || undefined} data-wave={s.wave || undefined}>
                        {TONES.map((t) => (
                          <Badge key={t} tone={t} size="md" pad={PX[s.figma]} />
                        ))}
                        <div className="hx-select" data-show>
                          <i data-c="tl" /><i data-c="tr" /><i data-c="bl" /><i data-c="br" />
                        </div>
                        <i className="hx-rest" data-target="rest" />
                      </div>
                    </div>
                  </div>
                </div>

                <aside className="hx-props" data-crop>
                  <div className="hx-props-tabs">
                    <span className="hx-props-tab" data-on>Design</span>
                    <Bar w={40} h={5} tone={3} />
                  </div>
                  {wide && (
                    <section className="hx-section">
                      <div className="hx-section-head">
                        <Text className="hx-section-title">Badge</Text>
                        <Bar w={46} h={5} tone={3} />
                      </div>
                      <div className="hx-pair">
                        <span className="hx-field"><Bar w={30} h={5} tone={4} /></span>
                        <span className="hx-field"><Bar w={24} h={5} tone={4} /></span>
                      </div>
                    </section>
                  )}
                  <section className="hx-section">
                    <div className="hx-section-head">
                      <Text className="hx-section-title">Auto layout</Text>
                    </div>
                    {wide && (
                      <div className="hx-pair">
                        <span className="hx-field"><Bar w={10} h={5} tone={3} /><Bar w={22} h={5} tone={4} /></span>
                        <span className="hx-field"><Bar w={10} h={5} tone={3} /><Bar w={18} h={5} tone={4} /></span>
                      </div>
                    )}
                    {/* The two paddings, each bound to a variable: its name, and what it comes to */}
                    <div className="hx-pads">
                      <span className="hx-field hx-pad" data-target="pad-field" data-focus={s.list || undefined}>
                        <ArrowsLeftRight {...ICON} size={13} />
                        <span className="hx-var" data-target="pad-var">
                          <Roll key={measured}>{`space-${s.figma}`}</Roll>
                        </span>
                        <span className="hx-px">
                          <Roll key={measured} align="end">{String(PX[s.figma])}</Roll>
                        </span>
                      </span>
                      <span className="hx-field hx-pad">
                        <ArrowsDownUp {...ICON} size={13} />
                        <span className="hx-var">space-1</span>
                        <span className="hx-px">4</span>
                      </span>
                    </div>
                  </section>
                  {[34, 40, 30].map((w, i) => (
                    <section key={i} className="hx-section">
                      <div className="hx-section-head">
                        <Bar w={w} h={6} tone={4} />
                      </div>
                    </section>
                  ))}
                </aside>
              </div>
            </Window>

            <Window chrome="terminal" className="hx-code" data-layout={layout}>
              <div className="hx-tabs">
                <span className="hx-tab" data-on={s.tab === 'css' || undefined}>
                  Badge.module.css
                  <i className="hx-dot" data-show={s.cssDot ? '' : undefined} data-by={s.cssDot ?? undefined} />
                </span>
                <span className="hx-tab" data-on={s.tab === 'contract' || undefined}>
                  badge.contract.json
                  <i className="hx-dot" data-show={s.written || undefined} data-by="sync" />
                </span>
                {wide && <DotsThree size={16} className="hx-more" />}
              </div>

              {/* Both files, one over the other: the tab in front shows */}
              <div className="hx-views">
                <div className="hx-lines" data-on={s.tab === 'css' || undefined}>
                  {SHEET.slice(0, wide ? 5 : 3).map(([n, text]) => (
                    <div key={n} className="hx-line" data-lit={(n === 29 && s.lit) || undefined}>
                      <span className="hx-n" data-target={n === 29 ? 'gutter' : undefined}>{n}</span>
                      <span className="hx-src" data-cursor="ibeam" data-target={n === 30 ? 'below' : undefined}>
                        {n === 29 ? (
                          <Named text={text}>
                            {s.caret ? s.css : <Roll key={measured}>{s.css || '3'}</Roll>}
                            <i className="hx-at" data-target="token-end" />
                            {/* Keyed on the text, so that its blink starts again at each key and it shows while one lands */}
                            {s.caret && <i key={s.css} className="hx-caret hx-caret-code" data-snap />}
                          </Named>
                        ) : (
                          <Code text={text} />
                        )}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="hx-lines" data-on={s.tab === 'contract' || undefined}>
                  {CONTRACT.slice(wide ? 0 : 2).map(([n, text]) => {
                    const named = n === 41 || n === 43
                    return (
                      <div key={n} className="hx-line" data-lit={(named && s.written && 'sync') || undefined}>
                        <span className="hx-n">{n}</span>
                        <span className="hx-src" data-cursor="ibeam">
                          {named ? (
                            <Named text={text} json>
                              <Roll key={measured} delay={n === 43 ? 70 : 0}>{s.contract}</Roll>
                            </Named>
                          ) : (
                            <Json text={text} />
                          )}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="hx-term" data-cursor="ibeam">
                {wide && (
                  <div className="hx-term-head">
                    <span data-on>Terminal</span>
                    <span>Problems</span>
                  </div>
                )}
                <div className="hx-prompt" data-target="prompt">
                  <span className="hx-path">~/ui</span> <span className="hx-sigil">$</span> {s.typed}
                  {s.prompt && <i key={s.typed} className="hx-caret hx-caret-term" data-snap />}
                </div>
                <div className="hx-report" data-stale={s.stale || undefined}>
                  {report.map((line, i) => (
                    <Out key={`${s.report}-${i}`} line={line} tone={i === 0 ? 'dim' : i === report.length - 1 ? 'ok' : undefined} show={i < s.lines} />
                  ))}
                </div>
              </div>
            </Window>

            {/* The field's variables, under it: the fixture's three space tokens */}
            <Popover show={s.list} origin="top left" className="hx-vars" style={{ left: field.x, top: field.y + field.height + 4, width: field.width }}>
              <Menu
                items={SPACE.map(([n, px]) => (
                  <>
                    <span className="hx-var-check">{n === '3' && <Check size={12} weight="bold" />}</span>
                    <span className="hx-var-name">space-{n}</span>
                    <span className="hx-var-px">{px}</span>
                  </>
                ))}
                targets={SPACE.map(([n]) => `var-${n}`)}
              />
            </Popover>
          </>
        )
      }}
    </Stage>
  )
}

/** A line of CSS with its property and its punctuation told apart, quietly */
export function Code({ text }: { text: string }) {
  const m = /^(\s*)([\w-]+)(:\s*)(.*)$/.exec(text)
  if (!m) return <span className={text.trim().startsWith('.') ? 'hx-sel' : undefined}>{text || ' '}</span>
  return (
    <span>
      {m[1]}<span className="hx-prop">{m[2]}</span>{m[3]}{m[4]}
    </span>
  )
}

/** A line of the contract: its key told apart, as Code does a property */
function Json({ text }: { text: string }) {
  const m = /^(\s*)("[^"]+")(.*)$/.exec(text)
  if (!m) return <span>{text || ' '}</span>
  return (
    <span>
      {m[1]}<span className="hx-prop">{m[2]}</span>{m[3]}
    </span>
  )
}

/** A line that names the space token: the text up to the token's digit, what stands for the digit, and the rest */
function Named({ text, json, children }: { text: string; json?: boolean; children: ReactNode }) {
  const at = text.lastIndexOf('space-3') + 'space-'.length
  return (
    <>
      {json ? <Json text={text.slice(0, at)} /> : <Code text={text.slice(0, at)} />}
      {children}
      {text.slice(at + 1)}
    </>
  )
}

/**
 * One line of the report. It breaks at spaces only, a count stays with its noun and
 * "(line 29)" stays whole, and what runs over hangs two characters past the line's own indent.
 */
function Out({ line, tone, show }: { line: string; tone?: 'dim' | 'ok'; show: boolean }) {
  const indent = line.length - line.trimStart().length
  // Every space is a place to break, but the one inside "(line 29)" and the one after a bare number
  const words = line.slice(indent).split(/(?<!\(line|(?:^| )\d+) /)
  return (
    <div className="hx-out" data-tone={tone} data-show={show || undefined} style={{ paddingLeft: `${indent + 2}ch`, textIndent: `-${indent + 2}ch` }}>
      {' '.repeat(indent)}
      {words.map((word, i) => (
        <Fragment key={i}>
          {i > 0 && ' '}
          <span className="hx-word">{word}</span>
        </Fragment>
      ))}
    </div>
  )
}
