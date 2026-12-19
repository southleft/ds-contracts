// Way "figma": the Figma file has the Badge set and the project has no
// component. `dsc generate --from figma` writes the contract from the set;
// `dsc sync --apply` writes the component and its stylesheet from the
// contract, and the new component is opened.
import { Editor, Figma, Lines, Terminal, WayStage, run, type CodeLine, type Out, type Script, type Showing, type Term } from './parts'

/** What the scene shows, for whoever does not see it. */
export const label = 'A terminal runs dsc generate --from figma, and a contract is written from the Badge set in Figma. Then dsc sync --apply writes the component and its stylesheet: all in agreement.'

interface S extends Term {
  report: 'generate' | 'sync' | null
  /** What the tool has written so far: each file's tab is there */
  contract: boolean
  component: boolean
  /** The file whose tab is chosen */
  open: 'template' | 'component'
  /** The file whose lines the editor has, and how many of them are in */
  file: 'template' | 'component'
  code: number
}

const GENERATE = 'npx dsc generate --from figma'
const SYNC = 'npx dsc sync --apply Badge'

// The editor's two files, at their first lines: the template the project has
// (fixtures/ui/component.template), and the component the tool wrote from it
const FILES: Record<S['open'], { name: string; lines: CodeLine[] }> = {
  template: {
    name: 'component.template',
    lines: [
      { n: 1, text: "// {{Name}}: written by dsc from this system's template (component.template). It is yours from here on." },
      { n: 2, text: 'import styles from "./{{Name}}.module.css";' },
      { n: 3, text: '' },
      { n: 4, text: 'export type {{Name}}Props = {' },
      { n: 5, text: '  {{props}}' },
    ],
  },
  component: {
    name: 'Badge.tsx',
    lines: [
      { n: 1, text: "// Badge: written by dsc from this system's template (component.template). It is yours from here on." },
      { n: 2, text: 'import styles from "./Badge.module.css";' },
      { n: 3, text: '' },
      { n: 4, text: 'export type BadgeProps = {' },
      { n: 5, text: '  tone?: "neutral" | "info" | "success" | "warning" | "danger";' },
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
    ['', '    wrote src/Badge/Badge.tsx: a new component, from component.template. …'],
    ['', '    wrote src/Badge/Badge.module.css: 320 values of the look written from the contract, each read back from a render; 0 left By hand'],
    ['ok', '1 component: all in agreement'],
  ],
}

/** How many lines of a file the editor has room for */
const ROWS = { wide: 5, compact: 2 } as const

const initial: S = { typed: '', report: null, lines: 0, contract: false, component: false, open: 'template', file: 'template', code: ROWS.wide }

// The payoff: the contract, the component and its stylesheet written, the component open
const poster: S = { typed: SYNC, report: 'sync', lines: REPORTS.sync.length, contract: true, component: true, open: 'component', file: 'component', code: ROWS.wide }

const script: Script<S> = async (a) => {
  const rows = ROWS[a.layout]
  await a.wait(500)

  // a. The contract, from the set in Figma
  await run(a, GENERATE, 'generate', REPORTS.generate.length, {
    clear: false,
    // "wrote contracts/badge.contract.json": the file is there
    each: (n) => (n === 3 ? a.set({ contract: true }) : undefined),
  })
  await a.wait(700)

  // b. The component and its stylesheet, from the contract
  await run(a, SYNC, 'sync', REPORTS.sync.length, {
    each: async (n) => {
      // "wrote src/Badge/Badge.tsx": the file is there
      if (n === 2) {
        await a.set({ component: true })
        await a.wait(350)
      }
    },
  })
  await a.wait(500)

  // c. What it wrote, opened. The pointer lands under the name, not on it
  await a.click({ at: 'tab:' + FILES.component.name, x: 0.5, y: 0.84 })
  await a.set({ open: 'component', code: 0 })
  await a.wait(150)
  await a.set({ file: 'component' })
  for (let n = 1; n <= rows; n++) {
    await a.set({ code: n })
    await a.wait(40)
  }
  // The play ends here, on the poster, and holds
  await a.wait(400)
}

export function Scene({ show, onEnd }: { show: Showing; onEnd?: () => void }) {
  return (
    <WayStage initial={initial} poster={poster} script={script} show={show} onEnd={onEnd}>
      {(s, _rect, layout) => {
        const file = FILES[s.file]
        return (
          <>
            <Figma set drawn={10} />
            <Editor
              tabs={[
                { name: FILES.template.name, on: s.open === 'template' },
                // The strip has room for three tabs, and for two in the phone's design: the contract's is left out
                // there, and the stylesheet's everywhere (the component's second line names it)
                ...(layout === 'wide' ? [{ name: 'badge.contract.json', mark: 'new' as const, shown: s.contract }] : []),
                { name: FILES.component.name, on: s.open === 'component', mark: 'new', shown: s.component },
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
