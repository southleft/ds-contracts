# Start from Figma

Use this page if you have a Figma library and no code for it. It takes you from an
empty terminal to contracts made from your component sets, and a first React component
and stylesheet written from each contract. A contract is a JSON file that records a
component's props, states and parts, and how each part looks.

You can also start with [only code](start-from-code.md), or with
[both code and a Figma library](start-from-both.md).

## What does not work yet

Read this list before you start. This way of starting is the newest of the three.

- **Each component the tool writes is a first draft.** It has the set's props, an
  element for each of its parts, and a stylesheet. (A part is a named piece of the
  component. In the set it is a layer, and in code it is an element.) The draft has no
  behavior: no event handlers, focus management or roles. All boxes are written with
  one tag and all texts with another. You choose those two tags once, for all
  components. If a part should be a `button` or a link, change its tag by hand.
- **Layers that get no part.** The tool makes a part from a frame, a rectangle, a
  straight line, a text layer or a drawing (a vector, another shape, a group or an
  instance, if everything in it is a shape with solid colors or gradients). It also makes
  one from an instance of a set that has a contract in the same folder, and the new
  component then uses that set's component. So make the contracts for the small
  components (Button, Badge) first. These layers get no part: a group, or an instance of
  any other component, that holds a text, a picture or a blend mode; a text layer that has
  no words and no text property; a layer that is another kind of layer in some variants,
  or an instance of another component there; and a drawing that is hidden in every variant
  and has a mask, an effect or a gradient. The report lists them with the reason, and the
  component is written without them. An icon that is another icon in some variants does
  get a part: it is one drawing that changes.
- **A property that still has the name Figma gave it.** If a set has a variant property
  called "Property 1" with two or more options, it gets no contract until you name the
  property and its options in Figma. The report says so. If you can't edit the file,
  duplicate it first.
- **A set that doesn't draw every combination.** Where a variant is missing, the component
  looks as its options do in the other variants. The report says so under "Not carried".
- **Properties exposed from a nested instance.** An exposed text becomes a text prop of
  the new component. The other exposed properties of that instance are listed under
  "Not carried".
- **An image fill on a frame** is saved as a file next to the new component and
  referenced from the component's stylesheet, if it is 4 MB or smaller. If you change
  the image in the set later, the report lists it as a change to make by hand.
- **A Figma slot** (a frame that a designer fills, as in a card) becomes a prop that
  takes an element, if the slot contains one instance and that instance's set has a
  contract. An instance with an instance swap property becomes such a prop too, if its
  set has a contract. A slot that contains more than that, or nothing, is written at the
  size it has in the set, and the component takes no children there.
- **Two properties with one name.** Symbols and emoji at the start of a label are
  dropped when the label becomes a name in code, so two labels can end up with the same
  name. A true/false property and a property of another kind with the same name are both
  carried: a true/false `text` and a text property `✏️ text` become `showText` and
  `text`. Other properties that share a name are not. The tool carries only the first
  into the contract. It lists the other under "Not carried", and if that one is a text
  property, its text is then hard-coded in the component. To carry both, rename one of
  them in the set.
- **Variables with modes** (light and dark). Declare each additional mode in the tool's
  setup file, with the way your code turns it on (`"code": { "modes": { "Dark": ".dark" } }`),
  before the first `dsc sync --apply`. A token that the tool writes then gets its value in
  that mode too, in a rule for it (`.dark { … }`), and the tool keeps both values in sync.
  Without the key, a token gets only the default mode's value. The default mode is the
  collection's first one, and it has to be the one your code shows at rest.
- **Four states only:** hover, active, focus-visible and disabled. A set's other states
  (selected, read only) are not carried as states. Each becomes a true/false prop with
  the option's name instead, drawn as a variant.
- **A large set needs a line that you write by hand** (`"reach"`, step 4). The tool
  doesn't write it for a contract read from Figma.
- **Fonts.** If your machine doesn't have a font family that a set uses, the browser
  lays the text out in another font. The first lines of the report tell you when this
  happens, and anything measured from the text is reported as can't compare.
- **`sync --apply` can also write to the Figma file**, if the contract and the set
  differ. Work on a copy of your library until you know what a run writes. Run
  `dsc sync` without `--apply` first, and read every line that starts with `Figma:`.
