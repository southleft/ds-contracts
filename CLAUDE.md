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

## Things that will trip you

- TypeScript is pinned to 6.0.x. The React reader needs the compiler API, and TypeScript 7
  does not have one yet.
- The plugin talks to the CLI on `ws://localhost:9410`. That port is also in
  `packages/plugin/manifest.json`; change both or neither. A change to what the two say
  to each other raises `PROTOCOL` in core's `protocol.ts`.
- Never put an address (`ws://127.0.0.1:9410`) into the manifest's `devAllowedDomains`.
  Figma takes `localhost` there and no address: with one in it, the plugin stops in a
  running Figma, and it does not come back when the line is taken out. It has to be run
  again from Figma's menu (Plugins, Development, DS Contracts). Seen on 2026-12-06.
- `pnpm dsc` runs in the folder of the nearest `package.json`, not the folder you are in.
  That is why the loop's copy has a `package.json` of its own.
- Scratch copies of the fixture (`fixtures/ui/.tmp` for tests, `fixtures/ui/.loop` for the
  loop) must stay inside `fixtures/ui`, or React's types do not resolve. Both are ignored
  by git. A test copy names no Figma file and the bridge tests pick a free port, so the
  tests never reach Figma, also while the plugin is running.
- `dsc sync --apply` writes a new component for a contract that names none, only where the
  setup file has `code.create` (0039). `fixtures/ui/dsc.config.json` does not have it, on
  purpose: with it, the loop's eleventh step (contracts from Figma for components that
  are in code already) would find four files in its way. The loop adds the key to its
  copy for its thirteenth step, and the tests to theirs. The template is
  `fixtures/ui/component.template`. It imports the new component's stylesheet as
  `styles`, so it goes with `code.create.styles` (0040): a setup that names no
  stylesheet needs a template without that line, as the tests write for themselves.
- A new component's stylesheet is written once, when the component is (0040 to 0042).
  `declarationsOf` in `write-styles.ts` works out what each property is in each
  combination (`say` there), and puts it under the contract's own rules, or under rules
  of its own where those do not fit. `styleNew` in `sync.ts` keeps a declaration that a
  render reads back right in one of its combinations at least (0423); what is wrong
  after that is `By hand`. A change to either shows in the test that makes the four
  fixture components from their contracts alone.
- Tailwind is a devDependency of `fixtures/ui-tailwind` alone, at an exact version, and
  the engine does not know the word. Its stylesheet is not committed: `build.mjs` in that
  fixture makes `.built/tailwind.css`, and the test run calls it for each copy. The
  fixture names no Figma file, and its tokens and its picture are copies of
  `fixtures/ui`'s (a test holds that they are the same bytes).
- `fixtures/ui/dsc.config.json` names the Figma file the repo's own work writes to. The
  fixture itself holds no contracts: work in the loop's copy (`pnpm loop --prepare`).
- A write to Figma changes nothing but what it names. `packages/plugin/test` holds that
  with one check over everything of every layer, raw, before and after a write. When a
  pass is added that runs over a whole set after a write, that check has to stay green.
- `packages/plugin/test` runs the plugin's own code against stand-ins for Figma's nodes:
  plain objects with the fields the code touches. A new field the code reads has to be
  given there, or the test throws on `undefined`. Each case encodes what was seen in
  Figma for it; nothing but the live loop and a person checks Figma itself.
- `pnpm size` counts the files on disk in the source and test folders that git does not
  pass over (tracked, and new ones it would take), each once, and every line, also a last
  one with no line break. It cannot pass without counting: every folder the budget names
  has to give a file, and what it cannot list or read ends it with the name.
- `packages/core/test/sim.ts` stands in for Figma in tests. It encodes what we believe
  Figma does. Only the live loop checks that belief. Its node ids start again at 1 on
  every `simulate` call; pass a `counter` when a test changes one set more than once.
  Hand its sets over through `handed`, which puts each instance at the set its component
  stands in by now (0490).
- Figma has to be in view for a draw. With the file's window behind another window or
  another app, Figma runs the plugin so slowly that a first draw passes the bridge's
  wait: sync says `the plugin did not answer within 128 seconds` (the seconds it
  waited), and Figma goes on drawing. Reads still answer. Bring the window to the front
  before `pnpm loop` or a `sync --apply` that draws a set.
- The bridge waits 120 seconds for an answer, and for a write 2 seconds more for each
  variant it makes or draws (0066; `variantsIn` in `bridge.ts`). Figma takes about a
  second for a variant with its window in view. A new kind of write that makes or draws
  variants has to be counted there.
- The loop makes its "designer" changes through the plugin. Nothing here edits Figma
  through Figma's own panels, so that path is only ever checked by a person.
- `scripts/loop.mjs` and `bin/dsc.js` run the built CLI. Run `pnpm build` after a change.
  With "Hot reload plugin" on in Figma, a build that changes the plugin restarts it, and
  it connects again by itself.
- A last agreed copy can carry `relayed`: what the contract has only because sync passed
  it on from another side. `docs/design.md`, "How sync decides", says what it is for. For
  the look it holds one copy per side (`look.code`, `look.figma`), written as rules, and
  beside them `unseen` (options whose look code has not shown yet), `tree` (code's
  elements, 0472), `extra` (the layers that had no part at the start, 0471), `drawn`
  (what a designer's drawing was, 0461) and `tied` (the variable a layer itself has,
  where that one takes its value from the contract's, 0482). One that is missing says
  nothing: a copy from before has none.
- The fixtures ship their font, Inter (see the line on the fixtures' font below), so it
  is there on any machine. The tests also name Arial, which they take from the machine.
  On a machine without Arial every report of a component that names it starts with a
  line that says so, numbers measured from its letters read can't compare, and tests
  that pin a whole report or such a number fail.
- `packages/cli/test/cases.test.ts` is the table of ordinary CSS (decision 0049): one
  component a row. A change to how CSS is read starts with a row there.
- The look reader starts Chrome, Chromium or Edge headless, on a profile of its own that
  it removes again. It switches off Chrome's copy of its own app (`MacAppCodeSignClone`):
  with it on, browsers that start and close at the same time trip each other, and a test
  run failed about one time in ten. `code.browser` in the setup file names another browser. No browser
  means no look, and status, sync, check and a generate that writes a contract then end
  with code 1.
- A prop's default that code does not write in the component's parameters is seen in
  the look (0055): the plan of mounts ends with one mount for each such prop, the
  resting combination without it (`without` on the case). The renderer keeps those
  apart, in `bare` beside `mounts`, so nothing that walks `mounts` meets them. A stand-in
  for the renderer in a test has to do the same (`look` in `packages/core/test/raw.ts`).
- A system that sets its tokens on a theme, or needs a provider around its page, names
  that component in `code.wrapper` (0053). Without it every component is mounted bare,
  and no report says a wrapper is missing: the looks read are then not the looks in use.
  Neither fixture needs one.
- A look is compared over every combination of the contract's options and states, at
  most 6,000 (`COMBINATION_LIMIT` in core). Over that the component is blocked with the
  count. A contract paired with a set that has other props gets there fast: every prop
  of both sides multiplies, unless the contract keeps a prop on one side.
- `"reach": 2` at the top of a contract (0056) cuts its combinations to those with at
  most two props away from rest. The cut is made in one place, `cells(space)` in core,
  and everything that walks a contract's combinations goes through it: write nothing
  that makes the product of the options itself. The tool writes `reach` once, for a new
  contract whose mounts pass the limit of 6,000 (0202); a person changes it after. The
  mounts are planned around the rest the contract has (`nearOf`), not code's, and a
  default seen in the look (0055) moves it: code is then read a second time in the same
  run. The steps are counted in what code has (`awayOf` in core): an option only Figma
  has is none. A part that a true/false prop shows is held one prop nearer where the
  prop is off (`beyond` in `evaluate.ts`). No set is made in Figma that would have
  combinations beyond the reach, and nothing is added to one that has.
- `"only": "code"` or `"only": "figma"` on a part (0057) keeps it and the parts under it
  on that side. Each side walks its own parts: `partsOf(anatomy, side)` leaves out what
  the other side alone has, and the comparison gives that side no word there (`lacks`
  in `evaluate.ts`). Anything new that walks the parts for one side passes the side. A
  person writes it; the tool never does.
- `bindings.figma.layer` with a `/` in it is a path (0059). Three places in
  `figma-look.ts` know it: `layersOf` walks it, `pathOf` writes it, and `lost` keeps
  the tool from making a layer at one, or under one that is not there. The plugin and the stand-in walk a write's path
  a name at a time. A layer that has the whole name, slashes and all (a kit's `Icons / check`),
  is that layer: `layersOf` looks for it first, and `entire` in `planLook` keeps its name in one
  step of a write's path.
- A prop typed as one of its words, or a table whose every key takes one of the same
  words (a size for each screen width), is a choice of the words (0060). One place
  knows it: `classify` in `read-props.ts`, which gives the prop a `note` that
  `readComponent` puts under "Not carried" (the table is not carried). A number or
  true/false beside a table stays `an object or mixed type`, and a text beside one
  `content other than children`. A system read this way gets one more prop on most
  components: the combinations multiply, and more of its contracts get a reach (0056).
- A value Figma holds as a variable is a match where code has no token of the
  variable's name and the layer stands at the plain value the contract says (0061).
  Figma's look keeps the worth beside the name (`worth` on `FigmaLook`), and one
  place takes it: right after `figmaLook` in `evaluate.ts`, which changes Figma's
  facts before anything compares them and says so under "Not carried". It needs
  code's tokens, so it does nothing where code was not rendered. A stand-in layer in
  a test needs the value in `values` beside the id in `bound`, as the plugin sends.
- A new contract can get its reach after its first look (0056, point 10): `looks` in
  `sync.ts` asks `reachFor` again with the switches the look found, and reads code once
  more. A test that makes a big component afresh renders it twice. So does any new
  contract whose look draws true/false props as variants: `planOf` plans with the
  variants of the contract the look leaves, `atItsWidths` holds the mounts against
  that plan, and the second reading is decided from the contract as it was before the
  first.
- `figma.variables` in the setup file (0058) says which variable stands for which token
  where its code syntax in Figma names none. It is applied in one place, `withTokens`
  in core, which the CLI calls on every list of variables the plugin sends
  (`readFigma` and the answers to writes, of a set and of token values, in `sync.ts`).
  Core and the plugin never see the table: a new place that takes a file from the plugin
  has to call it.
- A line under "Needs attention" can stand for one combination or thousands. Count
  values from the "Facts" line of a report, never by adding up its lines.
- The rules of a look are unfolded and settled a field at a time, with the rules that
  set the field found first (`setters` in `rules.ts`). Keep a walk over rules out of a
  walk over combinations: on a contract with 1,153 rules it took more than nine minutes.
  Settling tries only the conditions that a combination still wrong matches
  (`conditions`). A combination nobody has a word on is told to `settle` as `"along"`,
  and takes what its options say elsewhere (0551).
- The plugin answers for the file it was started in. To read another file (the
  kit), bring that file's tab into view and run the plugin there (Plugins,
  Development, DS Contracts); else the report begins `Figma was not read: the plugin
  is open on another file`, and "Facts" counts the contract against code alone.
  Close it in that tab after.
- Figma does not load a page of a file whose tab is in the background. A read of a set
  on such a page ends with `Figma could not read it: Unable to establish connection to
  Figma after 10 seconds`, while sets on pages already loaded still answer. Bring the
  file's tab into view first. Read the top of such a report before its counts: with
  Figma not read, "Facts" still shows counts, of the contract against code alone.
- `"only": "code"` or `"only": "figma"` on a prop (or `"only": { "code": [...] }` for
  options) keeps it on that side (0054). The look's space then has two sides:
  `cells(space)` gives code's combinations and then Figma's other ones, `shows` says
  which side has one, and a side has no word (`never`) on the rest. Anything new that
  walks `cells(space)` for one side has to ask `shows`. A person writes `only`, but for
  a text that only a component in this one shows, which the tool keeps on code's side by
  itself (0167, 0559). The loop's step 17 writes a component of its own (`src/Tag`) into
  its copy for this and for 0055, and draws one more set.
- Every margin that shows is carried (0164), but for those the table of gaps in
  `docs/design.md` names ("Named gaps"), and an item's shift in the flow is told as
  margins too (0439). The reader's page alone knows it (`roomsOf`, `planned` and `inBox`
  in `render.ts`): even room between the items of a box is its `gap`, and uneven room is
  the padding of a box of its own around the item (the tag `margin`, 0141). A margin under
  zero at an edge comes off the parent's padding where that is as large (`ease`), and else
  makes the item's box that much shorter where it can (0444; `tuck` in `held`). A new
  contract gets such boxes; in one that exists a box is made only around an item the
  contract has one for already (`boxed` and `spaced` on the job, 0439, 0531). `ease` is
  asked of every contract: on one that exists it comes as a conflict, settled with
  `--prefer code`. A mount that leaves a prop or a text out decides no part, but for the
  room a text takes along as it goes (0236, 0569, 0576).
- What a field shows is words (0166): its value or the option chosen is the field's own
  text, and its placeholder is a part with the selector `::placeholder`. Read only for a
  new contract or one with such a part (`words` on the job, `window.dscWords`).
- An inner shadow starts inside the border in CSS and at the frame's edge in Figma
  (0165). The plugin adds the border to it as it draws and takes it off as it reads.
- A component inside another (0167) is a part with `component`, an instance in Figma.
  `nested.ts` in core holds every translation: an option as code was given it (`givenIn`),
  as an instance shows it (`shownIn`), as Figma is told it (`propertiesFor`). Code's side is
  told by the component React keeps with an element (`madeBy` in the page of `render.ts`),
  asked only for a new contract or one with such a part (`others` on the job). A component
  with others in it comes after them in a run (`nestedFirst` in `sync.ts`). A part with no
  selector is found by who made the element. Anything new that walks layers in the plugin
  has to leave out what is inside an instance (`within`: its ids start with `I`), and
  `sketch` goes before a read: Figma hands over an instance's component only when waited
  for. A contract that exists keeps its plain layers until a person writes the part or the
  contract is made again.
- A prop that takes another component is a slot (0168): `code.slots` in the setup file says
  which contract it is shown with, by the prop's name or `"src/Card.tsx:footer"`. The
  contract's prop has the type `{ "slot": "<id>" }`, and Figma gets a true/false property
  and an instance swap. A prop that takes the component itself (`renderIcon={Add}`) is one
  too (`bare` on the slot). Which contract it is shown with is a fact of the contract and
  of Figma, never of code (0552).
- A part that is a component has a `color` where that component has a drawing with
  `currentColor` (0169): the color around it, or `own`. `inkIn` in the plugin's `look.ts`
  holds an instance against its main component shape by shape. An instance that shows one
  color is read as a drawing too (0082, `shape`), so `planLook` asks the part which of the
  two it is. Figma refuses `isExposedInstance` on an instance with no property on anything
  in it. A drawing that is its component's own element reads width and height "fill".
- A component with no props gets a component in Figma with no properties (0170), where its
  contract says a look. It is said in `evaluate.ts`, not in `planFigma`.
- The gap of a box with fewer than two items in its line is read where a true/false prop
  brings the second (0171; `rooms` in `codeLook`), and `space-between` in a box that hugs
  and has a gap reads `flex-start` (`asShown`). Figma tells no gap while it shares out the
  room (`cant.gap`), so the write that ends that says the gap too (`planLook`). Whether a
  slot shows at first is no fact of code's (`sidesFor`). A set's picture shows nothing a
  property that is off would bring: to look at an icon, turn its property on by default.
- An item with an `align-self` of its own stands in the same box a margin gives it (0172;
  `moved` in `held` in `render.ts`), only where it is smaller than the room and the word is
  not where the others stand anyway (`stretch` and `normal` count as the start). Chrome
  answers `flow-end` here too.
- A field or a text area reads the size it is laid out at, whatever its placeholder
  (0177; `typed` in `codeLook`). What only a state brings is a part of a new contract
  (0178), and two options' marks with the same classes are one part with another drawing
  (0180; `alike` in `mergeFlip`). A gradient larger than its box is the piece that shows
  (0181). What `clip` cuts to nothing is not displayed, whatever its size (0183).
- The pictures are held a third way (0179; `alone` in `pictures.ts`): what stands out in
  one and has nothing near it in the other.
- A field added to `BOX_FIELDS` or `TEXT_FIELDS` is in no contract made before it. Where every
  side is at rest with it the contract is too, with no line in a report (0184; `learned` in
  `evaluate.ts`, and the one place in `sync.ts` that asks whether a copy is recorded). In a set
  the tool made, a layer at rest has no word on such a field while code has another value, and
  is given that (0438). The field needs a resting value in `RESTING`, or every component of
  every user reads `differs` after an update, its key in Figma in `RAW` (`figma-look.ts`), and
  its words in a new stylesheet (`WRITES` or lines in `say`, and `cssValue`, in
  `write-styles.ts`).
- A hidden layer out of the layout does not follow its frame back in Figma when the frame's
  size changes for a moment. `settle` in the plugin's `look.ts` puts such a layer back (0185).
- The reader's browser is started for a screen of two pixels to a CSS pixel (0186;
  `--force-device-scale-factor=2` in `FLAGS` in `render.ts`): told to the page alone it still
  cuts borders to whole pixels. The page goes on at one, so pictures keep their size. The finer
  screen moves a laid-out length by up to 0.03px, so `LAID` and `HAIR` in core's `look.ts`
  make a length that close to what was agreed the same length (0192; one loop after `wasCode`
  in `evaluate.ts`). A new field a layout gives a length goes into `LAID`.
