# DS Contracts: a first hour

A contract file sits between a React component and its Figma component set. When you
change either one and run `dsc sync --apply`, the tool carries the change to the other,
for what both code and Figma can express. If it can't make a change in your
code, the report tells you what to change by hand. This page takes you through that
loop once, with five of your own components. The tool draws their sets in Figma from
your code. Pairing your components with sets that already exist in Figma is at an
early stage, and this page doesn't cover it.

This is a beta. The tool writes to the Figma file you name and to your project's
`contracts` folder. When you sync a change made in Figma (the last step on this page),
it also edits your code: the files of the component you changed, or, for a variable
whose value you changed, the stylesheet under `code.styles` that declares its token.
Use a Figma file created just for testing.

## What you need

- Node 20.19 or newer, and Chrome, Chromium or Edge. The tool renders your components
  in one of them, headless.
- The Figma desktop app, and a file you can edit.
- React components written in TypeScript, one per file, with typed props.
- The `beta` folder, which contains `dsc-cli-0.2.0.tgz`, `plugin/` and a copy of this page.
  If you don't have it, clone the repository and run `pnpm install` and then
  `pnpm pack:beta` in it.

## 1. Install (5 minutes)

In your project:

```bash
npm install -D /path/to/dsc-cli-0.2.0.tgz
```

In Figma, with your file open, choose Plugins > Development > Import plugin from
manifest and pick `plugin/manifest.json` from the `beta` folder. Then run the plugin with
Plugins > Development > DS Contracts. Leave its window open. It shows "Waiting for dsc".
Its window also shows which build it is, for example `Plugin 0.2.0 (1a2b3c4)`. If a report
says that the plugin running in Figma is another build than your `dsc`, run the plugin
again. If that doesn't help, Figma still has DS Contracts from another folder: remove it
from your plugins in development, and import this one again.
The plugin works only with the file it was started in. If a report from `status` or
`sync` begins `Figma was not read` (for example
`Figma was not read: the plugin is open on another file`), bring your file's tab into
view and run the plugin from the menu again. `dsc generate` only reads code, so it
doesn't need the plugin, and its report always begins
`Figma was not read: dsc generate reads code`.

## 2. Create the setup file (10 minutes)

```bash
npx dsc init "src/components/*/*.tsx"
```

The pattern tells the tool where your components are. The command writes the setup
file, `dsc.config.json`, and lists what is still missing from it. Open the file and
fill in the keys that apply to your project:

- `figma.file`: the link to your Figma file. Copy it from the browser or from Share.
- `code.styles`: the stylesheets that every component needs and your app loads once
  (tokens, a reset, a built CSS file). You don't need to list styles that a component
  imports itself. If your build gives its stylesheet a new name each time (Vite:
  `dist/assets/index-Cz34osGf.css`), use a pattern instead: `"dist/assets/*.css"`.
- `code.tsconfig`: the tsconfig that includes your components. A new Vite project has
  three, and the one to use is `tsconfig.app.json`. If the setup file points to the wrong
  one, the tool tells you.
- `code.wrapper`: if your components need a theme or a provider around them, the file
  and export of that theme or provider, like `"src/theme.tsx#Theme"`. Without it the
  components are rendered with no wrapper, and you get no warning that they don't look
  the way they do in your app.
- `code.disabledProp`: the name of the true/false prop that disables your
  components, if it isn't `disabled` (`"disabledProp": "isDisabled"`). Disabled then
  becomes a state of the set, alongside hover and focus, instead of a separate property
  with a variant for every state.
- `code.define`: values that your build substitutes for a name (`__DEV__`, a package's
  version), like `"define": { "PACKAGE_VERSION": "1.0.0" }`. If one is missing, the tool
  reports `is not defined` and points you to this key.
- `code.svg`: set this to `"component"` if your build turns every `.svg` file that a
  script imports into a component (svgr). An import that ends in `?react` doesn't need
  the key.
