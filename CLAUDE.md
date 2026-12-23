# DS Contracts

Notes that name folders on the maintainer's machine, or Figma files that are not public, are in `CLAUDE.local.md`
(kept out of the public repository).

A contract file sits between a React component and its Figma component set. Change any of
the three, run `dsc sync`, and the other two follow, for everything both sides can express.
The design is in [docs/design.md](docs/design.md). Read it before changing code.

## Rules (owner-approved 2026-12-05)

1. **One of each.** One contract format, one reader and one writer per side, one plugin,
   one transport, one CLI. Replacing one means deleting the old one in the same change.
2. **Five commands, three packages.** `generate`, `status`, `sync`, `check`, `init`;
   `core`, `cli`, `plugin`.
3. **Size budget.** `pnpm size` must pass: source (`packages/*/src`, `packages/cli/bin`
   and `scripts/`) at most 4,000 lines after Stage 1, 7,000 after Stage 2, 10,300 after
   Stage 3 (10,000 until the owner raised it on 2026-12-07,
   [0051](docs/decisions/0051-the-stage-is-ours-to-evaluate.md)), 11,000 since the owner
   raised it on 2026-12-10 ("Yes, 11,000"), 11,125 since he raised it on 2026-12-13
   ("Yes, 11,125", for the fifteen fixes that waited on branches), 15,000 since later that
   day ("Yes, raise the line cap to 15,000", for total coverage), 16,500 since 2026-12-15
   ("Yes, 16,500", for the faults that systems read cold turn up), 19,500 since 2026-12-22
   ("Yes, raise it", for the fidelity round in both directions). Tests were never
   larger than source before Stage 3; Stage 3's may be. Going over needs the owner's yes.
4. **Nothing measured is committed.** The repo holds source, tests, fixtures and
   contracts. No receipts, captures, screenshots or scoreboards.
5. **A gap gets a name before it gets code.** First report it as `not carried` or
   `can't compare`.
6. **No side surfaces but two.** A docs site (`site/`) and a playground (`playground/`),
   since the owner asked for both on 2026-12-13
   ([0160](docs/decisions/0160-a-docs-site-and-a-playground.md)). No dashboard, MCP server,
   hosted worker, second emitter or benchmark. One image check: the tool holds a set
   beside its component as pictures once the facts agree
   ([0162](docs/decisions/0162-pictures-beside-the-facts.md)), since the owner asked for
   it on 2026-12-13.
7. **One session, one stage at a time.** A stage ends with a demo the owner runs. The next
   stage does not start before that. (For Stage 3 see
   [0051](docs/decisions/0051-the-stage-is-ours-to-evaluate.md).)
8. **Reports in plain words, what is broken first.** Counts of match, differs and can't
   compare. Fixture results are never called proof.

## Working rules

- Deterministic. No AI model in reading, comparing or writing. Same input, same bytes out.
- Declared, never guessed. System knowledge goes in `dsc.config.json` or in the contract.
  Engine code never names a design system or a component.
- A contract is never regenerated. Changes are merged in fact by fact, so hand-written
  parts survive.
- Verify before you claim. Run the command and read its output first.
- American English, plain words.
- Figma: write only to the file named in the config (`figma.file`), and only through this
  project's plugin.

## Commands

```bash
pnpm install
pnpm build       # bundles the CLI and the plugin into their dist folders
pnpm test        # unit and fixture tests; no Figma needed, but Chrome, Chromium or Edge is
                 # (without one the CLI tests fail)
pnpm typecheck
pnpm size        # the line budget
pnpm loop        # the live loop; needs Figma open on the configured file, plugin running
pnpm loop --prepare   # only a fresh copy in fixtures/ui/.loop, for doing the demo by hand
                      # both first remove the sets the last run of the loop drew itself
pnpm pack:beta   # builds, then makes beta/ (ignored by git): the CLI as a package to install,
                 # the plugin as a folder to import, and docs/beta-guide.md as its README (0067)
pnpm changeset   # a change a user will notice: one small file in .changeset/ (docs/releasing.md)
```

Run the CLI from a folder that has a `dsc.config.json`, for example
`cd fixtures/ui && pnpm dsc status`. `dsc init "src/*/*.tsx"` writes a first one
(0062): it is told where the components are and guesses nothing else.

## Layout

