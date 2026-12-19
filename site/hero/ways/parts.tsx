// What the three "ways to start" scenes share: the stage, the editor with its
// terminal, the Figma window with the Badge set, and the helper that runs a
// command. One arrangement for all three, the home page scene's own at a
// smaller size. A way (code.tsx, figma.tsx, both.tsx) holds only its state,
// its poster, its script and the words it shows.
import { ChatCircle, CursorClick, DotsThree, FrameCorners, Hash, PenNib, Square, TextT } from '@phosphor-icons/react'
import { Fragment, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Stage } from '../kit/stage'
import { Window } from '../kit/window'
import { Roll } from '../kit/motion/Roll'
import { useLook, type Layout } from '../kit/looks'
import type { Act, Script } from '../kit/act'
import type { Rect, Target } from '../kit/measure'
import { Badge, Code, ICON, TONES, useTheme } from '../Hero'
import figmaMark from '../marks/figma.svg'
import './parts.css'

export type { Act, Script, Layout, Rect, Target }

// ---- The stage ----

/** The design sizes: the wide scene, and the second design a phone column gets. */
export const SIZE = { width: 720, height: 420, compact: { below: 560, width: 350, height: 470 } } as const

/** How large the canvas shows the set, by layout: the sm badge's 12px letters come out at 10.8px and 10.2px. */
const ZOOM = { wide: 0.9, compact: 0.85 } as const

/** Where the cursor rests, and where a click into the terminal lands: the target the Terminal part marks. */
export const TERMINAL: Target = 'term-input'

/**
 * What a way's stage shows. 'play': its script, once from the start; it then
 * holds its last frame. 'start': its first frame, still, where it waits to be
 * played. 'end': its poster, still.
 */
export type Showing = 'play' | 'start' | 'end'

export interface WayStageProps<S> {
  /** The scene as its play starts. */
  initial: S
  /** The payoff frame: what the play ends on, and what a reader who asked for no motion is shown. */
  poster: S
  /** The play, told once. It has to end with the state equal to `poster`, and it stays there. Left out, the stage is always the poster. */
  script?: Script<S>
  show: Showing
  /** Called when the play has run to its end. */
  onEnd?: () => void
  /** The scene, as the kit's Stage takes it: the state, measured targets, and 'wide' or 'compact'. */
  children: (s: S, rect: (name: string) => Rect, layout: Layout) => ReactNode
}

/**
 * The stage every way stands on: 720 by 420, and 350 by 470 where its place
 * is under 560px wide; the site's theme, Figma's blue, the cursor resting in
 * the terminal, keycaps in the canvas's lower corner (compact: in the empty
 * end of Figma's bar, which parts.css sees to).
 */
export function WayStage<S extends object>({ initial, poster, script, show, onEnd, children }: WayStageProps<S>) {
  const theme = useTheme()
  const live = show === 'play' && !!script
  // The kit starts a script again whenever it is handed another function, so the one it gets stays
  // the same for as long as the way's own does: who is told of the end is looked up when it ends.
  const ended = useRef(onEnd)
  ended.current = onEnd
  const once = useMemo<Script<S> | undefined>(
    () =>
      script &&
      (async (a) => {
        await script(a)
        ended.current?.()
      }),
    [script],
  )
  return (
    <Stage
      // A new stage each time what it shows changes, so the change is a cut to
      // the first frame or to the poster and nothing slides between the two
      key={live ? 'play' : script ? show : 'end'}
      width={SIZE.width}
      height={SIZE.height}
      compact={SIZE.compact}
      initial={initial}
      // What a stage with no script stands on: the first frame only where it waits to play
      poster={show === 'start' && script ? initial : poster}
      script={live ? once : undefined}
      play="once"
      theme={theme}
      accent="#0D99FF"
      cursor={live ? { at: TERMINAL } : undefined}
      keys="bottom-right"
      className="hx hw"
    >
      {children}
    </Stage>
  )
}

// ---- The editor ----

export type Tab = {
  /** The file's name, as the tab says it. The cursor can aim at the tab as `tab:<name>`. */
  name: string
  /** The tab whose file the editor shows */
  on?: boolean
  /**
   * 'new': a file the tool just wrote, which git has not seen: its name turns
   * green with a U after it, as an editor marks one. 'unsaved': the dot of a
   * file with changes not saved yet.
   */
  mark?: 'new' | 'unsaved'
  /** false keeps the tab closed, taking no room; it opens when this turns true (or is left out) */
  shown?: boolean
}

