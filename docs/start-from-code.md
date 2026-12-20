# Start from code

You have React components and no Figma library for them. This page takes you from an
empty terminal to contracts for a few components, their component sets drawn in Figma,
and one change carried in each direction. A contract is a JSON file that describes one
component: its props, its states, its parts and how each part looks.

Other ways to start: with [only a Figma library](start-from-figma.md), or with
[both code and a Figma library](start-from-both.md).

## What does not work yet

Read this list before you start.

- **React and TypeScript only.** One component per file, with typed props.
- **A component has to render on its own.** The tool mounts each component in a headless
  browser, outside your app. A component that needs a router, a store or data before it
  shows anything is read as empty. You can give the tool a theme or a provider to wrap
  your components in (`code.wrapper` in its setup file).
- **"0 differ" does not mean the set looks right.** It means that both sides, code and
  Figma, agree on everything the tool reads. What a report lists under "Not carried" and
  "Can't compare" is either not drawn or drawn with Figma's defaults. The report also
  compares pictures, and lists the sets that look different ("Pictures"). That
  comparison can miss a faint difference, so look at each set yourself as well.
- **Not carried at all:** transitions and animations, most parts that are moved or
  scaled in place (`transform`), grids with items that span cells, filters, blend modes,
  and most masks and clip paths.
- **Four states only:** hover, active, focus-visible and disabled. If a library's
  scripts mark its states with attributes (`[data-hovered]`), its components get no
  states until you list the attributes in the setup file (`code.states`), and the report
  doesn't warn you that a state is missing.
- **The tool only edits code it can check.** When a designer changes a value in Figma,
  the tool writes it to code only in the component's own stylesheet, script or utility
  classes, by changing a value there or adding a line or a class, and only if a render
  shows that nothing else changes. A value that comes from a library or a theme, and that
  those files can't override, is reported on a `By hand` line, with the file and the
  value to change.
