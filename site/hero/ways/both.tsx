// Way "both": the project has the Badge and a contract written from it, and
// the Figma file has a set named Badge that a designer made, a little
// tighter at the sides. `dsc status` says how to pair them; a person types the
// pairing into the contract; `dsc status` then names where the two differ,
// and `dsc sync --apply --prefer code` settles it for code.
import { Editor, Figma, Lines, Terminal, WayStage, run, type CodeLine, type Out, type Script, type Showing, type Term } from './parts'

/** What the scene shows, for whoever does not see it. */
export const label = 'The contract is paired by hand with the Badge set a designer made. dsc status reports that the two differ in padding, and dsc sync --apply --prefer code settles the difference in favor of code.'

interface S extends Term {
  report: 'before' | 'status' | 'sync' | null
  /** What a person has typed into the contract's bindings so far */
  pair: string
  /** The text caret stands in the contract */
  editing: boolean
  /** The contract has a change that is not saved yet */
  unsaved: boolean
  /** In Figma: the padding at the sides of the md variants, and whether they are selected */
  pad: number
  selected: boolean
}

const STATUS = 'npx dsc status Badge'
const SYNC = 'npx dsc sync Badge --apply --prefer code'
/** The pairing the first report asks for, as a person types it after the opening brace of "bindings" */
const PAIR = '"figma": { "nodeId": "9:1" }, '

// The contract at its top. The tool writes the binding to the component on one line.
const contract = (s: S): CodeLine[] => [
  { n: 1, text: '{' },
  { n: 2, text: '  "contract": 1,' },
  { n: 3, text: '  "id": "ui.badge",' },
  { n: 4, text: '  "name": "Badge",' },
  { n: 5, text: '  "bindings": { ', typed: s.pair, rest: '"code": { "file": "src/Badge/Badge.tsx", "export": "Badge" } },', target: 'pair', caret: s.editing, lit: s.pair ? 'typed' : undefined },
]

// What the tool printed for each command, with lines left out and long lines cut after a sentence
const REPORTS: Record<NonNullable<S['report']>, readonly Out[]> = {
  before: [
    ['dim', 'Needs attention'],
    ['', '  Badge'],
    ['', '    Figma already has a set named "Badge" (page "Components", node 9:1). To pair with it, add "nodeId": "9:1" under bindings.figma in contracts/badge.contract.json. …'],
  ],
  status: [
    ['dim', 'Needs attention'],
    ['', '  Badge'],
    ['', '    padding-right of root (size=md): the contract has "{space-3}", code has "{space-3}", Figma has "10px". …'],
    ['dim', 'Facts'],
    ['', "  Badge: 10 differ, 1175 match, 1 can't compare"],
  ],
  sync: [
    ['dim', 'Written'],
    ['', '  Badge'],
    ['', '    settled conflicts over 10 values for code (--prefer code)'],
    ['', '    Figma: draw or change the look of 5 variants'],
    ['ok', '1 component: all in agreement'],
  ],
}

/** How many lines of the contract the editor has room for: the last ones, where the bindings are */
const ROWS = { wide: 5, compact: 2 } as const

// The play starts on the first report: a set named Badge is there, and this is how to pair with it
const initial: S = { typed: STATUS, report: 'before', lines: REPORTS.before.length, pair: '', editing: false, unsaved: false, pad: 10, selected: false }

// The payoff: paired, the designer's set drawn as code has it, the sides in agreement
const poster: S = { typed: SYNC, report: 'sync', lines: REPORTS.sync.length, pair: PAIR, editing: false, unsaved: false, pad: 12, selected: true }

const script: Script<S> = async (a) => {
  await a.wait(900)

  // a. The pairing, typed where the report says, and saved
  await a.click('pair')
  await a.set({ editing: true, unsaved: true })
  await a.type('pair', PAIR, { interval: 34 })
  await a.wait(250)
  await a.key('cmd+s')
  await a.set({ unsaved: false })
  await a.wait(450)

  // b. What the two sides say, now that they are paired: the md variants are the ones named
  await a.set({ editing: false })
  await run(a, STATUS, 'status', REPORTS.status.length, {
    each: async (n) => {
      if (n === 3) {
        await a.set({ selected: true })
        await a.wait(600)
      }
    },
  })
  await a.wait(900)

  // c. Settled for code: the five md variants are drawn again, as wide as code has them
  await run(a, SYNC, 'sync', REPORTS.sync.length, {
    each: async (n) => {
      if (n === 4) {
        await a.set({ pad: 12 })
        await a.wait(650)
      }
    },
  })
  // The play ends here, on the poster, and holds
  await a.wait(400)
}

export function Scene({ show, onEnd }: { show: Showing; onEnd?: () => void }) {
  return (
    <WayStage initial={initial} poster={poster} script={script} show={show} onEnd={onEnd}>
      {(s, _rect, layout) => (
        <>
          <Figma set drawn={10} pad={s.pad} selected={s.selected} crop="bottom" />
          <Editor
            tabs={[
              { name: 'Badge.tsx' },
              ...(layout === 'wide' ? [{ name: 'Badge.module.css' }] : []),
              { name: 'badge.contract.json', on: true, mark: s.unsaved ? ('unsaved' as const) : undefined },
            ]}
          >
            <Lines file="badge.contract.json" lines={contract(s).slice(-ROWS[layout])} />
            <Terminal typed={s.typed} report={s.report} out={s.report ? REPORTS[s.report] : []} lines={s.lines} />
          </Editor>
        </>
      )}
    </WayStage>
  )
}