/**
 * The editor window: dark, in front, at the left. Its tabs, and under them
 * what it is given: <Lines> and <Terminal>, in that order. Tabs that do not
 * fit leave under the strip's start, so the last one is always in view.
 */
export function Editor({ tabs, title = 'ui', children }: { tabs: Tab[]; /** The window's title: the project's folder */ title?: string; children: ReactNode }) {
  const { layout } = useLook()
  return (
    <Window chrome="terminal" title={title} className="hx-code" data-layout={layout}>
      <div className="hx-tabs">
        <div className="hw-strip" data-crop>
          <div className="hw-track">
            {tabs.map((t) => (
              <Slot key={t.name} open={t.shown !== false}>
                <span className="hx-tab" data-on={t.on || undefined} data-mark={t.mark} data-target={`tab:${t.name}`}>
                  {t.name}
                  <Slot open={t.mark === 'new'}>
                    <i className="hw-u" />
                  </Slot>
                  <Slot open={t.mark === 'unsaved'}>
                    <i className="hx-dot" data-show />
                  </Slot>
                </span>
              </Slot>
            ))}
            <i className="hw-rest" />
          </div>
        </div>
        <DotsThree size={16} className="hx-more" />
      </div>
      {children}
    </Window>
  )
}

/** A place that opens to the width of what it holds, and takes no room while it is closed: a tab, a mark on a tab */
function Slot({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <span className="hw-slot" data-open={open || undefined}>
      <span>{children}</span>
    </span>
  )
}

export type CodeLine = {
  /** The line's number in its file */
  n: number
  /** The line, letter for letter. With `typed` or `rest`: what stands before the place the cursor types at. */
  text: string
  /** Lights the line: 'written' as the tool's own change (green), 'typed' as a person's (amber) */
  lit?: 'written' | 'typed'
  /**
   * Names the line for the cursor (data-target). With `typed` or `rest` the
   * name is the very place typing goes in, so `a.click(name)` lands the
   * I-beam there; without them it is the line's text, to aim into by fractions.
   */
  target?: string
  /** What has been typed at that place so far: a string key of the state, grown with `a.type` */
  typed?: string
  /** What follows that place on the line */
  rest?: string
  /** Shows the text caret after `typed` */
  caret?: boolean
}

/**
 * The editor's code: lines of one file. `shown` is how many of them are in so
 * far (all, when left out): step it up to bring lines in one by one. Lines
 * are told apart by `file` and number, so the lines of another file start out
 * hidden: set `shown` to 0 with the new file, then step it up. `rows` holds
 * the area's height at that many lines, whatever it is given, so the terminal
 * under it never moves.
 */
export function Lines({ file, lines, shown = lines.length, rows = lines.length }: { /** The file's name: its ending chooses the quiet colors */ file: string; lines: CodeLine[]; shown?: number; rows?: number }) {
  return (
    <div className="hx-lines hw-lines" data-crop data-cursor="ibeam" style={{ ['--rows' as string]: rows } as CSSProperties}>
      {lines.map((l, i) => {
        const typing = l.typed !== undefined || l.rest !== undefined
        return (
          <div key={`${file}:${l.n}`} className="hx-line hw-line" data-lit={l.lit === 'written' ? 'figma' : l.lit === 'typed' ? 'code' : undefined} data-show={i < shown || undefined}>
            <span className="hx-n">{l.n}</span>
            <span data-target={typing ? undefined : l.target}>
              {tint(file, l.text)}
              {typing && (
                <>
                  <i className="hw-at" data-target={l.target} />
                  {tint(file, l.typed ?? '')}
                  {l.caret && <i className="hx-caret" data-snap />}
                  {tint(file, l.rest ?? '')}
                </>
              )}
            </span>
          </div>
        )
      })}
    </div>
  )
}

const KEYWORD = /\b(?:import|export|from|type|interface|function|const|return)\b/g
const KEY = /"(?:[^"\\]|\\.)*"(?=\s*:)/g

