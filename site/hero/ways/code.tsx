// Way "code": the project has the Badge and Figma has nothing. `dsc generate`
// writes the contract from the component; `dsc sync --apply` makes the set in
// Figma, ten gray placeholders first, and draws its ten variants.
import { Editor, Figma, Lines, Terminal, WayStage, run, type CodeLine, type Out, type Script, type Showing, type Term } from './parts'

/** What the scene shows, in one sentence, for whoever does not see it. */
export const label = 'A terminal runs dsc generate on the Badge component and its contract is written, then dsc sync --apply draws the Badge set on an empty Figma page: ten variants, all in agreement.'

interface S extends Term {
  report: 'generate' | 'sync' | null
  /** badge.contract.json is written: its tab is there */
  contract: boolean
  /** The file whose tab is chosen */
  open: 'component' | 'contract'
  /** The file whose lines the editor has, and how many of them are in */
  file: 'component' | 'contract'
  code: number
  /** The set is in Figma */
  set: boolean
  /** How many of its ten variants are drawn */
  drawn: number
}

const GENERATE = 'npx dsc generate src/Badge/Badge.tsx'
const SYNC = 'npx dsc sync --apply'

// The editor's two files, at their first lines: fixtures/ui/src/Badge/Badge.tsx,
// and the contract generate writes for it. README.md has the contract's first
// four lines; the fifth is the binding to the component, which the tool
// writes on one line (README.md leaves it out, and goes on with "props").
const FILES: Record<S['open'], { name: string; lines: CodeLine[] }> = {
  component: {
    name: 'Badge.tsx',
    lines: [
      { n: 1, text: 'import type { ReactNode } from "react";' },
      { n: 2, text: 'import styles from "./Badge.module.css";' },
      { n: 3, text: '' },
      { n: 4, text: 'export type BadgeTone = "neutral" | "info" | "success" | "warning" | "danger";' },
      { n: 5, text: 'export type BadgeSize = "sm" | "md";' },
    ],
  },
  contract: {
    name: 'badge.contract.json',
    lines: [
      { n: 1, text: '{' },
      { n: 2, text: '  "contract": 1,' },
      { n: 3, text: '  "id": "ui.badge",' },
      { n: 4, text: '  "name": "Badge",' },
      { n: 5, text: '  "bindings": { "code": { "file": "src/Badge/Badge.tsx", "export": "Badge" } },' },
    ],
  },
}

// What the tool printed for each command, with lines left out
const REPORTS: Record<NonNullable<S['report']>, readonly Out[]> = {
  generate: [
    ['dim', 'Written'],
    ['', '  Badge'],
    ['', '    wrote contracts/badge.contract.json'],
  ],
  sync: [
    ['dim', 'Written'],
    ['', '  Badge'],
    ['', '    Figma: create the component set "Badge": 10 variants, 1 more property'],
    ['', '    Figma: draw or change the look of 10 variants'],
    ['ok', '1 component: all in agreement'],
  ],
}

/** How many lines of a file the editor has room for */
const ROWS = { wide: 5, compact: 2 } as const

const initial: S = { typed: '', report: null, lines: 0, contract: false, open: 'component', file: 'component', code: ROWS.wide, set: false, drawn: 0 }

// The payoff: the contract written, the set drawn, the sides in agreement
const poster: S = { typed: SYNC, report: 'sync', lines: REPORTS.sync.length, contract: true, open: 'contract', file: 'contract', code: ROWS.wide, set: true, drawn: 10 }

const script: Script<S> = async (a) => {
  const rows = ROWS[a.layout]
  await a.wait(500)

  // a. The contract, from the component
  await run(a, GENERATE, 'generate', REPORTS.generate.length, {
    clear: false,
    // "wrote contracts/badge.contract.json": the file is there
    each: (n) => (n === 3 ? a.set({ contract: true }) : undefined),
  })
  await a.wait(500)
  // Open it. The pointer lands under the name, not on it
  await a.click({ at: `tab:${FILES.contract.name}`, x: 0.5, y: 0.84 })
  // One file's lines go, the other's come in
  await a.set({ open: 'contract', code: 0 })
  await a.wait(150)
  await a.set({ file: 'contract' })
  for (let n = 1; n <= rows; n++) {
    await a.set({ code: n })
    await a.wait(40)
  }
  await a.wait(900)

  // b. The set, from the contract
  await run(a, SYNC, 'sync', REPORTS.sync.length, {
    each: async (n) => {
      // "create the component set": its frame, and a placeholder for each variant
      if (n === 3) {
        await a.set({ set: true })
        await a.wait(750)
      }
      // "draw or change the look of 10 variants": one after another
      if (n === 4) {
        for (let d = 1; d <= 10; d++) {
          await a.set({ drawn: d })
          await a.wait(45)
        }
        await a.wait(350)
      }
    },
  })

  // c. All in agreement: the play ends here, on the poster, and holds
  await a.wait(400)
}

export function Scene({ show, onEnd }: { show: Showing; onEnd?: () => void }) {
  return (
    <WayStage initial={initial} poster={poster} script={script} show={show} onEnd={onEnd}>
      {(s, _rect, layout) => {
        const wide = layout === 'wide'
        const file = FILES[s.file]
        return (
          <>
            <Figma set={s.set} drawn={s.drawn} />
            <Editor
              tabs={[
                { name: FILES.component.name, on: s.open === 'component' },
                // The stylesheet's tab has no part in the story: where there is no room, it is left out
                ...(wide ? [{ name: 'Badge.module.css' }] : []),
                { name: FILES.contract.name, on: s.open === 'contract', mark: 'new' as const, shown: s.contract },
              ]}
            >
              <Lines file={file.name} lines={file.lines.slice(0, ROWS[layout])} shown={s.code} rows={ROWS[layout]} />
              <Terminal typed={s.typed} report={s.report} out={s.report ? REPORTS[s.report] : []} lines={s.lines} />
            </Editor>
          </>
        )
      }}
    </WayStage>
  )
}
