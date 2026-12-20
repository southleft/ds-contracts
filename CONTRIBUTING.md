# Contributing

Anyone can open an issue, suggest an idea or send a pull request. What you contribute
is released under the project's license, [MIT](LICENSE).

We keep DS Contracts small on purpose, so read this page before you open a pull
request. [docs/design.md](docs/design.md) describes the design, and
[docs/spec.md](docs/spec.md) the contract format. [GOVERNANCE.md](GOVERNANCE.md)
explains who decides what, and everyone who takes part follows the
[code of conduct](CODE_OF_CONDUCT.md). Report a security problem the way
[SECURITY.md](SECURITY.md) describes, not in an issue.

## Run it

You need Node 20.19 or newer, pnpm, and Chrome, Chromium or Edge. The tests render
components in a browser, so without one the CLI tests fail.

```bash
pnpm install
pnpm build       # bundles the CLI and the plugin into their dist folders
pnpm test        # unit and fixture tests; no Figma needed
pnpm typecheck
pnpm size        # the line cap
```

TypeScript is pinned to 6.0.x, because the React reader uses its compiler API.

To try the CLI by hand, run it from a folder that has a setup file (`dsc.config.json`):

```bash
cd fixtures/ui && pnpm dsc status
```

The tests never connect to Figma. If you change the plugin, or anything else that
writes to Figma, you also have to run the change against a real file. Run `pnpm loop`
with the Figma desktop app open on your own file, which you name in
`fixtures/ui/dsc.config.json`, with the plugin running in that file and the Figma
window in front. Don't commit that change to the setup file.

## The rules a change must follow

1. **One of each.** There is one contract format, one reader and one writer per side
   (code and Figma), one plugin, one transport and one CLI. A change that replaces one
   of them deletes the old one in the same change.
2. **Five commands, three packages.** The commands are `generate`, `status`, `sync`,
   `check` and `init`. The packages are `core`, `cli` and `plugin`. A new command or
   package changes the project's scope, so open an issue first.
3. **The line cap.** `pnpm size` must pass. It counts the source lines in
   `packages/*/src`, `packages/cli/bin` and `scripts/`. A change that goes over the cap
   needs the maintainers' approval before you write it. Look for lines you can remove
   first.
4. **Nothing measured is committed.** The repository contains source, tests, fixtures
   and documents. Don't commit reports, captures, screenshots or scoreboards.
5. **Report a gap before you write code for it.** If the tool doesn't handle
   something, first make the tool report it as `not carried` or `can't compare`, or
   list it in `docs/design.md` under "Known limits the tool does not report". Write
   the code after that.
6. **A decision record before code.** A change to what a user sees, or to the
   contract format, starts with a numbered record in `docs/decisions/` that describes
   what was seen, what is decided and what the change does not do. Write the record
   before the code.
7. **Only two side surfaces.** Besides the tool itself, the project has a
   documentation site and a playground
   ([0160](docs/decisions/0160-a-docs-site-and-a-playground.md)), and no other side
   surface: no dashboard, hosted service, second emitter or benchmark. The tool compares
   pictures in one place only ([0162](docs/decisions/0162-pictures-beside-the-facts.md)).
8. **Deterministic, declared, never guessed.** No AI model takes part in reading,
   comparing or writing. The same input gives the same bytes. Engine code never names
   a design system or a component. Everything the tool knows about a system comes from
   that system's `dsc.config.json` or its contracts.
9. **Plain words.** Write American English in short sentences. A report lists what is
   broken first. Never present a result on the fixtures as proof.

## A change to how something is read

- A change to how CSS is read starts with a row in `packages/cli/test/cases.test.ts`.
  Each row is one small component.
- `fixtures/ui` and `fixtures/ui-tailwind` contain the same four components. A test
  checks that the tool reads the same facts from both, so if you change the look of
  one, make the same change in the other.
- A change that makes the tool read something new also changes contracts that already
  exist. In the pull request, say what an existing contract will report after your
  change, and how a user resolves it.
- A change to the contract format also changes [docs/spec.md](docs/spec.md), in the
  same pull request. [docs/proposing-changes.md](docs/proposing-changes.md) explains
  how to propose one.

## A change a user will notice

Add a changeset to the pull request:

```bash
pnpm changeset
```

Choose the kind of version bump: patch for a fix, minor for something new or, while
the version is `0.x`, for something that breaks. A change to `PROTOCOL` in
`packages/core/src/protocol.ts` is always minor or more, and CI checks that. Then write
a sentence or two for the change log, in plain words.
[docs/releasing.md](docs/releasing.md) explains how releases are made.

## Report a set that does not look like its component

"0 differ" means that code and Figma agree on what the tool reads. It doesn't mean
that the drawn set looks like the component. A set that looks wrong is the most useful
thing you can report. Open an issue with:

1. The whole report from the run that drew the set, or from `dsc status` for that
   component. Its first lines and the sections "Not carried" and "Can't compare"
   matter most.
2. The component's source and its styles, or the smallest component you can make that
   shows the same problem.
3. The component's contract file.
4. One sentence that says what differs: which part, in which variant, and how. A
   picture of the set next to the component in a browser helps. Put both on the same
   background, and attach the picture to the issue. Don't add it to the repository.
5. How the design system is styled (CSS Modules, a utility stylesheet, styles in
   scripts), your `dsc.config.json` without the Figma link, and the commit of this
   repository that you built from.

Take out anything private first. Issues are public.