/** A piece of a line with its words told apart, as quietly as the home page scene does CSS */
function tint(file: string, text: string): ReactNode {
  if (!text) return null
  if (file.endsWith('.css')) return <Code text={text} />
  const find = file.endsWith('.json') ? KEY : /\.tsx?$/.test(file) ? KEYWORD : null
  if (!find) return text
  if (find === KEYWORD && text.trimStart().startsWith('//')) return <span className="hw-dim">{text}</span>
  const out: ReactNode[] = []
  let last = 0
  for (const m of text.matchAll(find)) {
    out.push(text.slice(last, m.index), <span key={m.index} className={find === KEY ? 'hx-prop' : 'hx-sel'}>{m[0]}</span>)
    last = m.index + m[0].length
  }
  out.push(text.slice(last))
  return out
}

/**
 * One line of a report: its tone and its text, with the tool's own spaces in
 * front. 'dim' is a heading (Written, Facts), 'ok' the green last line, '' is
 * any other line. A way has one 'ok' line, its payoff.
 */
export type Out = readonly [tone: '' | 'dim' | 'ok', text: string]

/**
 * Where a report line may break: at every space but the one after a bare
 * number, so a count stays with its noun ("10 variants"), and the one before
 * the mark of a cut ("…").
 */
const BREAK = /(?<!(?:^| )\d+) (?!…)/

/**
 * The terminal panel under the code: the prompt (~/ui $), what is typed, and
 * the lines of a report. `report` names the report showing, or is null while
 * none is (the block caret then shows after what is typed); `out` is that
 * report's lines and `lines` how many of them are in so far. A long line
 * breaks between its words, and what runs over hangs two characters past the
 * line's own indent, as on the home page. The target `term-input` is where a
 * click into the terminal lands: the far end of the row under the prompt,
 * which no command reaches and where a report has its heading, a short line.
 */
export function Terminal({ typed, report, out, lines }: { typed: string; report: string | null; out: readonly Out[]; lines: number }) {
  return (
    <div className="hx-term hw-term" data-cursor="ibeam">
      <div className="hx-prompt">
        <span className="hx-path">~/ui</span> <span className="hx-sigil">$</span> {typed}
        {!report && <i className="hx-caret hx-caret-term" data-snap />}
        <i className="hw-focus" data-target="term-input" />
      </div>
      <div className="hx-report">
        {(report ? out : []).map(([tone, text], i) => {
          const indent = text.length - text.trimStart().length
          const hang = indent + 2
          return (
            <div key={`${report}-${i}`} className="hx-out" data-tone={tone || undefined} data-show={i < lines || undefined} style={{ paddingLeft: `${hang}ch`, textIndent: `-${hang}ch` }}>
              {' '.repeat(indent)}
              {text
                .slice(indent)
                .split(BREAK)
                .map((word, w) => (
                  <Fragment key={w}>
                    {w > 0 && ' '}
                    <span className="hw-word">{word}</span>
                  </Fragment>
                ))}
            </div>
          )
        })}
      </div>
    </div>
  )
}

/** What run() drives: every way's state has these three, under these names. */
export type Term = {
  /** What is typed after the prompt */
  typed: string
  /** The report showing, by the name the way gives it; null while none is */
  report: string | null
  /** The report's lines in so far */
  lines: number
}

/**
 * Types a command in the terminal and brings its report in, a line at a time,
 * as the home page scene does: a click into the terminal, ⌘K to clear what
 * the last command left (`clear: false` where nothing is there), the command,
 * Return, then `count` lines. `each` is called after a line has landed, with
 * its number from 1, and waited for: what the line says happens there.
 */
export async function run<S extends Term>(a: Act<S>, command: string, report: NonNullable<S['report']>, count: number, opts: { clear?: boolean; each?: (line: number) => Promise<unknown> | void } = {}) {
  // The place itself, not the target by name: nothing is hovered then, so
  // the pointer steps out while the report runs, as one does while you read
  const { x, y } = a.rect('term-input')
  await a.click({ x, y })
  if (opts.clear !== false) {
    await a.key('cmd+k')
    await a.set({ typed: '', report: null, lines: 0 } as Partial<S>)
    await a.wait(250)
  }
  await a.type('typed', command, { interval: 30 })
  await a.wait(200)
  await a.key('enter')
  await a.set({ report } as Partial<S>)
  await a.wait(450)
  for (let n = 1; n <= count; n++) {
    await a.set({ lines: n } as Partial<S>)
    await a.wait(n === 1 ? 160 : 260)
    await opts.each?.(n)
  }
}