- `packages/core`: contract format, facts, compare, merge, Figma planning, and the look
  (its fields, its rules, both sides' look as facts). Pure TypeScript; it is bundled into
  the plugin, so it imports nothing from Node or the DOM.
- `packages/cli`: the `dsc` command, the React reader and writer, the look reader (it
  renders components in an installed browser), the bridge.
- `packages/plugin`: the Figma plugin (reads, edits and draws component sets; its window
  also has Copy and Paste, for a contract without the CLI).
- `fixtures/ui`: Button, Badge, Alert and Toast in CSS Modules. The proving ground. It
  grows with the look: each thing the tool learns to carry is used somewhere in it.
- `fixtures/ui-tailwind`: the same four components styled with Tailwind's classes and
  the same tokens. A test reads both fixtures and holds that they give the same facts.
  A change to the look of `fixtures/ui` has to be made here too.
- `starter`: the playground's twenty components and their contracts, for someone to clone and use (0400). Button,
  Badge, Alert and Toast are the fixture's, byte for byte (a test holds it); the playground builds the other sixteen from here. Its contracts
  are committed; its setup names no Figma file. The playground's build syncs them with the stand-in
  and makes the docs site's Components page from them; a test holds that all twenty agree.
- `site`, `playground`: the documentation as pages, and the three surfaces side by side in
  a browser (0160). Neither is part of the tool: nothing in `packages` imports from them,
  they run the engine from `packages/core` and hold none of their own, and engine code
  that does not fit under the line cap does not go there.
- `docs/decisions`: numbered decisions, made by the owner, by his coordinator or, on his word, by the
  agent. The lines under nearly every title say by whom, and under many that he has not read or not
  confirmed it.
- `docs/demo-stage-1.md`, `docs/demo-stage-2.md`, `docs/demo-stage-3.md`: the demo the owner ran to end
  each of the first three stages, on the fixture. Stage 4's and Stage 5's, where the work stands
  (`docs/handoff.md`) and the launch plan (`docs/launch.md`) are kept out of the public repository; where
  they exist, read the handoff at the start of a session (`CLAUDE.local.md` says so too).
- `docs/beta-guide.md`: the one page a beta user gets. It was walked from clean folders outside the repo, with the
  CLI installed from the packed file. Change it when a step or a message it quotes changes.
- `README.md`, `docs/spec.md`, `docs/start-from-code.md`, `docs/start-from-figma.md`,
  `docs/start-from-both.md`, `CONTRIBUTING.md`: for an outside reader, once the
  repository is public. The start pages quote steps and messages as the guide does:
  change them with it. The license is MIT, by the
  owner's word of 2026-12-13 ("just MIT-licensed, open source").
- `GOVERNANCE.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `docs/proposing-changes.md`, `docs/releasing.md`, `.github/`
  (CI, the release workflow, issue and pull request forms), `.changeset/`: the project as a community one (2026-12-18).
  The three packages share one version and move together; a new `PROTOCOL` needs a changeset of minor or more, and
  CI holds that. Nothing publishes by itself: a release is a draft the lead publishes, and nothing goes to npm.
- `contracts/.base/` (next to a system's contracts): the last agreed copy the merge
  compares against. It is committed with the contracts.

## Before you change anything

[docs/internals.md](docs/internals.md) holds the traps, one note each. **Search it for the file, function, setup key or CSS
property you are about to change** (`grep -n 'render.ts' docs/internals.md`), and add new notes there, not here. The ones
that bite in any change:

- Run `pnpm build` after a change: the CLI and the plugin run from their `dist` folders. A build restarts the plugin in
  Figma, which breaks a draw in progress.
- Figma has to be in view for a draw. Run `pnpm loop` before you call a change to reading or writing done.
- A change to how CSS is read starts with a row in `packages/cli/test/cases.test.ts`.
- A change to the look of `fixtures/ui` has to be made in `fixtures/ui-tailwind` too.
- "0 differ" does not say a drawn set looks like the component: look at it, as a picture, beside the browser.
- A new reading changes contracts that exist: run `dsc status` on real folders, and say in a changeset what a user will see.
- A new message between the CLI and the plugin raises `PROTOCOL` in core's `protocol.ts`.
- TypeScript is pinned to 6.0.x. The plugin's port, `ws://localhost:9410`, is also in `packages/plugin/manifest.json`.
- Never put an address into the manifest's `devAllowedDomains`: the plugin stops in a running Figma.