- **Nothing is on npm.** You build the CLI and the plugin from the
  [DS Contracts repository](https://github.com/southleft/ds-contracts).

## What you need

- Node 20.19 or newer, and pnpm to build the repository.
- Chrome, Chromium or Edge. The tool renders your components in one of them, in headless
  mode.
- The Figma desktop app, and a file you can edit. Use a new, empty file the first time.
  The tool writes to that file and no other.
- Your project: React components in TypeScript, with a `tsconfig.json`.

## 1. Build and install

In a clone of the repository, run:

```bash
pnpm install
pnpm pack:beta
```

The second command ends by printing `made beta/: …`. The `beta/` folder now contains
`dsc-cli-0.1.0.tgz` (the CLI) and `plugin/` (the Figma plugin).

Then, in your project:

```bash
npm install -D /path/to/ds-contracts/beta/dsc-cli-0.1.0.tgz
```

In Figma, with your file open, choose Plugins > Development > Import plugin from
manifest and pick `beta/plugin/manifest.json`. Then run the plugin with
Plugins > Development > DS Contracts, and leave its window open. The window
shows "Waiting for dsc".

The plugin works only with the file it was started in. The CLI and the plugin talk to
each other on your own machine, on port 9410. Nothing is sent anywhere else.

## 2. Create the setup file

```bash
npx dsc init "src/components/*/*.tsx"
```

The pattern tells the tool where your components are. The command writes the setup file,
`dsc.config.json`, and prints what it filled in and what is still empty or not set:

```
wrote dsc.config.json
  idPrefix: "my-system", from this folder's name. Every contract's id starts with it
  code.components: finds 24 files
  code.styles: empty. Name the stylesheets every component needs, such as the tokens
  code.wrapper: not set. A system that needs a theme or a provider around every component names it there
  code.attributes: not set. Props that are attributes and no text that is shown (an address, a class name, an id) are named there
  figma.file: empty. Figma is not read until it names the file
Then: dsc generate
```

Open the file. These are the keys that matter when you start from code:

| Key | What to write |
|---|---|
| `figma.file` | The link to your Figma file, copied from the browser or from Share. |
| `figma.page` | The page to draw the sets on. The tool creates it if it isn't there. |
| `figma.collection` | The variable collection to create new variables in, such as `"Tokens"`. The tool creates it if it isn't there. `dsc init` doesn't write this key. Without it the tool creates no variables: it draws tokens as plain values, and the report says `no variable collection is declared (figma.collection), so new tokens are written as plain values`. |
| `code.styles` | The stylesheets that every component needs. These are the ones your app loads once: tokens, a reset, a built CSS file. You don't need to list the styles that a component imports itself. You can use a pattern: `"dist/assets/*.css"`. |
| `code.tsconfig` | The tsconfig that includes your components. A new Vite project has three, and the one to use is `tsconfig.app.json`. |
| `code.wrapper` | The theme or provider that your components need around them, written as file and export: `"src/theme.tsx#Theme"`. Without it the components are rendered with no wrapper, and nothing warns you that it's missing. |
| `code.disabledProp` | The true/false prop that disables your components, if it isn't named `disabled`. |
| `code.attributes` | Props that Figma doesn't need. See step 3. |
| `code.props` | Props that a package declares and that the set should have. A component that uses a library's props type unchanged gets none of them until you add them here: `["tone", "size"]`. The report lists them. |
| `code.slots` | Props that take a component. For each one, give the contract id of the component to show in it: `{ "startIcon": "ui.icon" }`. In Figma, the layer can be switched off and its component swapped. |
| `code.modes` | Your other modes, such as dark. For each one, give the name of the mode in Figma and how your code switches to it: `{ "Dark": ".dark" }`, `{ "Dark": "[data-theme=dark]" }` or `{ "Dark": "(prefers-color-scheme: dark)" }`. Each token then has a separate value in each mode. |
| `code.width` | The width at which to show a component that is as wide as its container (an input, a card), such as `"320px"`. |
| `code.ignore` | Patterns for files that match your components pattern but aren't components: stories, tests, index files. |
| `code.plugins` | A script that exports your build's steps as esbuild plugins, if your styles go through a build step before a browser sees them (Sass, PostCSS, styles compiled from scripts). |

You don't need a key for tokens. A token is a CSS custom property in one of the
stylesheets you listed under `code.styles`. A value that comes from `var(--space-2)` is
carried as the token `{space-2}`, and it becomes a variable in Figma, in the collection
named under `figma.collection`.

If the file has a key the tool doesn't know, every command stops and lists the keys it
does know.

## 3. Write the first contracts

Start with five small components: a badge, a button, a checkbox, an input and a card.

```bash
npx dsc generate src/components/Badge/Badge.tsx
```

The command renders the component in every combination of its options (if there are
too many, only the combinations that change the fewest props from their defaults), writes
`contracts/badge.contract.json`, and reports what it read. The report shows
`wrote contracts/badge.contract.json` under "Written". Under "Not carried" it lists what
it saw but doesn't carry, such as:

```
onClick: a function, which only code can express
```

The tool takes the export named like the file, or else the default export. If the file
has neither, or the tool picks the wrong one, add the export's name to the path. You can
also give the component a name: `Badge.tsx#Badge`, `Badge.tsx#default=Badge`.

A component that doesn't render gets no contract. Its line under "Needs attention" gives
the component's name, then `no contract is written for it:` and the reason. Fix the cause
and run the same command again.

**Cut the props that Figma doesn't need.** A Figma set has a variant for every
combination of its options, so a component with `color`, `radius` and `size` props can
need thousands of variants. List props like these, and props that are HTML attributes,
under `code` in the setup file:

```json
"attributes": ["color", "radius", "asChild", "href"]
```

The props you list there are left out of every contract. They stay in code, and Figma
never gets them. To leave a prop out for one component only, put the component's file
and a colon in front of the prop's name: `"src/Card.tsx:bg"`. After you change this
list, delete the contract and its copy in `contracts/.base/`, and generate the contract
again. This is the only time you regenerate a contract: before anything has been agreed
with Figma.

A regenerated contract has none of the edits you made by hand to the old one (a
`"kind"`, an `"only"`, a `"reach"`), and the report doesn't mention that they're gone.
Copy them over before you draw the set.

Open a contract and read it. You can edit it by hand. [The format](spec.md) explains
what each line means.

## 4. Draw the sets in Figma

Bring the Figma window to the front. Figma draws slowly when its window is in the
background, and drawing a set can time out. Then run:

```bash
npx dsc sync
```

This command writes nothing. It shows what it would write:

```
Figma: connected to "My system".

Would write
  Badge
    Figma: create the component set "Badge": 12 variants, 2 more properties
    Figma: then draw the look of the new variants
    Figma: create variable color-neutral-bg = #f1f5f9
    …

Nothing was written. Run dsc sync --apply to write these changes.
```

Check the number of variants in each set. If a set has more than a hundred or so, go
back to step 3 and cut props. If a line says that a font family
`is not a font this Figma file can use`, tell the tool in the setup file which family
Figma should use instead, before you go on:
`"figma": { "fonts": { "-apple-system": "Inter" } }`.

```bash
npx dsc sync --apply
```

This time the command writes the changes. It draws each set on the page named in
`figma.page`. If the setup file names a `figma.collection`, each token the set uses gets
a variable there. Expect about a second per variant. The tool adds the set's id to the
contract under `bindings.figma`, and it records what the sides now agree on in
`contracts/.base/`. Commit that folder with the contracts.

If the file already has a variable with a token's name and of the same type, layers that
use the token are bound to that variable. If its value differs from the token's, the
"Tokens" part of the report says `They have not agreed on it before, so nothing is written`,
and nothing is written for that token until you choose a side.
`npx dsc sync --apply --prefer code` gives the variable code's value, and `--prefer figma`
keeps the variable's value and changes the token in code.

```bash
npx dsc status
```

This command writes nothing. It shows where everything stands:

```
Facts
  Badge: 0 differ, 165 match, 1 can't compare

5 components: all in agreement
```

The numbers here are only an example.

## 5. Look at each set

The report has already made a first comparison. Once a component's values agree, it
compares a picture of each variant in Figma with a picture of the same variant in the
browser. "Pictures" shows how many variants look the same, and a set with variants that
look different is listed near the top:

```
Looks different (the facts agree, and the pictures do not)
  Alert
    5 of 5 variants: every combination. Look at the set beside the component; "Not carried" and "Can't compare" below may say why.
```

Then look at each set yourself, once. Open the set in Figma next to the component in
your browser, on the same background. The run that drew a set also reports how much it
could not carry, directly under the line for that set:

```
Look at it beside the component: 3 values could not be compared and 2 things are not carried (both listed below). "0 differ" does not count them.
```

If a set looks wrong, the reason is nearly always a line under "Not carried" or
"Can't compare". See "When a set does not look like its component" below.

## 6. Change code

Change one style of one component: a padding, a color, a corner radius. If your
stylesheet is built, build it first, because the tool reads the built stylesheet.
Then run:

```bash
npx dsc sync --apply
```

The tool writes the change to the contract and redraws the affected variants in Figma.

## 7. Change Figma

In Figma, change something on every variant of a set: select them all and give them a
different corner radius. Then run `npx dsc sync --apply` again. The tool writes the
change to the contract.

In code, the tool makes the change in a file that only this component uses: its
stylesheet, its own script, or the utility classes in that script. It changes the value
there, or adds a line or a class where there is no value to change, and it writes only if
a render shows that nothing else changed. The report then says `now uses 6px in place of
--radius-full` or `now uses px-5 in place of px-4`, with the file and the line. If the
value comes from a library or a theme and the component's own files can't override it,
the report has a `By hand` line that explains what to change. Make that change, sync once
more, and everything agrees again.

If you style with utility classes, tell the tool in the setup file how to write a class
for a custom value (for Tailwind,
`"classes": ["{name}-[{value}]", "[{property}:{value}]"]` under `code`), and build your
styles before the next run when the report asks you to.

## 8. Keep code and Figma in sync

- `npx dsc status` shows where things stand. It exits with 0 when everything agrees,
  with 1 when anything differs or could not be read, and with 2 if there is a mistake in
  the command or the setup file.
- `npx dsc check` compares code with the contracts and doesn't need Figma. Run this one
  in CI.
- `npx dsc sync` shows what would be written. `npx dsc sync --apply` writes it.
- Sync doesn't remove anything by itself. If one side has dropped a prop or an option,
  the removal is held back until you run with `--allow-delete`.

## When a set does not look like its component

1. Read the first lines of the report. If it begins `Figma was not read`, the counts
   compare the contract with code only. Bring your file's tab into view, run the plugin
   there again, and run the command again.
2. Read "Not carried" and "Can't compare" for that component. Each line identifies a
   part of the component and describes what the tool saw there. That is usually the
   answer: what the line describes is outside what a contract carries, and the set was
   drawn without it.
3. Check the setup file. A component rendered without its theme looks bare
   (`code.wrapper`). A component that fills its container is drawn only as wide as its
   content unless you declare a width (`code.width`). If a stylesheet is missing
   (`code.styles`), the component is read as having no styles at all.
4. Check for these cases, which the report mentions in its first lines:
   - `with no words for label…`: when the component isn't given this text, it shows
     something else in its place, so no property can show and hide the text. The set is
     drawn with sample text. (If the component only leaves the text's element out, the
     set does get a property for it, `Show label`.)
   - If a component looks different with a prop left out than with any of the prop's
     options (a badge with no `tone`), the prop gets one more option, `none`, which
     stands for leaving the prop out. The set uses it as the default. Only if `none`
     is already an option does the report say
     `left out, status looks like none of its options`: give the prop a default in code,
     or list it under `code.attributes`.
5. If a true/false prop changes the look and the set doesn't show it, write
   `"kind": "VARIANT"` under that prop's `bindings.figma` in the contract and sync. The
   set then has a variant for that prop.
6. If the report says `Conflict: … have not agreed on it before` after you updated the
   tool, the new version has read something in code that the contract had taken from
   Figma. `npx dsc sync --apply --prefer code` resolves the conflict in favor of code.
7. If none of that explains it, it's a bug in the tool. Report it:
   [CONTRIBUTING.md](../CONTRIBUTING.md) explains what to send.