- **Nothing is on npm.** You build the CLI and the plugin from the
  [DS Contracts repository](https://github.com/southleft/ds-contracts).

## What you need

- Node 20.19 or newer, and pnpm to build the repository.
- Chrome, Chromium or Edge. The tool renders each component it writes in one of them,
  headless, to check the stylesheet against the contract.
- The Figma desktop app, and your library file or, better, a duplicate of it. You need
  edit access to the file. The tool reads component sets and single components. It
  works best with auto layout. For a frame without auto layout it reads the size in
  pixels, and it reports the frame's direction, gap and padding as can't compare.
- A folder for the code. It can be empty.

## 1. Build and install

In a clone of the repository, run:

```bash
pnpm install
pnpm pack:beta
```

The second command ends with `made beta/: …`. The `beta/` folder now contains
`dsc-cli-0.2.0.tgz` (the CLI) and `plugin/` (the Figma plugin).

Create the project that the components will be written into:

```bash
mkdir my-system && cd my-system
npm init -y
npm install react react-dom
npm install -D typescript @types/react @types/react-dom
npm install -D /path/to/ds-contracts/beta/dsc-cli-0.2.0.tgz
mkdir src
```

Add three small files. The first is `tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "lib": ["ES2022", "DOM"],
    "jsx": "react-jsx",
    "strict": true,
    "noEmit": true,
    "skipLibCheck": true
  },
  "include": ["src"]
}
```

The second is `src/css.d.ts`, which tells TypeScript the type of a CSS Module:

```ts
declare module "*.module.css" {
  const classes: Record<string, string>;
  export default classes;
}
```

The third is `component.template`, the template that every new component is written
from. The tool fills in the four placeholders in double braces:

```
// {{Name}}: written by dsc from this system's template (component.template). It is yours from here on.
import styles from "./{{Name}}.module.css";

export type {{Name}}Props = {
  {{props}}
};

export function {{Name}}({
  {{params}}
}: {{Name}}Props) {
  return (
    {{markup}}
  );
}
```

The template is yours to edit. Change it to match your system's conventions before the
tool writes the first component.

In Figma, with your file open, choose Plugins > Development > Import plugin from
manifest and pick `beta/plugin/manifest.json`. Then run the plugin: Plugins >
Development > DS Contracts. Leave its window open. It shows "Waiting for dsc". The
plugin works only with the file it was started in. If no window opens, the file was
still loading, so run the plugin again.

## 2. Create the setup file

```bash
npx dsc init "src/*/*.tsx"
```

The pattern tells the tool where your components will be. The command writes the setup
file, `dsc.config.json`, and prints `code.components: finds no file`. That is expected
for now.

Open the file and edit it to look like this, with your own values:

```json
{
  "config": 1,
  "idPrefix": "my-system",
  "contracts": "contracts",
  "code": {
    "components": ["src/*/*.tsx"],
    "tsconfig": "tsconfig.json",
    "disabledProp": "disabled",
    "styles": [],
    "create": {
      "template": "component.template",
      "file": "src/{Name}/{Name}.tsx",
      "styles": "src/{Name}/{Name}.module.css",
      "box": "div",
      "text": "span",
      "tokens": "src/tokens.css"
    }
  },
  "figma": {
    "file": "https://www.figma.com/design/…",
    "page": "Components",
    "labelCase": "sentence",
    "stateProperty": "State",
    "stateDefault": "Default"
  }
}
```

These are the keys that matter when you start from Figma:

| Key | What to write |
|---|---|
| `figma.file` | The link to your Figma file. Copy it from the browser or from Share. |
| `figma.page` | The page your component sets are on, spelled exactly as in Figma. The tool reads only the sets on this page. If your library has a page for each component, read it one page at a time: change this key, read the sets, then change the key again. |
| `figma.stateProperty` | The name of the variant property that your sets use for states, spelled exactly as in Figma, for example `State` or `state`. |
| `figma.stateDefault` | The label of that property's option for the resting state, for example `Default` or `Rest`. |
| `figma.stateLabels` | Your labels for the states, if they aren't "Hover", "Active", "Focus visible" and "Disabled": `{ "active": "Pressed", "disabled": "Disable" }`. |
| `figma.labelCase` | How a label in Figma becomes a name in code. With `sentence`, "Full width" becomes `fullWidth` and the option "Extra large" becomes `extra-large`. `title` does the same for "Full Width". `same` keeps every label as it is. |
| `code.create.template` | The template file. |
| `code.create.file` | Where a new component is written. `{Name}` is replaced with the component's name. The path has to be one that the pattern under `code.components` matches. |
| `code.create.styles` | Where the component's stylesheet is written. The path must contain `{Name}` and end in `.module.css`. If you leave the key out, no stylesheet is written, and the template must not import one. |
| `code.create.box`, `code.create.text` | The tag for every box, and the tag for every text. |
| `code.create.tokens` | A stylesheet for tokens. If a set uses a variable that your code has no token for, the tool writes the token there once, under `:root`, with the variable's value. The variable `Spacing/2` becomes the token `--Spacing-2`. If you leave the key out, the token goes into the stylesheet under `code.styles` that has your other tokens. If no stylesheet there has any, each such value is reported as a `By hand` line instead. |

If the state property's name is wrong, the tool reads the set's states as an ordinary
prop with options. The component then has a prop for hover and no `:hover` style. If the
set has options that look like states, the report says so at the top and shows the keys
to set. Set them, delete the new contract and its file in `contracts/.base`, and run
`dsc generate --from figma` again.

## 3. Read the sets

In Figma, switch to your file's tab and open the page named in `figma.page`. Figma
doesn't load a page of a file while that file's tab is in the background.

```bash
npx dsc generate --from figma
```

This command reads every set on the page. To read only some of them, pass their names:
`npx dsc generate --from figma Chip "Text Field"`. It changes nothing in Figma and
writes no code. For each set it writes a contract and the first agreed copy, a record
of what code, the contract and Figma agree on:

```
Figma: connected to "My library".

Needs attention
  Chip
    Code has no component for it yet. dsc sync --apply writes src/Chip/Chip.tsx from component.template.

Written
  Chip
    wrote contracts/chip.contract.json
    recorded what the sides agree on (contracts/.base/chip.json)

Facts
  Chip: 0 differ, 214 match, 0 can't compare

1 component: 1 waiting on you
```

The numbers shown here are only an example. The command exits with code 1, because a
component is waiting on you.

While it works, the command says what it is doing, for example `Reading 1 component set
from Figma …`. A set with hundreds of variants can take a minute.

If the page's name doesn't match, the command shows the names your file has. Copy the
one you want into `figma.page` as it stands there, blanks and signs included.

A report has a "Coverage" part when it doesn't cover everything: when the contract
holds only some of the combinations of options and states, or when your set has no
variant for some of them. Only what is covered is compared or written.

Now read the "Not carried" and "Can't compare" sections of that report. They tell you
how much of the set did not make it into the contract:

```
Figma: 1 of the 9 layers of its default variant got no part: "avatar" (it is not a frame, a text or a drawing the tool can read)
```

If the report begins with `Figma was not read`, or contains `Figma could not read it:
Unable to establish connection to Figma after 10 seconds`, switch to the file's tab in
Figma, open that page, run the plugin there again, and then run the command again.

The command leaves a set alone if it already has a contract. The tool never
regenerates a contract.

## 4. Review each contract, and limit a large one

Open `contracts/chip.contract.json` and check these keys:

- **`props`.** Each variant property becomes a prop with options, each true/false
  property a `boolean`, and each text property a `text`. The names come from the set's
  labels. Don't rename anything here by hand yet.
- **`states`.** The states the set has. If this is empty and the set has states, fix
  the state keys in the setup file, delete the contract and its copy in
  `contracts/.base/`, and read the set again.
- **`anatomy`.** The parts, taken from the layers of the set's default variant and then
  from the layers that only other variants have. Their names become class names in the
  stylesheet.

A set with many variant properties can have more combinations than the tool can
render. Above 6,000 combinations of options and states, the tool blocks the component
and prints a line that starts with `it has … combinations of options and states`. Well
below that number, a run already takes minutes. For a set like that, add a reach to
the contract, after `"name"`:

```json
"name": "Button",
"reach": 2,
```

The contract then covers only the combinations with at most two props away from rest
(set to something other than their default), each in every state. The tool doesn't
read or write the other combinations. The report mentions this once, in a line like
this one, from a contract with `"reach": 3`:

```
the contract holds 499 of its 624 combinations of options and states: those with at most 3 props away from rest ("reach": 3)
```

## 5. Write the components

Start with one component. Without `--apply`, the command writes nothing:

```bash
npx dsc sync Chip
```

Read the "Would write" section. A line that starts with `Figma:` is a change the tool
would make to your Figma file. For a contract that was just read from the set, there
should be none. A line such as

```
write src/tokens.css: 12 tokens code does not have, with what the variables in Figma are worth (…)
```

lists the tokens that will be written. Then write the component:

```bash
npx dsc sync --apply Chip
```

```
Written
  Chip
    wrote contracts/chip.contract.json
    wrote src/tokens.css: 12 tokens code did not have, with what the variables in Figma are worth (…)
    wrote src/Chip/Chip.tsx: a new component, from component.template. Its boxes are <div> and its texts <span>, as the setup file says. Where another element fits (a button, a link), change the tag by hand.
    wrote src/Chip/Chip.module.css: 96 values of the look written from the contract, each read back from a render; 0 left By hand
    recorded what the sides agree on (contracts/.base/chip.json)
```

The tool writes the component, renders it in the browser, and keeps a declaration in
the stylesheet only if the value it reads back from the render matches the contract in at
least one combination. Each value that doesn't match is counted as `left By hand`. It has
a `By hand:` line under "Needs attention" with the part, the field, the value and the
combinations it is for. Add those values to the stylesheet yourself.

None of the components imports `src/tokens.css`. Import it once, where your app
starts. Without it the tokens have no values, and the components look bare.

The tool writes each component, stylesheet and token only once. After that they are
your code, and the tool treats them like any other code. Steps 6 and 7 of
[Start from code](start-from-code.md) describe how a change in code or in Figma is
synced from then on.

The tool writes no elements into a component that exists, so part of what a designer
does to the layers of a set is yours to do in code. The tool marks each layer that it
draws or writes to, and finds it again by that mark. In a set that it has only read, it
finds a layer by its name.

- **A new layer** is listed under "Needs attention", and the command exits with code 1,
  until the contract has a part for it. Add the element in code and a part for it in the
  contract. If code doesn't need the layer, add only the part, with `"only": "figma"`.
  Layers that had no part when the contract was made stay under "Not carried".
- **A deleted layer** is hidden (`display: none`) in the variants it was deleted from, in
  the contract and in the component's styles. Its element stays in the markup. To remove
  it for good, delete the element and its part in the contract.
- **A layer moved into another frame** is still found, and changes to its values are still
  carried. The report says where the layer went, until you move the element in code or
  someone puts the layer back.
- **A renamed layer** is found by its mark. Without a mark it is read as deleted, and as a
  new layer under its new name. In that case write the new name into the part before you
  sync: `"bindings": { "figma": { "layer": "New name" } }`.
- **A layer tied to a property**, by its text or by whether it is shown: sync adds the
  property to the contract and the prop to the component. A `By hand:` line says where to
  use the prop in the markup.
- **An instance swapped for another component** is listed under "Needs attention". In a
  slot, sync carries the new component if it has a contract in the folder.

Then write the rest, one by one or all at once:

```bash
npx dsc sync --apply
npx dsc status
```

`status` writes nothing. It ends with `N components: all in agreement` and exits with
code 0 when code, the contracts and Figma agree on everything the tool reads.

## 6. Look at each component

Render each new component on a page of your own and compare it with its set in Figma,
side by side on the same background, in each variant. "0 differ" doesn't mean they look
the same. Once the values agree, the report compares a picture of each variant with
the browser's picture of the component. "Pictures" counts the variants that look the
same, and a set that looks different is listed under "Looks different (the facts
agree, and the pictures do not)". A faint difference can get past it, so you still
need to look yourself.