// ---- Figma ----

export interface FigmaProps {
  /** The Badge set is on the page: its dashed frame and its label. false is an empty page. */
  set?: boolean
  /** How many of the ten variants are drawn, counted along the rows (neutral sm, neutral md, info sm and on); the others are the gray placeholders the tool makes first. */
  drawn?: number
  /** The padding at the sides of the md variants, in Figma's pixels. 12 is the fixture's; a change eases. */
  pad?: number
  /** The md variants are selected: the blue box around them, with Figma's own size label under it. */
  selected?: boolean
  /**
   * Compact only, where the canvas has room for three of the five rows:
   * 'top' keeps the label and the first rows in view, 'bottom' the last rows
   * and the size label under them. Choose once for a way; it is not a move.
   */
  crop?: 'top' | 'bottom'
}

/**
 * The Figma window: light, behind the editor, off the right. Its toolbar with
 * Figma's mark, and its canvas: empty, or with the Badge set as the tool
 * draws it, sm in one column and md in the next. The md variants are the
 * target `md`, the canvas `canvas`.
 */
export function Figma({ set = false, drawn = 0, pad = 12, selected = false, crop = 'top' }: FigmaProps) {
  const { layout } = useLook()
  const wide = layout === 'wide'
  const z = ZOOM[layout]
  const widest = useWidestMd()
  return (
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
    >
      <div className="hx-body">
        {wide && <aside className="hx-layers" data-crop />}
        <div className="hx-canvas" data-crop data-target="canvas">
          <div className="hw-set-wrap" data-there={set || undefined} data-end={crop} style={{ ['--z' as string]: z } as CSSProperties}>
            <span className="hx-set-label">
              <FrameCorners size={12} weight="bold" />
              Badge
            </span>
            <div className="hw-set">
              <i className="hw-frame" />
              {TONES.flatMap((tone, row) =>
                (['sm', 'md'] as const).map((size, col) => (
                  <span key={`${tone}-${size}`} className="hw-cell" data-row={row} data-drawn={row * 2 + col < drawn || undefined} style={{ gridRow: row + 1, gridColumn: col + 1 }}>
                    <Badge tone={tone} size={size} pad={size === 'md' ? pad * z : undefined} />
                  </span>
                )),
              )}
              <div className="hw-blanks">
                {Array.from({ length: TONES.length * 2 }, (_, i) => (
                  <i key={i} className="hw-blank" data-row={Math.floor(i / 2)} data-drawn={i < drawn || undefined} style={{ ['--i' as string]: i } as CSSProperties} />
                ))}
              </div>
              <div className="hw-md" data-target="md">
                <div className="hx-select" data-show={selected || undefined}>
                  <i data-c="tl" /><i data-c="tr" /><i data-c="bl" /><i data-c="br" />
                </div>
                <span className="hw-size" data-show={selected || undefined}>
                  {/* One run of text: only the digits that change roll */}
                  <Roll>{`${Math.round(widest + pad * 2)} × ${MD_HEIGHT * 5 + ROW_GAP * 4}`}</Roll>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Window>
  )
}

// The md variant as the fixture's stylesheet makes it, in Figma's pixels: a
// 20px line, 4px above and under, a 1px border; the set's rows are 8px apart.
const MD_HEIGHT = 20 + 4 * 2 + 1 * 2
const ROW_GAP = 8

/** The widest md variant less its side padding, in Figma's pixels: its border, its dot and the room after it, and its word as the fixture sets it. */
function widestMd() {
  const probe = document.createElement('span')
  probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font:500 14px "Inter",sans-serif;letter-spacing:0.5px;text-transform:uppercase'
  document.body.append(probe)
  let word = 0
  for (const tone of TONES) {
    probe.textContent = tone
    word = Math.max(word, probe.getBoundingClientRect().width)
  }
  probe.remove()
  return 1 * 2 + 6 + 4 + word
}

/** That width, measured from the letters themselves, so the size label says the width the component really has. */
function useWidestMd() {
  const [width, setWidth] = useState(widestMd)
  useEffect(() => {
    // The fixture's font may come in after the first paint
    let live = true
    document.fonts?.ready.then(() => live && setWidth(widestMd()))
    return () => {
      live = false
    }
  }, [])
  return width
}