- `code.classes`: if you style with utility classes, the form of a class that sets an
  arbitrary value. For Tailwind:
  `"classes": ["{name}-[{value}]", "[{property}:{value}]"]`. With this key, a change
  in Figma is also written to code when none of your classes has the new value.
- `code.plugins`: if your build processes a file in some way before a browser sees it
  (vanilla-extract, for example, compiles styles that are written in scripts), a
  script in the setup file's folder that exports those build steps as a list of esbuild
  plugins, like `"plugins": "dsc.plugins.mjs"`. For vanilla-extract, the script contains
  `export default [vanillaExtractPlugin()]`.
  Stylesheets that your build runs through PostCSS (mixins, nesting, a preset's
  functions) need this key too. Without it, the browser silently drops the lines it
  doesn't understand. `dsc init` points this out if it finds a `postcss.config` file.
  For a PostCSS config file that lists its plugins by name, with `postcss` installed:

  ```js
  // dsc.plugins.mjs
  import { readFile } from "node:fs/promises";
  import { createRequire } from "node:module";
  import postcss from "postcss";

  const require = createRequire(import.meta.url);
  const steps = Object.entries(require("./postcss.config.cjs").plugins).map(([name, options]) => require(name)(options));
  const run = async (args) => {
    const out = await postcss(steps).process(await readFile(args.path, "utf8"), { from: args.path });
    return { contents: out.css, loader: args.path.endsWith(".module.css") ? "local-css" : "css" };
  };
  export default [{ name: "postcss", setup: (build) => build.onLoad({ filter: /\.css$/ }, run) }];
  ```

  Sass (or Less) stylesheets need it as well. Without it the tool stops at the first
  one, and its error message points you to this key. With `sass` (or `sass-embedded`)
  installed in your project:

  ```js
  // dsc.plugins.mjs
  import { compileAsync } from "sass";

  const run = async (args) => {
    const out = await compileAsync(args.path, { loadPaths: ["node_modules"] });
    return { contents: out.css, loader: args.path.endsWith(".module.scss") ? "local-css" : "css" };
  };
  export default [{ name: "sass", setup: (build) => build.onLoad({ filter: /\.scss$/ }, run) }];
  ```

  A Sass variable is a plain value by the time a browser sees it, so the tool draws it
  as a plain value. A `var(--name, …)` in your Sass is a token, with a variable of the
  same name in Figma. The same script is the place for any other step of your build.
  If your `.js` files contain types (Flow), for example, remove them there with the
  tool you already use for that, in an `onLoad` for those files.
  When a designer changes a style, the tool writes the change to your Sass, Less or
  PostCSS file the same way it writes to a plain stylesheet. If your component files
  import no stylesheet, and the page's stylesheet brings in each component's stylesheet
  (`badge.css` next to `badge.tsx`), add `"sheet": "{file}.css"` under `code` in the
  setup file. Otherwise no change is written to those stylesheets. If the value to
  change is written as a Sass variable, the tool replaces it with the new value or
  token in that one place, and never changes the variable itself.
  A library that generates your stylesheet at build time from what your pages use
  (Panda CSS, through PostCSS) only has styles for the variants that some page uses.
  The tool renders every variant, and a variant with no styles is read and drawn as
  the unstyled element. The report still says "all in agreement" and gives no warning.
  Before the tool reads your components, have the library generate every variant. In
  Panda's config file that is `staticCss: { recipes: "*" }`.
