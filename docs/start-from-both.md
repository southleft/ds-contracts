# Start from both

You have React components and a Figma library that roughly match, and neither was built
from the other. This page takes you from an empty terminal to one component paired with
its existing component set, a report you know how to read, and a first sync that settles
the differences between the two sides.

You can also start with [only code](start-from-code.md), or with
[only a Figma library](start-from-figma.md).

## What does not work yet

Read this list first. This is the hardest way to start, and the one with the most
manual work.

- **You pair each component by hand.** The tool never pairs a component with a set just
  because they have the same name. You write the set's id into the contract, the JSON
  file that describes what the component and its set share. Then you go through the
  props and the parts (the component's named elements) one by one and declare what
  belongs to one side only.
- **On a first pairing, every value that differs is a conflict.** The tool writes
  nothing for such a value until you say which side wins. Expect a long first report.
- **`sync --apply` writes to your library.** It adds to a paired set whatever code has
  and the set lacks: properties, variants, layers and variables. It doesn't remove
  anything. Pair against a duplicate of your library file first, and read every `Figma:`
  line of a dry run before you add `--apply`.
- **The number of combinations grows fast.** The tool compares the look (a component's
  layout, color, type, borders and so on) in every combination of options and states.
  Every prop on either side multiplies the number of combinations, unless the contract
  keeps the prop on one side. The limit is 6,000 combinations per component.
- **The component's root is the variant's own layer unless you name another.** If the
  variants in your set wrap the component in another frame, the set doesn't line up with
  the component's root element until you write the path to the component's layer as
  `bindings.figma.layer` on the root part. The tool never writes it for you.
- **Not carried** (the tool doesn't take these from one side to the other): Figma's
  native slots that hold more than one item, instances of components that have no
  contract in the same folder (other than those made only of shapes, which are read as
  drawings), states other than hover, active, focus-visible and disabled (in Figma,
  another option of a state property is read as a true/false prop instead), transitions
  and animations, and some parts that are moved or scaled in place.
- **Variable names can collide when two systems share a Figma file.** When the tool
  writes a token to Figma, it uses any variable in the file with the token's name and
  type, so two systems that have a token of the same name share one variable.
- **The tool only edits code it can check.** When a value from Figma wins, the tool
  writes it in the component's own stylesheet, script or utility classes, and only if a
  render shows that nothing else changes. A variable's new value goes into the stylesheet
  that declares its token. What the tool can't write, such as a value from a library or a
  theme that the component's own files can't override, becomes a `By hand` line in the
  report, for you to change yourself. The tool writes no elements into your components.
- **Nothing is on npm.** You build the CLI and the plugin from the
  [DS Contracts repository](https://github.com/southleft/ds-contracts).

## What you need

- Node 20.19 or newer, and pnpm to build the repository.
- Chrome, Chromium or Edge. The tool renders your components in one of them, in headless
  mode.
- The Figma desktop app, and a duplicate of your library file that you can edit.
- Your project: React components in TypeScript, one per file, with typed props. Each
  component has to render on its own, outside your app. You can give the tool a theme or
  a provider to wrap them in.

## 1. Build and install

In a clone of the repository:

```bash
pnpm install
pnpm pack:beta
```

The second command ends by printing `made beta/: …`. The `beta/` folder now contains
`dsc-cli-0.2.0.tgz` (the CLI) and `plugin/` (the Figma plugin).

In your project:

```bash
npm install -D /path/to/ds-contracts/beta/dsc-cli-0.2.0.tgz
```

In Figma, with the duplicate of your library open, choose Plugins > Development > Import
plugin from manifest and pick `beta/plugin/manifest.json`. Then run the plugin from
Plugins > Development > DS Contracts, and leave its window open. The window shows
"Waiting for dsc". The plugin works only with the file you started it in.

## 2. Create the setup file

```bash
npx dsc init "src/components/*/*.tsx"
```

The command writes the setup file, `dsc.config.json`, and lists what is still missing
from it. Open the file. When you start from both, the `figma` keys matter most. They
describe how your library names things, so that the tool looks for your names and not
its own.

| Key | What to write |
|---|---|
| `figma.file` | The link to the duplicate of your library. |
| `figma.page` | A page for the sets that the tool draws itself. Paired sets stay where they are. |
| `figma.labelCase` | How a name in code becomes a label in Figma. With `sentence`, `fullWidth` becomes "Full width". With `title`, it becomes "Full Width". With `same`, the label is the name, letter for letter. Pick the one that matches most of your library. |
| `figma.stateProperty` | The name of the variant property that holds the states in your sets, exactly as it is written in Figma. |
| `figma.stateDefault` | The label of that property's option for the resting state. |
| `figma.stateLabels` | Your labels for the states, if they aren't the ones `labelCase` produces: `{ "active": "Pressed", "disabled": "Disable" }`. |
| `figma.variables` | Which variable goes with which token, for variables whose code syntax in Figma doesn't name the token. An asterisk stands for the rest of the name: `{ "Spacing/*": "space-*", "Colors/Neutral/*": "gray-*" }`. |
| `figma.fonts` | The font family Figma should use in place of one it doesn't have: `{ "-apple-system": "Inter" }`. |
| `figma.collection` | The variable collection in which the tool creates new variables. If you leave it out, the tool creates no variables in your library. |
| `code.styles` | The stylesheets that every component needs: tokens, a reset, a built CSS file. |
| `code.ignore` | Patterns for files that match your components pattern but aren't components: stories, tests, index files. |
| `code.wrapper` | The theme or provider that your components need around them: `"src/theme.tsx#Theme"`. |
| `code.disabledProp` | The true/false prop that disables your components, if it isn't called `disabled`. |
| `code.attributes` | Props that no set needs: HTML attributes, class names, props that pass a CSS property through. A prop listed here is left out of every contract. |
| `code.props` | Props that a package declares and that the set should have. If a component uses a library's props type as it is, none of those props are read until you list them here: `["tone", "size"]`. The same goes for props of React's own, such as `checked`. The report names a package's props, and React's own where the component uses them by name. |
| `code.modes` | Your additional modes, such as dark: the name of each mode in Figma and how your code turns it on, as in `{ "Dark": ".dark" }`. Each token then has a separate value for each mode. The first mode of a collection has to be the look your code has at rest: a collection that starts with a mode you name here isn't compared. |
| `code.width` | The width to show a component at when it fills its container, such as `"320px"`. |

Don't set `code.create` here. If it is set, sync tries to write a new component for
every contract that doesn't name one.

The tool matches a variable to a token in one of three ways: by the variable's code
syntax in Figma (`var(--space-2)`), by an entry in `figma.variables`, or by the
variable's own name with each `/` and each space replaced by `-`. If a value in Figma
is bound to a variable that code has no token for, the tool compares the value the
variable resolves to, and the report has a line for it:

```
Figma: 14 values that Figma holds as a variable code has no token for (…) are compared by what the variable is worth there
```

## 3. Write a contract from code

Start with one small component that has a set in your library, with two or three props
and no more than ten options on any of them. A badge is a good first choice, unless it
comes in twenty colors.

```bash
npx dsc generate src/components/Badge/Badge.tsx
```

This writes `contracts/badge.contract.json` from the component: its props, states, parts
and look. The contract gets the component's name. To give it your set's name instead,
add the export and that name after the file, as in `Badge.tsx#Badge=Tag` for a set
named Tag. A name can contain only letters and digits, and has to start with a letter.

Check the number of combinations before you go on. If the report says the component has
too many, list some of its props under `code.attributes`, delete the contract and its
copy in `contracts/.base/`, and generate the contract again.

## 4. Pair it with its set

```bash
npx dsc status Badge
```

If your library has a set with exactly the contract's name, the report tells you where
the set is and what to add to the contract:

```
Figma already has a set named "Badge" (page "Components", node 12:34). To pair with it, add "nodeId": "12:34" under bindings.figma in contracts/badge.contract.json. Until then nothing is written to Figma for it.
```

Add it as the message says. The top of the contract then looks like this:

```json
"bindings": {
  "figma": { "nodeId": "12:34" },
  "code": { "file": "src/components/Badge/Badge.tsx", "export": "Badge" }
},
```

The first time sync writes, it adds the Figma file's key next to the node id.

**A set with a different name** (one that differs by a space, a symbol or a word) gets
no such line in the report. To find its id, read the library once into another folder,
as in steps 1 to 3 of [start from Figma](start-from-figma.md): `dsc generate --from
figma` writes a contract for each set on a page, and each has the set's `nodeId`. This
is worth doing anyway, because those contracts show each set's properties with their
labels and the names of its layers, which you need in the next steps. Keep that folder
separate from your project, and don't let sync write anything from it.

If you leave `nodeId` out for a set like this, sync draws a new set for the component on
the page named in `figma.page`, in addition to the set your library already has.

## 5. Read the first report

```bash
npx dsc status Badge
```

Read it from the top. `status` doesn't write anything.

1. **The first line.** `Figma: connected to "…"` shows which Figma file was read. If the
   line says `Figma was not read: the plugin is open on another file`, every count below
   it compares the contract with code only. Bring the right file's tab into view, run
   the plugin there, and run the command again.
2. **"Needs attention".** What is holding this component up: a conflict, a set that no
   longer exists, too many combinations, a `By hand` line. On a first pairing, a
   conflict starts with the value each side has:

   ```
   padding-right of root (size=2): the contract has "6px", code has "6px", Figma has "5.6px"
   ```

   and ends with `say different things and have not agreed on it before. Nothing is
   written for it until they agree.`

3. **"Facts".** One line per component:
   `Badge: 212 differ, 1480 match, 96 can't compare` (the numbers are an example). Use
   this line to count values, because a single line under "Needs attention" can cover
   one combination or thousands.
4. **"Can't compare".** Values that the tool couldn't read from one side as a single
   plain value, each with the reason.
5. **"Not carried".** Things the tool saw on one side that the contract doesn't include.
   A layer of the set that no part corresponds to is listed here:

   ```
   Figma: layer "checkbox-container" has no part in the contract
   ```

The command exits with code 1 as long as anything differs.

Before you change anything, sort the differences into three groups:

- **Names.** The same thing has a different name on each side: a property, an option, a
  layer.
- **One side only.** A prop, an option or a part that one side has and the other doesn't
  need.
- **Real differences.** A padding, a color or a radius that really is different on the
  two sides. These are the reason you're doing this.

In steps 6 and 7 you clear the first two groups by declaring them in the contract. In
step 8 you settle the third.

## 6. Declare the props

Open the contract. The tool makes none of the changes below, so you write each of them
by hand. Run `npx dsc status Badge` after each change.

**The same prop under a different label.** The contract expects the label that
`labelCase` produces. If your set uses a different label, write it in the contract:

```json
{ "name": "variant", "type": { "enum": ["solid", "soft", "outline"] }, "default": "soft",
  "bindings": {
    "figma": { "kind": "VARIANT", "property": "Style", "values": { "soft": "Soft (default)" } },
    "code": { "prop": "variant" }
  } }
```

`property` is the property's name in the set, including any symbol or emoji in it.
`values` lists the set's label for each option whose label isn't the one `labelCase`
produces. Until you do this, the tool reads code's prop and the set's property as two
props: one that is missing in Figma and one that exists only there.

**The default text of a text prop.** If code gives the prop no default, the contract has
sample text that the tool made up (`"default": "Children"`), and your set has its own
text. `--prefer code` doesn't settle this difference, because code has no text to prefer.
Write the set's text as the prop's `default`.

**A prop that only code has.** Keep it in code:

```json
{ "name": "asChild", "type": "boolean", "default": false, "only": "code",
  "bindings": { "code": { "prop": "asChild" } } }
```

The tool then never adds the prop to Figma and makes no variant for it. If no set has
any use for a prop, list it under `code.attributes` in the setup file instead.

**A property that only the set has.** Add it to the contract and keep it in Figma:

```json
{ "name": "iconStart", "type": "boolean", "default": false, "only": "figma",
  "bindings": { "figma": { "kind": "BOOLEAN", "property": "iconStart" } } }
```

The report then shows this line under "Not carried":

```
iconStart: the contract keeps this prop in Figma alone, so code is not given it
```

**Options that only one side has.** Keep them on that side by listing their names:

```json
"only": { "code": ["purple", "cyan"], "figma": ["brand"] }
```

The prop's default option has to exist on both sides.

**A true/false prop that is a variant property in your set.** Add `"kind": "VARIANT"`
under the prop's `bindings.figma`.

## 7. Declare the parts

The contract's parts came from the component's elements. For each part, the tool looks
in the set for a layer with the part's name, under the layer of the part's parent.

**A layer with a different name, or deeper in the tree.** Write the layer's name in the
contract. A name with a `/` in it is a path down from the parent part's layer:

```json
"label": {
  "text": { "prop": "children" },
  "bindings": { "code": { "selector": "span" }, "figma": { "layer": "Content/Label" } }
}
```

If a part has no `bindings` in the contract, add that key with only the `figma` line in
it.

**A part that only code has** (a wrapper element, a focus ring drawn with `::before`).
Keep it in code. Every part under it stays in code too:

```json
"before": { "only": "code", "styles": { … }, "bindings": { "code": { "selector": "::before" } } }
```

The report then shows:

```
Figma: before: the contract keeps this part in code alone, so Figma is not given it
```

If you don't keep the part in code, sync creates a layer for it in your set.

**A layer that only the set has** needs no change. It stays in the set, and the report
lists it under "Not carried". A layer that someone adds after the first sync is listed
under "Needs attention" instead, until the contract has a part for it. If code doesn't
need that layer, give the part `"only": "figma"`.

**Too many combinations.** If the report says

```
it has 20736 combinations of options and states (in code …, in Figma …), and the limit is 6000
```

keep more props on one side, or add a reach at the top of the contract, after
`"name"`:

```json
"reach": 2,
```

The contract then covers only the combinations in which at most two props are away from
rest (set to something other than their default). The other combinations aren't
compared or written. If your set already has combinations beyond the reach, the tool
adds nothing to it.

## 8. Settle what is left, and sync

What is left under "Needs attention" should now be real differences. For each of them,
one side is right. Decide which side that is, for the whole component:

- **Code is right.** Sync changes the set to match code.
- **Figma is right.** Sync writes the set's values to the contract. In code, the tool
  writes each one to the component's own files, or the report has a `By hand` line for it.

Run without `--apply` first:

```bash
npx dsc sync Badge --prefer code
```

Read "Would write". Every line that starts with `Figma:` is a change to your library:

```
Would write
  Badge
    write contracts/badge.contract.json
    Figma: draw or change the look of 12 variants
    record what the sides agree on (contracts/.base/badge.json)

Nothing was written. Run dsc sync --apply to write these changes.
```

If a line adds a property, a variant or a layer that you didn't expect, or adds a prop
to your component (`src/…: add prop …`), go back to steps 6 and 7, because something
is still undeclared. If a line says that a font family `is not a font this
Figma file can use`, add it to `figma.fonts` with a family Figma can draw in its place.

Bring the Figma window to the front. Then:

```bash
npx dsc sync Badge --apply --prefer code
```

Use `--prefer figma` instead if Figma is right. The report says `settled conflicts over
N values for code (--prefer code)` and lists what it wrote. What the two sides now agree
on is recorded in `contracts/.base/badge.json`. Commit that file with the contract.

If each side is right about some of the values, settle them in two passes. First change
the values that should lose, on the side that has them (in the stylesheet, or in Figma).
Then run with `--prefer` for the rest.

```bash
npx dsc status Badge
```

`1 component: all in agreement` and exit code 0 mean that the two sides agree on
everything the tool reads. From now on, a change on either side reaches the other with
one sync, as in steps 6 to 8 of [start from code](start-from-code.md).

Then do the next component. The setup file is finished, so you repeat only steps 3 to 8.

## 9. Look at the set

Put the set in Figma next to the component in a browser, on the same background, and
compare them one variant at a time. "0 differ" doesn't count anything listed under
"Not carried" or "Can't compare", and it doesn't look at anything shown by a part that
is kept on one side. The picture check looks at those. Once the values agree, the tool
compares a picture of each variant with the browser's picture of the component.
"Pictures" counts the variants that look the same, and a set that looks different is
listed under "Looks
different (the facts agree, and the pictures do not)", even when the cause is a part
kept on one side.

## When a set does not look like its component

1. **Read the top of the report.** `Figma was not read` and `Figma could not read it:
   Unable to establish connection to Figma after 10 seconds` both mean that the counts
   don't include Figma. Bring the file's tab, and the page the set is on, into view.
2. **Read "Not carried" and "Can't compare" for the component.** A layer with no part,
   an instance, an effect or a blend mode listed there is left out of the comparison.
   The two sides can differ in those places while the report shows "0 differ".
3. **Look for a part kept on one side.** Anything that `"only": "code"` or
   `"only": "figma"` keeps on one side isn't compared. That is what you asked for, and
   it can be where the difference is.
4. **Check the reach.** A variant that is wrong only when several props are away from
   rest may be beyond the combinations the contract covers.
5. **Check the variables.** `{muted}: code has #f5f5f5, Figma has #6b7280` under
   "Tokens" means that a token and its variable have different values. If the two sides
   have not agreed on it before, nothing is written for it until you settle it with
   `--prefer code` or `--prefer figma`.
6. **Check the setup.** If `code.wrapper` or `code.styles` is missing, the component
   renders without its wrapper or without those stylesheets, and the look read from code
   is wrong. If code wins, sync writes that wrong look to the set.
7. If none of that explains it, it is a bug in the tool. Report it:
   [CONTRIBUTING.md](../CONTRIBUTING.md) explains what to send.