- A border drawn outside its frame in Figma is an outline (0189; `worn` and `loosen` in the
  plugin's `look.ts`). One that takes no room in its layout, Figma's default, is an outline
  inside the edge where the part has no look yet (0191), and one not alike on all sides an inner
  shadow for each side that has a line (0554; `outlined` in `figma-look.ts`): the plugin says
  `roomless`, `ringed` in `evaluate.ts` decides, and a write to such a border has `own`. Where
  the contract has a border there it stays one. A frame with no auto layout is no case of it.
- Letters are smoothed the thin way while pictures are taken (0190), as Figma draws them.
- Layers of one name in one box are told apart by their place (0193): the second is
  `Item[2]` in `bindings.figma.layer`. `layerNamed` in core knows it, and the plugin's `named`
  uses it.
- A component in a new one has no class of the new one's stylesheet: its rules find it by its own
  `[data-scope="Badge"]`, several of one by which of those that are there it is (0208, 0558;
  `reach`), and what a slot is given by having neither this component's mark nor its neighbors',
  or by the parts around it where there are two slots (0194, 0552; all in `declarationsOf`).
- A component, or a variant of a set, is one drawing where it has no auto layout, nothing of its own that
  shows and nothing in it but shapes of one color, or paths in any colors and gradients (0195, 0417;
  `iconic` in the plugin's `look.ts`); rectangles and circles alone are boxes. A component that is only
  a drawing is written with the `svg` as its own element (`onlyDrawing` in `write-styles.ts`).
- A slot with no true/false property (0196; `swapOnly` in `contract.ts`) is always given something:
  required in code, and given in every mount (`always` on the code prop).
- A property with `=` in its name is one the tool made of a set's state property (0198;
  `withStates` in core's `figma.ts`): `State=Selected` is the option Selected, a true/false prop.
  It is applied to Figma's set as it comes in, and the plugin never sees such a name.
- Figma's `true` and `True` are one (0199; `switchOf`). What is written to a set keeps the set's.
- A new prop called `state` is `stateProp` in a contract (0200). Rules have the word for hover and
  the like, and a prop of that name takes no part in the look.
- What a slot of a component in another is given is a field of the part (0201): `"prop:icon"` is
  `false`, `true` or the id of a contract. Code's side is told by `fills` in `madeBy` in
  `render.ts`, Figma's by `swaps` on an instance.
- The states are asked of the page for all mounts at once (0202; `asked` in `renderJob` in
  `render.ts`): one question a mount, waited for each time, took most of a large component's
  reading. Anything new that is asked for every mount goes the same way.
- What a component in another has of its own ("own") is no CSS: a new stylesheet says the value
  that component's contract has at the options it is given there (0203; `its` in
  `write-styles.ts`).
- A layer whose constraint is SCALE has the place it stands at, and one that covers its frame is
  held to both sides (0205; `heldBy` in the plugin's `look.ts`).
- A new component gets its pictures as files beside it, and the contract names them
  (0206; `picturesNew` in `sync.ts`, `imagesOf` in the plugin's `read.ts`).
- The room a line keeps above and under one box alone in it is a margin box's padding (0218;
  `bodiesOf`, `tight` and `under` in `render.ts`): measured with the box as high as what is in it, or
  a least height is read as room. It is made only where the item has it in every mount that shows it,
  or the mounts would have other parts. In a font this machine lacks it holds within a pixel (`rough`
  on `CodeLook`).
- An empty box of one color cut to a polygon is a drawing (0230; `cutOf` in `render.ts`), with `data-cut`
  in its markup: that mark in a contract is what asks for such a reading again (`cuts` on the job). What
  else the page draws has the mark too: a mask (0271), `native` (0276), `ring` (0295), `glyph` (0312),
  `file` (an `img` that shows an SVG file, 0464) and `arrow` (a triangle of borders, 0513). In
  `mergeFlip` only an `svg` element is another element where its markup is another.
- A button told `display: inline` is `inline-block` (0231; `laysOut` in the page, and `read`).
- A first family that begins with `-` or `ui-` is never called lacking (0229): Chrome does not know
  `-apple-system`, and what stands behind it is what is seen.
- A ring drawn outside a frame stands under the parts and one inside over them (0221; `seat` in the
  plugin's `look.ts`). A frame with a drop shadow and no fill that clips needs the mask too.
- Figma still hands over a set by its id after it was deleted, with `removed` false (0227): a set
  counts only where a page is above it. A stand-in set in a test has to stand on a `PAGE`.
- The picture check shows a component as its set has it, in ways that are no facts: one that fills, where
  no width is declared for it, at its set's width, a slot at its stand-in's size (0225), what follows
  words in another font a little further along (0226), a component that is `position: fixed`, or
  `absolute` at a `top` or a `left` of 0, at its set's size (0228, 0415), no `outline: auto` (0222), and
  a component in the line as the picture of its line, where that is nearer to the set's height (0526).
- What a designer changed by hand inside an instance is named, not carried (0209; `changedIn` in the
  plugin's `look.ts`). A report that agrees can then still look different.
- An instance or a frame that hugs, with nothing in its layout to hug, reads the size it stands at and
  says `hugs` on the layer (0210). What stands in a slot reads "own" there, so a set with a stand-in of
  another height than the component's looks different in its pictures with "0 differ".
- Code can say one look in two words (0211; `also` on `CodeLook`): the contract's word stands where it
  is one of the two (`told` in `evaluate.ts`). Reach for it before changing which word code says: that
  would move contracts. `baseline` (0418), "hug" and "fill" (0426), an older order of parts (0424,
  0434), the width a line's styles state (0489) and a shadow with its empty ones (0245) are such
  second words. Where Figma has come to one of the two since it was agreed, code says that one (0533).
- A test that a rule of the project's own moves a size or a value at rest in a new component needs a
  rule with `!important`: `styleNew` says such a value once more where another rule took it (0423,
  0454).
- A picture that fills its box in another way than `cover` is a size and a place in percents (0214;
  `pieceOf` in core's `look.ts`, `cropOf` and `cropped` in the plugin's). Percents are of the box, so one
  box in two shapes has two values.
- A part that a prop shows and some options always have says so in `visible.always` (0216; `alwaysIn`
  makes it for a contract from Figma, `alwaysShown` is the one question everything asks).
- Where a part lies over the border of a box that clips, the writer says `clip-path: border-box` in
  place of `overflow` (0217; `edged` in `declarationsOf`), and the reader's page turns it back.
- A text that may be left out has a true/false prop beside it in a new contract (0236): its name in code
  is the text's with `?` after it (`hint?`), which no prop can have. `whether` and `textOf` in core's
  `naming.ts` make and read such a name, and everything that hands props to code asks `textOf` first:
  `taken` in `code-look.ts` is the one place that leaves the text out of a mount. `leavable` there says
  which texts get one, also one that is new to a contract that exists (0476), `readLooks` in `sync.ts`
  then reads the component again with it, and `askedOf` puts it back for a contract that exists. A
  mount without a text is told by its `flip` ending in `?`.
- A text gets such a property where its element goes (`gone` in `leavable`) or more changes without it (`turns`,
  0539: the prop is then a variant), and not where the component's other words stand in other elements then
  (`moved`). To see a set with the text off, write `"default": false` on `showHint` in the contract and sync: the
  picture check then mounts the component without the text. Turn it back after.
- A picture that looks different takes six times as long to judge as one that does not: the wait counts pictures
  (0238; `waitFor` in `render.ts`). A report with `not compared` has no verdict: never count it as right.
- How a row shares its room is read where a true/false prop takes away the last item that fills it, and the room after a
  text is told by the mount without the text (0239; `shares` in `code-look.ts`, `keeps` and `kept` in `render.ts`). Anything
  the page learns from a mount without a text has to hold for mounts with other props switched too (`dscRest`): else a
  prop that changes nothing reads as a variant, and no contract is written.
- A component in the line that holds words alone and shows a box somewhere is said with `line-height: normal` (0240;
  `painted` in `render.ts`), as are painted words alone in their line in a block (0564): a browser paints them so.
- The reader's page knows an element by its place (`path` in `render.ts`). In a mount without a text it
  is the place of its own in the same mount with the text (`whole`; `dscLike` says which mount that is).
  Anything new that holds elements of two mounts against each other goes through `path`. The box a margin
  makes has the classes of what is in it, and its tag, so its selector can be `margin.Field_hint`.
- A turn in the layout counts where both leave the same room (0233, 0583; `roomy` in `code-look.ts`): by 180
  degrees, a square by 90, or by any angle with margins that make up the difference (`spun` in the page of
  `render.ts`, said as no margins with `dsc-spun`; a new stylesheet writes them back as margins). Any other
  shape turned in the flow stands out of the layout in a box as large as it is, in a new contract (0586;
  `swung`). Figma's FILL on such a layer speaks of the frame's sides, not the layer's: `sizing` in the
  plugin's `look.ts` reads the size it stands at.
- `visible.always` can name a true/false prop drawn as variants, and a slot's picture is then given its
  stand-in there (0232; `pictured` in `code-look.ts`).
- A grid's one track that is as large as its content and packed (`place-content: center`) stands for its items
  (0234; `pack` in `lane` in `code-look.ts`). A shift of 1.5px passes the picture check: look at small marks.
- What can't be read of a part that no read side displays in a combination is left out of a report (0235;
  `nowhere` in `evaluate.ts`).
- A set drawn before a fix of the plugin's writing reads as a designer's change, and sync
  would then offer the old value to code. Put what Figma has into the last agreed copy and
  sync writes the contract's value. Never `--prefer code` over a whole folder for it.
- A picture is taken with the words the set has (`pictured` in `code-look.ts`): a text prop
  only code has is given no words, unless a component in this one says them (0167), and a
  combination only Figma has is left out.
- The pictures (0162) are asked for only where a component's facts agree, and only by
  `status` and `sync`. `pictures.ts` has the measure: `WAYS` and `SAME`. Before a limit
  there is changed, hold the new one against a set with words that are missing and one
  with light letters on dark: each limit was set by one of the two. The plugin and the
  CLI need one `PROTOCOL`: a plugin with another is turned away, and the report says to
  build and run it again.
- "0 differ" says the sides agree on what is read. It does not say a drawn set looks
  like the component: look at it, as a picture, beside the browser, before saying it
  is right. What is wrong mostly has its reason under "Not carried" or "Can't compare".
- Which elements of two mounts are the same one is asked in `mergeFlip` in
  `code-look.ts`, in this order: what one alone shows (its words, its drawing; 0537),
  its place among those that are always there where both mounts have as many of its tag
  (0440), all its classes, then the most classes in common. `stays` on it holds the
  classes it has in every mount, and its selector is made from those. What a prop
  brings and the styles do not display in that mount is no part.
- The reader takes the mounts back from the browser a hundred at a time (`PART` in
  `render.ts`): Chrome refuses one answer over a size. Anything new the page gives back
  for every mount has to come in parts too.
- A text part that hugs its width reads height "hug" in code, also in a row that
  stretches it (0070; the last lines of `asShown` in `code-look.ts`): told to fill, a
  text in Figma takes a fixed width, and `packages/core/test/sim.ts` does the same.
- A part out of the layout at `100%` reads "fill" only where it is held to both
  sides along that size (`held` in `sizedBy`), which is Figma's STRETCH. Else it is
  the size the browser laid it out at.
- A component that is not displayed in a combination is no difference (0070): right
  after `figmaLook` in `evaluate.ts`, Figma's `display` of the root is set to what
  the contract or code says, and "Not carried" has the count.
- A token's value is held once for a run, not once a component (0161): `holdTokens` in
  `packages/cli/src/tokens.ts`, what is decided in `packages/core/src/tokens.ts`. `sync.ts`
  calls it before any look is decided, since a changed value changes every look, and
  again at the end for the variables the run made. The last agreed values are in
  `contracts/.base/tokens.json`. A folder with no such file and a variable of another
  value reads a conflict. Of several variables of one name, the one a layer of the run's
  sets is bound to is taken, then one in the setup's own collection (`variableOf` in
  core's `tokens.ts`).
- `code.modes` (0161): the reader marks the page's root and everything around a mount and
  reads `TOKENS` again (`render.ts`). The look itself is compared at rest only; what an
  element shows in a mode beside what its tokens give there is named under "Not carried"
  (0484; `SHOWN`, `themed`). A collection whose first mode is one of `code.modes`, or whose
  first mode when it was last agreed now stands further back, is not compared: a person is
  told (0480; `tokenDecisions` in core).
- A stylesheet under `code.styles` that git passes over, in a folder git does not
  pass over, is one a build made (0073; `built` in `loadConfig`, one call of git).
  `bundle` in `render.ts` reads no look where a script of the component's bundle is
  newer than it, unless the file was changed since this run began (`STARTED`): the
  run's own writes. The tests' copies are in a folder git passes over whole, so
  nothing there is ever taken for built; a test gives `built` itself, with file
  times set in the past.
- `generate` writes no contract for a component that does not render (0075; one
  line after the first `readLooks` in `pass`): it would have no look, no state and
  no reach, and a contract is never made again. Where the reader could not read
  (no browser) the contract is written as before.
- `code.define` (0074) and `code.svg` (0076) go to the bundle in `render.ts` and
  nowhere else. An `.svg` a script imports as a component is in the bundle under
  the namespace `dsc-svg`, so it is no picture of the bundle: anything that walks
  `metafile.inputs` for files has to leave that namespace out. The words the page
  gives for an error are put into the setup's words in one place, `plain`.
- The tests' render keeps what it read by the sources and the setup keys that
  change a render (`render` in `packages/cli/test/run.ts`). A new key of
  `RenderOptions` has to be in that key, or a test gets the look of another setup.
- A token Figma has and code does not is written with a new component (0077), in one
  place: `tokensNew` in `sync.ts`, called before `newComponent` with the first look
  of each such component. It takes `worth` of the evaluation (token to the field it
  was read for and its plain value), asks the setup's stylesheets by their text
  whether the token is there, and puts the file among `config.code.styles` for the
  rest of the run. `tokenOf` gives a variable's name with `-` for `/` and a space. For a
  component that exists `furnish` writes it first (0483).
- A part whose layer a drawn variant does not have reads `display: none` there
  (0078; `absent` in `figmaLook`). Where the contract or code says the same,
  `decideLook` takes the part out of `undrawn` for that combination and gives Figma
  no word on its other fields (`absent` beside `never`), so no layer is made; the
  order of layers leaves it out too (`due` in `layerFor`). Anything new that makes or
  orders layers from `undrawn` gets this for free; anything that walks the parts of
  a variant itself has to ask `undrawn`.
- A layer a designer deleted in one variant is their change (0078), as one they
  hid: the contract takes `display: none` there, and `draw` in `evaluate.ts` takes
  the part out of `undrawn` once the contract this leaves says so. Absence says
  that where some variant has the layer, or the part had one when the sides last agreed
  (`somewhere` and `had` in `figmaLook`, 0469): a part that never had a layer is not
  drawn yet, and is drawn. One a designer moved is found where it stands, by the tool's
  mark (`moved` in `layersOf`, 0470).
- The browser answers `flow-start` and `flow-end` for `flex-start` and `flex-end`
  (`PLACED` in `code-look.ts`). A word of the browser's that is not there reads
  can't compare, and a new stylesheet's rule for it is then left by hand.
- A new stylesheet writes a hover rule as `:hover:not(:active, [data-disabled="true"])`,
  each where the contract has that state (`alone` in `declarationsOf`): the reader
  presses with hover on, so a plain `:hover` rule would speak over what the contract
  says for the press.
- A rectangle or a whole circle a designer drew is read as a frame with no auto layout
  and nothing in it (0079, 0417; `boxed` in the plugin's `look.ts`), and a straight line
  as a box as thick as it (0557; `ruled`): a Proxy over the node answers `type`,
  `layoutMode`, `clipsContent` and `children` itself. The layer says `shape`, and
  `planLook` writes nothing to one: the part is named as a problem. The plugin's own
  writes take a frame, a text or an instance only.
- A frame with no auto layout reads its size in pixels, and a layer in one reads
  as out of the layout (0081; `out` in the plugin's `readLayer`). A frame that
  hugs nothing the tool reads (an instance that is no part, or nothing) reads the
  size it stands at (0080; `hollow` there), as `sized` in `code-look.ts` does for
  code. Both are read only: `lift` and `place` still move a layer only inside an
  auto layout. `packages/core/test/sim.ts` encodes neither.
- A drawing a designer made is read with its markup (0082, 0417). `sketch` in the
  plugin's `look.ts` asks Figma for the SVG of each before a set is described, into
  `drawings`, where `readLayer` looks. It is emptied at each call, so `sketch` and
  `describe` go together. Figma gives no markup for a hidden layer: it comes from the
  same outlines elsewhere, or is traced from the shapes (`traced`). Such a layer is
  `type: "icon"` with `svg` and `shape`: nothing is written to it. It is still the
  drawing that was agreed on while its print holds, whatever its markup (0461; `printOf`
  there, `samePrint` in core). Where the print is another, its markup is asked
  (`sameShapes`). `asDrawn` in core puts the markup as code shows it into the contract
  after a new component's first render. A stand-in node in `packages/plugin/test` that
  is to be a drawing needs `exportAsync`.
- A length token is told by whether a margin takes its value (`TOKENS` in
  `render.ts`), not a width: a width takes no length under zero, as a tighter
  letter-spacing has.
- A frame the plugin makes starts at no size (0083; `sizeTo(next, 0, 0)` in `reach`
  in the plugin's `look.ts`): Figma makes one 100 by 100, and a frame that hugs
  nothing keeps that.
- A frame that turns from a row to a column swaps the two sizes of every layer in it
  in Figma, and its own two. `drawFrame` in the plugin's `look.ts` gives each its own
  back (0273), and the stand-in frame in `packages/plugin/test` swaps as Figma was seen
  to; `packages/core/test/sim.ts` does not encode it.
- A part whose element is not there in a mount, and is in another, reads
  `display: none` there (0084): `codeLook` puts a copy of the element from the nearest
  mount that shows it (`near`) into that mount's places, hidden (`ghosts`). A part a
  true/false prop shows, and what is in it, gets none (`propped`): a layer a property
  shows cannot be hidden in Figma. A new contract gets a part for what one other
  option brings (`mergeFlip` with no prop), where a class of its own tells it apart, or
  its place where every other element of its tag has one (0287, 0537).
- A text whose element shows another text prop's words in a mount is not there for
  this part (0085), only where the contract has a part for that prop on the same
  element (`others` in `codeLook`, which takes the place away so the lines for 0084
  do the rest). `also` on a seen element holds the other words it shows; `partOf`
  gives each a part with the same selector, or in a new contract with none where the
  element is a box or the component itself (0578). One with the selector has the
  element's `visible` where its words never show with that prop off (0539).
- An element out of the layout, a pixel wide and high at most, and clipped is given as
  not displayed by the reader's page (0086; `unseen` in `read` in `render.ts`): what a
  system keeps for a screen reader. Nothing in core knows it, so a stand-in look in a
  core test has to say `display: none` itself.
- An element in the line that holds blocks is a column (`stacks` in `code-look.ts`),
  also with one box in the line between two blocks, where it has no words of its own.
- The run that makes a new set says to look at it, under "Written" (0087; `look` in
  `report.ts`, told by the words of the line for the set). A test that pins a whole
  "Written" section of a first draw has that line too.
- A change that lets code say what it could not before turns up on a contract that
  exists as a conflict ("have not agreed on it before"): the contract took Figma's
  value at the end of the draw, and code has no last agreed copy there
  (`mergeLook`). Before building such a reading, run `dsc status` in a real folder
  with the new build. `--prefer code` settles it.
- `code.plugins` (0093) names a script that exports the project's own esbuild
  plugins. `renderLooks` in `render.ts` loads it once and puts them before the
  reader's own; `loadConfig` holds that it is a file in the folder. The tests'
  render keeps what it read by this key too. A plugin of the project's that builds
  a file itself (vanilla-extract) prints its own errors to the terminal.
- A part that fills a box that hugs reads "hug" where the box has other parts that
  do not fill and none is as large (0094; `loose` and `makes` in the loop over parts
  in `codeLook`). `loose` holds the parts whose size is given by what is in them:
  those that hug, and those that fill one of those. A part alone in its box stays
  "fill": three rows of the case table hold that (L02, L19, L25).
- Figma draws a gap under zero only as deep as the thinner of the two items: a
  column of 20px boxes at -5px is 50px deep, and with the outer two at 0px it stays
  20px. `spacing` in `code-look.ts` reads such a gap as can't compare (0095, `deep` on a
  pair); `packages/core/test/sim.ts` does not encode it.
- A part found by its place (`:nth-of-type`) is counted among the elements that no part
  beside it finds by a class, by words or by a drawing (0537), and is not there in a
  mount where that place is another part's (0096): the lines before the 0084 ones in
  `codeLook` put a "can't" at its place and at the places of what is in it, and 0084
  does the rest.
- A box whose every element is not displayed, or out of the layout with a side
  that is read, reads the size it is laid out at (0097; `out` in `sized`). It asks
  what `lift` in the plugin asks: one side with a distance.
- A turn is `rotate` on a box and on a drawing (0100), in degrees clockwise. `shift`
  in `code-look.ts` gives the turn as its third number beside the shift: a turn about
  another point than the middle (`transform-origin`, which the page now gives) is a
  shift there, so everything that reads a side gets it. Figma turns a layer about its
  top left corner and counts the other way: `corner` and `turn` in the plugin's
  `look.ts` turn it about its middle, `placeOf` reads the sides it has before the turn,
  and `place` sets it upright, places it and turns it again. The plugin's value is
  `turn`; a stand-in frame needs `turn: 0` (`sim.ts`) or `rotation: 0`
  (`packages/plugin/test`). On a contract that exists a turned part comes as a
  conflict, settled with `--prefer code`. Figma gives a turned layer's numbers a hair
  off (`-4.000000001943272`): the loop's step 2 holds the Toast's mark to a hundredth.
  That step also pins the Toast's layers by name, so a new part in a fixture has to be
  added there.
- A set's picture shows its variants and nothing a true/false property shows: read such
  a layer through the connector, or it is not looked at.
- A margin in pixels of a part out of the layout is in the side that places it (0101;
  the last lines of `inset` in `code-look.ts`), and `placed` beside `spent` takes it
  out of "Not carried". What a transform scales to nothing is not displayed (0102; one
  line in `read` in `render.ts`, which also gives it no transform): nothing in core
  knows it.
- A part out of the layout with neither side stated along a pair has the place the
  browser gave it (0103), and what lies wholly outside a box that clips it, out of the
  layout, is not displayed (0104, 0296). Both are said by the reader's page and nowhere
  else (after the stated values in `read` in `render.ts`, and beside the line for 0102):
  a stand-in look in a core test has to give `top` and `left`, or `display: none`,
  itself. On a contract that exists the places come as conflicts, settled with
  `--prefer code`. The place is given only in a box with a position of its own, and the
  page gives one to a box of the component's where that moves nothing else (0441). What a
  flex box or a grid puts in the middle stands at `50%` (0442). Anything the page says
  from where an element stands has to be the same in every mount. A part that is not
  displayed gets its place too.
- A size or a side in percent is the pixels the browser gave, where the box it is of is
  set in pixels (0107; `set` in `read` in `render.ts`) or fills, up to a mount shown at
  a declared width (0125; `room` beside it). The reader's page alone says so: a stand-in
  look in a core test has to give the pixels itself. `100%` and a side at `50%` stay as
  stated, for "fill" and for the middle. With no declared width the percent stays can't
  compare. On a contract that exists the pixels come as conflicts, settled with
  `--prefer code`.
- A class component is read by the props its constructor takes (0127; the last
  signature `locate` in `read-props.ts` tries). It has no parameters to find a
  default in, so each default is seen in the look (0055, 0119).
- The focus state is asked of the first field in a component (an input, a select,
  a text area, an element with the role of one), and the component's own element
  is told the focus is within it (0128; `FOCUSED` and the loop over `forced` in
  `render.ts`). With no field it is asked of the component's own element. Read the
  record before widening `FOCUSED`: a button in a component is another control, and with
  buttons in the list the fixture's Alert and Toast gained a focus state. On a
  contract that exists, a component with a field gains the state (`only in code`;
  `sync --apply` adds the variants). Neither fixture has a field: a row of the
  case table's file holds this.
- A true/false prop whose written default is `null` or `undefined` has no default
  (0129; the line for `absent` in `readComponent`): it is left out at rest (0121).
  Where `false` is a third look, that look is not read: it is in the known limits.
- One inline item alone in its box, where the box has no words of its own, is a row
  whatever its `vertical-align` (0130; `runs` in `code-look.ts`), and in a `button`
  it stands in the middle, but for one on its baseline in a button no higher than its
  line (0445). A background shown once at a size or a place of its own is a box
  `::picture` of its own (0135, 0409, 0568), and a gradient that repeats is written out
  (0364, 0573). Any other size or place that Figma has no word for reads can't compare
  (0131), and the report says it in its first lines: `report.ts` lifts the words of
  core's reason, so the two wordings go together, as for each reason in its list.
- Figma draws the drop shadow of a frame with no fill from the layers in it, and none
  around the box. The plugin puts such shadows on the rectangle it already draws a
  spread on (0132; `apartOn` in the plugin's `look.ts`), where the frame does not
  clip. Compare a set with a page of the same background, or a card that is not drawn
  goes unseen.
- Figma takes a least or a largest size only on a frame with auto layout or in one.
  `drawFrame` in the plugin's `look.ts` writes none elsewhere and `readLayer` reads
  can't compare there; the stand-in frame in `packages/plugin/test` throws too.
- A reversed row or column (0105) is told by `reversed` in `code-look.ts`: `flow` gives
  such a box's items in the order they stand in, the word for `justify-content` is
  flipped, and `stacking` turns the parts in the flow round. A frame drawn while its
  direction was can't compare has no auto layout, and nothing gives it one (0081): remove
  the set through the plugin and draw it again from a contract made again.
- A text trimmed to its capitals is `text-box` on a text (0098). The reader's page
  says it (`trim` and `capped` in `render.ts`): core sees only the style, so a
  stand-in look in a core test has to give `text-box` (`raw.ts` does). Two empty
  elements that are the trim are no children of the page's answer (`walk`). The
  plugin reads and writes `leadingTrim`; a stand-in text node without it reads
  can't compare. Figma gives a trimmed text a whole number of pixels: 14px Inter
  is 10 high, 12px is 9, 16px is 11 (seen on 2026-12-12).
- A component that takes another element through `as` has a generic call signature
  first: `locate` in `read-props.ts` takes the first that is not generic, and
  `classify` reads `children` typed `any` as text (0089). `as` is then a prop of one
  word, for `code.attributes`.
- A box part with no part under it reads the size it is laid out at where it would
  read "hug" (`bare` in the loop over parts in `codeLook`): its elements have no part,
  so the frame in Figma hugs nothing and keeps the size it was made at.
- `code.samples` in the setup file (0092) says what an attribute is mounted with.
  `loadConfig` puts its names among `code.attributes`; `jobOf` in `sync.ts` gives a
  job the ones its component declares (`given` on the job, from `notCarried`), and
  `bundle` in `render.ts` turns the path of a picture file into its bytes and adds
  it to the bundle's `paths`, so the contract names the file. Nothing in core knows
  the key but the job's `given`.
- A text, a number or true/false that a component's file exports beside the
  component does not make its CSS Module another's (0091; `plain` in `ownSheets`).
- `code.styles` takes a pattern (0071), resolved once, in `loadConfig`: everything
  after it sees files. A path from a site's root in a stylesheet (`/assets/a.woff2`)
  is found by the `dsc-site-root` plugin of the bundle in `render.ts`.
- A prop typed as its words or any other text (`"sm" | "md" | (string & {})`) is a
  choice of the words, and a choice with `inherit`, `initial` and `unset` among its
  words is a CSS property handed through and no prop (0109; both in `classify` in
  `read-props.ts`).
- A component the browser did not finish in time is its own fault (`own` on the
  answer in `renderLooks`), so `generate` writes no contract for it (0075, 0110), and
  with more than a hundred mounts the line says the number and to cut props. `dsc
  init` names a PostCSS setup file it finds (0110): the reader's bundle does not run
  PostCSS, and a project's script under `code.plugins` does (the guide has it). Such
  a script reads the file from the disk, so a trial's text stands in one beside it for as long as
  the script takes (0246; `seeing` in `render.ts`): `.dsc-trial-…`, removed at once. A stylesheet is told by
  `SHEET` and `MODULE` in `swap.ts`, never by `.css` alone. Sass's own forms (`&--big`, `#{…}`, an `@include` in a rule)
  are read in `rulesIn` in `add-lines.ts`, and a line comment is taken out by `uncommented` in `swap.ts`.
- A grid's one column in a box that states `fit-content` (or `max-content`,
  `min-content`) for its width is the box (0111; one condition in `lane` in
  `code-look.ts`).
- The items of a flex box stand as their `order` says (0112): `ranked` in
  `code-look.ts`, used by `flow` and by the order of the parts in `stacking`.
  Anything new that asks where an item stands goes through `flow`.
- Figma refuses "hug" for a text in a frame with no auto layout (`resize` in the
  plugin's `look.ts`); the stand-in text in `packages/plugin/test` throws too.
- The order of a box's parts (`z-order`) is told in `stacking` in `code-look.ts`, from
  where their elements stand in each mount a part is read from (0473). A part's place in
  the box (`at`) and its `order` (`rank`) are two numbers: an order that leaves the
  items as they stand in the markup has to read "auto". Where a mount did not come back
  the order is can't compare (`unread`), and at the edge of a reach it is not held
  (`beyond` in `evaluate.ts`). What holds what is placed in it, as a box with a position
  does, is one list, `moved` (0395, 0434). The order asks it too, and also an opacity
  under 1, a blend mode and `isolation: isolate` (`apart` in `stacking`). An order is held
  against the parts a side has and displays (0251, 0424; the loop after `alias` in
  `evaluate.ts`).
- `code.props` in the setup file (0113) names props to read though they are
  declared outside the project (`checked` from React's types, a package's props).
  It goes into `keep` of `readComponent` in two places (`readCode` in `sync.ts`,
  and `cli.ts`) and nowhere else. A config object made by hand in a test needs it.
- A frame that hugs, with every layer in it filling, is as large as the layer set
  to fill last. `settle` in the plugin's `look.ts` sets them to fill again by depth and
  then from the smallest to the largest.
- A prop that only some shapes of a union props type have is read as one that may be
  left out, where the shapes agree on its type (0069): `locate` in `read-props.ts`
  adds them after the shared ones (`some`), and TypeScript keeps no order of the
  shapes, so nothing there may depend on which shape comes first.
- A prop that takes a text, a number and true/false alike is content (0068):
  `classify` in `read-props.ts` makes it a text prop. A prop meant for an icon gets
  the sample text too, until it is named in `code.attributes`.
- `ref` and `key` are never a prop, also where a system declares them among its own
  props: `classify` in `read-props.ts` says so first. React refuses a render that is
  given a text for `ref`.
- A text prop whose contract `default` is words of someone's own is mounted with
  those words (0099): `shownWords` in core puts them on code's prop (`shown`), called
  in one place, `readCode` in `sync.ts`, and `marker` in `code-look.ts` gives them to
  everything that finds a prop's text. The tool's own words (`defaultFor`), words a
  page would not give back as they are, and words two props share keep the sample
  text. A component whose code states a default for a text prop is read with it.
- A component is mounted once more, at rest, without each text prop that is no words
  by default, written so or left out (0108, 0114; the last lines of `bare` in
  `renderPlan`). Where more changes without the text than its own element (0539), a new
  contract has a true/false prop that draws it as a variant. One that exists keeps what
  it has, and `wordless` in `code-look.ts` says so: `mute` on the work, a line at the
  top of the report, no difference. Such a mount is told by its `without`, which starts
  with neither `*` nor `=` and is not in its `values`. A stand-in look in a test that
  gives no such mount says nothing.
- An entry of `code.attributes` with a component's file and a colon before the
  prop's name (`"src/Card.tsx:bg"`) holds for that component alone (0133; the one
  line in `readComponent` that asks the list). So does one of `code.samples` (0413).
- A prop that takes one of its words, a list of them (`Array<V | null>`), or a
  table whose keys take a word, a list or a table again is a choice of the words
  (0136; `worded` and `within` in `classify` in `read-props.ts`, which follow a type
  that holds itself once). The prop still has to take a bare word. The line for a
  table names its keys in the alphabet's order, six at most: TypeScript's own order
  of a mapped type's keys changes with what else the run read (0123).
- Figma takes no dot in a variable's name. `variablesFor` in the plugin's `look.ts`
  names the variable of such a token with `_` for the dot, in the two places that
  ask for the name (0137); its code syntax keeps the token, and reads find it by
  that. A stylesheet has a backslash before such a sign: `propertyOf` in
  `write-styles.ts` writes it, and `tokenOf` in core takes it out (0427, 0550).
- A drawing has a field for which drawing it is in a combination (0139, `drawing`). To
  try a set without touching the one that exists, set its contract and its last agreed
  copy aside, generate under another set name (`#Alert=TryAlert`), draw, look, remove
  the set through the plugin and put the two files back.
- `code.states` (0144) is read in `config.ts`, and one loop beside the forced
  states in `renderJob` sets the named attributes on the elements the state is
  asked of; the tests' render keeps what it read by this key too. A line whose
  dashes leave none of it drawn is left out of a drawing's markup (0145;
  `undrawn` in `svgOf` in the page of `render.ts`). An empty box that fills a
  box that hugs is the size it is laid out at (0146; `lone` in the loop over
  parts in `codeLook`).
- What a stylesheet draws alone in a box with a height of its own, with a margin
  or a shift, is said as out of the layout at its margin, with its margins as
  none and its box given a position (0147; `alone` in `read` in the page of
  `render.ts`); core tells the shift with the sides, as for any part out of the
  layout (0100). Where the box has no padding, and what is drawn is as wide or as high
  as the box plus or less a length in pixels, it is held to both sides (0575).
- A grid whose named areas are rows is said as a grid of one column (0148;
  `areaRows` in the page of `render.ts`), and `rowBox` in `walk` makes a box
  with the tag `areas` for a row of several areas, given as 0141's box is
  (`boxed` on the job: a new contract, or one with a part for such a box).
  Anything new the page says of a grid's items has to ask `areaRows` of the
  grid. The inner shadows of a frame with no fill go on the rectangle the plugin
  draws shadows on, also where the frame clips (0149; `apartOn`).
- Hold a new row of the case table against a drawn set once, as a picture: a passing row
  and "0 differ" do not show a part that is drawn twice.
- A folder's index that ends in `.mjs` or `.mts` is found (0150;
  `resolveExtensions` in `bundle` in `render.ts`, the bundler's own list and
  then those two). More than ten props not carried for one reason are one line
  (0151; the fold is in `readCode` in core's `code.ts`).
- A variable whose kind is not the kind of a token's value is not the token's
  variable (0152): `way` in `planLook` and `variablesFor` in the plugin both ask
  it, and one of the right kind is made in the tool's own collection. Figma
  holds a name once in a collection, not once in a file; the stand-in in
  `packages/plugin/test` does the same.
- A layer of a background that is `none`, or `0px` or `0%` wide, draws nothing
  and is left out (0154; the filter at the top of the loop in `gradients` in
  `code-look.ts`). The other layers keep their own place in the lists of sizes.
- A size or a side stated as `calc`, `clamp`, `min` or `max` with a percent in
  it is the pixels the browser gave wherever a plain percent would be (0155;
  the one test in `read` in `render.ts` that 0107 and 0125 use), and a `clamp`
  laid out at its middle value is that value anywhere. Nothing in core knows it.
- A contract made again loses what a person wrote into the old one (a prop's
  `"kind": "VARIANT"`, `only`, `reach`), and no line says so: the new set is
  "all in agreement" with fewer variants. Carry the hand edits over before the
  set is drawn.
- Figma scales the shapes of a frame given another size and leaves each stroke
  as wide as it was. `resize` in the plugin's `look.ts` scales a drawing's
  strokes with its width (0156).
- The last item of a grid's one row or column that stands at the start of the room
  that is left hugs, and the grid is a row or a column (0159; `starts` in `lane` in
  `code-look.ts`). Any other item narrower than its track leaves the grid no
  direction, but for one with a size of its own at the start of a track of pixels (0356).
- What a stylesheet draws alone in a grid that places it in a column by a line
  stands after the columns before that line (0157; `track` beside `alone` in
  `read` in the page of `render.ts`). What `alone` says is out of the layout,
  where "100%" is of the whole box, so a percent or an unstated size is given as
  the pixels laid out. A stated size stays: the browser's own number for it is a
  hair off (11.98px for 12px).
- An update of the packed CLI in a folder that has it: `npm install` keeps the
  old one where the file's name and version are the same. Remove
  `node_modules/@dsc` and install the file by its path.
- The plugin's menu item sometimes starts nothing, with no error, while Figma is behind
  another app: bring Figma to the front first.
- A float whose margins take back its whole width (a check box pulled into its
  parent's padding by a margin under zero) is said by the reader's page as out of
  the layout: `position: absolute`, the side it floats to at its parent's padding,
  `top` where the browser put it, and `position: relative` on its parent (0134;
  `adrift` in `read` in `render.ts`). Nothing in core knows it: a stand-in look in
  a core test has to say the position and the sides itself. Any other float is said out
  of the layout at its place, or as an item of a row with what is between the floats,
  where nothing that shows moves by that (0522). Words that run around one leave their
  box no row and no column.
- Every text prop is mounted with a sample text made from its name, so that the look
  finds the element that shows it. A prop that is an attribute (`href`) is changed by
  that. `code.attributes` in the setup file names such props (0063): `readComponent`
  takes the list and does not carry them. The tool names none itself: `type` is an
  attribute in one component of the second system and its color in another.
- `children` that a component gets from React's own types is read only where the
  contract has a prop bound to it, or the contract is new (0064): `readCode` in
  `sync.ts` reads it, `lent` on the work marks a new contract's try, and `readLooks`
  drops it and renders again where no mount shows its sample text (`showsText` in
  core). A test that makes a contract for a component with an `<input>` or nothing
  shown renders it twice.
- `figma.fonts` in the setup file (0065) names the family Figma draws for one it does
  not have. Core never sees it: `asFigma` in `sync.ts` applies it to what is sent to the
  plugin, `asCode` to what comes back, and `swap` to the Figma look of a last agreed
  copy as it is loaded. Token values have it where they are written and in `holdTokens`
  (`shared`, `stale`). A new place that takes from or sends to the plugin has to call
  them.
- Where two or more option props have no default written, the plan of mounts ends
  with one that leaves all of them out (`without: "*"`) and one for each option of
  each with the others left out (`without: "*" + the prop's name`, 0119), in place of
  one for each prop. `seenDefaults` takes the option that alone looks like the first,
  the first of several, and then goes on as 0090 did where those defaults do not give
  that look. The rest of a new contract can move twice, so `looks` in `sync.ts`
  reads code up to three times: its fourth turn blocks the component. A mount of
  0108 is told by its `without`, which starts with neither `*` nor `=` and is not in
  its `values`.
- A true/false prop that may be left out and has no default written, or one that is no
  plain `true` or `false` (0538), is left out of a mount where it is at rest, and given
  as true where it is on (0121): `absent` on the code prop, set in `readComponent`, asked
  in `renderPlan` (`mount`, and the mounts given `false`, 0279) and in `trueByDefault`. A
  stand-in prop in a core test that is to be mounted as false has no `absent`.
- What `visibility` hides reads `opacity: 0` (0122), said by the reader's page and
  nowhere else (beside the lines for 0102 and 0104 in `read` in `render.ts`), and
  not where an element in it is visible again. A stand-in look in a core test has
  to give the opacity itself.
- A part that a true/false prop shows is read with the prop on (`flipOf` in
  `codeLook`), but not where the contract draws the prop as a variant (0124):
  then it is read in each combination's own mount, and 0084 hides it where the
  prop is off (`switches` in `codeLook`, and `brought` in `evaluate.ts` leaves
  it out). A text whose element has no words of its own in a mount is not
  displayed there: for a text in its box's element the copy that stands in is
  kept in `mum`, and `asShown` says "none" for it, since such a text else reads
  "shown" with its box.
- Among options that look like the component with a prop left out, the default
  is the one the contract has (`kept` of `seenDefaults`, from `restOf` in
  `evaluate.ts`), else the first.
- Options the reader cannot follow to the order they are written in (a type made
  with `Exclude`, a word each shape of a union props type gives) are in the
  alphabet's order (0123; the last line of the enum branch in `classify`).
  TypeScript's own order changes with what else the run read.
- An empty word among a prop's words is no option (0120; `values` in `classify`).
  A prop that, left out, looks like none of its options gets the word `none` (0263).
  Only where `none` is one of its words already do the first lines of a report say it:
  `report.ts` lifts core's reason, so the two wordings go together.
- A text cut off after one line with an ellipsis that is narrower than its words
  reads the width it is laid out at (0118; the line for `OVER` in `size` in
  `code-look.ts`). Any other part narrower than what is in it stays can't compare.
  On a contract that exists the width comes as a conflict, settled with
  `--prefer code`.
- A dry run that would draw a new set names the families the file cannot use
  (0117; one line after "then draw the look" in `sync.ts`, from `fontsOf` and the
  fonts the read brought): the look of a new set is planned only once its variants
  exist.
- Figma gives a frame's fill that is bound to a color variable the variable's own
  opacity: bound to a variable at 6%, the paint reads back at 0.06 whatever was
  written. A text's paint stays at full opacity. `whole` in the plugin's `look.ts`
  takes both for bound, and holds the first against what the variable is worth for the
  layer (`known`, filled by `learn`).
- A box with nothing in it never reads "hug" in code: it is the size the browser laid
  it out at (`sized` in `code-look.ts`, around `sizedBy`). A frame in Figma that hugs
  nothing keeps the size it was made at. `packages/core/test/sim.ts` does not encode it.
- `packages/cli/package.json` has core under `devDependencies` on purpose: it is
  bundled into `dist`, and as a dependency the packed CLI could not be installed.
- The run that draws a set ends by giving the contract what the drawn layers have
  where it says nothing (the last lines of a round in `sync.ts`), and decides once
  more. A field code cannot state has a value in Figma once drawn: no border, or a
  place (Figma holds a layer that is out of the layout to a side, at 0, along a pair
  the write named no side of; the stand-in does the same). Left to the last agreed
  copy alone, the contract read "at rest" there (0019) and differed from Figma's 0px
  in every later run.
- The plugin keeps fourteen notes in the Figma file, as plugin data: `dsc` on a set it
  made, `dsc-names` on a set sync or Paste wrote to (the names it was written under),
  `dsc-pending` on a variant it made and has not drawn yet ("blank" while it is still
  the gray placeholder, whose gray and corners go before it is drawn), `dsc-part` on a
  layer it made or wrote to, `dsc-icon` on a drawing it made from an SVG and on the
  shapes in it that take the text color, `dsc-drawn` on a drawing it made (the markup it
  was made from), `dsc-print` beside it (what its shapes were then, 0461), `dsc-ring` on
  the frame it draws an outline as, `dsc-place` on a layer whose distance to a side came
  from a variable, `dsc-shade` on the rectangles it draws a frame's shadows on,
  `dsc-mask` on the rectangle it clips a frame with where the frame also has an outline,
  `dsc-grade` on a frame with a gradient it wrote to run to a corner, `dsc-pen` on a
  text whose underline it drew (what its lengths were drawn for, 0433), `dsc-exposed` on
  an instance whose properties it exposed (0559). The first two go to the set where one
  is made around the component (0490). A note counts only while what it says still
  holds: a variable while the layer stands at what it is worth, the mask while the
  rectangle is one, a part's mark while one layer under the frame carries it. The loop
  removes the sets its last run drew itself, by the list that run kept
  (`fixtures/ui/.loop/drawn.json`), and no other: not a set a contract of the copy is
  bound to, and none by its name. A set made by hand in the copy (the demo) is removed
  by hand: prepare names such sets and leaves them alone. It leaves the variables.
- A contract leaves resting values unsaid (`0px`, `none`, `auto` and the like), and what
  a field that is left out means depends on the last agreed copy: "at rest" where that
  copy holds the field, "not said yet" where it never did. Read
  `docs/decisions/0019-shorter-contracts.md` before touching how contracts are read or
  written. The owner has not confirmed that record.
- A picture file that a stylesheet or a component shows is bundled into the reader's page
  as its bytes, and its bytes go to Figma over the bridge with the look. A picture over
  4 MB (`PICTURE_LIMIT` in core) is named and not sent. `fixtures/ui/src/Alert/pattern.png`
  is the one binary file in the repo, 84 bytes, a fixture; `fixtures/ui-tailwind` and
  `starter` have a copy of it.
- Code's styles are edited first by one value for another in a file that is
  the component's own, where a render proves it (0037 for a token, 0088 for a plain
  value; `dsc sync` only). `placesOf` in `swap.ts` finds the places, `written` in
  `write-styles.ts` says both values as a stylesheet does (through `cssValue`, so
  nothing from Figma is written as it came), and `swapsWanted` in core gives the pairs
  with the fields they are asked on. What that leaves open is tried as a line or a
  class of its own (the next points). What is left then is a `By hand` line. The loop's steps 5 and 10 hold that sync writes a designer's number itself.
- A change that has no value to change (0241, 0242) is the second stage of `provenSwaps`: `linesWanted` in core says
  what is asked and in which combinations, `waysFor` in `add-lines.ts` finds the rules of a stylesheet that count there,
  `wordsFor` in `add-classes.ts` the texts of classes. Both stages keep only what `proves` lets pass, held against the
  contract as the run leaves it (0489): every asked value moved to what was asked, and nothing else but what nobody sees
  (`judged` in core's `evaluate.ts`, 0468, 0528). `seen` on the look has each part's element by combination; a part that
  is a `::before` is met on the element that has it, with that end (0532).
- A class is tried without before it is tried as another (the first choice of `placesIn`), where the file has another class
  for the same property. After a change here, change a real class in Figma and change it back: the source has to be the
  same bytes. Without `code.classes` in the setup of a Tailwind project a value of one's own is tried only where the class has one in
  its name already (`p-[16px]`). A class the stylesheets have, one more of a scale and one named by a token are tried all the same.
  The report names the key where something is left by hand and a class of the stylesheets has a bracket in its name.
- A trial that moved more than was asked is tried again with that held (0244; `held` in `provenSwaps`, `judged` in core gives
  what moved along). Where the new value reached other combinations, those say their own again (0529). A class's name is learned
  only from a class whose rule bears it out (`stemOf`), or a class is written that no build makes: a library's `alert-warning`
  gives none, and is taken out only where it hides the element and does no more (0530). A rule tried for a new class goes into
  the layer of the others (`layer` on `Rule`).
- In styles written in a script a new line goes into a block (0247; `add-styles.ts`): an object or a template, told by the words
  around it. A token whose name a compiler made (`--ink-pale__1x2y3z4`) is never written: `spoken` says it as the file says others.
  `ownScripts` looks through an index that only hands on, and takes files of the component's folder and the folders beside it.
- After a change to how styles are written to code, write the changes for real, run the project's own build and read again, on
  a copy of the folder that is put back whole. A trial cannot see what the build does, and a stylesheet named by a hash
  that is left in `dist` is read beside the new one.
- A shadow that draws nothing is left out (0245; `drawnShadows` in core's `look.ts`), with the full list as `also`. A word in `also` stands
  where the contract or the last agreed copy has it (`told` in `evaluate.ts`).
- A shadow's color can be a token (0243): `{token}` inside the text of `box-shadow`. Such a value is no token by
  `isToken`: ask `tokensIn` which tokens a value names. In Figma it is `shadow.N` among a layer's `bound`, N
  counted from the one at the bottom. Code says the plain color as well (`also`), so an older contract does not move.
- Each color of a gradient can be a token as well (0587): `{token} 40%` inside the text of `background-image`, `gradient.N.M` among a layer's `bound` (N counted from the
  gradient at the bottom, M the color). `gradients` in `code-look.ts` is given the tokens (`tokensOf` there), and what a value says besides (`also` on a look) can be several
  words since: go through `words` in `evaluate.ts`. A designer's change of one color is one word in code (`piecesOf` in `write-styles.ts`).
- A reading changes nothing it was given (0588): `codeLook` writes its notes on copies (`noted`), since the same reading is decided on several times in a run. A note
  written on a mount makes it unlike the mounts that leave a prop out, and a prop gets the option `none` from the second time on.
- A slot of Figma's own (0248): `"open": true` in the Figma binding of a slot prop. The plugin puts the instance in a frame tied to
  a SLOT property (`slot` in its `look.ts`) and looks through such a frame wherever it reads, places, orders or shows a layer
  (`slotted`, `seatOf`, `slotIn`): anything new there that walks a frame's children or moves a layer in its frame does too.
- Each length of a shadow can be a token as well (0249): `sized` on a `Shadow`, `shadow.N.spread` (and `.x`, `.y`, `.blur`) among a
  layer's `bound`, `EFFECT` in the plugin's `look.ts`. An inner shadow's spread in a box with a border stays plain
  (`rimmed` in `code-look.ts`; 0165 adds the border to it).
- The running plugin's `setBoundVariableForEffect` gives a shadow back with no spread, whatever is bound (0250): `effectOf` in
  the plugin's `look.ts` puts it back after each binding. The connector's runtime keeps the spread, so a check made through
  it says nothing about the plugin. The stand-in in `packages/plugin/test` does what the plugin was seen to do.
- A variable that is another's alias says that one's token too, a token at a time, where that is what the contract says or
  was agreed (0252; `unaliased` in `figma-look.ts`, asked right before the order of parts in `evaluate.ts`), for as long
  as the layer is bound as it was then (0482; `tied` in the last agreed copy). Its alias comes from 0161.
- A prop typed as true, false or a word (`boolean | "indeterminate"`) is a choice of `false`, `true` and the words (0253;
  `classify` in `read-props.ts`, `switched` on the code prop). `mount` in `code-look.ts` hands its true and false to code as such:
  anything else that gives code a prop's option has to do the same.
- `bindings.figma.layer` on the root part names the layer inside each variant that is the root (0254; `layersOf` and `pathOf`
  in `figma-look.ts`): a kit's variant that is a label row around the control. A variant without it is can't compare there.
- `code.sheet` (`"{file}.css"`) names a component's own stylesheet where its file imports none and the page does (0255;
  `ownSheets` in `swap.ts`).
- `bindings.figma.layer: "."` on a part says Figma paints it on its parent's frame (0256; `PAINT` in `figma-look.ts`): code's
  `::before` box against a kit's frame. Figma has no word on its other fields (`never` in `evaluate.ts`), its parent's paint
  reads at rest, and it is in no order of layers. Anything new that walks a part's layer has to know "." is the parent's.
- `bindings.figma.layer` with ` | ` names layers a kit shows one at a time for one part (0257; `layersOf`, and `entire` in
  `planLook`, which holds the name of the layer found for the write's path): the first shown is the part's. A layer that
  has the bar in its own name is that layer (0550).
- A true/false prop drawn as a variant can map `false` and `true` to a kit's labels in `bindings.figma.values` (0258;
  `isSwitch` in `contract.ts`, the flag branch of `readFigma`, the switch's `options` in `wanted`): stated only where
  set.
- A gradient sized in pixels is the share of its box those are, and a piece of it that is transparent all along draws nothing
  (0259; `share` in `gradients` in `code-look.ts`): Radix slides a switch's track so.
- A dry run asks each prop edit what the write asks (0260; `unplanned` in `write-props.ts`): one the write cannot make is
  `By hand` there too. More than three stylesheets not the component's own that use one value are one line, and more than three values in one (0261).
- Props a package declares are named in the line that counts props declared outside the project, with `code.props` (0262; `packaged`
  in `locate` in `read-props.ts`). React's own types stay a count, but for those the component uses by name (0542).
- A prop that may be left out, has no default and, left out, looks like none of its words gets the word `none` (0263; `NONE`
  and `lacks` in core, `withNone`, called in `planOf` in `sync.ts`): mounted by leaving the prop out. What an earlier option brought
  matches another option's element only where the two share a class or it has none (`alike` in `mergeFlip`), and a selector's
  classes find the first element displayed (`step`).
- An animation is read where it ends (0264; `STILL` in `render.ts` gives each no time and one turn), and a line whose first dash covers it
  is drawn with no dashes (`dashed` there, counted as `pathLength` scales it). A layer held to both sides of a frame that hugs nothing for a
  moment is turned or mirrored by Figma, and keeps it: `settle` keeps each such layer's transform and puts it back (`unflip`). A mirror reads
  `0deg`: on a text, or a frame with something in it, it is named under "Not carried" (0417), and a drawing has it in its markup. On an
  empty box only a picture shows it.
- A family Figma draws at any weight has `wght` (`AXIS`) among the styles the plugin sends (0265): a weight with no style of its own is the
  style below it with `variationSettings`, and is read back from them. Its other axes are the field `font-variation-settings` (0443;
  `axesOf` in core's `look.ts`), with no `wght` in it.
- Where one side lacks the font, the picture check still asks whether each run of words is there (0266; `inked` in
  `HOLD` in `pictures.ts`): fewer than half the browser's columns with ink in Figma's, over the room words in another
  font take, is words that are missing. "…" in place of words counts as missing.
- Figma lists SF Pro and draws its words 0 wide. The plugin tries each family once a run (`draws` in its `look.ts`, 0267)
  and leaves out one with no width; a variable made with such a family is given `figma.fonts`' stand-in by the next
  sync (0268; `drawnAs` in `tokens.ts`). A text told to fill while it was 0 wide keeps that width: draw the set again.
- A line whose items all have `vertical-align: middle` is a row with its items in the middle (0269; `middled` in
  `code-look.ts`, `middle` in `roomsOf` in `render.ts`). A box at its least size in pixels is a size in pixels for a
  percent of it (0270; `least` beside `set` in `read`). A box of one color masked by one SVG in the stylesheet is that
  drawing (0271; `cutOf`), and where it paints nothing in another mount it is the drawing at opacity 0 (`blank` in core).
- An item that has a margin box in one mount has one in every mount that shows it (0272; the fallback at the top of `inBox`
  in `render.ts`): where its room cannot be measured the box has no padding, and in a line of words it stays in the line.
- A border width bound to a token worth 0px reads the token (0274; `readField` in `figma-look.ts`). A clip that cuts nothing of
  an element's own does not clip what stands out of it against a box further up (0275), and one that cuts the whole box shows
  nothing (0281; `inset` meeting itself): both are said by the page in `render.ts` alone.
- The browser's own check box and radio button are drawn as Chrome's light look draws them, a disabled one too (0276, 0571;
  `native` before `cutOf` in `render.ts`, `data-cut="native"`). A pure shift across a row (`translateY` in a row, and in a
  grid whose items stand in one row) is a margin (0277; `nudged` in `roomsOf`). A grid that places its items by line numbers
  into one row is a row, in the order of its tracks (0278; `placing` and `TRACKED` in `code-look.ts`).
- A true/false prop that may be left out, with no default written or one that is no plain `true` or `false` (0538), is mounted
  once more given `false` (0279; `OFF`, `=` before its name in `without`): where the rest looks like it on and not like it off,
  the default is `true` (`trueByDefault`, asked in `readLooks` in `sync.ts`), only where they look alike in every combination
  that has both mounts (0282). That it is `false` is told the same way.
- A grid whose first column is one area in its first row, beside rows of areas as 0148 reads them, is a row of that area and a
  box of the rest (0280; `besides` in `render.ts`). A contract this run has not written yet is new for every reading of the
  run (`anew` in `jobOf`).
- A prop typed as a text or React elements (`string | ReactElement`) is content (0283; `shown` in `classify`). Where a
  component does not render, or only in part, the line names the props code requires and the tool does not give (0284; `required`
  on a prop not carried, said by `needed` in `sync.ts`). A family counts as a component's font only where an element with it shows
  letters: words of its own, a placeholder or what a field shows (0285, 0500; `families` in core's `code-look.ts`).
- A margin under zero on a side of a flex box that does not wrap, given back by its items' margin or padding there, is taken
  off both before the page measures anything (0286; the loop after `laid` in `render.ts`): Gestalt spaces rows so. A box that
  states a size along that side has it taken off too, where nothing but its own edge moves.
- What an option brings with no class of its own is told by its place where every other element of its tag beside it has
  one, or a text prop's words (0287, 0537; `ownOf` in `partOf`): 0096 says it is not there where the place is another
  part's. An empty element in the line that paints nothing and is 0 wide is not displayed (0288; beside 0281's line in
  `read`), not a line break and not the component's own element.
- The last item of a row moved along it by a translate, in a box of a stated size whose items stand at its start, is more
  margin at its start (0289; `nudged` in `render.ts`, beside 0277), and 0138 then leaves it in the layout (`shifted` asks
  `nudges`): taken out of it, Salt's knob stood in a margin box with no position, and its sides read can't compare.
- A shape's place or size that its styles give in pixels or percent is written on it in the markup, and a dashed circle with
  a path length is the arc it shows, as one without (0290; `svgOf` and `arc` in `render.ts`): Salt's spinner.
- In a drawing's markup a gradient's stops have the color their styles give, and every id is the drawing's own by its place
  (`dsc-1`, with each `url(#…)` and `href` to it; 0291, `svgOf`): React's ids made one drawing another in every mount. In a
  new component each starts with an id React gives the copy, where the project's React has `useId` (0432; `jsxOf` in
  `write-props.ts`).
- A style element whose text is already in the page takes the earlier copy's place as each mount is put up (0292; `window.mount`
  in `render.ts`): a wrapper adds its global styles with every mount. One filled by `insertRule`, or with `@layer` or `@import`,
  is left.
- The page is read once a frame has passed with nothing changed in it, after the widths and the fonts (0293; `settled` in
  `render.ts`, at most 20 frames or a second): EUI's Callout chooses its layout in a `ResizeObserver`, and two readings differed.
- A box out of the layout held to both sides in pixels, in a box that is set, is set too for 0107, and a percent under zero is
  one (0294; `sided` beside `set` in `render.ts`). A part held to both sides fills whatever its `aspect-ratio`, and a size that
  follows a `100%` one by its ratio is the size laid out (`stretched` and `ratio` in `sizedBy`).
- An empty round box with a solid border of one width whose sides are not all one color is a drawing of four quarter arcs
  (0295; `data-cut="ring"` in `cutOf`): a spinner. Read where cuts are read.
- What lies wholly outside a box that clips it is not displayed only out of the layout; in the flow it keeps its room at opacity 0
  (0296; the lines for 0104 in `read` in `render.ts`): hidden, a layer in Figma gives its room to the others. An empty element out
  of the layout scaled with no turn is said at the place and size it is seen at (0297; `scaled` beside `moved`).
- Words in the line alone between blocks stand as a block where their line height and font size are at least the box's (0298;
  `tall` in `stacks` in `code-look.ts`). What a combination two or more options from rest brings that no part has is a part of a
  new contract too, nearest first (0299; the loop for 0084 in `proposeAnatomy`): a compiler's class for a color and a size together.
- A margin under zero on one side across a row, the other not under zero, is 0141's box that much shorter with its item at the
  other end (0300; `held` and `inBox` in `render.ts`): Canvas Kit's label hangs 2px above its row. Both sides under zero and not
  the same: 0322's, where the item is stretched or at the start, else not carried.
- A box the reader makes (0141, 0148, 0172) is read from an empty element of its own tag, `dsc-box` (0301; `blankIn` in
  `render.ts`): Canvas Kit sizes every `div` under its row, and an empty `div` took its height.
- A transform that moves nothing (`matrix(1, 0, 0, 1, 0, 0)`, what an animation read where it ends leaves) changes no shape of a
  drawing (0302; `style` beside `changed` in `svgOf` in `render.ts`). A drawing whose shapes still show the plugin's own mark
  (`#010203`) has no color to read (0303; `readLayer` in the plugin's `look.ts`): it was taken into Paste's contract as a color.
  A side whose reason is `UNWRITTEN` (core's `protocol.ts`) is written the agreed value all the same (`blank` in `mergeLook`).
- What 0138 places out of the layout (`shifted` in `render.ts`, beside `nudges`) has no margins and stands in no margin box,
  and a box held to its top and bottom out of the layout counts as one with a height of its own (0304; `pinned`): Paste's knob.
  Where the item has a margin box from another mount (0272), the box is `relative` and the place counts from it (`inBox`).
- An `.eot` font is bundled as the others (0305; `FONTS` in `render.ts`). `swap` in `sync.ts` changes a family under a key named
  `font-family`, and a token can have that name: what is not words under it is walked as any other (0306), or the variable is made
  with code's family and the texts bound to it are left at a font Figma cannot load. A side at 50% with a margin of minus half the
  size along it is the middle, as with a translate (0307; `given` in `inset` in `code-look.ts`), and the margin is carried there.
- A stretched item in 0300's margin box fills it (0308; `align-items` in the line for 0300 in `inBox`), and 0138's "alone in its box"
  leaves out what is out of the layout beside it (0309; `shifted`).
- An element has one `::before` and one `::after`: one each of two props brings is one part (0310; `mergeFlip`).
- A `::before` or `::after` with no words is asked 0295's ring too, sized by its styles (0311; `box` in `cutOf`).
- A `::before` or `::after` whose words are one private-use character is the outline of that glyph, read from the TrueType file its
  `@font-face` names (0312; `GLYPHS`, fetched before the read where cuts are read, and `glyphOf` in `render.ts`): `data-cut="glyph"`.
  A `.woff2`, CFF outlines or a glyph made of glyphs stay words. The reader's page is offline (0313; a list of blocked addresses matched inside an SVG's `data:` address):
  a font a stylesheet takes from the web is missing in every run, as it came in at its own time before.
- A color in linear light, `color(srgb-linear …)`, is read (0314; `cssColor`), and a side at `100%` of a box set in pixels is those pixels (0315);
  in any other box it is told from the other side (0514).
- A color of another space in a drawing's markup is written as the red, green and blue it shows (0316; `inked` in `render.ts`): Figma's
  import drew `color(srgb-linear …)` black. The rectangle that holds only inner shadows stands inside the frame's border with CSS's
  spreads (0317; `sunk` and `shaded` in the plugin's `look.ts`): under the border it painted over it, and `cast` takes off the border the
  spreads were counted with. The mask stands inside the border too, as CSS clips to the padding box (0318; `fitMask`).
- A line whose dashes an animation changes, and that does not fill forwards, takes the dashes of the frame nearest the middle (0319; `MIDWAY`
  in `render.ts`, run before a reading or a picture): without it a spinner's circle is a whole ring. Beside drop shadows, a frame's inner
  shadows stand on a rectangle of their own inside its border (0320; `shadesOf` in the plugin's `look.ts`), the two in the order of the list.
  A grid whose items are all placed by line numbers is told the named areas they make, before anything is measured, where 0148 or 0280
  reads those (0321; `lineAreas`).
- An item of a row with a margin under zero on both sides across it, stretched or at the start with two margins not the same, hangs
  out of 0141's box at its margins, out of the layout (0322; `hung` in `held` in `render.ts`). An `svg` turned about its middle whose
  shapes stay within its circle has its shapes turned in its markup (0323; `turnOf`). A background of one color clipped to the content
  box is a box `::picture` of its own inside the padding (0324). Items that share a grid cell keep the first with a size of its own in
  pixels and stand the rest over it out of the layout (0325, in `lineAreas`); a `min-content` track of columns is the item's size where
  it has one (`min` in `tracks` in `code-look.ts`). An outline or a shadow on a drawing is a box around it in a new contract, or in
  one that has such a box (0455; `rings` on the job), and is named in any other (0326). A drawing that is the component's own element
  gets no such box: the root has both as fields of its own, and the outline is named all the same.
- A drawing with no `viewBox` is given one at the size it is laid out at (0327; `svgOf`), so `drawing` (0139), which takes the size
  off, keeps its frame. A row of a 0148 grid's template that names no area and is laid out at no height is left out of its rows,
  where it has no room between rows (0328). A component's timer of two seconds or less runs at once in the reader's page (0329;
  `soon` in `render.ts`): the page's own waits use `dscWait`. A box that hugs and is laid out at its least size is no box whose
  parts make its size (0330; `least` beside `loose` in `codeLook`): what fills it keeps "fill". A 0148 grid's rows are read as its
  styles say them (0331; `computedStyleMap`): laid out, a row holds its item's margin, which 0164 already carries as the gap. Two
  drawings are held against each other with `sameShapes` (core's `look.ts`), which passes over how colors, lengths and ids are
  written (0425). It reads no path: the same shape written as another path is another drawing.
- A grid's `min-content` column whose item has no words anywhere in it is as large as what is in it, and one `auto` column beside columns of
  pixels or `min-content`, where nothing packs the tracks, takes the room that is left (0333; `unworded` and `free` in `lane`). A line of boxes
  at its top beside words as high as the line is a row whose items stand at its start (0334; `topped` and `tallIn` in `code-look.ts`).
- A build that changes the plugin restarts every running copy of it (Hot reload), and the last to connect answers: after `pnpm build` or
  `pack:beta`, close the plugin in every tab but the one a run reads, or a sweep reads "the plugin is open on another file".
- A faint mark on a flat box counts in the pictures too (0335; `faint` beside `alone` in `HOLD`, `FAINT` in `pictures.ts`): a step of 8 to 24
  of 255 where the pixel differs from the other's and that is flat within 2 pixels. Each condition was held against every picture of the beta
  folders, saved by a build that writes them out; read the record before changing one.
- A true/false prop that brings an element is a variant where it also changes one that stays (0336, 0343), in a new contract, or in one the
  prop is new to where the set can have every combination (0476), and so is one that takes a shown element away (0539; `restyling` in
  `code-look.ts`): 0124 shows the part by combination. One that only brings an element stays a property. `stays` there pairs the elements
  of the two mounts: by all that is in them, then tag and classes, then the classes they share that not every sibling of the tag has, then
  their place where both have as many of the tag (0466). A part is told by its tag alone only where no mount has another of its tag beside
  it, else by a class only it has there (0344; `crowded` and `lone` in `proposeAnatomy`), and what options bring with one true/false prop
  on is a part shown by that prop (after 0299's loop), as is what several such props bring only together (0574).
- An item kept for a screen reader (0086) in a mount where it has no room of its own has its margin box of 0272 not displayed (0337; `gone` in `inBox`
  in `render.ts`): Carbon's fields with `hideLabel` had a box a pixel high in their column.
- A text in a box cut to its capitals by empty `::before`/`::after` blocks 0 high, with margins under zero, a pixel of padding and a
  shift down (Sanity's capsize), is `text-box: cap alphabetic` where the box as laid out runs from a capital's top to the baseline
  (0338; `blocked` beside `capped` in `render.ts`): the padding and the shift are the crop's, switched off before anything is
  measured. Such a crop around one drawing over its middle stands for the drawing (0340; `framed`): its scaffold is taken off in the
  page that reads, never in the one that takes pictures. A stroke that does not scale is written as wide as it shows (0339; `unscaled` in `svgOf`).
- What 0138 places in the margin box it has in another mount stands there at its place less where it stands in the flow with no
  shift, its margin taken off (0341; `shifted` in `inBox`): the box stands where the flow puts the item, by padding or alignment alike.
- A line of boxes and words in more than one alignment (`middle`, a length, a relative shift) that stands as a row in its middle would
  is that row (0342; the loop after `flat` in `render.ts`): the page tells the element `flex`, centered, and keeps it only
  where nothing moves by half a pixel. Words are held by their own edges there, not their element's. Else it is a row at its top, with
  each box's margins measured from the line, where nothing moves by a tenth of a pixel (0457).
- 0138 moves an element alone in its box out of the layout only where the box has a width of its own or one its layout gives it (0345;
  `across` beside `shifted` in `render.ts`): Geist's button hugs its words, and with them out it read the width of the sample words.
  A part told `100%` that its own paddings and borders under `content-box` make larger than its room is the size laid out (0346; `own`
  at the end of `size` in `code-look.ts`). Words that hold a text prop's sample words among others are the prop's default there, said
  under "Not carried" (0347; `unmarked` in `code-look.ts`): Geist's note writes `{label}:`, and its set said "DSC:TITLE:".
- 0218 measures a box as high as what is in it, but not one that states its height and whose item in the line is sized in percent of it (0348; the loop over
  `tight` in `render.ts`): Ring UI's toggle track had nothing to be 100% of and read 16px of room. `100%` on an element in a line, in a box
  that states that size in pixels, is those pixels (0349; beside `set` in `read`). Less room in a row beside an item that grows to fill it is taken up by that item, and
  the gap is the room the others keep (0350; `grows` in `spacing`).
- Where one side lacks a font, a run of words that begins its row, not in the middle, still begins where the browser's does (0351; the
  last loop of `HOLD` in `pictures.ts`). Only four columns are looked at, three to six pixels before it: a wider window took an icon
  there for a fault.
- A gradient's stops in pixels are the share of its line those are, where the box's size is known (0352; `line` in `gradients`). Items
  that share an area by its name stand out of the layout as 0325 has it, and a grid's position moves nothing already out of it (0353;
  `lineAreas`). A row of areas no item takes is no row for 0328 (0354). An item placed by no line and no name stands in the next free
  area (0355; `cursor` in `lane`), and an item with a size of its own in a track of pixels is that size, the room its track leaves
  after it part of the gap (0356; `pinned` and `spill`). A 0148 grid whose rows make no box is read so for every contract (0357), and
  a grid's `flow-start` is its start (0358; `at` in `lane`). LeafyGreen's check box was all seven. A shift by `position: relative`
  counts as 0277's translate (0359; `off` in `nudged`). A row on its baseline where an item aligned so has no words is read with each
  item where the browser put it, at the top with its distance as margin (0360; `based` in `roomsOf`): Figma aligns such a frame by its
  bottom. Only where every item is an element with no transform and none stands above the row's top. Where all of them stand on the
  baseline, `baseline` is as true (0418; `BASED`).
- A grid's one track across the flow whose items are all laid out at one size across, the track's, stands where the track is packed,
  whatever each item's place in its cell (0361; `exact` beside `pack` in `lane`): Circuit UI's loading dots. The picture check leaves out
  the room of words only where they are seen (0362; `seen` in `ALONE` in `pictures.ts`): a label at opacity 0 under a loader hid its
  whole button, and dots drawn in its corner passed.
- A `repeating-linear-gradient` is written out over its box as one gradient (0364; `unrolled` in `code-look.ts`), also on a moved
  background larger than the box, and so is a gradient whose tile is as large as its box across the line it runs on (0573). An `svg`
  inside a drawing with no size gets the one the browser resolves (0365; end of `svgOf`): Figma's import gives it its view's size.
- 0322's hung item may have margins along its row where the items are spaced evenly: its box carries them (0366; `hung` in `held`), and
  one whose width is its `flex-basis` is given the width laid out once out of the flow: Instructure UI's alert strip.
- What a component's scripts ask for as it runs (`fetch`, `XMLHttpRequest`) is noted by the page (0367; `asks` in `renderJob`) and said at the top
  of a report: the page gives nothing. `code.serve` (0368) names folders of the project the app serves at an address's start: a component whose
  scripts asked for such a file is read once more with the files given (`servedOf` in `render.ts`). Grafana's icons.
  A `use` whose shape is outside its drawing (a sprite, SLDS's icons) is replaced in the page by that shape before anything is read or
  pictured (0369; `UNUSE` in `render.ts`), and so is a `use` of a shape of its own drawing painted another way than the shape is (0577); a sprite
  file not served is named by 0367's line. The picture check's job says what it asked too.
- An inline element with no words of its own whose words are all in inline elements inside it is tall in its line as they are (0370; `tallIn`
  in `code-look.ts`). An `svg` whose own box has a background of one color has it as a rectangle under its shapes in its markup, and reads
  can't compare where padding, a border, corners not alike or a picture keep it out (0371; end of `svgOf` in `render.ts`): Grafana's knob.
- A line with no words of its own whose items are boxes and inline words with no elements in them, all `vertical-align: middle`, is 0269's row
  (0372; `middled` in `code-look.ts`); the words' padding and margins above and under are taken off by the page (the loop after `around`).
- A drawing of another option at a drawing's place, sharing a class, with the same shapes in another paint, is the same element (0373; `unpainted`
  beside `alike` in `mergeFlip`): Salesforce's icon takes its `fill` from a class one theme takes off, and the set had two icons.
- A family that lacks and whose every `@font-face` takes it from the web is said so, with what to do (0374; `fetched` at the end of the
  page in `render.ts`, `said` in `report.ts`). A first letter in styles of its own is named under "Not carried" and in a report's first
  lines (0375; `dsc-first-letter` in `read`): Figma has no word for it. A part out of the layout at `100%` or `calc(100% - a)` moved back
  its own size stands `a` in from the far side (0376; beside 0307 in `inset`), and one `calc(100% - a)` in size with one side in pixels
  is held to both sides (0377; after 0155 in `read`). A regex in the page's code is in a template string: double its backslashes.
- Hover and press are forced on the component's own element and on its first field (0378; the loop over `forced` in `renderJob` in
  `render.ts`), as a pointer over the component stands: a field styled on hover (`input:hover ~ .track`) gives the state.
- A layer of a background or a mask that is a gradient clear all along draws nothing (0380; `DRAWS_ONLY` in `render.ts`, shared by the step
  that loads pictures and the page that reads): USWDS writes each icon beside `linear-gradient(transparent, transparent)`. A `::before` or
  `::after` gets its picture as a part, as an element has (`pictureOf`), and a mask of one length, the square box's width, is the box (0384).
  What is moved out of the layout wholly off the page is not displayed (0381). `100%` across a row that wraps is the pixels laid out (0383):
  a layer that fills in Figma takes only what its line has left.
- Figma leaves a frame's drop shadow out under all the frame holds, a clear layer too: a frame that holds a layer standing out of it has its
  shadows on 0132's rectangle (0382; `outward` and `casted` in the plugin's `look.ts`, asked again in `settle`). Where a stand-in family has no
  style at a weight, name one in `figma.fonts` that has (0379): Arimo stands for Arial at every weight.
- A shape placed in `em` or another unit Figma's import does not know is written in pixels in a drawing's markup (0385; the 0290 line in
  `svgOf`), and a dashed circle written as an arc keeps the turn its styles give it about its middle (0386; `turnAbout` before `arc`).
- A weight has other foundries' names too (0387; `WEIGHTS` in core's `figma-look.ts`): Roman and Book are 400, Heavy 800. An element clear at
  rest that an endless animation never makes clear stands at its last frame (0388; the second loop of `MIDWAY` in `render.ts`).
- Three letters or more drawn no wider than 1.1 times their font size are an icon font's glyph, not words (0389; `glyph` in `ALONE` in
  `pictures.ts`): the picture check holds their room, and their own pixels closely (0391; `plain` in `HOLD`). Which glyph an option shows is
  the text's `content` (0437). A text out of the layout is read by its `textAutoResize` (0390; `sizedAs` in the plugin's `look.ts`): Figma
  answers "fixed".
- The box the reader makes around an item takes the item's `order` (0392; `inBox`). A drawing's view of another shape than its box is written
  as a view of the box's shape around it (0393; after 0327 in `svgOf`): Figma stretches a drawing to its frame. An empty `::before`/`::after`
  0 high or 0 wide with no paint and no margin is not displayed (0394; beside 0122 in `read`), clearfix blocks too.
- A box with a transform, a filter, `contain: paint` or the like places what is out of the layout in it, as one with a position of its own (0395;
  `moved` in `code-look.ts`, which the order of parts asks too, 0434).
- A variable the plugin gives a new value settles every set the tool wrote to that has a layer bound to it, or to one that takes its value
  from it (0396; the end of `writeTokens` in the plugin's `look.ts`): a layer that fills a frame that hugs kept its old size, and CDS's
  banner was 16px short with "0 differ".
- One character of a private-use area is an icon font's glyph to the picture check, as a ligature's name is (0397; `glyph` in the page of
  `pictures.ts`): Jøkul's message showed one icon in every variant, and passed as "words in another font".
- Words at size 0 are at 1px, the least size Figma takes, and not displayed where their box has no room (0398; beside 0122's line in
  `read` in `render.ts`): Figma refused a size of 0 and left WPDS's alert as placeholders. A grid of areas whose first column is
  one area in every row, or that also has one area down its last column, is 0280's row too (0399; `besides`): Hopper's callout.
- A stylesheet in `node_modules` that git passes over is a package's, never a build of the project's (0401; `built` in `loadConfig`).
  Several families drawn as one stand-in in `figma.fonts` each read back as code's own (0402; `asCode` in `sync.ts`, `shared` in
  `holdTokens`): turned round, the table kept the last family alone.
- A dashed or dotted outline is carried (0403): `outline-style` beside the outline's other fields, the ring's dashes in the plugin
  (`dashesOf` on the ring, read from its `strokeWeight`). A contract that exists takes it as a conflict, settled with `--prefer code`.
- Columns after a grid's last item that hug and take no room are left out (0404; `tail` beside `spare` in `lane`). Items that share a
  grid's one cell by a line's name keep the one that covers the others in the flow, measured with no transform, and the item left is
  told `grid-area: auto` (0405; `keeps` and `lone` in `lineAreas`); a line's name says nothing of a track (`tracks`), and an item as large
  as its one track stands anywhere in it (`pinned` in `lane`).
- A `rotate` beside a transform that moves nothing is read (0406; `shift`), and a `::before` or `::after` alone in the flow of a row that
  centers it, turned, stands out of the layout where it is centered (`centered` beside `alone` in `read`). A margin in percent of a part
  out of the layout is the pixels it comes to (0407; after 0103's line in `read`).
- In areas of one row, a line that names an area is that area's column (0408; `areaOf` in `placing`). Gradients each drawn once at a
  size and a place of their own are boxes `::picture` of their own (0409; after the picture branch in `walk`): `::picture.dsc-layer-n`
  where there are several, a radial gradient to the closest side said as a plain one, a stop at `calc(p% - x)` as the percent it comes to.
- A gutter kept for a scroll bar takes no room (0410): before anything is measured the page tells every element that says one
  `scrollbar-gutter: auto` (after the widths in `renderJob` in `render.ts`), and `read` hands back what the styles said. A Mac that always
  shows scroll bars, and GitHub's runner, kept 15px for it: a test starts Chrome with that setting for the one process
  (`-AppleShowScrollBars Always`).
  The browser's own `select` and text area are still sized by the machine's scroll bars (in the known limits).
- A test that passes its time limit is not stopped: it goes on in its process, beside its second try and the tests after it, which are
  then slow too (0410). On GitHub's three cores a heavy test was seen to take five times as long as alone on the maintainer's Mac. A test
  that names no limit has 120 seconds (`vitest.config.ts`). The heavy ones have their own (the last argument of `it`), with the numbers
  it comes from in a comment: size a new one from the times in a run's log on GitHub, not from a run here.
- A component that shows nothing in any mount that one of its variants is drawn from is unbuilt, as one that does not render (0411, 0541;
  in `readLooks` in `sync.ts`). What it draws in a portal is put into its empty box by React's own tree (0412; `dscHome` in `MOUNT` in
  `render.ts`); beside something in place it is only named (`beside`). `code.samples` takes `file#export`, and `code.parents` names what a
  part is mounted inside (0413; `exported` in `config.ts`).
- A table, and a grid whose rows are `subgrid`, is told as a column of rows of cells before anything is measured, and kept only where nothing
  moves (0414; `roleOf` in the page of `render.ts`). `rowspan` fits no row and stays can't compare.
- An element out of the layout that stands wholly off the page is put back where it is the component's own or its parent's (0415), and the
  focus a script took is taken off before a state is forced: it was in the last mount alone.
- A drawing a stylesheet shows once, fitted (`contain`, `cover`) in the middle, is a `::picture` drawing as any other shown once
  (0332; one condition beside 0135's in `render.ts`): Figma takes no SVG as a fill. Any other picture fitted there stays a fill.
- What a side does not display in a combination has no word there but that it is hidden, nor has what is in it (0419; `hiddenIn`
  and `dark` in `evaluate.ts`): a contract's rules may give such a part anything there. What nothing shows is not asked either
  (0420; `idle`): the color of a drawing with no `currentColor`, and Figma's gap where the contract and Figma both share the room out.
  Anything new that compares or writes values of the look asks both.
- The parts of a contract that exists follow code's elements (0472; `follow.ts` in core). This is asked only where the mark of
  them in the last agreed copy (`look.tree`: tags, components and text props, never a class) is another, or where a part finds no
  element any more. A part found elsewhere keeps all a person wrote on it, and its layer moves with it (`from` in a write). A
  match that is not the only one is none, and a person is told. A prop with another name in code is told by `renames` (0475), and
  a text that became a true/false prop by `became` (0478).
- What a designer does to layers is read, never undone: one deleted (0469), one moved or put in a frame (0470), a new one (0471:
  no element is written for it, a person does that), one tied to another property (0477), a variant property gone (0474).
- The first variant property a component gets, for options, a true/false prop or the states, makes a set around it in Figma (0490;
  `addAxis` in the plugin's `write.ts`). The component keeps its id, so its instances stay, and is the variant at the default. A
  contract with the component's id finds the set by it (`whole` in the plugin's `read.ts`). Two contracts whose components stand in
  one set are both blocked (0491).
- A variable's new value goes into code at the one declaration whose change gives the token that value in that mode and moves
  nothing else (0481 to 0483; `declare` in the CLI's `tokens.ts`): each place is tried in a render. Another declaration that still
  has the old value, and is not another mode's, goes along where a render shows the same theme by another switch, and is else named under
  "Tokens". A token made of another moves with it, a mode with no line of its own gets one, and what waits on a person stands under
  "Tokens" and ends the run with code 1.
- What several components change in one file goes into one text (0485; `among` in `pass` in `sync.ts`): a place counts in the text
  it was proved on. A gap, and the room in a margin's box, can be what margins give (0486, 0531). Where a part's look changed in
  code and it has a class of the setup's form that no stylesheet has a rule for, the styles are not built yet: code's look is not
  read (0527; `unmade`). Some fields are not written to styles that exist, and the report says so: a picture, the middle as a
  side, the order of parts, a grid's columns, which drawing a part shows (0533).
- A reading that gives a contract other parts is asked for by a mark on the job, which `jobOf` in `sync.ts` sets for a new
  contract (`anew`) and for one that has such a part (`boxed`, `spaced`, `words`, `cuts`, `rings`, `clips`). A new reading of the
  kind does the same, or every contract that exists reads a change.
- Where the reader's page tells an element other styles before it reads it (a shift as margins, a line as a row, a float, a scale,
  a `fieldset`), it keeps them only where nothing that shows has moved (0439, 0457 to 0459, 0501, 0522). It measures with every
  scale and turn off (0488): ask `rectOf` in `render.ts`, not `getBoundingClientRect`. On a page over 100,000px long the window
  goes to each mount as it is measured (0467). What changes what is seen, as each mount's radio buttons being a group of their own
  (0495), is done in the page that takes the pictures too.
- Figma binds no variable to how thick an underline is or how far off: the plugin draws lengths, with a note of what for (0433).
  Its blur is twice CSS's radius (0460): the plugin writes twice and reads half.
- The words a part has by option are its field `content` (0437). Words from Figma go through `lined` in core wherever they are
  read (0553): its break inside a paragraph is a line break, and a blank at a line's end is none. A state with no look of its own
  in the contract counts as code's too (0428; `quiet` in `evaluate.ts`).
- A value can stand in a plain stylesheet, a script or a utility class (0173;
  `script-places.ts` finds the places, `provenSwaps` in `sync.ts` tries them). `sets` there
  says which properties set a field, by the whole name. `ahead` in `sync.ts` holds the
  stylesheets as the project's build will make them, and every later render of the run
  needs them (`texts` of `RenderOptions`). `code.classes` is the form of a class for a
  value of one's own, or a list of that and a form with `{property}` (0527). A component
  over a library (MUI, Chakra, daisyUI) has no value in its own files: what its own rules
  can say over the library is added there (0244), and the rest stays by hand, rightly.
- Where the reader's page tells a size laid out in place of the one the styles state, it goes through `bordered` in
  `render.ts` (0579): that number has the paddings in it, and core would add them again under `content-box`.
- An empty strip stands above the first component on the reader's page (0580): Chrome takes the room a mark over the first
  line of a page needs from the page's margin, and the first combination then read another height than the others.
- An element with nothing in it, where another mount has words in it, is no item of its box in that mount (0581; `vacant`
  and `emptied` in `render.ts`).
- `dsc` closes its own ends of the browser's pipes once the browser has closed (0582): a process the browser had begun to
  start and that never ran held them open, and the run did not end.
- Parts that fill one box share it alike in Figma. `flex: 1` does so only where all have the same paddings and borders: else
  a new stylesheet writes the most any has as the basis (0584; `share` in `write-styles.ts`).
- A border side or an underline with the color it would have anyway reads "auto", and says the color itself in `also` (0585): a
  contract with the color written out is no difference.
- What the tool does not handle and does not report is listed in `docs/design.md` under
  "Known limits the tool does not report". Add to that list before adding code.
- The fixtures ship their font: Inter 3.19, from the package `inter-ui`, pinned in each
  fixture's `package.json` and declared at the top of its `src/tokens.css`. `pnpm install`
  fetches it. The two `tokens.css` files stay the same bytes. Figma draws "Inter" from a
  copy of its own, whatever the machine has installed, and that copy's widths are 3.19's.
- A component that fills is shown at a declared width on both sides (0050). `code.width`
  in the setup file is the first value a new contract takes, and one that exists in the
  run where its root begins to fill (0563); after that the root's `shown-width` in the
  contract counts. Both fixtures declare 320px. Take it out of a fixture's setup file
  and the pinned reports of every component that fills change. The width has two sides,
  the contract and Figma. Code is no side: it is mounted at the width and checked there,
  and a look counts only where code was rendered at the widths the contract ends with
  (`atItsWidths`; the CLI renders again where not, in a dry run too). A root that is not
  as wide as declared is a `By hand` line and code 1. The loop sees a stale render only
  in its step 16, in two runs that write nothing: at a width where the Alert's title
  breaks, and at one beyond a largest width it is given there. The four components read
  the same at 320 px and at the page's width.