- `code.states`: for a library whose scripts mark hover, press and focus with
  an attribute instead of `:hover` (React Aria's `[data-hovered]`), the
  attribute for each state, like `"states": { "hover": "data-hovered",
  "active": "data-pressed", "focus": "data-focused", "focus-visible":
  "data-focus-visible" }`. Without it, that library's contracts have no states,
  so its sets are drawn only in the resting state, and the report doesn't mention
  that a state is missing.
  A library that shows its focus ring only after a key has been pressed marks the page
  when that happens (Reshaped sets `data-rs-keyboard` on `<html>`). Set that mark in your
  wrapper's file, with `document.documentElement.setAttribute("data-rs-keyboard",
  "")`. No key is ever pressed in the page where the tool renders your components.
- `code.serve`: for a library whose scripts fetch files from your app as they
  run (Grafana's icons, from `public/build/img/icons/`), the start of each such
  address and the folder in your project that has those files, like `"serve": {
  "public/build/img/icons/": "node_modules/@grafana/ui/dist/public/img/icons/" }`.
  The tool loads nothing from the web or from a server. Without this key, a report
  has a line near its top that lists what a component's scripts asked for, and those
  files are missing from the component's set.
- `code.ignore`: patterns for files that match your components pattern but aren't
  components (stories, tests, index files).
- `code.width`: the width at which to show a component that fills the width of its
  container (an input, a card), like `"320px"`. Without it, the set for such a
  component is drawn only as wide as its content, which can be 1px.
- `code.modes`: your dark theme, or any other theme besides the default
  one. For each, give the name its mode has (or should get) in Figma
  and how your code turns it on: a class, as in `"modes": { "Dark":
  ".dark" }`, an attribute (`"[data-theme=dark]"`), or `"(prefers-color-scheme: dark)"`.
  The tool then keeps each token's value in sync in every one of those modes. If you
  leave the key out, it does that only for the default theme's values, and "Tokens" in
  the report names the themes it left out.
  In Figma, the first mode of a collection has to be the default theme: what your code
  shows with no other theme turned on. If the first mode is one you name here, nothing in
  that collection is compared, and "Tokens" tells you to make the default theme the first
  mode.
  Only the values of tokens change with a mode. If a component has a rule of its own for
  the dark theme (`.dark .card { … }`), its set doesn't show it. If you name the theme
  here, a line near the top of the report names the component and the mode.
- `figma.page` and `figma.collection`: the page where the sets are drawn, and the
  collection where their variables go. The tool creates both if they don't exist.

## 3. Five contracts from code (10 minutes)

Start small: a badge, a button, a checkbox, an input and a card.

```bash
npx dsc generate src/components/Badge/Badge.tsx
```

The command writes `contracts/badge.contract.json` and reports what it read. In the
report, "Not carried" lists what the tool saw but doesn't carry from one side (code or
Figma) to the other, and "Can't compare" lists what it couldn't read. You don't need to
do anything about a line like `default of label (code: required in code, so it
has no default)`: the set shows the sample text. A component that doesn't render, or that
shows nothing, gets no contract, and its line in the report shows the reason (it needs a
value that your build puts in, for example, or a theme around it). Fix the setup file and
run the same command again to get the contract. Then run the command for four more
components.
The tool takes the export named like the file, or else the default export. If the file
has neither, or the tool picks the wrong one, name the export. You can also give
the component a name: `Badge.tsx#Badge`, `Badge.tsx#default=Badge`,
`Badge.tsx#Badge=MyBadge`. That name is used for the set in Figma and for the
contract's file (`my-badge.contract.json`).

The tool's headless browser loads nothing from the web. If the lines at the top of a
report include `The font … comes from the web`, the design system's stylesheet loads its
font from a server. Write your own stylesheet that declares the same family, weights and styles with `@font-face`,
using font files in your project (a font package in `node_modules` has them). Add it
to `code.styles`, delete the contracts and their copies in `contracts/.base/` (where
the tool keeps the last agreed copy of each contract), and generate again.

A prop that takes content (`label`, `helperText`, `children`) becomes a text
property in Figma, shown with sample text made from the prop's name. A prop meant for
an icon or another component gets that sample text too, until you say what goes in it.
To do that, make a contract for the icon first, then add the prop under `code.slots`
in `dsc.config.json`, like `"slots": { "startIcon": "ui.icon" }`. In Figma the icon can
then be turned off and swapped. To draw the prop as a native Figma slot, which accepts
any content, write `"open": true` next to the prop's `"kind"` under `bindings.figma` in
the component's contract, and sync. Or leave the prop out with `code.attributes` (below).