Then turn the draft into a working component:

- Change a tag wherever another element fits better: the root of a button to `button`,
  a link to `a`. Keep the `className` and the `data-` attributes on the element,
  because the tool uses them to find each part.
- Add behavior, roles and handlers. A contract records none of these, so they don't
  change a report.
- Add the layers that got no part, such as an instance of a set that has no contract.

Run `npx dsc status` afterward. If one of your changes altered the look (the visual
properties the contract records), the report shows it as a difference in code.

## When a component does not look like its set

1. Read the first lines of the report. A line about a font your machine doesn't have
   explains every text that appears in a different typeface, or a little wider or
   narrower. Install the font, or accept the difference. The token for the font family
   contains only the one name that the variable has. Give it a fallback in
   `src/tokens.css` (`"SF Pro", sans-serif`). The report will still show agreement.
2. Read "Not carried" for the component. A layer that `got no part` isn't in the
   component at all. A blend mode or an effect listed there was left out. A line with
   "a change inside it that no property of it says" means that the set contains an
   instance that was changed by hand (an override). Give that instance's component a
   property for the change, and the tool carries it.
3. Read the `By hand:` lines. Each one is a value that the stylesheet doesn't have yet.
4. Check the states. If a component has no hover style and its set has one, the set was
   read with the wrong `figma.stateProperty` or `figma.stateLabels`.
5. Check the reach. Combinations beyond it were never read. If a variant looks wrong
   only when three props are set, and the contract has `"reach": 2`, that variant is
   outside what the contract covers.
6. If a box should stretch and doesn't, the set's frame has a fixed size there. The
   contract records what the set has. Change the set or the stylesheet, and sync.
7. If none of this explains the difference, it's a bug in the tool. Report it.
   [CONTRIBUTING.md](../CONTRIBUTING.md) explains what to send.
