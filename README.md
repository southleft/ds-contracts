# DS Contracts

**Keep a React component and its Figma component set in sync with one JSON file.**

<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://ds-contracts-trailer.pages.dev/hero-loop-dark.webp">
    <source media="(prefers-color-scheme: light)" srcset="https://ds-contracts-trailer.pages.dev/hero-loop-light.webp">
    <img alt="A designer changes the padding of a Badge in Figma, and dsc sync --apply updates the contract and the stylesheet. An engineer then changes it back in code, and the same command updates the contract and the Figma set." src="https://ds-contracts-trailer.pages.dev/hero-loop-light.webp">
  </picture>
</p>

If your design system has the same components in React and in Figma, you maintain each one
twice, and changes usually move from one to the other by hand. A contract is a JSON file that
describes what a React component and its Figma component set have in common: the props, the
states, the parts (such as a label and an icon), and how each part looks in every variant.

[![Watch the DS Contracts trailer (2 minutes 30 seconds)](https://ds-contracts-trailer.pages.dev/poster-v2.jpg)](https://ds-contracts-trailer.pages.dev/trailer-v2.mp4)

*The trailer, 2 minutes 30 seconds, with sound and captions.*

**[Read the docs](https://dscontracts.pages.dev)** · **[Try the playground](https://dscontracts.pages.dev/playground/)**: a component, its contract and its Figma set side by side in your browser, with nothing to install.

```mermaid
flowchart LR
  code["React component"] <--> contract["Contract (JSON)"] <--> figma["Figma component set"]
```

Change the code, the contract or the Figma set, then run `dsc sync --apply`, and the tool
updates the other two. It does this for what both React and Figma can represent: props,
variants, states, layout and look. Anything else is left alone.

This repository contains two things:

- **The contract format**, as a draft candidate specification: [docs/spec.md](docs/spec.md).
- **One implementation of it**: `dsc`, a command-line tool, and a Figma plugin. Both are in public beta.

The format is a candidate, not a standard, and it will change. The tool is new, so read
[what it covers](#what-it-covers) before you run it on a library you care about.

[Start](#three-ways-to-start) ·
[The format](docs/spec.md) ·
[A first hour with it](docs/beta-guide.md) ·
[How it works](docs/design.md) ·
[Decisions](docs/decisions/)

## What it changes for your team

Keeping a Figma library and a code library in sync is mostly manual work. Typically a
designer hands off a change as a redline or a screenshot, an engineer rebuilds it, and from
time to time someone audits both libraries to find what was missed. With a contract for each
component, `dsc status` lists the differences and `dsc sync --apply` writes the ones it can.

- **A designer changes a padding or a color in Figma.** `dsc sync --apply` writes the new
  value into the contract. It also writes it into the component's stylesheet, after rendering
  the component in a browser to check that nothing else changes, so the engineer gets a diff
  to review. If the tool can't make the change in the component's own files without changing
  something else, the report tells you what to change by hand.
- **An engineer adds a variant or a prop.** `dsc sync --apply` adds it to the contract and
  draws the new variants in the Figma component set. Each variant is drawn the way the
  component renders in a browser, and values that come from tokens are bound to Figma
  variables.
- **A pull request changes how a component looks.** `dsc check` runs in CI. It compares the
  code with the contracts and fails when they no longer match, and it reports the value,
  the part and the variants affected. Reviewers see what changed before it ships.
- **You take over a library that has drifted.** `dsc status` lists every value where the
  Figma set and the code disagree, part by part and variant by variant. For components whose
  values all match, it also compares a picture of each Figma variant with the rendered
  component and lists the sets that still look different.

Designers keep working in Figma and engineers in code. The contract is a JSON file in your
repository, so a change to it goes through review like any other change.

Before this beta, the tool was run on open-source design systems that use the common ways of
styling React components: plain CSS, CSS Modules, Sass, Tailwind, styled-components, Emotion,
vanilla-extract and Panda. The [decision records](docs/decisions/) describe what those runs
turned up and what was changed. Your system may still turn up something new. The report
usually says what the tool could not handle, and its "Looks different" section lists the sets
that look different from their components even though all the values agree.

## What it looks like

This is part of the contract the tool writes for the Badge in
[`fixtures/ui`](fixtures/ui/src/Badge). A name in braces, such as `{space-3}`, is one of
the design system's tokens, and `when` lists only what a variant or a state changes from
the default.

```json
{
  "contract": 1,
  "id": "ui.badge",
  "name": "Badge",
  "props": [
    {
      "name": "size",
      "type": { "enum": ["sm", "md"] },
      "default": "md",
      "bindings": {
        "figma": { "kind": "VARIANT", "property": "Size" },
        "code": { "prop": "size" }
      }
    }
  ],
  "anatomy": {
    "root": {
      "styles": {
        "gap": "{space-1}",
        "padding-right": "{space-3}",
        "background-color": "{color-neutral-bg}"
      }
    }
  },
  "when": [
    { "if": { "size": "sm" }, "set": { "root": { "padding-top": "0px" } } }
  ]
}
```

If you change the Badge's padding in its stylesheet from one token to another, the report
shows what the contract has and what the code has now:

```text
Differs (dsc sync --apply settles these)
  Badge
    padding-right of root (size=md): the contract has "{space-3}", code has "{space-2}". Changed in code; sync writes "{space-2}" to the contract.
    padding-left of root (size=md): the contract has "{space-3}", code has "{space-2}". Changed in code; sync writes "{space-2}" to the contract.

Facts
  Badge: 10 differ, 1195 match, 1 can't compare
```

The report shows two lines but counts ten values. The Badge also has a `tone` prop with five
options, which the excerpt above leaves out, and each line applies to all five.
`dsc sync --apply` then updates the contract and those variants in Figma. A change that a
designer makes in Figma is reported the same way, and sync writes it to the contract and,
where it can, to the stylesheet.

## What it does

- **Reads a React component.** Its props, their options and their defaults come from the
  TypeScript types. How it looks comes from rendering every combination of its options, in
  every state. A component with more than 6,000 combinations is rendered in the ones nearest
  to its defaults.
- **Reads a Figma component set** through the plugin: its properties, its variants and
  the layers of each variant.
- **Compares** both with the contract, one fact at a time. A fact is a single value at a
  single address, such as the gap of the root part in the small primary variant on hover.
  The report counts each fact as match, differs or can't compare.
- **Merges changes** from the code, the contract and Figma, against the last version that all
  three agreed on. A change made in one of them is applied to the other two. If two of them
  change the same fact in different ways, that is a conflict, and nothing is written for it
  until you say which one wins.
- **Draws and updates component sets in Figma** from a contract: variants, properties,
  layers, auto layout, fills, borders, radii, shadows and text, with a variable for each
  token.
- **Writes a first version of a component and its stylesheet** from a contract that was read
  from Figma, using a template you provide.
- **Is deterministic.** No AI model is involved in reading, comparing or writing, and the same
  input always produces the same bytes. The tool doesn't guess anything about your system:
  what it needs to know is declared in `dsc.config.json` or in the contracts.
- **Never regenerates a contract.** Changes are merged in one fact at a time, so anything
  you wrote by hand is kept.

There are five commands:

| Command | What it does |
|---|---|
| `dsc init <patterns>` | Creates `dsc.config.json`. The patterns tell it where your components are. |
| `dsc generate [files]` | Writes a contract for each component that doesn't have one. With `--from figma [names]`, it does the same for the component sets on the Figma page. |
| `dsc status [names]` | Compares the contracts, the code and Figma. Writes nothing. |
| `dsc sync [names]` | Shows what would change. `--apply` writes the changes. `--prefer contract\|code\|figma` resolves conflicts in favor of that side. `--allow-delete` lets it remove props, options and states. |
| `dsc check [names]` | Compares the code with the contracts only. Meant for CI. |

`status`, `sync` and `check` exit with code 0 when everything agrees, 1 when something
differs, is blocked or needs a decision from you, and 2 when there is a mistake in the
command or in `dsc.config.json`. A set whose values agree and whose picture looks different
is in the report, but doesn't change the exit code.

## Install

You need Node 20.19 or newer, pnpm, the Figma desktop app, and Chrome, Chromium or Edge.
There is no npm package or Figma Community plugin yet, so you build both from this
repository.

```bash
git clone https://github.com/southleft/ds-contracts.git
cd ds-contracts
pnpm install
pnpm pack:beta
```

This creates a `beta/` folder with the CLI as a package (`dsc-cli-0.2.0.tgz`) and the
plugin as a folder (`plugin/`). Then, in your own project:

```bash
npm install -D /path/to/ds-contracts/beta/dsc-cli-0.2.0.tgz
```

In Figma, open your file and choose Plugins > Development > Import plugin from manifest,
then pick `beta/plugin/manifest.json`. Run the plugin from the same menu, where it is listed
as DS Contracts, and leave its window open. The CLI and the plugin talk to each other on
your own machine, over port 9410. Nothing is sent anywhere else.

Use a new Figma file for testing, or a duplicate of your library. The tool writes only to
the Figma file named in `dsc.config.json`.

## Three ways to start

Pick the one that matches what you have. If you have neither, use the starter: twenty React
components, the same ones the playground shows, with their contracts already written
(`starter/`) and ready to be drawn into your own Figma file. See
[docs/start-from-the-starter.md](docs/start-from-the-starter.md).

### You have code and no Figma library

The tool writes a contract for each component, then draws the Figma component sets from
the contracts.

```bash
npx dsc init "src/components/*/*.tsx"      # then fill in dsc.config.json
npx dsc generate src/components/Badge/Badge.tsx
npx dsc sync                               # shows what would be drawn
npx dsc sync --apply                       # draws the set
npx dsc status
```

Full page: [docs/start-from-code.md](docs/start-from-code.md).

### You have a Figma library and no code

The tool reads a contract from each component set, then writes a first version of the React
component and its stylesheet from that contract. This is the newest path, and what it
writes is a first draft with no behavior.

```bash
npx dsc init "src/*/*.tsx"                 # then fill in dsc.config.json, with code.create
npx dsc generate --from figma
npx dsc sync Chip                          # shows what would be written
npx dsc sync --apply Chip                  # writes src/Chip/Chip.tsx and its stylesheet
npx dsc status
```

Full page: [docs/start-from-figma.md](docs/start-from-figma.md).

### You have both, and they roughly match

The tool writes a contract from the component, and you pair it by hand with the Figma set
that already exists. You then declare anything that belongs to only one side, and choose
which side wins where the two differ. This path takes the most manual work, and
`sync --apply` writes to your library, so try it on a duplicate first.

```bash
npx dsc init "src/components/*/*.tsx"      # then fill in dsc.config.json
npx dsc generate src/components/Badge/Badge.tsx
npx dsc status Badge                       # says where the set is; add its nodeId to the contract
npx dsc status Badge                       # the first report: read it top down
npx dsc sync Badge --prefer code           # shows what would change; or --prefer figma
npx dsc sync Badge --apply --prefer code
```

Full page: [docs/start-from-both.md](docs/start-from-both.md).

## What it covers

DS Contracts works with React and TypeScript on the code side and Figma on the design side.
It syncs what both can represent, as listed below. Most of what it reads but can't sync
appears in the report, under "Not carried" or "Can't compare".

| | Kept in sync |
|---|---|
| **Interface** | Props that take one of a fixed list of values (options), true/false props and text props, with their defaults |
| **States** | Hover, active, focus-visible and disabled. A selected, loading or invalid look is handled through the prop that sets it |
| **Layout** | Rows, rows that wrap, columns and grids: size, gap, padding, alignment and order |
| **Look** | Color, type, borders, corners, shadows, blurs, gradients, pictures and icons |
| **Nested components** | A Button inside a Card becomes an instance of the Button's component set, with the variant your code gives it. In the other direction, a component that the tool writes from a Figma set imports and uses your Button |
| **Icons and slots** | A prop that takes a component becomes a layer in Figma that can be turned off or swapped |
| **Tokens** | Matched by name. Where a token has no Figma variable, the tool creates one. A new value can go from either side to the other, in light and dark modes |

**Stays in code:** transitions, animations and media queries. The tool reads a component as
it looks at rest and in each state. A component that fills its container is read at a width
you set.

When a change in Figma wins, the tool writes it into your code only if a render confirms
that nothing else changes. It can change a value in the component's own stylesheet or
script, swap one utility class for another, add a declaration, a rule or a class where there
is no value to change, or take one out. If the style comes from a library or a theme, it
tries to override it in the component's own files. The report lists what is left for you to
change by hand. New elements are always left to you, because the tool doesn't write those
into a component you already have. It never renames or deletes variables you already have in
Figma.

**To get a good result:**

- **Read the "Pictures" line of the report.** Once a component's values all agree, the tool
  also compares a picture of every Figma variant with the component in a browser. The line
  says how many variants look the same, and a set that looks different is listed near the top
  of the report. The "Not carried" and "Can't compare" sections usually explain why.
- **Pick components that render on their own.** The tool mounts each component in a headless
  browser, outside your app. In `dsc.config.json` you can name a theme or a provider to wrap
  them in, the parent that a component needs around it, and sample values for props. A
  component that fetches data as it renders is read without that data, and the report says so.
- **Declare your state attributes if scripts set them.** A library that marks hover with an
  attribute such as `[data-hovered]` needs those attributes listed in `dsc.config.json`
  (`code.states`). Without them the tool misses those states, and the report doesn't warn
  you.
- **Use one Figma file for each design system,** and keep it open and in view while the tool
  draws a set.
- **Start with a few components.** The project's own tests run on small components made for
  the project, so a problem that is specific to your system only shows up when you run the
  tool on it.

## Where things are

| Path | What it is |
|---|---|
| [docs/spec.md](docs/spec.md) | The contract format, described independently of the tool. A draft candidate. |
| [docs/beta-guide.md](docs/beta-guide.md) | A first hour with the tool, step by step. |
| [docs/design.md](docs/design.md) | How the tool works, what it syncs, and its known limits. |
| [docs/decisions/](docs/decisions/) | A numbered record of each decision. |
| `packages/core` | The format, facts, compare, merge and planning. Pure TypeScript. |
| `packages/cli` | The `dsc` command, the React reader and writer, and the bridge to the plugin. |
| `packages/plugin` | The Figma plugin. |
| `starter` | The playground's twenty components and their contracts, to clone and use. |
| `fixtures/ui`, `fixtures/ui-tailwind` | The four small components the tests run on. |

## Contributing

[CONTRIBUTING.md](CONTRIBUTING.md) explains how to run the tests, the rules a change has
to follow, and how to report a component set that doesn't look like its component. Anyone
can open an issue, suggest an idea or send a pull request. [GOVERNANCE.md](GOVERNANCE.md)
describes how decisions are made, [docs/proposing-changes.md](docs/proposing-changes.md)
how to propose a change to the format, and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) how we
treat each other.

## How it compares

DS Contracts syncs components in both directions (their props, variants, states, layout
and look) and keeps syncing them after the first run. It is meant to work alongside the
tools a team already has.

| If you use | It | DS Contracts adds |
|---|---|---|
| Figma Code Connect | Links a Figma component to its code, so Dev Mode shows a real snippet | A value-by-value comparison of how the two look, and a way to move a change from one to the other |
| Tokens Studio, Style Dictionary | Keeps token values in one place and turns them into code and Figma variables | The components that use those tokens: their props, variants, states, layout and parts |
| Chromatic, Percy and other visual tests | Compares a component with its own earlier screenshots | A comparison with its Figma set, and a way to apply the change to the other side |

## License

[MIT](LICENSE). It covers the contract format, the CLI and the plugin.