A field with both a `value` and a `placeholder` is drawn with its value. To draw it
empty, showing its placeholder, list `value` under `code.attributes` (below) before you
generate.

A prop that the component doesn't declare itself is not read: `checked` on a checkbox
built on an `<input>`, for example, or a prop that comes from a package the component
wraps. To get such a prop into the set, list it under `code.props` in
`dsc.config.json`, like `"props": ["checked"]`. The tool then reads it on every
component that has it. The report counts the props it left out this way in one line under
"Not carried", and names the ones that come from a package or that your component uses by
name.

**Cut the props Figma doesn't need.** A Figma set has a variant for every
combination of its options, so a component with `color`, `radius` and `size` props
would need thousands. In `dsc.config.json`, list such props under `code.attributes`:

```json
"attributes": ["color", "radius", "asChild", "href"]
```

Props listed there are left out of every contract. They stay in code and never reach
Figma. To leave a prop out of one component and keep it in the others, write the
component's file and a colon before the prop's name. Write the file the way you pass
it to `dsc generate`:

```json
"attributes": ["href", "src/FormCheck.tsx:children", "src/Card.tsx:bg"]
```

Here `children` is still the label of every other component, and `bg` is still the
color of every other one. If a component has so many combinations that the browser
can't get through them in time, it gets no contract. Its line in the report lists the
props that have options, with the number of options for each, and its true/false props.
Add some of them to the attributes list and generate again. To keep a prop out of Figma
for one component only, write `"only": "code"` on that prop in the component's contract
instead. The contract still has the prop, but no variant is made for it. To keep only
some of a prop's options out of Figma (thirteen of sixteen colors, say), list them:
`"only": { "code": ["purple", "cyan"] }`. Also add props that are HTML attributes
(`href`, `type`, `inputMode`, `as`) to the attributes list. One such prop with eight
options makes `generate` take minutes instead of seconds. After you change the
attributes list, delete the contract and its copy in `contracts/.base/`, and generate
again.

**Give a picture component its picture.** A component that shows nothing without
a certain attribute (an avatar without the address of its picture) is drawn as an empty
frame. Also under `code`, set the value that the attribute gets when the tool renders
the component:

```json
"samples": { "src": "src/samples/face.png" }
```

If the value is the path of a picture file in your project, the component is given
that picture. Any other text is passed as it is, and so is a number, `true` or `false`.
Every component that has the prop gets the value.

**Give a component its data.** A table needs rows and a menu needs items. If `generate`
says that a component could not be rendered, and names props that take a list, an object
or a function, write a file that exports values for them and name each one:

```json
"samples": {
  "columns": "src/samples.tsx#columns",
  "src/Dialog/Dialog.tsx:open": true
}
```

Put the component's file and a colon before the prop's name to give the value to that
component only. A component that shows nothing until it's opened needs its open prop set
this way. Until then it gets no contract, and the report names the prop and the line to
add.

**Put a part inside its parent.** A menu item or a tab often works only inside the menu
or the tabs. Write a small component that puts its `children` inside the parent, and
name it for the part's file:

```json
"parents": { "src/Menu/MenuItem.tsx": "src/samples.tsx#InMenu" }
```

**A component that shows no content** (a separator, a spacer) can still get a
`children` text property, because React lets any element take children. Delete that
prop from the contract, along with the text part that shows it (a part is a named piece
of the component). The tool won't add them again.

## 4. Draw them in Figma (10 minutes)

Bring the Figma window to the front, because Figma draws slowly in the background.
Then run:

```bash
npx dsc sync
npx dsc sync --apply
```

The first command shows what would be written, with the number of variants in each
set. If a set has more than a hundred or so, go back to step 3 and cut props. The
second command writes. Each set is drawn on the page named in `figma.page`, with a
variable for each token it uses. Expect about a second per variant. If sync says `Figma
cannot follow yet: a set has every combination of its properties`, go back to step 3
and cut props. If the first command says that this Figma file can't use one of your
fonts, name the family to draw instead in the setup file before you run the second:
`"figma": { "fonts": { "-apple-system": "Inter" } }`.

If the file already has a variable with a token's name, the layer is bound to that
variable, whatever its value. If that value isn't your token's value, the report lists
the difference under "Tokens", and nothing is written for that token until a side is chosen:
`{muted}: code has #f5f5f5, Figma has #6b7280. They have not agreed on it before, so nothing is written. dsc sync --apply --prefer code or --prefer figma settles it.`
Change the variable in Figma or the token in code, or choose a side as the line says.

To see where everything stands, run:

```bash
npx dsc status
```

It reports counts of match, differs and can't compare for each component, and it
writes nothing.

**Now look at each set next to the component in your browser.** "0 differ" means that
code and Figma agree on everything the tool reads. Anything listed under "Not carried"
or "Can't compare" is not drawn, or is drawn with Figma's default. Because of that, the
report also compares pictures once a component's values agree. "Pictures" shows the
number of variants that look the same as the component, and a set that doesn't is
listed near the top, under "Looks different". A difference in the pictures doesn't make
the tool write anything. The comparison doesn't check the letters of text in a font
that one side doesn't have (it does check that the words are there), and it lets a
faint difference pass, so it's still worth looking yourself. When a set looks wrong,
the reason is nearly always a line under "Not carried" or "Can't compare". The run that
draws a set reports how many values could not be compared and how many things are not
carried, directly under the line for the set: `Look at it beside the component: …`.

## 5. Change code (5 minutes)

Change one style on one component: a padding, a color, a corner radius. If your styles
are built (Tailwind), build first, because the tool reads the built stylesheet. If git
ignores that stylesheet (`dist` in your `.gitignore`) and you forget to build, the tool
says `was made before ... was last changed. Build the stylesheet again` and doesn't
read the component's look (the style properties of each of its parts). If the built
stylesheet is committed, or the project isn't in git, the tool can't tell that the
stylesheet is stale. With `code.classes` in the setup file, it still notices a class with
a value of your own (`rounded-[6px]`) that has no style yet: the look isn't read, and the
report names the class. Any other class whose style isn't in the stylesheet yet is read as
if the style had been removed. Then run:

```bash
npx dsc sync --apply
```

The tool updates the contract and redraws the set in Figma where the change applies.

## 6. Change Figma (10 minutes)

In Figma, change something on every variant of a set: select them all and give them a
different corner radius. Then run `npx dsc sync --apply` again. The tool updates the
contract, and it changes the value in code if the value is in a file that only this
component uses: its stylesheet, its own script (a style object, a template literal),
or a utility class in that script. It tries the change in each place first, and writes
it only where a render shows that nothing else changed. The report then says
`now uses 6px in place of --radius-full` or `now uses px-5 in place of px-4`, with the
file and the line. If you use utility classes, build your styles before the next run
when the report asks you to. If the value comes from a library or a theme, the tool tries a
new declaration, rule or class in the component's own files instead, and writes it if a
render shows that nothing else changed. If the change takes something away (a border, a
fixed width), the tool can also take out the declaration or the class that sets it.
Otherwise you have to change it yourself: the report has a `By hand` line that says what
to change. After you make that change and sync once more, everything agrees again.

## What to tell us

- Where you got stuck, and what the tool said at that point. Copy the report.
- What the drawn sets get wrong compared with your real components.
- Everything under "Not carried" that you would need.

## Known rough edges

- The tool reads styles from what a browser renders, so your components have to render
  without your app: no data fetching, no router, and no required context other than
  the wrapper and the parents you name in the setup file.
- A change in Figma to a value that code takes from a library or a theme, rather than
  from the component's own files, is written as a new declaration, rule or class in the
  component's own files if a render shows that nothing else changes. Otherwise it is
  reported as a `By hand` line.
- A change in Figma to a single variant gets its own declaration, rule or class in the
  component's files, if a render shows that nothing else changes. If something else
  would change, you have to make the change yourself, and the report says what else
  would have changed. For Tailwind, `code.classes` has to be in the setup file, unless
  your stylesheet already has a class for the new value. With utility classes you also
  have to make the change yourself if it is for a prop's default option only and that
  option has no classes of its own. For styles written in a script, the tool adds the new
  line to the object or the template literal for that variant. If the script has none,
  because it computes its sizes or colors, you have to make the change yourself.
- Some changes in Figma are usually not written into a component that exists, and get a
  `By hand` line: words that the component itself contains, another picture or icon,
  another variant for a component inside it (a Button in an Alert), a part that is now
  held to the middle of its box, the order of the parts, and the columns of a grid.
- Text is drawn with its prop's name as the sample text. In a small box (the initials
  in an avatar) that is too long, and the set looks different from the component. Give
  the text property real text in Figma, or write real text as the prop's `default` in
  the contract, and sync.
- Two design systems in one Figma file collide on set names and variable names. Use
  one file per system.
- If a set differs after the tool first draws it, and you haven't changed
  anything, that is a bug, and we want to hear about it.
- A prop that puts the parts inside another element (an `inline` form field with a
  wrapper around its label and its field) results in two copies of those parts: the ones
  the component has at rest (with every prop at its default), and the ones the prop adds.
  An option that only changes the order of the parts (an icon after the label instead of
  before it) doesn't: its variants have the same parts in that order.
- An icon that one option of a prop adds (a check mark when it is finished) is drawn
  in the variants that have it, if its tag or a class of its own distinguishes it from the
  elements next to it, or if every other element there with the same tag has a class of its
  own or shows a text prop. Otherwise it is not in the set, and "Not carried" says `an
  element has no part`.
- After you upgrade to a version of the tool that reads more of your code, a contract
  can report a conflict that says the contract and code "have not agreed on it
  before". This happens when the contract took Figma's value at a time when the tool
  read no value from code. Run `npx dsc sync --apply --prefer code` once for that
  component.
- A rotated part (a check mark or a chevron made from a box with two borders) is drawn
  rotated if it is out of the layout (`position: absolute`). In a row or a column, it
  is drawn rotated if it is rotated by 180 degrees, is a square rotated by 90, or is
  rotated by 90 with margins that make up the difference between its width and height. Its
  `top` and `left` in the contract are the ones it has before the rotation (it rotates
  about its center), and they include its margin, so they can differ from the numbers
  in your stylesheet. A part scaled to nothing (`scale(0)`) is hidden in the set, and
  so is a part moved completely out of a box that clips it (the fill of a switch that
  is off). A part that is scaled is drawn at the size it appears at if it has text or
  other parts in it and is scaled the same amount both ways (its font size and its padding
  are then plain values, not tokens), if it has nothing in it and is out of the layout, or
  if it is alone in a box whose height is set and whose width doesn't depend on what is in
  it. Any other scale is listed under "Not carried", and so is the scale of the
  component's own element (a button that shrinks while it is pressed), of a part inside a
  line of text, and of a part that has text and a `::before` or `::after`.
- A part that is shifted from its place (by `translate`, or by `top` or `left` with
  `position: relative`) is drawn where you see it, if a margin or a box that keeps its
  place can put it there without moving anything else. Otherwise it is drawn where it is
  before the shift. The shift is then listed under "Not carried", not in the first lines
  of the report, so look at such a set before you trust its count. That can happen to an
  icon (`svg`), a float, a part that is also rotated or scaled, a part that gives its
  column its width, and a part whose margin in the direction of the shift is `auto` or a
  percentage. A shift of the component's own element is never drawn. A contract made by an
  earlier version can keep the old position until it is made again.
- A library that gives every component a prop for each CSS property, and declares
  those props in your project (Panda's `styled-system`), has several hundred props per
  component under "Not carried". More than ten props that aren't carried for the same
  reason share one line, which counts them. The lines that matter there are the ones
  that start with a part's name (`root:`) or that mention one of your own props.
- A token with a dot in its name (`--space-0\.5`) becomes the variable `space-0_5` in
  Figma. The variable's code syntax keeps the dot, without the backslash.
- If you rename a token in code, run `npx dsc sync` before `--apply`. Its variable in
  Figma still has the old name as its code syntax, so the tool would make a second
  variable. "Tokens" in the report gives the code syntax to put on the old one, which
  then stays the token's variable.
- A reversed row (`flex-direction: row-reverse`) is drawn as a row in the set, with
  its layers in the order they appear on screen. A set drawn with an earlier build has
  frames with no auto layout there, and they stay that way. To draw the set again,
  delete it in Figma, delete its contract and the contract's copy in
  `contracts/.base/` (anything you wrote into the contract by hand is lost), then run
  `dsc generate` for the component and `dsc sync --apply`.
- A part with `position: absolute` and no `top`, `left`, `right` or
  `bottom` gets the `top` and `left` where the browser placed it, in pixels, so the
  contract has numbers that your stylesheet doesn't. If the box it is placed against is a
  flex box or a grid that centers it (a spinner over a button's label), it is held to the
  middle instead.
- A text prop is shown with the text under its `default` in the contract, which is
  the prop's name if code sets no default. If the name doesn't fit (the initials in
  an avatar), write other text there and sync. Your component is then rendered with
  that text too. This matters when code chooses a look based on the text (larger
  letters for two initials than for a name, a circle around a single letter): until
  you write your own text, the tool reads that look with a long sample text. The
  text applies to every variant of the set.
- An optional text (`hint?: string`, or `hint = ''`) whose element your component leaves
  out when it gets no text becomes two properties in the set: the text, and `Show hint`,
  which shows and hides the layer. The set shows every such text to begin with. A
  designer can turn it off on an instance, or you can turn it off in the set for all
  instances. In the contract, the second property is a separate prop whose name in code
  is `hint?`. That doesn't add a prop to your component: the name stands for whether the
  component is given a hint. A contract made by an earlier version may have no such prop.
  Its report then says `with no words for hint, its default in code, it has other elements,
  words or styles than with them`, and that a contract made again has a property for it:
  delete the contract and its copy in `contracts/.base/`, and generate again.
- If the text changes more than its own element (an error that takes the place of the hint
  and gives the field a red border), `Show error` is a variant property with the options
  `False` and `True`, and the set has both looks. It rests at `False`: the field without an
  error. A contract made by an earlier version keeps its true/false property and the look with
  the text. Make it again, or write `"kind": "VARIANT"` under the `bindings.figma` of
  `showError`.
- Some components become something else without a text: a link with no address is a button,
  or the title of an alert moves to another place when there is no description. No property can
  express that, and the first lines of the report say so. To draw the component without the
  text, list the text prop under `code.attributes`.
- If your component shows words of its own in place of a text prop's (a button that says
  `Loading…` while it is busy), the set shows the prop's text in those variants, in the
  style the words have in code. A text property has one text for the whole set. The report
  says `its text in code is not the children prop`.
- Words with an element between them (`Read <b>this</b> first`) are one text in the set.
  If the element has only words in it, they are part of that text, without the element's
  own styles. If it is an icon, or if some of the words come from a text prop, the element
  stands before or after the words. Either way, "Not carried" has a line about it.
- If your component looks different without a prop than with any of the prop's
  options (`status?: "warning" | "error"`, where no status is a separate look), the
  prop gets one more option, `none`, which stands for leaving the prop out, and the
  set uses it as the default. Only if `none` is already one of the prop's options do
  the first lines of the report have a line for that (`left out, status looks like
  none of its options`): a contract then has no way to say that the prop is left out,
  so the set rests at the prop's first option. To
  draw the component without the prop, list the prop under `code.attributes`, delete
  the contract and its copy in `contracts/.base/`, and generate again. If another
  component needs the same prop, list it for this component only
  (`"src/Card.tsx:bg"`).
- A true/false prop that changes more than whether one part is shown (a card
  that, while it loads, has a skeleton in place of its text) has to be a variant in the
  set. A new contract makes it one if the prop changes the look of an element that stays,
  or takes an element away. So does a contract you already have, for a prop that is new in
  your code, if the set can have every combination. A contract made by an earlier version
  keeps the prop as it was. Its report lists the prop under "Not carried" with what it
  changes, and with `to carry what it changes, make it a variant in the contract`. Change
  `"kind": "BOOLEAN"` to `"kind": "VARIANT"` under that prop's `bindings.figma` in the
  contract, and sync. The set then has twice as many variants, the part that the prop
  shows is drawn in the half that has the prop on, and a text that your component leaves
  out there is hidden.
- A part that is one drawing at rest and a different one with a prop on (a check mark,
  and a bar when a checkbox is indeterminate) gets a drawing for each in a new
  contract. An older contract reports it once as a conflict (`code has
  another drawing`): `dsc sync --apply --prefer code` resolves the conflict and draws
  both.
- A font weight that the font doesn't have in Figma (`Menlo has no style for weight
  300`) keeps a set at "differs" after every sync, with the same line each time.
  If the family is one you named in `figma.fonts`, name a family that Figma has at
  that weight instead. Arimo can stand in for Arial at every weight from 400 to 700.
- Text that fills the height of its row is drawn only as tall as its words. A part out of
  the layout that is pinned to the middle or to one side gets a fixed size, and so does a
  part that takes another share of its row than the parts beside it (`flex: 2` beside
  `flex: 1`). None of them changes size with its box when you resize the set by hand in
  Figma.
- A component that isn't displayed at all in one of its states is drawn as visible
  in that state. This is listed under "Not carried".
- What the browser itself draws in a control (a slider, a date field, a progress bar) is
  not in the set, and is listed under "Not carried". The arrow of a `select` is missing
  too, and no line says so. Check boxes and radio buttons without styles of their own are
  drawn the way Chrome draws them.
- A library whose scripts mark hover, press and focus with an attribute
  (`[data-hovered]`, `[data-pressed]`, as React Aria does) gets no states until
  you list the attributes in the setup file (`code.states`, above). Until then its sets
  are drawn only in the resting state, and the report doesn't mention that a state is
  missing. The tool doesn't see a class that a script adds, or anything a script draws
  on a press.
- A component that shows something else when it is given content (a spinner that
  hides behind its children) is rendered with sample text as its content. Its set can be
  empty in some variants (the report says `the component rendered nothing`), or it gets no
  contract. To draw it without content, list `children` for that component under
  `code.attributes`, delete the contract and its copy in `contracts/.base/` if there is
  one, and generate again.
- A font that your stylesheets use but that has no `@font-face` (a licensed
  family, or an icon font from a package) is missing in every render, and
  each report has a line near its top about the missing font. Import the
  package's stylesheet in your wrapper, or write the `@font-face` yourself.
  If your system has one face for a range of weights (`font-weight:
  400 800`), copy that declaration instead of writing one per weight.
- An icon font's glyphs (Material Symbols) are drawn in the set as text whose words are
  their ligature names, in Figma's version of the family. They show as icons only if your
  Figma file can use that family, so look at such a set next to your component. An option
  that shows another glyph has that glyph's name in its variants. If a designer writes
  another name in Figma, the report has a `By hand` line for it.
- If your components import a package that you can't install (an internal one), a
  small script under `code.plugins` can stand in for it by resolving the import to a
  file that you provide.
