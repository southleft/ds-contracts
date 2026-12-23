# DS Contracts: design

Approved by the owner on 2026-12-05. Stage 1 (the interface loop) is built, and the owner
accepted it on 2026-12-05 after its demo. Stage 2 (the look loop) is built, and the owner
accepted it on 2026-12-06. Stage 3 (the rest of the look, and the Figma-first half) is
built and in `main`. The owner handed its evaluation to the agents (0051), and by the
agent's evaluation of 2026-12-08 it checks out. The stages were shown on the fixture: one
file and four small components, which is not proof for any other system. The tool has been
run on open-source design systems too, and the [decision records](decisions) say what
those runs turned up and what was changed.

## What it is for

When a design system has both React components and Figma component sets, the same
component exists in two places, and the two versions tend to drift apart. This project
puts a neutral contract file between the two. Change the contract, the code or the Figma
component, run one command, and the tool updates the other two, for everything both code
and Figma can express. Things that only code can express (an `onClick`, a loop) are not in
the contract, so changing them triggers no update.

## The six scenarios

1. You edit the contract and run the command. The tool updates the Figma component and the
   React component.
2. You change the React component in a way Figma can express. The tool updates the
   contract, then Figma.
3. You change the React component in a way Figma can't express. Nothing happens.
4. You change the Figma component (add or change a property, delete a state). The tool
   updates the contract, then the code that needs to change.
5. A component exists on one side only. The tool generates its contract, then creates the
   other side.
6. Batch: many components at once, in either direction.

The tool covers all six scenarios for the interface: props, options, defaults and states.
It covers them for the look (a component's visual properties) too, with one difference
between the sides. The tool draws and changes the Figma side itself. A style change that
the code needs is reported to you, line by line, until the code shows it, unless the tool
can make the change itself (below). Starting from Figma, scenarios 5 and 6 work like this:
`generate --from figma` makes a contract from a component set alone (decision record 0035),
and, if the setup file (`dsc.config.json`) says how, the tool writes a React component and
its stylesheet for a contract that names no component in code (0039 to 0042). The tool
also edits the code's styles itself when a render confirms the change: it swaps one value
for another in a file that belongs to the component alone (0037 for a token, 0088 for a
plain value, 0173 for where the value can be found), and when there is no value to swap, it
adds a declaration, a class or a line in a script's styles for the variant the change
applies to (0241, 0242, 0247), or takes one out (0530). It writes no elements into a
component that exists: a layer that a designer adds or moves is reported, and the markup is
yours to change (0470, 0471).

## Decisions the owner has made

| Decision | Date |
|---|---|
| The contract covers everything Figma can represent: properties, variants, states, parts, and what each variant looks like. | 2026-12-05 |
| Non-visual props found in code (for example `aria-label`) become Figma properties too. | 2026-12-05 |
| In sync means the facts match. Each fact is `match`, `differs` or `can't compare`. No image checks. | 2026-12-05 |
| Once the facts agree, pictures of the variants are compared too, and a set that looks different is named. It is no fact, and nothing is written because of it: [decisions/0162](decisions/0162-pictures-beside-the-facts.md). | 2026-12-13 |
| The first loop is proven on a small fixture built in this repo. A real system follows as a labeled reading. | 2026-12-05 |
| Deterministic. No AI model in reading, comparing or writing. Same input, same bytes out. | 2026-12-05 |
| The vocabulary, version 1: [decisions/0001](decisions/0001-vocabulary-v1.md). | 2026-12-05 |
| Stage 1 is accepted. | 2026-12-05 |
| The next stage is the look loop: the tool reads the look in React, draws it into the Figma sets, and keeps both sides compared and in sync, for a small set of style properties first. This replaces the plan's split, in which drawing in Figma waited for Stage 3. The 7,000-line cap stays. | 2026-12-05 |
| A token with no Figma variable: the dry run lists it, and `--apply` creates the variable with the value React resolves to and binds the layer to it. The tool never renames or deletes variables, and it does not keep token values in step. | 2026-12-05 |
| Stage 2 is accepted. | 2026-12-06 |
| Stage 3's vocabulary: the aim is that a drawn set looks like the rendered component, "nearly, if not fully, identical". The agent picks the fields and their forms and writes each pick down as a record, [decisions/0002](decisions) onward. The owner's words are in each record. | 2026-12-06 |
| A contract can keep a prop on one side, and each side is compared over what it has ([decisions/0054](decisions/0054-combinations-that-do-not-multiply.md)). The owner's word to "Should I build what record 0054 proposes (a prop kept on one side)?": "Yes, build it". The word in the contract and the rules it was built with are the agent's. | 2026-12-09 |
| Coverage is to be total ("I want it to be able to have total coverage, right?"). On that word the agent decided that token values are kept in sync too, in both directions and mode by mode: [decisions/0161](decisions/0161-a-tokens-new-value.md). | 2026-12-13 |
| Everything that loses fidelity is to be fixed, in both directions. What the agent decided on that word is in the records from [0417](decisions/0417-a-designers-drawing-goes-into-code-as-it-is.md) on. | 2026-12-21 |

The rules that keep the project small are in [CLAUDE.md](../CLAUDE.md).

## Facts

The tool reads the code, the Figma component set and the contract into the same form: a
flat list of facts. A fact is an address and a value. Comparing, merging and planning what
to write all work on these lists.

| Address | Value | Sides that have it |
|---|---|---|
| `props/<prop>/type` | `enum`, `boolean` or `text` | contract, code, Figma |
| `props/<prop>/options/<option>` | `true` | contract, code, Figma |
| `props/<prop>/default` | the prop's default | contract, code, Figma |
| `props/<prop>/slot` | for a slot: the contract of the component it is shown with ([0552](decisions/0552-two-slots-and-what-each-is-shown-with.md)) | contract, Figma |
| `props/<prop>/code/prop` | the prop's name in code | contract, code |
| `props/<prop>/figma/label` | the property's name in Figma | contract, Figma |
| `props/<prop>/figma/kind` | for a true/false prop: `BOOLEAN`, or `VARIANT` when the prop is drawn as a variant property with two options | contract, Figma |
| `props/<prop>/figma/values/<option>` | the option's label in Figma | contract, Figma |
| `states/<state>` | `true` | contract, code, Figma |
| `states/figma/label`, `states/figma/default`, `states/figma/values/<state>` | the names Figma uses for the state property, for its resting option (no state) and for each state | contract, Figma |
| `look/<combination>/<state>/<part>/<field>` | a token or a plain value | contract, code, Figma |

The last row is the look, meaning the component's visual properties: layout, color, type,
borders and so on. A look address is one field of one part in one combination, where a
part is a named element of the component. `<combination>` lists an option for each enum
prop, and `true` or `false` for each true/false prop that is drawn as a variant, sorted by
prop name. It is `-` when the component has no such props. `<state>` is `default` or one
of the component's states.

```
look/size=sm,variant=primary/hover/root/background-color     {color-action-primary-bg-hover}
look/size=sm,variant=primary/default/children/line-height    {line-height-tight}
```

## The contract file

A contract is the file `contracts/<name>.contract.json`. It contains the same facts, each
a single value at a single address, arranged in a form a person can edit. The format is
JSON only, and the tool writes a contract the same way every time. This example is
shortened:

```json
{
  "contract": 1,
  "id": "ui.button",
  "name": "Button",
  "bindings": {
    "figma": { "fileKey": "…", "nodeId": "12:34" },
    "code": { "file": "src/Button/Button.tsx", "export": "Button" }
  },
  "props": [
    { "name": "variant", "type": { "enum": ["primary", "secondary", "ghost"] }, "default": "primary",
      "bindings": { "figma": { "kind": "VARIANT", "property": "Variant" }, "code": { "prop": "variant" } } },
    { "name": "size", "type": { "enum": ["sm", "md", "lg"] }, "default": "md",
      "bindings": { "figma": { "kind": "VARIANT", "property": "Size", "values": { "md": "Medium" } },
                    "code": { "prop": "size" } } },
    { "name": "children", "type": "text", "default": "Children",
      "bindings": { "figma": { "kind": "TEXT", "property": "Children" }, "code": { "prop": "children" } } },
    { "name": "aria-label", "type": "text", "default": "", "visual": false,
      "bindings": { "figma": { "kind": "TEXT", "property": "Aria label" }, "code": { "prop": "aria-label" } } }
  ],
  "states": ["hover", "active", "disabled"],
  "anatomy": {
    "root": {
      "styles": { "flex-direction": "row", "gap": "{space-2}", "padding-top": "{space-2}",
                  "background-color": "{color-action-primary-bg}", "border-top-left-radius": "{radius-md}" },
      "parts": {
        "children": {
          "text": { "prop": "children" },
          "styles": { "color": "{color-action-primary-fg}", "font-size": "{font-size-sm}" },
          "bindings": { "code": { "selector": "span" } }
        }
      }
    }
  },
  "when": [
    { "if": { "size": "sm" },
      "set": { "root": { "padding-top": "{space-1}" }, "children": { "line-height": "{line-height-tight}" } } },
    { "if": { "variant": "primary", "state": "hover" },
      "set": { "root": { "background-color": "{color-action-primary-bg-hover}" } } }
  ]
}
```

- **The tool never regenerates a contract.** It merges changes into the contract one fact
  at a time, and it keeps anything a person wrote that it doesn't recognize (a
  description, an owner). `generate` never writes a new contract over an existing file,
  even one whose name differs only in case: on a Mac and on Windows,
  `Button.contract.json` and `button.contract.json` are the same file. It compares file
  names without regard to case, whether the name comes from code or from Figma, and when
  it refuses, the message gives both file names. Apart from that check, the tool's first
  write of a new contract fails if a file is already there, and so does its first write of
  a new last agreed copy (the tool's record of what the sides last agreed on). A last
  agreed copy left behind by a deleted contract
  is the tool's own file, so the tool replaces it.
- **Resting values are left out** (decision record
  [0019](decisions/0019-shorter-contracts.md)). Most fields
  have a resting value, which is the value the field has when nothing sets it: `auto` for
  the four position fields (top, right, bottom, left), `z-order`, the colors of the
  border's sides, `drawing`, `content`, and the color, thickness and offset of an
  underline; `0px` for the gap and `row-gap`, the paddings, the border widths, the corner
  radii, the minimum size, the outline's width and offset, and the letter spacing; `none`
  for the maximum size, `shown-width`, the grid's columns, the background images, the
  shadow, `filter` and `backdrop-filter`, the text case, the text decoration and
  `line-clamp`; `transparent` for a box's background, border and outline colors; `nowrap`
  for `flex-wrap`; `visible` for `overflow`; `1` for the opacity; `0deg` for `rotate`;
  `solid` for `border-style`, `outline-style` and the style of an underline; `normal` for
  `font-style`, `font-variation-settings` and `text-box`; `shown` for `display`; `default`
  for the state of a component inside this one. The `styles` of a part (a named element of
  the component) leave out a field that has its resting value. A rule, which sets values
  for particular options or states, still writes a resting value out. The direction, the
  alignment of the items, `width`, `height`, `color`, the font's family, size and weight,
  `line-height` and `text-align` have no resting value and are always written.
- **What an omitted field means** depends on the last agreed copy. If that copy has the
  field for the part, in what it recorded for either code or Figma, leaving the field out
  of the contract means "at rest". If the copy never had the field, the field has no value
  yet and the sides fill it in. That is the case for a contract written by hand, a part
  added by hand, and a field that was added to the format after the contract was written.
  So removing a line from `styles` means "nothing there" for anything the sides have
  agreed on. The last agreed copy itself always states the resting value, which is how it
  distinguishes "agreed at rest" from "never held". In a set that the tool made before it
  knew a field, a layer at rest says nothing about that field: the contract takes code's
  value, and sync draws it ([0438](decisions/0438-a-field-newer-than-the-set.md)).
- **File format.** JSON with two spaces of indentation. An object or a list is written on
  one line if every entry in it is itself written on one line and the whole line is at
  most 100 characters, counting its indentation and its key but not a comma after it.
  `anatomy`, `parts`, `styles`, `props`, `when`, `set` and the contract itself always have
  one line per entry, so a change to one field, part, prop or rule changes one line.
  Reading a file the tool wrote and writing it again produces the same bytes.
- **States are a fixed list:** hover, active, focus-visible and disabled. In Figma they
  are one variant property, named in the setup file (`dsc.config.json`). In code, `disabled`
  is the prop named in the setup file. The other three are read from the rendered
  component. A state counts if it changes the component's look, meaning the visual
  properties the contract records: layout, color, type, borders and so on. A state that has
  no look of its own in the contract (one that looks as at rest, or a press that looks as
  the hover does) counts as one that code has too, because nothing changes there either
  ([0428](decisions/0428-a-state-that-looks-like-rest.md)).
- **A true/false prop** is a boolean property in Figma. With
  `"bindings": { "figma": { "kind": "VARIANT" } }` it is a variant property with the
  options `True` and `False` instead, and a rule can then refer to it:
  `"if": { "fullWidth": "true" }`
  ([0012](decisions/0012-true-false-props-that-change-the-look.md)).
- **A text that may be left out** gets a true/false prop beside it, where the component
  without the text leaves out its element
  ([0236](decisions/0236-a-text-that-may-be-left-out.md)) or changes in another way, for
  which the prop is drawn as a variant
  ([0539](decisions/0539-a-text-that-changes-more-than-it-brings.md)). For a text prop
  `hint` that prop is `showHint`, and its name in code is `hint?`, which is no prop of the
  component: it says whether code is given `hint`. The tool adds it to a new contract, or
  with a text prop that is new to a contract
  ([0476](decisions/0476-new-props-in-a-contract-that-exists.md)). It adds none where the
  mounts it brings would shorten the contract's reach, or where other words stand in other
  elements once the text is gone.
- **A prop can be kept on one side**
  ([0054](decisions/0054-combinations-that-do-not-multiply.md)). `"only": "code"` or
  `"only": "figma"` on a prop means the prop belongs to that side alone: sync never adds
  it to the other side, and it has no name there.
  `"only": { "code": ["4"], "figma": ["1"] }` keeps individual options on one side. You
  write this yourself, and the tool never proposes it. The look is then defined for each
  side's own combinations, not for every combination of both sides' props. A side that
  lacks a prop shows the look with that prop at rest (at its default, or at its first
  option if it has no default), so the resting option has to be on both sides. A rule that
  refers to something kept in code together with something kept in Figma applies in no
  combination, so the tool refuses the contract. A true/false prop that is kept in code
  and changes the look still uses `"bindings": { "figma": { "kind": "VARIANT" } }` to say
  so, even though the binding then names nothing in Figma.
- **A contract can limit how far it reaches**
  ([0056](decisions/0056-how-far-a-contract-reaches.md)). `"reach": 2` at the top of a
  contract means it covers only the combinations in which at most two props are away from
  rest (an enum prop at another option, a true/false prop switched), each in every state.
  The other combinations are not in the contract: nothing is read, compared, drawn or
  filled in for them, and every run's report says how many combinations the contract
  covers. Without a reach, the contract covers every combination. The tool writes the
  reach once, for a new contract whose look would take more mounts (renders of the
  component) than the limit of 6,000 allows, and it picks the largest reach that fits.
  After that,
  only a person changes it. Props and options count toward the reach only if code has
  them. An option that only Figma has (0054) doesn't count, because nothing is mounted
  for it, so the contract covers a component set in every combination of the props and
  options that only Figma has. A part that a true/false prop shows is read with that
  prop on, so in the combinations where the prop is off, the contract covers that part
  only within a reach one less than the contract's. The tool doesn't create a set in
  Figma that would have combinations beyond the reach, and it adds nothing to a set that
  already has such combinations. A set has every combination of its properties, so first
  use `only` to keep in code whatever Figma doesn't need.
- **Each side keeps its own names.** The name in the contract is neutral. The Figma label
  and the code prop name are stored under `bindings`. An option's Figma label is written
  down only if it differs from the label the tool would make from the option's name.
- **`anatomy` contains the parts** and each part's look before any rule applies. **`when`
  contains the rules that change the look.** Both are described next.

## The look

The look is a component's visual properties, such as layout, color, type and borders, as
the contract records them.

### Parts

A part is a named piece of a component. `anatomy.root` is the root part: the component's
outermost element in code, and the layer of the component itself in Figma. Under it,
`parts` lists more parts by name, and each of those can have parts under it in the same
way. A part's name must be unique within the contract and can contain only letters,
digits, `_` and `-`. The tool uses the name in the addresses of the facts it compares, in
selectors and in the files it writes.

- A part with `text` is a text. In Figma it is a text layer. `text` is
  `{ "prop": "children" }` when a text prop supplies the words, or the words themselves
  when they are the part's own. Own words that change with an option are in the part's
  `content` field for that option ([0437](decisions/0437-words-that-change-by-option.md)).
  A text has no parts under it.
- A part with `svg` is a drawing. The value is the markup of an inline SVG, rewritten so
  that it is self-contained. In Figma a drawing is either a frame of vector shapes that
  the plugin draws with Figma's SVG import, or a layer that a designer drew and whose
  shapes say all there is to it, in one color or in several (for example, an icon
  instance, a vector or a group). The tool reads that kind of layer but never writes to it
  ([0082](decisions/0082-a-drawing-a-designer-made.md),
  [0417](decisions/0417-a-designers-drawing-goes-into-code-as-it-is.md)). A drawing has no
  parts under it. A drawing with no selector shares its parent part's element, which is
  the case for a component that is itself an `svg`. ([0010](decisions/0010-icons.md))
- A part with `component` is another component, identified by the id of its contract. In
  Figma it is an instance of that contract's component set
  ([0167](decisions/0167-a-component-inside-another.md)). The part records which options
  the nested component is given (`"prop:variant": "ghost"`), its state, its size, its
  position, what its slots contain (`"prop:icon": "ui.check"`,
  [0201](decisions/0201-what-is-in-the-slot-of-one-in-it.md)) and whether it is displayed.
  A size of `own` is the size the nested component has in its contract. `texts` maps the
  nested component's text props to what they show: a text prop of this contract, or the
  words themselves. In a new contract, a text prop that nothing else shows is kept in
  code: in Figma it is a property of the instance, which is exposed
  ([0559](decisions/0559-what-can-be-set-on-a-component-in-this-one.md)). The part has no
  parts under it, because what is inside it belongs to the nested component's contract.
  With `slot`, the part is the content passed to a prop of this component
  ([0168](decisions/0168-a-prop-that-takes-another-component.md)): `"slot": "startIcon"`.
  If the nested component contains a drawing that uses the text color, the part has a
  `color`: the text color around the part, or `own` for the color the drawing has in the
  nested component's contract
  ([0169](decisions/0169-the-color-and-the-size-of-an-icon.md)). In Figma that color is an
  override of the shapes' paint. A component that is itself an `svg` has a drawing that
  fills it, so an icon that is given a different size is drawn at that size.
- Any other part is a box. In Figma it is a frame.
- `visible` is the true/false prop that shows the part, written
  `{ "prop": "dismissible" }`. Without it, the part is always shown. If it also contains
  `"always": { "type": ["badge"] }`, the part is shown for the listed options too,
  whatever the value of the true/false prop (0216). A true/false prop that is drawn as
  variants is listed in the same way: `"always": { "insetContent": ["true"] }` (0232).
- `bindings.code.selector` is how the tool finds the part's element under its parent
  part's element. It is a single step to a child: `span`, `span.icon`, `.icon` or
  `span:nth-of-type(2)`. The tool uses the first child that matches, and with a class the
  first one of those that is displayed. A step by place is counted in one combination, and
  counts wrong where a prop adds or removes an element before it. So where one element
  alone shows the part's text prop or its drawing, that element is the part's, whatever
  its place ([0537](decisions/0537-an-element-told-by-what-it-shows.md)). `::before` and
  `::after` are steps too, for what a stylesheet adds before or after the element's
  content ([0013](decisions/0013-pseudo-elements.md)). So is `::placeholder`, for the
  words a form field shows while it is empty
  ([0166](decisions/0166-the-words-a-field-shows.md)), and `::picture`, for a background
  that an element shows at a size or a place of its own. In a component that the tool
  wrote, the step is the mark on the element: `[data-scope="Badge"][data-part="label"]`. A
  text with no selector is the text directly inside its parent part's element. In a form
  field, that text is the field's value.
- `bindings.figma.layer` is the name of the part's layer under its parent part's layer. If
  it is left out, the tool uses the part's name. `Item[2]` is the second layer named
  `Item` there. A value with `/` in it is a path down from the parent part's layer
  (`"checkbox-container/checkbox"`, [0059](decisions/0059-a-layer-named-by-its-path.md)).
  The part's layer is the last one in the path, the layers along the way aren't parts, and
  the tool never creates a layer at a path. If a layer under the parent part's layer has
  the whole value as its name, slashes included (for example, a kit's `Icons / check`),
  the value is that layer's name and not a path. Names with ` | ` between them are layers
  that a kit shows one at a time for one part, and the one that is shown is the part's
  ([0257](decisions/0257-layers-shown-one-at-a-time.md)). `.` says that Figma paints the
  part on its parent part's frame
  ([0256](decisions/0256-a-part-painted-on-its-parents-frame.md)). On the root part, the
  value names the layer inside each variant that is the component
  ([0254](decisions/0254-a-root-inside-the-variant.md)).
- `"only": "code"` or `"only": "figma"` on a part keeps the part, and every part under it,
  on that side ([0057](decisions/0057-a-part-kept-on-one-side.md)). The tool reads and
  compares nothing for the part on the other side and never adds the part there: it draws
  no layer for a part kept in code, and looks for no element for a part kept in Figma. The
  contract still records the part's look, taken from the side that has it. You add this
  setting by hand. The tool never writes it. The root part is on both sides.

### Fields

A box has fifty fields, a text twenty-six and a drawing eleven. Each value has one written
form, so the same look produces the same text on every side (code, the contract and
Figma).

| Field | On | Written as |
|---|---|---|
| `flex-direction` | box | `row` or `column`. A plain block or an inline element with blocks in it is a column, if each box, drawing or run of words beside those blocks is alone in its line (for example, a label around a text and a switch) ([0009](decisions/0009-block-layout-and-margins.md), [0503](decisions/0503-a-drawing-alone-in-its-line.md)). A grid whose items are in a single row or a single column is read as that row or column ([0027](decisions/0027-a-grid-of-one-row-or-one-column.md)). A reversed row or column is read as `row` or `column`: its parts in the flow are listed in the opposite order in `z-order`, and its items are packed at the opposite end ([0105](decisions/0105-a-reversed-row.md)). |
| `justify-content` | box | `flex-start`, `center`, `flex-end`, `space-between`, `space-around` or `space-evenly` ([0002](decisions/0002-alignment.md)). A box that is only as large as its content has no free space to distribute, so if it has a gap, `space-between`, `space-around` and `space-evenly` are read as `flex-start` (0171). |
| `align-items` | box | `flex-start`, `center`, `flex-end` or `baseline`. A box whose items stretch is read as `flex-start`. So is a row on its baseline where an item has no words, with each item's distance to the top of the row as its margin. Where every item stands on the baseline, `baseline` counts there as well ([0418](decisions/0418-a-row-at-its-top-that-is-also-on-its-baseline.md)). |
| `gap` | box | pixels with at most two decimals (`8px`), or a token. It is the space between adjacent items, whether a gap or margins produce it. If the box has a second item only when a true/false prop is on, the gap is the space with that prop on ([0171](decisions/0171-the-room-beside-a-part-a-prop-shows.md)). |
| `flex-wrap`, `row-gap` | box | `nowrap` or `wrap`, and pixels or a token: whether a row's items wrap onto a new line, and the space between two lines (or between two rows of a grid). `gap` is then the space between items along the row ([0176](decisions/0176-a-row-that-wraps.md)). |
| `grid-template-columns` | box | `none`, or the grid's columns separated by spaces. Each column is a number of fr units (`1fr`), `auto` or pixels. The items fill the cells in order, one row at a time ([0182](decisions/0182-a-grid-of-rows-and-columns.md)). |
| `padding-top`, `padding-right`, `padding-bottom`, `padding-left` | box | pixels or a token |
| `width`, `height` | box, text, drawing | `hug`, `fill`, pixels or a token. A length is the size of the whole box, including its padding and borders. A drawing or an image has the size it is laid out at. Where its styles say `100%`, `fill` counts as well ([0426](decisions/0426-a-size-with-two-words.md)). ([0008](decisions/0008-size.md)) |
| `shown-width` | box | pixels or a token: the width at which a component that fills the available width is shown, in code and in Figma. It is valid only on the component's root part, and only when that part's `width` is `fill`. Anywhere else, the contract is rejected. The contract and Figma have this field. In code, the tool mounts the component at this width and checks it there. ([0050](decisions/0050-a-width-for-a-component-that-fills.md)) |
| `min-width`, `min-height` | box | pixels or a token; `0px` for no minimum |
| `max-width`, `max-height` | box | pixels or a token; `none` for no maximum |
| `z-order` | box | the order in which the box's parts are drawn, bottom first: `auto` for the order of the parts in the contract, or the names of all its parts in another order, separated by spaces (`div actionLabel before button`). In Figma it is the order of the layers. ([0017](decisions/0017-order-of-layers.md)) The items of a flex box are read in the order that `order` puts them in ([0112](decisions/0112-an-items-order.md)). Each side is compared over the parts that it displays in the combination ([0424](decisions/0424-the-order-of-what-is-displayed.md)). |
| `top`, `right`, `bottom`, `left` | box, text, drawing | `auto`, pixels (which can be negative) or a token. If all four are `auto`, the part is in the flow. If any side has a distance, the part is out of the flow and is placed that far from that side of its parent part, measured from the inside of the parent's border. In Figma the layer has "absolute position" and constraints. `top` and `left` can also be `center`, which centers the part from top to bottom, or from left to right. The other side of that pair is then `auto`. ([0015](decisions/0015-out-of-flow.md), [0016](decisions/0016-held-to-the-middle.md)) |
| `background-color` | box | `#rrggbb`, `#rrggbb/50%`, `transparent`, or a token |
| `background-image` | box | `none`, or the box's backgrounds, the top one first, joined by `, `. A linear gradient is written `linear-gradient(160deg, #ffffff/16% 0%, transparent 100%)`, with its angle in degrees as CSS measures it and each color's position as a percentage ([0024](decisions/0024-gradients.md)). Instead of an angle, the gradient line can run to a corner, `linear-gradient(to bottom right, ...)`. A gradient around the middle of the box that reaches its corners is written `radial-gradient(#ffffff/60% 0%, transparent 100%)` ([0026](decisions/0026-a-gradient-to-a-corner-and-one-around-the-middle.md)). A picture is written `url(src/Alert/pattern.png#<hash>) repeat`: the file's path, the SHA-1 of its bytes, and `cover`, `contain`, `repeat`, or its size and its position in percent of the box (`100% 147.49% at 50% 0%`, [0214](decisions/0214-a-cropped-picture.md)). The path is not compared. It is the one code has now or, if code doesn't show the picture, the path already in the contract ([0025](decisions/0025-pictures.md), [0042](decisions/0042-the-rest-of-a-new-components-look.md)). Each color of a gradient can be a token, `linear-gradient(90deg, {brand} 0%, transparent 100%)`, which is bound to a variable in Figma ([0587](decisions/0587-a-token-in-a-gradient.md)). The whole value is never a single token. The backgrounds are drawn over `background-color`. An `img` has its picture in this field. |
| `border-top-width`, `border-right-width`, `border-bottom-width`, `border-left-width` | box | pixels or a token ([0006](decisions/0006-border-sides-and-corners.md)). A browser cuts a line to whole pixels of its screen: the width its styles state counts as well ([0489](decisions/0489-what-a-browser-makes-of-a-value.md)) |
| `border-color` | box | a color or a token: the color that most of the sides with a border have. On a tie it is the first of those colors, counting clockwise from the top. `transparent` when no side has a border. |
| `border-top-color`, `border-right-color`, `border-bottom-color`, `border-left-color` | box | `auto` (the border's color), a color or a token: the color of a side, if it differs from the border's color ([0028](decisions/0028-border-colors-by-side-and-dashes.md)) |
| `border-style` | box | `solid`, `dashed` or `dotted`: one style for all the sides that have a border. A line that Figma has no word for (`double`, `groove`, `outset`) is read as a solid one as wide, and the report names it ([0504](decisions/0504-lines-figma-has-no-word-for.md)). |
| `border-top-left-radius`, `border-top-right-radius`, `border-bottom-right-radius`, `border-bottom-left-radius` | box | pixels or a token. A corner that code writes as a percentage is read as the pixels it comes to on the laid-out box ([0014](decisions/0014-corners-in-percent.md)). The corner of an oval, or one with a length for each way, is as round as the shorter of the two lets it be, and the report names it ([0572](decisions/0572-a-corner-that-is-an-ovals.md)). |
| `outline-width`, `outline-color`, `outline-offset`, `outline-style` | box | a width in pixels or a token (`0px` for none), a color or a token, an offset in pixels (which can be negative) or a token, and `solid`, `dashed` or `dotted` ([0403](decisions/0403-a-dashed-outline.md)). In Figma an outline is a separate frame inside the layer. A border that a designer drew outside the frame is read as an outline ([0189](decisions/0189-a-border-outside-its-frame.md)). So is a border that takes up no space in the frame's layout, on a part that has no look yet ([0191](decisions/0191-a-border-that-takes-no-room.md)); where only some sides have a line, each line is an inner shadow ([0554](decisions/0554-a-line-on-one-side-that-takes-no-room.md)). When the tool writes to such an outline, it writes to that border. ([0011](decisions/0011-outline.md)) |
| `overflow` | box | `visible` or `hidden`: whether content that extends past the box is cut off. In Figma it is "Clip content" on the frame, or a mask where the frame also has an outline or has a drop shadow and no fill ([0020](decisions/0020-clip-with-a-mask.md), [0221](decisions/0221-a-ring-and-what-lies-over-it.md)). The tool clips a frame for this field only. In code, `hidden`, `clip`, `auto` and `scroll` are all read as `hidden`. ([0018](decisions/0018-clipping.md)) |
| `box-shadow` | box | `none`, or every shadow in order, each written as `x y blur spread color` with `inset ` in front of an inner shadow, joined by `, `: `0px 4px 12px 0px #0f172a/16%`. A shadow's color can be a token, `inset 3px 0px 0px 0px {brand}`, which is bound to a variable in Figma ([0243](decisions/0243-a-color-token-in-a-shadow.md)). Each of its lengths can be a token too, `0px 0px 0px {ring-width} {brand}`, except the spread of an inner shadow in a box that has a border ([0249](decisions/0249-a-length-token-in-a-shadow.md)). The whole value is never a single token. A shadow that draws nothing is left out ([0245](decisions/0245-a-shadow-that-draws-nothing.md)). ([0007](decisions/0007-shadows.md)) |
| `filter`, `backdrop-filter` | box | `none`, or `blur(8px)`: a blur of the box, or of what lies behind it. Never a token. In Figma it is a layer blur or a background blur, whose radius is twice the number that CSS has for the same picture ([0460](decisions/0460-blurs.md)). A filter in code that only changes colors is carried as the colors that are seen ([0448](decisions/0448-a-filter-that-only-changes-colors.md)). |
| `content` | text | `auto`, which is the resting value: the words in the part's `text`. If a combination shows other words, the value is those words in quotes (`"New"`). A text that shows a prop doesn't have this field. ([0437](decisions/0437-words-that-change-by-option.md)) |
| `color` | text, drawing | a color or a token. On a drawing it is the text color at the drawing, which applies to the shapes that use `currentColor`. A drawing with no such shape is not compared on this field ([0420](decisions/0420-a-value-that-nothing-shows.md)). |
| `drawing` | drawing | `auto`, which is the resting value: the part's own `svg`. If a combination shows another drawing, the value is that drawing's markup, written the same way as `svg`. A report names this field and does not print the markup: it says "another drawing". ([0139](decisions/0139-a-drawing-for-each-combination.md)) Two drawings that draw the same are one, however each writes its colors, its ids and its attributes ([0425](decisions/0425-drawings-are-held-by-what-they-draw.md)). A drawing that a designer made is known by the shapes it had when the sides last agreed, so a redrawn icon is a change in Figma ([0461](decisions/0461-a-drawing-is-known-by-its-shapes.md)). |
| `font-family` | text | the first family name (`Inter`), or a token |
| `font-size` | text | pixels or a token |
| `font-weight` | text | a whole number (`500`), or a token |
| `font-style` | text | `normal` or `italic`. Never a token. In Figma it is one of the font's styles, which is written together with the family and the weight ([0030](decisions/0030-nothing-skipped-without-a-line.md)). |
| `font-variation-settings` | text | `normal`, or the other axes of a variable font in the order of the alphabet, each with its number (`"FILL" 1, "opsz" 20`). Never a token. The weight axis is `font-weight`, and a value that has it is refused ([0443](decisions/0443-the-other-axes-of-a-font.md)). |
| `line-height` | text | pixels, `normal`, or a token. A percentage in Figma is read as the pixels it comes to at the text's font size ([0436](decisions/0436-a-line-height-in-percent.md)). |
| `letter-spacing` | text | pixels (which can be negative) or a token ([0004](decisions/0004-letter-spacing.md)) |
| `text-transform` | text | `none`, `uppercase`, `lowercase` or `capitalize` ([0005](decisions/0005-text-case-decoration-alignment.md)) |
| `text-decoration-line` | text | `none`, `underline` or `line-through`. The value comes from the nearest enclosing element that sets a decoration. A box in the line, a float and an element out of the flow end a decoration, as in a browser ([0497](decisions/0497-where-a-decoration-stops.md)). |
| `text-decoration-style` | text | `solid`, `dotted` or `wavy`: the line of an underline. This field and the next three are asked only of a text that has an underline ([0433](decisions/0433-how-an-underline-is-drawn.md)). |
| `text-decoration-color` | text | `auto` (the text's color), a color or a token |
| `text-decoration-thickness`, `text-underline-offset` | text | `auto` (as the browser draws it), `from-font` (as the font has it, which is also what Figma draws when nothing is set), pixels or a token. Figma binds neither to a variable and has no word for `auto`, so the plugin writes pixels and keeps a note of what they stand for. |
| `text-align` | text | `left`, `center`, `right` or `justify` |
| `display` | box, text, drawing | `shown`, which is the resting value (the value a field has when nothing sets it), or `none`: the part is not displayed and takes up no space. In code that is `display: none` on the part's element, and in Figma it is a hidden layer ([0047](decisions/0047-a-part-that-is-not-displayed.md)). A layer that a true/false property shows is read as `shown`, because the property decides whether it is visible. |
| `line-clamp` | text | `none`, or the number of lines after which the text is cut off with an ellipsis (`1`, `2`). Never a token. In Figma it is the text's truncation, with a maximum number of lines. ([0021](decisions/0021-cut-off-text.md)) |
| `text-box` | text | `normal`, which is the resting value, or `cap alphabetic`, the value a browser reports for `text-box: trim-both cap alphabetic`: the text's box is trimmed to the height of its capital letters. In Figma it is the text's vertical trim, "Cap height to baseline". ([0098](decisions/0098-a-text-trimmed-to-its-capitals.md)) |
| `opacity` | box, text, drawing | a number from 0 to 1 with at most two decimals (`0.5`), or a token. A text with no element of its own is read as `1`, because the opacity belongs to its box. ([0003](decisions/0003-opacity.md)) |
| `rotate` | box, drawing | degrees clockwise with at most two decimals, written as in CSS (`45deg`, `-45deg`). `0deg` is the resting value. Never a token. It is a rotation about the part's center. It applies to a part that is out of the flow, or to a part in the flow if a browser and Figma leave the same space for the rotated part: a rotation by 180 degrees, by 90 for a square part, or by any angle with margins that make up the difference ([0233](decisions/0233-a-turn-in-the-layout.md), [0583](decisions/0583-a-turn-by-any-angle-in-the-layout.md)). Any other shape that is rotated in the flow gets a box of its own in a new contract, and is out of the flow in that box ([0586](decisions/0586-a-shape-turned-in-the-flow.md)). In Figma it is the layer's rotation, which is measured in the opposite direction. A rotated part's top, right, bottom and left sides are the ones it has before the rotation. ([0100](decisions/0100-a-part-that-is-turned.md)) |

If you write a value in a different form that means the same thing (`#2563EB`, `8.0px`),
the tool reads it as the one written form. Each side also has a fixed set of other
properties that the report lists as `not carried`, which means the tool doesn't take them
from one side to the other. A field whose value isn't a single plain value is reported as
`can't compare`, with the reason. Anything else is not read, and in the report it
gets no line: what is left of it is listed under "Known limits"
([0030](decisions/0030-nothing-skipped-without-a-line.md)).
See "Named gaps" and "Known limits".

### Tokens

A token is written `{name}`, where the name is the CSS custom property's name without its
two leading dashes. For example, `--space-2` is `{space-2}`.

- **In code** a field is read as a token only when the browser shows that the value comes
  from the token's custom property and nothing else. The tokens are the custom properties
  in effect where the component is mounted, whether they are set on the page's root
  element or on an element that the setup file's wrapper renders around the component. A
  value that only equals a token's value, or that is computed from a token, stays a plain
  value. The tool never guesses a token.
- **In Figma** a variable represents the token named in its code syntax for the web
  (`var(--space-2)`). If the code syntax names no token, the variable represents the token
  that the setup file (`dsc.config.json`) maps it to (`figma.variables`,
  [0058](decisions/0058-a-variable-named-for-its-token.md)). If the setup file doesn't map
  it either, the variable represents the token whose name is the variable's own name with
  every `/` and every space written as `-`. A value that is bound to a variable is read as
  that token, and a token is written to the variable that represents it. A font weight
  that comes from a text variable can't be compared, because Figma keeps the number and
  the variable holds a style's name
  ([0482](decisions/0482-what-a-value-is-taken-from.md)).
- **A variable that code has no token for is compared by its value**
  ([0061](decisions/0061-a-variable-compared-by-its-worth.md)). If code was read and has
  no token with the variable's name, and the layer has the same plain value as the
  contract for that field, the value is a match. The report lists this once per component,
  under "Not carried", with the count and the variables' names. This doesn't apply to a
  variable that code has a token for, to a variable with a different value, or to a run
  in which code was not read: those are handled as described above.
- **Writing a token to Figma** binds the layer to the token's variable. If the file has no
  such variable and the setup file specifies a collection (`figma.collection`), the tool
  first creates the variable in that collection. The variable is named after the token,
  with `_` for a dot, and its code syntax for the web is `var(--name)`. It gets the value
  the token resolves to in React in every mode of the collection, and then code's value in
  each mode that `code.modes` names
  ([0484](decisions/0484-a-theme-that-is-not-compared-is-named.md)). If no collection is
  specified, the tool writes the plain value and reports that it did. A token that code
  doesn't have, and that Figma has no variable for, is not written, and the tool reports
  that too.
- When a change from Figma goes to code and names a variable that no token in code stands
  for, sync first adds the token to your stylesheet, beside the tokens whose names begin
  the same way, with the variable's value in each mode
  ([0483](decisions/0483-what-only-figma-has.md)). If no stylesheet of yours has tokens,
  or its source is elsewhere, the report says that code has no such token and what it's
  worth in Figma. A token that a component's own rule declares isn't added, because
  nothing would read it at the page's root: the report says where it's declared.
- A variable created for a token that sets an opacity is set to one hundred times the
  token's value (`0.7` becomes `70`), because in Figma a number variable on a layer's
  opacity runs from 0 to 100.
- The tool creates variables and keeps their values in sync with the tokens' values. It
  never renames or deletes a variable. If you rename a token in code, its variable keeps
  the old code syntax, so the next write makes a second variable. `dsc status` and a dry
  run over the whole folder say so first, and what to do: give the old variable the new
  token's code syntax in Figma ([0483](decisions/0483-what-only-figma-has.md)).
- **A token's value** is a separate fact with two sides: the value of the custom property
  in code, and the value of the token's variable in Figma. There is one such fact for each
  mode ([0161](decisions/0161-a-tokens-new-value.md)). The contract refers to tokens by
  name and stores none of their values. The values the two sides last agreed on are in
  `contracts/.base/tokens.json`. A value that changed on one side is written to the other.
  A value that changed on both sides, or that the sides never agreed on, is a conflict
  until you choose a side with `--prefer code` or `--prefer figma`. The tool writes a
  value to code only if a render proves that the single declaration it changes gives this
  token its new value. Tokens whose value is made of that one change with it, and the
  report names them ([0482](decisions/0482-what-a-value-is-taken-from.md)). A mode
  in which the two sides still agree keeps its value, in a line of its own if it had none,
  and a value for a mode that no declaration covers gets a line there too
  ([0483](decisions/0483-what-only-figma-has.md)).
  A declaration that gives the same theme by another switch changes with it. One in a
  block for print, or in a theme with other values, stays as it is, and the report names
  it if it still has the old value. Nothing is written into a package's file, a file a
  build makes, or one that says at its top that it is generated or not to be edited
  ([0481](decisions/0481-a-new-value-reaches-each-place-that-says-it.md)).
- The tool compares the tokens that the contracts in the run refer to. When the variable
  for one of those tokens is an alias of another variable, the tool compares that other
  variable as well, if code has a token for it too. When a token's value changes, the
  tokens it takes that value from and the ones that take theirs from it are compared in
  the same run, even if no contract names them. A variable that is an alias of another
  variable never gets a plain value. If code's declaration is `var(--blue-700)` and the
  variable was an alias of `blue/600`, the tool makes it an alias of `blue/700`, and the
  other way around ([0482](decisions/0482-what-a-value-is-taken-from.md)).

### Rules

`anatomy.<part>.styles` is a part's starting look. A rule in `when` changes that look for
every combination of options and state that matches all the entries of its `if`. `if`
refers to enum props by their contract names, to true/false props that are drawn as
variants (`"fullWidth": "true"`), and to `state` (`default` or one of the contract's
states). `set` lists fields per part. Later rules override earlier ones. In a rule's
`set`, `null` means "nothing here": the combination has no value for that field, whatever
`styles` or an earlier rule sets.

When the tool has to write a value into the rules, it changes as little as it can. For a
field that has no value anywhere yet, it starts from the resting combination (the default
props, with no state). It edits a value in place if that is enough. Otherwise it adds one
rule, with the least specific `if` that fits. A combination that the set doesn't draw and
code doesn't show takes what its options say elsewhere, and the run that makes the
contract says under "Not carried" which combinations those are, or how many
([0551](decisions/0551-a-combination-the-set-does-not-draw.md)). When a prop, an option or
a state is removed, the rules that refer to it are removed too. The tool never tidies up
or merges rules afterward.

## The setup file

The setup file is `dsc.config.json`, one per design system. Everything the tool knows
about a system is declared there or in a contract. The tool's own code never names a
particular design system or component.

```json
{
  "config": 1,
  "idPrefix": "ui",
  "contracts": "contracts",
  "code": { "components": ["src/*/*.tsx"], "tsconfig": "tsconfig.json", "disabledProp": "disabled",
            "styles": ["src/tokens.css"] },
  "figma": { "file": "", "page": "DS Contracts", "collection": "Tokens", "labelCase": "sentence",
             "stateProperty": "State", "stateDefault": "Default" }
}
```

- `code.styles`: the stylesheets every component needs to look right (tokens, resets).
  A name with a `*` in it is a pattern, read like the patterns under `code.components`.
  It stands for the files it matches, and a pattern that matches no file stops the
  command ([0071](decisions/0071-a-stylesheet-named-by-a-pattern.md)). Use a pattern if
  your build gives its stylesheet a new name each time. When such a stylesheet uses a
  root-relative path (`url(/assets/a.woff2)`), the tool resolves it against the nearest
  folder above the stylesheet where that file exists. A stylesheet that git ignores is
  treated as one a build made, unless it is under `node_modules` or git ignores the setup
  file's whole folder. If one of a component's scripts changed after the
  stylesheet was built, the tool doesn't read that component's look (its visual
  properties), and its report tells you to build again
  ([0073](decisions/0073-a-built-stylesheet-older-than-a-component.md)).
- `code.define`: the values the project's build substitutes for names in the code, as a
  table from each name to its value (`"PACKAGE_VERSION": "1.0.0"`, `"__DEV__": false`).
  The tool substitutes them before it renders a component
  ([0074](decisions/0074-a-value-the-build-puts-in.md)).
- `code.svg`: set it to `"component"` if the project's build turns every `.svg` file that
  a script imports into a component. The component is the file's own `<svg>` element. An
  import that ends in `?react` is treated as a component with or without the key
  ([0076](decisions/0076-an-svg-file-that-is-a-component.md)).
- `code.browser`: the path of the browser that renders the components. If you leave it
  out, the tool looks for Chrome, Chromium or Edge where they are usually installed.
- `code.width`: the width at which a component that fills its container is first shown,
  in pixels or as a token (0050). `generate` tries it on each component whose root fills:
  it renders the component again at that width and, if the component is then that wide,
  writes the width into the new contract as the root's `shown-width`. If the component
  isn't that wide, no width is declared and a line in the report explains why. After that,
  only the contract's value is used. The key is read once more for a contract that has no
  width, in the run where its root begins to fill in code
  ([0563](decisions/0563-a-root-that-begins-to-fill.md)). If you leave the key out, no
  width is declared. The value is converted to the contract's form when the setup file is
  read, so `320.0px` is the same width as `320px`.
- `code.wrapper`: the component that every component is mounted inside, given as a file
  and the name it is exported under: `src/Theme.tsx#Theme`
  ([0053](decisions/0053-what-a-component-is-mounted-inside.md)). Use it for a system
  that sets its tokens on a theme or needs a provider around its page. The wrapper gets
  its children and no other props. If you leave the key out, each component is mounted
  with no wrapper.
- `code.attributes`: the props, by name, that are attributes (a URL, a class name, an
  id) and not text the component shows
  ([0063](decisions/0063-a-prop-that-is-an-attribute.md)). A prop listed here is not
  carried, whatever its type: it's left out of every contract, and the tool gives it no
  sample text. If you leave the key out, no prop is treated as an attribute, and the
  report lists the text props whose text the tool didn't see displayed anywhere. An entry
  with a component's file and a colon before the name (`"src/Card.tsx:bg"`) applies to
  that component only ([0133](decisions/0133-an-attribute-named-for-one-component.md)).
  The key accepts any prop that only code can express, not just attributes. A prop that
  renders the component as its child element (`asChild`) belongs here too.
- `code.parents`: what a component is mounted inside, by its file, for a part that only
  works in a larger component ([0413](decisions/0413-data-and-parents.md)):
  `"parents": { "src/Menu/MenuItem.tsx": "src/samples.tsx#InMenu" }`. It goes inside
  `code.wrapper`, and only the component itself is read.
- `code.slots`: the props that take a component (an icon, a footer), each with the id of
  the contract for the component the tool shows in it
  ([0168](decisions/0168-a-prop-that-takes-another-component.md)):
  `"slots": { "startIcon": "ui.icon", "src/Card.tsx:footer": "ui.button" }`. An entry with
  a file in its key applies to that component only. A prop's type doesn't distinguish an
  icon from a label, so a prop that isn't listed is read as content, with a sample text.
  In the contract, a slot prop's type is `{ "slot": "ui.icon" }`. From then on that type
  counts and not the entry here. A designer who puts another component into the slot
  changes it, if that component has a contract in the folder
  ([0552](decisions/0552-two-slots-and-what-each-is-shown-with.md)). For the look, a slot
  is either filled or empty, the way a true/false prop is on or off.
- `code.samples`: the value to use for an attribute when a component is mounted, by the
  prop's name
  ([0092](decisions/0092-a-value-an-attribute-is-mounted-with.md)):
  `"samples": { "src": "src/samples/face.png", "href": "#" }`. The value can also be a
  number, `true` or `false`, or what a file of yours exports, for a prop that takes a list,
  an object or a function: `"columns": "src/samples.tsx#columns"`
  ([0413](decisions/0413-data-and-parents.md)). A key with a component's file and a colon
  before the name applies to that component only. A prop listed here is treated as an
  attribute, like one under `code.attributes`, and every component that declares it is
  mounted with the value. If the value is the path of a picture file in the setup file's
  folder, the component gets the picture itself, so an `<img>` that shows it is read with
  its picture and Figma gets the bytes. The key is for a component that shows nothing
  without the attribute (an avatar), or until a prop opens it (a dialog:
  `"src/Modal/Modal.tsx:open": true`, [0541](decisions/0541-a-component-a-prop-opens.md)).
  The tool has no built-in samples.
- `code.plugins`: a script in the setup file's folder that exports the project's build
  steps as a list of esbuild plugins
  ([0093](decisions/0093-a-build-step-of-the-projects-own.md)), for example
  `"plugins": "dsc.plugins.mjs"`. The plugins run before the tool's own steps when a
  component is bundled. Use the key for styles that a compiler generates from scripts
  (vanilla-extract) and for anything else the project's build does to a file before a
  browser gets it. If the script isn't a file, the run stops. If it can't be loaded or
  exports no list, every component gets an error that names the script, and no contract
  is written.
- `code.classes`: the form of the utility class that the tool writes for a custom value
  ([0173](decisions/0173-a-designers-change-lands-however-code-is-styled.md)):
  `"{name}-[{value}]"`. The form has to contain both placeholders. The key can also be a
  list of that form and one that names the property,
  `["{name}-[{value}]", "[{property}:{value}]"]`
  ([0244](decisions/0244-what-a-change-brings-with-it-is-held.md)). The first form is used
  for a value that shows by itself what it is: one with a number, a `#` or a bracket in
  it. A word (`flex-end`) needs the second. So does a token, if classes of the same name
  set another property that takes a number or a color (`text-` is a size and a color). If
  the key has no second form, such a token is still written in the first where it is a
  color ([0527](decisions/0527-a-class-the-build-makes.md)). Without the key, the tool
  replaces a class with another only if that other class already exists, or if the class
  it replaces has the value or a number in its name.
- `code.modes`: each additional mode of the system (dark, high contrast), keyed by the
  mode's name in Figma, with the way code turns it on
  ([0161](decisions/0161-a-tokens-new-value.md)): `{ "Dark": ".dark" }`. The value is a
  class, an attribute (`[data-theme=dark]`), or `(prefers-color-scheme: dark)`. The tool
  applies it to the page's root and to everything around a component, reads the tokens
  again, and removes it. With none of these modes turned on, code shows the first mode of
  a variable's collection, and that mode isn't listed here. Where the first mode is one
  that is listed, or stands first only since the two sides last agreed, none of that
  collection's values is compared or written, and the command ends with code 1
  ([0480](decisions/0480-a-column-is-the-theme-it-is-named-for.md)). A listed mode that
  the tool's own collection lacks is added to it, unless the collection had that mode
  before or has it in another case: then the report asks which of its modes is meant.
  A mode of a collection, or a switch in a stylesheet, that isn't listed here isn't
  compared. "Tokens" names it if it gives a token another value
  ([0484](decisions/0484-a-theme-that-is-not-compared-is-named.md)). What a component
  shows in a listed mode by a rule of its own (`.dark .soft { … }`), or by a value worked
  out from a token (`color-mix(…)`), isn't carried, since in Figma only a variable changes
  with the mode. "Not carried" names the part, the mode and the field (0484).
- `code.props`: props to read even though the component doesn't declare them in the
  project, such as `checked` from React's own types or a prop a package declares
  ([0113](decisions/0113-props-a-component-is-given.md)): `"props": ["checked"]`. A prop
  listed here is read on every component whose props type has it, like a prop the
  component declares itself. The tool adds none on its own. The report names the props
  that a package declares, and those of React's own types that the component uses by name
  ([0542](decisions/0542-props-of-reacts-own-a-component-uses.md)).
- `code.states`: for each state, the attribute that a script sets on an element in place
  of the state the browser tracks itself ([0144](decisions/0144-a-state-a-script-marks.md)):
  `"states": { "hover": "data-hovered", "active": "data-pressed" }`. The keys can be
  `hover`, `active`, `focus` and `focus-visible`. When the tool puts a component into a
  state, it also sets the attributes named for that state. If you leave the key out, no
  attribute is set.
- `code.sheet`: where a component's own stylesheet is, for a system whose component files
  import no stylesheet and whose page imports them all
  ([0255](decisions/0255-a-stylesheet-the-page-imports.md)): `"sheet": "{file}.css"`, with
  `{file}` for the component's file without its extension. That stylesheet then counts as
  imported by the component's file. The other checks that a stylesheet belongs to the
  component alone still apply before sync edits it.
- `code.serve`: folders of the project that the app serves, each keyed by the start of
  the address it serves them at ([0368](decisions/0368-files-the-project-serves.md)):
  `"serve": { "/icons/": "public/icons" }`. If a component's scripts ask for a file at
  such an address and the file is in the folder, the tool reads the component again and
  gives the scripts that file. Each folder has to be inside the setup file's folder. The
  tool takes nothing from the web.
- `code.ignore`: files that `code.components` matches but that aren't components.
- `figma.file` is the one file the tool may write to, given as a Figma link or a file
  key. If it's empty, Figma isn't read.
- `figma.variables`: which token each variable represents, for variables whose code
  syntax in Figma doesn't name a token (0058):
  `{ "Spacing/*": "space-*", "Brand/Main": "color-primary" }`.
  The left side is the variable's name in Figma. One `*` there matches any text without
  a `/`, and that text goes where the `*` is on the right. The first entry that matches is
  the one that applies. A token's name can have a dot in it, which Figma takes in no
  variable's name: `"Spacing/1_5": "space-1.5"`
  ([0550](decisions/0550-a-name-with-a-number-or-a-sign-in-it.md)).
- `figma.collection`: the variable collection that new variables are created in. If you
  leave it out, none are created.
- `figma.fonts`: the font family Figma draws in place of a family from code that it
  doesn't have ([0065](decisions/0065-the-family-figma-draws.md)):
  `{ "-apple-system": "Inter" }`. The left side is the family's name as the report shows
  it. On the way to Figma, a layer's family and the variable created for a family's token
  get the substitute. On the way back, the substitute is read as the family it replaces.
  The CLI applies the table when it talks to the plugin, and neither the core package nor
  the plugin ever sees it. Use the key also for a family that Figma has without a weight
  or an axis that code uses: the report names it
  ([0443](decisions/0443-the-other-axes-of-a-font.md)).
- `figma.labelCase` sets how a name in code becomes a Figma label: under `sentence`,
  `fullWidth` becomes "Full width". `figma.stateLabels` gives a state a custom label.
- `code.create` tells the tool how to write a new component for a contract that doesn't
  name one ([0039](decisions/0039-a-component-from-a-template.md)):
  `{ "template": "component.template", "file": "src/{Name}/{Name}.tsx", "styles": "src/{Name}/{Name}.module.css", "box": "div", "text": "span" }`.
  Its keys give the template file, the path of the new component (with `{Name}` for its
  name), the path of its stylesheet, and the HTML element to write for a box part and
  for a text part of the contract. All are required except `styles`. Every path has to
  stay inside the setup file's folder, `file` has to be in a place where
  `code.components` looks for components, and `styles` has to end in `.module.css`. If
  you leave the whole key out, the tool never writes a component. If you leave out only
  `styles`, it writes a component with no stylesheet
  ([0040](decisions/0040-the-look-of-a-new-component.md)).
  `"tokens": "src/tokens.css"` next to those keys names a stylesheet for tokens
  ([0077](decisions/0077-a-token-figma-has-and-code-does-not.md)). When the tool writes
  a new component, it first writes to that stylesheet each token that the component's
  contract names, that none of the setup file's stylesheets has, and that a variable in
  Figma supplied a value for in that run. Each is written once, with the variable's value
  in each mode. Once the file exists, it is read along with the setup file's other
  stylesheets. A token's name is the variable's name with `-` in place of each `/` and
  each space. The stylesheet has a backslash before any other sign in it
  ([0550](decisions/0550-a-name-with-a-number-or-a-sign-in-it.md)). Without the key, such a
  token goes into the stylesheet that has your other tokens
  ([0483](decisions/0483-what-only-figma-has.md)).
- A key the tool doesn't know stops the command. This applies at the top level and under
  `code`, `code.create` and `figma`, so it catches a misspelled key and a key at the
  wrong level. The error names the key and lists the keys the setup file can have at
  that level. The command exits with code 2, as it does for every other mistake in the
  setup file.

## One reader and one writer per side

| | Reads | Writes |
|---|---|---|
| **React** (in the CLI) | Props, options and defaults, read through the TypeScript type checker. The look (the component's visual properties, as the contract records them), read from the component as a browser installed on the machine renders it. Neither depends on how the component is styled. | Edits to the component's props and their defaults where they are declared: in its own file or a file of types, as a union, a list, an enum or a table ([0543](decisions/0543-an-edit-of-the-props-goes-where-they-are-declared.md)), each one checked with the project's type check. The writer edits styles only when a render confirms the edit: in a stylesheet or a script that is the component's own, it replaces one value with another ([0037](decisions/0037-a-token-swapped-by-trying.md), [0088](decisions/0088-a-plain-value-changed-by-trying.md), [0173](decisions/0173-a-designers-change-lands-however-code-is-styled.md)), adds a declaration, a class or a line for the variant the change applies to ([0241](decisions/0241-a-line-for-one-variant.md), [0242](decisions/0242-a-class-for-one-variant.md), [0247](decisions/0247-a-line-in-styles-written-in-a-script.md)), or takes one out ([0530](decisions/0530-a-line-can-go.md)). Any other style change is reported as a line for a person to act on. The writer never adds, moves or removes an element in a component that exists. It creates a new component, from the system's template, for a contract that names no component ([0039](decisions/0039-a-component-from-a-template.md)). |
| **Figma** (in the plugin) | Property definitions, variants, the default variant, and the layers of every variant, each layer as a few plain values. | Edits to the existing component set, in place: its properties, its variants, and one operation that sets values, binds variables and moves layers. It never rebuilds a variant's layers. A component that stands alone becomes a set when it gets its first variant property ([0490](decisions/0490-a-set-made-around-a-component.md)). |

### React: the interface

- **What the reader carries.** The reader carries the props that the project declares
  itself: the tool takes them from one side to the other. A union of string literals is an
  enum, a true/false type is a boolean, a string is text, and so is a prop that takes a
  string as well as an element, `children` for one. Props that take functions, numbers,
  objects or other content are listed by name under `not carried`. Props that come from
  outside the project, such as DOM attributes, are counted but not carried, unless the
  setup file (`dsc.config.json`) names them under `code.props`. The prop named in
  `code.disabledProp` is read as the `disabled` state even if the component only inherits
  it.
- **A prop's default** is read from the component's parameters (`{ size = "md" }`). If an
  enum prop that may be left out has no default there, the reader works the default out
  from the look ([0055](decisions/0055-a-default-that-is-seen.md)). It mounts the resting
  combination (the component with its default props and no state) once more, without the
  prop. The default is the option that makes the component look exactly like that mount.
  If several options do, the default is the one of them that the contract already has, or
  else the first ([0119](decisions/0119-defaults-seen-with-the-others-left-out.md)). If
  none does, the contract gets one more option for the prop, `none`, which comes first and
  is the default, and the reader mounts it by leaving the prop out
  ([0263](decisions/0263-a-prop-left-out-is-an-option.md)). If `none` is already one of
  the prop's options, the report notes the case instead, under can't compare and in
  its first lines ([0120](decisions/0120-an-empty-word-and-a-prop-left-out.md)), and a new
  contract then takes the first option. If two or more props have no written default, one prop's default can
  depend on another's ([0090](decisions/0090-a-default-that-depends-on-another-prop.md)).
  The component is then mounted once with all of those props left out, and once for each
  option of each prop with the others left out. A prop's default is the option that, given
  alone, looks like the component with none of them given (0119). That rule is not enough
  in two cases. In the first, the combination of those defaults still does not look like
  the component with none of them given (as with a prop that the component doesn't use
  when it is given alone). In the second, no option of a prop looks like it when given
  alone (as with a tone that, given alone, also changes the variant). In both cases the
  default is the one option shared by every mount that does look like the component with
  none of them given. The resting
  combination can therefore change twice, and the code is then read a third time in the
  same run. An empty string among a prop's string literals (`"warning" | "error" | ""`) is
  not an option (0120). A true/false prop that may be left out and has no default is
  false. The reader leaves it out of the mounts where it is at rest and passes it as true
  in the mounts where it is on
  ([0121](decisions/0121-a-true-false-prop-with-no-default-is-left-out.md)), because a
  component can render differently when it is given `false` than when it is given nothing.
  The reader also mounts it once at rest given `false`. If the component without the prop
  looks as it does with the prop on, in every combination, and not as it does with it off,
  the default is `true`
  ([0279](decisions/0279-a-default-true-that-code-does-not-write.md)). A default that is
  written and is not a plain `true` or `false` (a constant, a value from a context, a
  computed one) is told by the look in the same way
  ([0538](decisions/0538-a-default-code-does-not-spell-out.md)). The parameters are looked
  for through `memo`, `forwardRef` and `Object.assign`. Any other function around the
  component can give it props of its own, so its defaults are told by the look too, and a
  new default from Figma is left for a person to write.
- **A component that takes another element through `as`** is read from the call signature
  that is not generic, if its type has one, because the generic signature has no props
  until it is used. `children` typed `any` is read as content, the same as the `children`
  that React's own types provide
  ([0089](decisions/0089-a-component-that-takes-another-element.md)). `as` itself is a
  prop typed as a single string literal, so list it under `code.attributes` in the
  setup file.
- **When the writer undoes an edit.** After each edit, the writer runs the project's type
  check. If the edit causes a new error, the writer undoes it, and the change list shows
  where the edit was and where the error is, with line numbers. An edit keeps the file's
  own quote style, line endings and comments.

### React: the look

- **Rendering.** Each component is bundled in memory with the stylesheets from
  `code.styles` and mounted in a headless browser once for every combination, at rest and
  in each state. A combination is one option for every enum prop, and true or false for
  every true/false prop that is drawn as a variant. Each of those mounts is repeated once
  for each of the other true/false props, with that prop switched. Each text prop is given
  a marker text, so that the reader can find the element that shows it. A few more mounts
  at rest work out the defaults that code doesn't write ("React: the interface"), and show
  what the component is made of without each text prop that has no words by default
  ([0108](decisions/0108-other-elements-with-no-words.md)). A component that needs more
  than 6,000 mounts (0202) is not rendered, and the report notes this. The exception is a
  component whose contract sets a reach (0056): the largest number of props that may be
  away from their resting values at once. Such a component is mounted only in the
  combinations within that reach of the contract's resting combination. If a default
  worked out from the look (0055) changes that resting combination, the code is read
  again in the same run. A component gets 30 seconds, plus 50 milliseconds for each mount
  and 3 seconds for each picture it is compared with
  ([0238](decisions/0238-the-wait-for-pictures.md)). A component that takes longer is not
  read, the browser is closed, and the next component gets a new browser. If two components in a
  row run out of time, the tool treats the browser as the cause: no component after them
  is read, and the report notes that for each one. (Until 2026-12-08 the limit was 30
  seconds however many mounts there were, and one slow component stopped the reading of
  every component after it. On the first real system, a component with 3,120 mounts took
  56 seconds, and the 24 components after it were not read.)
- **States.** `hover` and `active` are forced on the component's root element, and also
  on its first field (an input, a select, a text area, or an element with a role such as
  `checkbox`), if it has one ([0378](decisions/0378-a-pointer-over-the-field.md)).
  `focus-visible` is forced on that first field, and the root is marked as having the
  focus within it. A component with no field gets it on its root element
  ([0128](decisions/0128-focus-is-shown-on-what-can-take-it.md)). A system that marks a
  state with an attribute names the attribute in `code.states`, and the reader sets it on
  the root element, and for the focus on the field too
  ([0144](decisions/0144-a-state-a-script-marks.md)). `disabled` is set by
  passing the declared prop. Transitions are switched off, and each animation is given no
  time and runs once ([0264](decisions/0264-an-animation-rests-where-it-ends.md)). The
  browser is set to report a light color scheme and no forced colors, so the page uses its
  own colors.
- **Fonts** ([0049](decisions/0049-a-table-of-ordinary-css.md)). The reader waits for the
  fonts the page loads. When a browser doesn't have a font, it sets the text in the next
  font in the list and reports nothing, so the reader checks for itself. For the first
  family in the font list of each element that draws letters
  ([0500](decisions/0500-only-letters-ask-for-a-font.md)), it measures a string set in
  that family, with a second font as the fallback, against the same string set in the
  second font alone. It does this with two different fallback fonts. If the widths match
  both times, the machine doesn't have the family. A pseudo-element is checked for its own
  family. Each missing family gets one line at the top of the report, before anything else
  that is wrong. A value that was measured from letters in a missing font reads can't
  compare, with that reason. This applies to the space that white space takes up in a row
  that uses the font, and to a corner radius that is a percentage of a box whose size
  comes from text in that font (the box contains such text, and it has a width or height
  that is not set in pixels and that no `aspect-ratio` fixes). A size that hugs still
  reads `hug`. The line about a missing font doesn't change a command's exit code.
- **The table of ordinary CSS.** One test in the CLI reads a table of cases in the
  browser, one component per case: 450 cases at the last count. Of those, 85 come from a
  list of 100 cases of ordinary CSS that a review drew up (the ones the reader can
  reproduce), and the rest came up during the work. A row states what the contract must
  contain and every line the report has for the component. A change to how CSS is read
  starts with a row in this table.
- **Layouts that Figma has no word for.** Before anything is measured, the page lays some
  elements out in a way that Figma does have a word for, and keeps that only if nothing in
  the mount moves by it. A table, or a grid whose rows are `subgrid`, becomes a column of
  rows ([0414](decisions/0414-a-table-is-rows-of-cells.md)). An element that floats stands
  out of the flow where it was, or in a row with what is beside it
  ([0522](decisions/0522-floats.md)). A `fieldset` with a `legend` becomes a column, and
  its border and background become a box that begins at the middle of the legend
  ([0501](decisions/0501-a-fieldset-and-its-legend.md)). An element whose content is drawn
  at a scale gets the lengths it is seen at
  ([0459](decisions/0459-content-at-the-size-it-is-seen-at.md)). A layout that none of
  this fits stays as it is, and reads can't compare where Figma has no word for it. A few
  changes are made without that test: what sticks as the page scrolls stands where it is
  laid out ([0515](decisions/0515-what-sticks-stands-where-it-is-laid-out.md)), what a
  component draws elsewhere in the page, such as a dialog, is put in the component's own
  box if that box is empty ([0412](decisions/0412-what-is-drawn-elsewhere.md)), and a
  timer of up to two seconds ends at once ([0329](decisions/0329-what-a-timer-brings.md)).
- **Values and tokens.** Every element's computed styles are read twice: once as they are,
  and once with every token replaced by a marker of its kind (a color, a length, a number
  or a font family). A field whose second reading is exactly one token's marker has that
  token. A token is a custom property that is in effect at the box a component is mounted
  in, wherever it was set: on the page's root, or on an element that the setup file's
  wrapper (0053) renders around that box. (Until 2026-12-08 only custom properties on the
  root counted, so a system that sets its spacing on its theme's element had no spacing
  tokens.) The markers are set on that box and on every element around it, so a value that
  the component only inherits, such as a font size that the theme sets from a token, keeps
  its token. If an element inside the component sets the custom property again, that
  element has its own value, which is not a token. With `code.modes` in the setup file,
  the tokens and what each element shows are read once more in every mode, and the report
  names a part that shows another value there than the set does (0161, 0484). A text's
  color is the one its letters are filled with
  ([0447](decisions/0447-words-for-nothing-and-the-color-of-letters.md)). Filters that do
  nothing but change colors are applied to the colors under them, which are then no
  token's, and a filter's `opacity()` counts as the element's opacity (0448).
- **Sizes and margins.** A computed size is the size as laid out, in pixels, so `auto` and
  `40px` look the same, and an `auto` margin comes back as whatever space was left over.
  The reader therefore reads the six sizes and the four margins from the browser's typed
  style map (the CSS Typed OM), which returns them as the styles state them. What `auto`
  means in each case is then worked out from the layout the element is in
  ([0008](decisions/0008-size.md)). **How a size is read** is defined by ten rules, and
  one table of cases in a real browser checks them
  ([0046](decisions/0046-how-a-size-is-read-in-code.md)). A length is the whole box, for
  every size field: under `content-box` the paddings and borders are added, once. An image
  or a drawing has the width and height that the layout gives it, and its minimum and
  maximum are read as for any other element. Only a minimum of 0 means no minimum. A
  minimum or a maximum that isn't a length in pixels (a percentage, `fit-content`) reads
  as none if it limits nothing at the size the element is shown at, and the report names
  it ([0421](decisions/0421-a-least-or-largest-size-that-limits-nothing.md)). A size, a
  side or a gap in percent, or worked out from one, is the pixels the browser laid out if
  the size of its box is set, in pixels or by the width the component is mounted at
  ([0107](decisions/0107-a-percent-of-a-box-set-in-pixels.md),
  [0125](decisions/0125-a-percent-of-a-box-that-fills.md),
  [0155](decisions/0155-a-size-worked-out-from-a-percent.md),
  [0518](decisions/0518-shares-of-the-room-that-are-not-even.md)). `100%` stays `fill`,
  except in a row that wraps ([0383](decisions/0383-a-line-of-its-own.md)) or in a line
  that moves the element off the top or bottom of its box
  ([0349](decisions/0349-a-box-with-nothing-in-its-layout.md)). It is the size laid out,
  in pixels, where the element's own paddings and borders make it larger than its room
  ([0346](decisions/0346-all-of-its-box-and-a-border-beyond.md)), and out of the flow
  unless the element is held to both sides
  ([0070](decisions/0070-what-figma-cannot-hold.md)). Sizes come from the layout, before
  any transform. Along a flex box, the length an item states is its `flex-basis`, unless
  that is `auto`. A stated length reads as stated if the layout shows it once the
  element's own minimum and maximum are applied. If the layout doesn't show it, the item
  fills (when it grows), or it reads can't compare, with the reason and both numbers (when
  it shrinks, or when what is in it keeps it larger). An element with no stated length
  fills or hugs, depending on what the browser does with it in that layout. An element
  that is only as wide as its content hugs, whatever its `display`: one with a width of
  `fit-content` or `max-content` anywhere, or of `min-content` if its words don't break
  there ([0499](decisions/0499-a-width-of-min-content.md)), or a button or another form
  control in a plain block. Whether a part grows is judged by comparing whole boxes, the
  same way for the item and for the parts beside it. If the items of a row share its room
  unevenly and the row's width is set, they have the sizes the layout gives them, and the
  report names this (0518).
- **Where a margin goes.** Figma has no margins. Room that is the same between every two
  items of a box is the box's gap, but not in a row on more than one line
  ([0566](decisions/0566-a-row-on-more-than-one-line.md)), nor where an item still has
  that room once the text beside it is left out
  ([0569](decisions/0569-the-first-that-keeps-its-margin.md),
  [0576](decisions/0576-the-last-that-keeps-its-margin.md)), nor in a contract that has it
  in boxes around the items already ([0531](decisions/0531-the-room-of-one-option.md)).
  Any other room around an item is the padding of a box that the reader makes around it.
  That box is a part of a new contract, with a selector such as `margin.Field_hint`
  ([0141](decisions/0141-a-margin-across-its-row.md),
  [0164](decisions/0164-every-margin-that-shows.md),
  [0218](decisions/0218-the-room-a-line-keeps.md)). In a contract that exists, only the
  items that already have such a box get one. An item's margin under zero is taken off the
  padding that the element it stands in has at that edge, and a flex box's own one off the
  margins or the paddings of its items there
  ([0286](decisions/0286-a-gutter-of-margins.md)). Otherwise the item stands in a box that
  much smaller than itself ([0300](decisions/0300-a-margin-under-zero-on-one-side.md),
  [0444](decisions/0444-an-item-that-reaches-past-its-box.md),
  [0449](decisions/0449-a-margin-under-zero-across-a-column.md)). An `auto` margin says
  where the items stand: at both ends, in the middle or at the end
  ([0239](decisions/0239-what-only-shows-without-the-text.md),
  [0458](decisions/0458-centered-by-auto-margins.md),
  [0506](decisions/0506-an-item-pushed-along-its-row.md)). An item that is shifted in the
  flow, by a `translate` or by `position: relative`, gets the margins that put it there if
  everything else stays where it was
  ([0439](decisions/0439-a-shift-in-the-flow-is-margins.md)). If no margins do that, an
  item of a column stands out of the flow in a box that keeps its place
  ([0567](decisions/0567-what-hangs-out-of-its-column.md)). A margin or a shift that none
  of this fits is listed under `not carried`.
- **Grids.** A grid's columns and rows are read from the same typed style map, as the
  styles state them (`auto 1fr`), because the computed values are the tracks as laid out,
  in pixels. A grid is read as a row or a column if its items form one row or one column,
  one to a track, and every track is `auto` or `max-content` (its item hugs), `1fr` (its
  item fills) or a size in pixels. The items can be placed in order, by line numbers
  ([0278](decisions/0278-a-grid-placed-by-lines-into-one-row.md)) or by the names of areas
  ([0142](decisions/0142-one-row-of-named-areas.md)). A `min-content` column counts as
  `max-content` if its item has a size of its own or no words
  ([0325](decisions/0325-items-that-share-a-cell.md),
  [0333](decisions/0333-a-grids-auto-column-takes-the-room-left.md)), and an empty column
  is left out if it takes up no room
  ([0404](decisions/0404-an-empty-column-at-the-end.md)). The grid's gap in that direction
  is read as the gap, the way it packs its tracks is read as `justify-content`, and the
  way it places an item in its cell in the other direction is read as `align-items`. A
  single item in a grid that sets no packing has the whole box as its cell, so
  `place-items: center` reads as centered in both directions. In Figma such a grid is an
  ordinary auto layout ([0027](decisions/0027-a-grid-of-one-row-or-one-column.md)). A grid
  whose areas make several rows, each of one area or of one for every column, is a column
  of those rows ([0148](decisions/0148-rows-of-named-areas.md)). A row with several items
  is a box of its own then, and so are the rows that stand beside a first column of one
  area ([0280](decisions/0280-an-area-beside-rows-of-areas.md)). Only a new contract gets
  such boxes. Line numbers that make such rows read the same way
  ([0321](decisions/0321-a-grid-placed-by-lines-as-its-areas.md)), and so do items that
  span several columns ([0523](decisions/0523-a-grid-with-items-that-span.md)). Any other
  grid whose items fill its cells in order has its columns in a separate field, and it is
  a grid in Figma too ([0182](decisions/0182-a-grid-of-rows-and-columns.md)). The columns
  of `auto-fit` and `auto-fill` are the ones there are at the width the component is
  mounted at ([0519](decisions/0519-tracks-as-many-as-fit.md)).
- **Inline elements, and an element's own text.** The reader records where an element's
  own text sits among its child elements, as long as the text is in one piece. A box that
  is not a flex box or a grid, and whose children in the flow are all inline-level and sit
  on the baseline, is read as a row on the baseline, with the box's own text at its
  position in that row. Such a row is a line of text, so its position in the box is read
  from `text-align`, together with the direction the text runs in: start, center or end.
  In a button that is higher than its line, the items stand in the middle
  ([0445](decisions/0445-a-button-centers-its-line-of-items.md)). A line whose items all
  have `vertical-align: middle` is a row with its items in the middle. An item can be a
  box, a drawing, an image or, if the line has no words of its own, an inline element with
  only words in it ([0269](decisions/0269-a-line-of-items-in-the-middle.md),
  [0372](decisions/0372-a-line-held-by-an-inline-element.md)). If the items of a line
  stand in different ways, the page tries such a row, then one whose items start at the
  top with their distances as margins, and keeps the first that moves nothing
  ([0342](decisions/0342-a-line-that-is-a-row-in-its-middle.md),
  [0457](decisions/0457-a-box-in-a-line-of-words.md)). A box with blocks among its
  children is a column, and a box or a line of words between two blocks is one item of it
  ([0453](decisions/0453-boxes-beside-words.md),
  [0503](decisions/0503-a-drawing-alone-in-its-line.md)). A part proposed for an element
  that a true/false prop adds goes before or after the box's own text, as the browser
  shows it in the mount that has the element. White space between two parts counts as
  spacing between them, wherever it is: in the element's own text, between two of its text
  nodes, or at the edge of an inline child's text. It counts at a child's edge only if the
  last or first thing in the child that takes up space, however deeply nested, is text:
  after `One <svg/>` the icon is the edge, and there is no spacing. Anything that takes up
  no space in the line is skipped, and is left out of the line when it is measured too: an
  element that is not displayed, is out of the flow, or is empty. One function decides
  this for every part of the reader that needs to know. The spacing counts only if the
  layout shows a gap between where one part's text ends and the next part's begins,
  measured with every transform switched off. It is as wide as a space character is in the
  element that contains the white space, measured in the layout there, and it is added to
  the margins between the two parts. An element's text is always joined the same way:
  every text node in order, with each run of white space as the one space the browser
  shows, unless the element keeps white space as written. Only a space, a tab and a line
  break collapse. A no-break space counts as a letter when text is joined, when it is
  trimmed, at the edges of words and when the spacing is measured (the reader has one
  definition for all four). Under `pre-line`, spaces collapse and line breaks stay. In a
  plain block, the block's own text in one piece keeps its position in the column the
  same way. If the text comes in more than one piece, with elements between the pieces,
  the element is read as one text: all the words in order, each run of white space as one
  space, a `<br>` as a line break
  ([0520](decisions/0520-line-breaks-are-among-the-words.md)), and no other child
  elements. This is done only if every element between the pieces is inline and has text,
  none of the text comes from a prop, and no stylesheet adds content before or after. The
  report names the elements that were left out
  ([0031](decisions/0031-inline-elements-in-a-row-and-words-with-elements.md)). Otherwise,
  as with an icon between the words, the elements are parts of their own, before or after
  a text that still has all the words, and the report says so
  ([0510](decisions/0510-words-in-pieces.md)).
- **Pseudo-elements.** A `::before` or `::after` that has content is read as a child of
  its element: the first child or the last. Its text is its content, if the content is
  made of strings and counters, which the reader counts as a browser does
  ([0521](decisions/0521-counters.md)). The browser has no typed style map for a
  pseudo-element, so the reader asks for its sizes and margins while its element is not
  displayed. The browser then returns them as stated. In an element that has text of its
  own, the order is: before, the text, after. In a flex box, the pseudo-element is an
  item. In a box that is not a flex box, pseudo-elements that are blocks form a column
  with the text, and those that are inline-level and sit on the baseline form a row with
  it, on the baseline. The space between a pseudo-element and the text is the
  pseudo-element's margin on that side, added to the gap of a flex box. Its margin at the
  outer end of a row is the row's padding there, if the row has none
  ([0507](decisions/0507-the-margin-of-what-a-stylesheet-puts-at-a-rows-end.md)). A
  pseudo-element that is alone in its box and moved by a margin, a shift or a turn, such
  as the knob of a switch, is told out of the flow, at the place where it is seen
  ([0147](decisions/0147-drawn-alone-in-its-box.md),
  [0406](decisions/0406-a-turn-beside-a-transform-that-moves-nothing.md)).
- **Out of the flow.** An element with `position: absolute` takes no part in its box's
  layout. Its four sides are read as the styles state them if its parent element is
  positioned, or has a transform, a filter, `contain: paint` or the like
  ([0395](decisions/0395-a-transform-holds-as-a-position.md)). The element is then placed
  relative to that parent, as its layer is placed relative to its frame in Figma. If the
  browser places it relative to a box further up in the component, its sides are worked
  out against its parent ([0174](decisions/0174-placed-against-a-box-further-up.md)). In a
  pair of opposite sides, a side that is not stated is `auto`. If neither side is stated,
  the near one (`top`, `left`) is the distance at which the browser laid the element out,
  since that is where the element is
  ([0103](decisions/0103-a-part-out-of-the-layout-with-no-side-stated.md)), also if
  nothing around it in the component has a position
  ([0441](decisions/0441-a-part-with-nothing-to-place-it-against.md)). If both sides are
  stated and a size is stated too, the far one (`right`, `bottom`) is `auto`, because a
  browser ignores it. If both sides are stated and no size is, the element reads `fill`
  in that direction. A size of `100%` reads `fill`, and the side that is not stated reads
  as the negative of the stated one. A `transform` that only shifts the element by pixels
  is added to the stated sides, and so is a margin, in pixels or in percent, on the side
  that places the element ([0101](decisions/0101-a-margin-of-a-part-out-of-the-layout.md),
  [0407](decisions/0407-a-margin-in-percent-out-of-the-layout.md)). A `transform` that
  turns the element, with or without a shift, or a `rotate` in degrees with no
  `transform`, is read as its `rotate`. If the element is turned about a point other than
  its middle (`transform-origin`), that is read as the same turn about the middle plus a
  shift, and the shift goes into the sides
  ([0100](decisions/0100-a-part-that-is-turned.md)). A side of `50%` with a shift or a
  margin back by half the element's own size, as laid out, is the middle: the pair reads
  `center`. So does the pair of an element that a flex box or a grid centers, or that its
  own alignment or its `auto` margins hold in the middle between two sides
  ([0442](decisions/0442-a-part-a-flex-box-centers-stands-in-the-middle.md),
  [0498](decisions/0498-held-to-both-sides-and-placed-between.md),
  [0517](decisions/0517-auto-margins-out-of-the-layout.md)). A side of `100%` in a box as
  large as what is in it reads as the opposite side, that far outside the box
  ([0514](decisions/0514-past-the-other-side.md)). The component's own element has no
  position to record: its sides read `auto`.
- **What nobody sees.** What is kept for a screen reader, out of the flow and clipped to
  nothing, reads as not displayed ([0086](decisions/0086-an-element-hidden-from-sight.md),
  [0183](decisions/0183-what-is-clipped-to-nothing.md)). So does what a transform scales
  to nothing ([0102](decisions/0102-a-part-scaled-to-nothing.md)), what stands out of the
  flow and wholly off the page or outside a box that clips it
  ([0104](decisions/0104-a-part-outside-the-box-that-clips-it.md),
  [0381](decisions/0381-moved-off-the-page.md)), and what a closed `details` holds
  ([0494](decisions/0494-what-the-browser-passes-over.md)). What is clipped away in the
  flow keeps its room and has an opacity of 0, and so does what `visibility` hides
  ([0122](decisions/0122-what-visibility-hides-has-no-opacity.md),
  [0281](decisions/0281-a-clip-that-cuts-the-whole-box.md),
  [0296](decisions/0296-what-a-clip-hides-in-the-flow-keeps-its-room.md)).
- **Borders.** Each side's width, color and style are read. The border's color is the
  color that most of the sides with a border have. The color of each of the other sides is
  recorded separately, as a token if a token supplies it, and no color is recorded for a
  side with no border. If the colors differ from left to right and also from top to
  bottom, the report notes this, because Figma draws the sides as one gradient, and a
  gradient runs in one direction. The style is one value for all the sides that have a
  border. A kind of line that Figma doesn't have (`double`, `groove`, `ridge`, `inset`,
  `outset`) reads `solid`, and the report names it (0504). If the border is clear or
  partly clear and the background ends inside it, the background is a part of its own,
  `::picture`, in a new contract or one that has such a part
  ([0450](decisions/0450-a-background-inside-a-clear-border.md)).
- **Gradients.** A background is read from the text of its computed value. For each linear
  gradient the reader records the angle in degrees, taken from the angle or the side the
  gradient names. If the gradient runs to a corner, the corner is recorded as a keyword
  instead, because the angle to a corner depends on the size of the box. A radial gradient
  is read only if its computed value has nothing before the first color, which means the
  ellipse through the box's corners, or if it runs to the closest side and is drawn once
  at a size and a place of its own. Each color is at a percentage of the gradient line,
  also if the styles place it in pixels ([0352](decisions/0352-stops-in-pixels.md)). A
  color with no position is spaced evenly between its neighbors, as in CSS. A color that
  is a token's and nothing else is that token
  ([0587](decisions/0587-a-token-in-a-gradient.md)). A browser mixes two colors by how opaque
  each is, and in oklab once one of them is written in a newer form, as every color of
  Tailwind 4 is. Figma mixes red, green, blue and opacity each by itself. Where the two
  are visibly apart, the reader records more colors in between
  ([0489](decisions/0489-what-a-browser-makes-of-a-value.md)). A gradient that repeats, or
  that stands in tiles along its line, is written out over its box as one gradient
  ([0364](decisions/0364-a-gradient-written-out.md),
  [0573](decisions/0573-a-gradient-in-tiles.md)). Gradients that are each drawn once at a
  size and a place of their own are parts of their own, `::picture`, or
  `::picture.dsc-layer-1` and so on if there are several
  ([0409](decisions/0409-a-gradient-at-a-size-of-its-own.md)).
- **The width of the box a component is mounted in.** The page is 1,280 by 800 pixels, and
  each mount has its own box, as wide as the page. If the contract declares a width for a
  root that fills (`shown-width`, 0050), the box of each mount of that combination is set
  to that width, in pixels or as the token's custom property, once the states are forced.
  For this width, the reader doesn't query the component or measure anything: it returns
  the width it was given. Code supplies no value for that width. The core package compares
  the root's laid-out width, as the browser computed it, with the declared width, a
  token's length included. It does this in one place, to within 1/64 px, the step in which
  a browser lays out lengths. If the root isn't as wide
  as the box it is mounted in, that is a fault.
  It is listed under `By hand`, and the run ends with exit code 1, with or without
  `--apply`. A look counts only if the code was rendered at the widths the contract ends
  up with. When a width arrives from Figma or from the setup file, the code is rendered
  again at that width and the look is decided again, even in a run that writes nothing.
- **Fonts.** Font files that a stylesheet names (`.woff2`, `.woff`, `.ttf`, `.otf`,
  `.eot`) are bundled into the page as pictures are, so the page's text is drawn with the
  fonts the project ships, on any machine. The page has no network
  ([0313](decisions/0313-nothing-from-the-web.md)), so a font that a stylesheet takes from
  the web is missing, and the report says so
  ([0374](decisions/0374-a-font-from-the-web.md)). The fonts that the text is laid out in
  are loaded before anything is measured. The reader doesn't wait for any other font: a
  weight that no text uses, or a part of a family that the text doesn't need, is never
  fetched. A font that doesn't arrive can't stop the reading. If a font hasn't arrived
  after three seconds, the text is left in the fallback font, and its family is reported
  like one the machine doesn't have. If the page declares a family, the reader asks the
  page whether the machine lacks it (it is lacking if none of the family's fonts loaded).
  If the page doesn't declare it, the reader works that out from the widths of the
  letters. The fixtures ship their font (Inter 3.19, from the package `inter-ui`, pinned
  in each fixture's `package.json` and declared in its `tokens.css`).
- **Pictures.** Picture files are bundled into the page, so the page shows them and the
  reader has their bytes. Each picture is returned once, with its path from the project's
  folder and its bytes, and is identified by the SHA-1 of its bytes wherever a style or an
  `img` shows it. A picture over 4 MB keeps its place, but its bytes are not returned. A
  background reads `cover` or `contain` from `background-size` if it is centered, and
  `repeat` if it has no size set and repeats. A picture that is fitted inside its box
  leaves part of the box empty, and a browser repeats the picture there, so it reads
  `contain` only with `no-repeat`. An `img` gets these values from `object-fit`, and one
  that stretches its picture reads `cover` if its box has the picture's proportions. A
  picture that leaves none of its box empty, and that is larger than the box or is not
  centered, is written with its size and its position as percentages of the box:
  `100% 147.49% at 50% 0%`, which is a crop in Figma
  ([0214](decisions/0214-a-cropped-picture.md)). A picture that a background shows once
  inside its element, at a size or a place of its own, is a part of its own, `::picture`
  ([0135](decisions/0135-a-picture-shown-once-is-a-part.md),
  [0568](decisions/0568-where-a-picture-shown-once-is-held.md)). An SVG file that is shown
  whole, by an `img` or as such a background, is a drawing
  ([0332](decisions/0332-a-drawing-fitted-in-the-middle.md),
  [0464](decisions/0464-an-svg-file-is-a-drawing.md)).
- **Drawings.** An `svg` element is read as its markup, made to stand on its own: each
  shape has the paint its styles give it, `currentColor` where that follows the text
  color, and shapes that the styles hide are left out. The rules and classes inside the
  drawing are left out too, because what they do is written on the shapes
  ([0429](decisions/0429-a-drawing-with-rules-of-its-own.md)). A `use` becomes the shape
  it stands for, if that shape is outside the drawing or is painted another way
  ([0369](decisions/0369-a-shape-used-from-elsewhere.md),
  [0577](decisions/0577-a-shape-in-the-paint-it-is-used-with.md)). What the styles change
  on a shape beyond its paint, its place and its size is named in the report. Some
  elements with nothing in them are drawings as well: a box of one color that is cut to a
  polygon or masked with one drawing
  ([0230](decisions/0230-a-box-cut-to-a-shape-is-a-drawing.md),
  [0271](decisions/0271-a-box-masked-by-a-drawing.md)), a ring or an arrow made of borders
  ([0295](decisions/0295-a-ring-of-four-colors.md),
  [0513](decisions/0513-an-arrow-made-of-borders.md)), the browser's own check box and
  radio button ([0276](decisions/0276-the-browsers-own-check-box.md)), and a `::before` or
  `::after` that shows one character of an icon font, if the font comes as a `.ttf` or a
  `.woff` with TrueType outlines (a `.woff2` is not read)
  ([0312](decisions/0312-a-glyph-of-an-icon-font.md)). The elements with nothing in them
  that are named here, and an `img` that shows an SVG file, are read as drawings for a new
  contract, or for one that has such a drawing. A drawing with an outline or a shadow is a
  box with the drawing in it ([0455](decisions/0455-a-ring-around-a-drawing.md)), in a new
  contract or in one that has such a box.
- **Text that is cut off.** A text reads as cut off after N lines if its element limits
  its lines (`-webkit-line-clamp: N`), and after one line if it is kept on one line and
  ends in an ellipsis (`white-space: nowrap` with `text-overflow: ellipsis`). Both count
  only if the element doesn't show what overflows (`overflow` is not `visible`). Whether a
  text wraps needs no field: a text whose width is `fill` or pixels wraps, and a text that
  hugs is one line.
- **Which part lies over which.** A browser doesn't always draw elements in the order they
  have in the markup. For the parts of each box, the reader works the order out as CSS
  defines it: first elements with a `z-index` below zero, then elements with no position,
  then positioned elements, and with them those that are partly clear, transformed,
  filtered or blended ([0434](decisions/0434-what-is-faded-or-moved-lies-on-top.md)), then
  elements with a `z-index` above zero, the lowest first. A `z-index` counts on a
  positioned element and on an item of a flex box or a grid. In Figma the order of the
  layers is also their order in an auto layout, so the parts in the flow keep the order
  their elements stand in, in each combination
  ([0473](decisions/0473-the-order-of-codes-elements.md)), and each part that is out of
  the flow goes directly above the last part that lies under it. A part that is absent or
  not displayed in a combination keeps its place in the order and moves no other (0424).
- **Parts are proposed once, and then follow the code.** A contract with no `anatomy` gets
  one from code the first time the code is rendered: the elements of the default
  combination at rest, each with the one selector step that tells it apart from its
  siblings, and then what the other mounts add. An element of another mount is the same
  part if it shows words or a drawing that this part alone shows (0537), stands at the
  same place among as many of its tag, or shares its classes
  ([0440](decisions/0440-an-option-is-held-against-what-stays.md)). What another option or
  a state adds is a part that isn't displayed elsewhere, if it can be told apart from the
  elements beside it ([0084](decisions/0084-an-element-only-some-options-show.md),
  [0178](decisions/0178-a-part-that-a-state-brings.md)). An element that is there only
  while a true/false prop is on gets `visible`, also if it takes two such props together
  ([0574](decisions/0574-what-two-props-bring-together.md)). An element that shows one
  text prop or another is a part for each of them
  ([0085](decisions/0085-a-text-that-shows-one-prop-here-and-another-there.md),
  [0578](decisions/0578-one-text-or-another-in-a-box-of-its-own.md)). A true/false prop
  that changes something the look carries, without adding or removing an element, gets
  `"kind": "VARIANT"` in the same pass
  ([0012](decisions/0012-true-false-props-that-change-the-look.md)). So does one that adds
  an element and also changes the component's own element or another element that stays
  ([0336](decisions/0336-a-switch-that-brings-a-part-and-restyles.md),
  [0343](decisions/0343-a-switch-that-brings-a-part-and-restyles-another.md)), one that
  takes a shown element away, one that puts what stays in another order
  ([0544](decisions/0544-a-switch-that-moves-something.md)), and the prop that says whether
  a text is given (`showHint` for `hint`), if more changes without the text than its own
  element ([0539](decisions/0539-a-text-that-changes-more-than-it-brings.md)). After that, the
  contract owns the kind, and its parts follow the elements of the code
  ([0472](decisions/0472-the-parts-follow-codes-elements.md), "How sync decides"). An
  element with no part is listed under `not carried`.
- **No browser, or a component that cannot be bundled or mounted:** the look is not read,
  the report gives the reason under `Needs attention`, and the command ends with exit
  code 1.

### Figma: the interface

- **Names.** Figma gives variant properties no id, so the last agreed copy (the tool's
  record of what code, the contract and Figma last agreed on) also records which variant
  node had which values. If the same nodes turn up under a new name, the tool treats
  that as a rename. A rename in Figma changes only the Figma label in the contract. The
  prop's name in code doesn't change. If a designer deletes a variant property, each
  variant that is left is still compared as the option it had, and as no other
  ([0474](decisions/0474-a-variant-property-taken-out-of-a-set.md)).
- **Names that Figma gives by itself** ("Property 1", "Default", "Variant2") count as no
  names ([0491](decisions/0491-names-figma-gives-by-itself.md)). A variant property with
  such a name, or whose options all have such names, is no prop yet: the component is read
  at the option it has itself, and the report says under `Needs attention` what to name.
  In any other property, an option called "Variant2" or the like is no option and no state
  yet. Until the names are there, the set gets no new property and no new option. The tool
  gives the names itself only if it doesn't have to guess: it is the only such property,
  exactly one prop that the set lacks fits it, the component stands at that prop's
  default, and the option left over still looks as the component does. A contract that
  already has such a prop keeps it. In a set that has no last agreed copy yet (a kit's,
  for example), a property that a person named is a prop, whatever its options are called.
- **New options and new sets.** To add an option, the tool copies the variants of the
  option before it and places the copies below the existing variants. If a component that
  stands alone gets its first variant property, the tool makes a set around it. The
  component stays in the set as the variant at the property's default and keeps its id, so
  its instances stay instances of it. A set that loses its last variant property stays a
  set, with one variant ([0490](decisions/0490-a-set-made-around-a-component.md)). A new
  component set has one plain frame per combination, with the default variant at the top
  left, because Figma takes the top-left variant as the default. The tool puts a new set
  to the right of everything else on the page. If a set that the tool made overlaps
  anything else on its page after being written to, the tool moves it to the right of
  everything again. It moves nothing else, and it never moves a set that a person made
  or put into a frame ([0033](decisions/0033-a-set-that-grew-is-placed-again.md)).
- **The default variant.** A prop's default is a fact (one of the values the tool
  compares across code, the contract and Figma), so sync changes which variant is the
  default when a prop's default changes. The state that the default variant is drawn in
  is not a fact. A new state property starts with the default variant in the resting
  state. After that the designer chooses the state, and if it isn't the resting state,
  the report lists that under `Not carried`. When the default variant changes, a variant
  property that the contract doesn't describe keeps the value it has in the current
  default variant.

### Figma: the look

- **Which variant.** A combination is drawn in the variant that has its options and its
  state. A variant that the tool made and hasn't drawn yet carries a mark. Its look
  reads as `not drawn yet`, and the tool draws the variant in full in the next round.
- **Which layer.** A part is one of the component's named elements. The root part is the
  variant itself. Any other part is the layer, under its parent part's layer, that
  carries the part's mark. If none of the layers there carries the mark, the part is the
  first of them that has the part's name. The plugin puts the mark on every layer it
  creates or writes to, so it still finds a layer after a designer renames it or moves it
  into another frame. A moved layer is read and written where it is, and the report says
  under `Needs attention` which element to move in code
  ([0470](decisions/0470-a-layer-that-was-moved.md)). A layer that belongs to no part and
  came after the sides last agreed is listed there too, until the contract has a part for
  it ([0471](decisions/0471-layers-added-and-components-swapped.md)). A part whose layer a
  designer deleted in every variant reads as not displayed
  ([0469](decisions/0469-a-layer-taken-out-of-every-variant.md)).
- **What is read.** From a frame, the plugin reads the auto layout direction, how the
  frame's items are aligned along and across that direction, the gap, the four paddings,
  the minimum and maximum size, whether a row wraps, a grid's columns, one solid fill and
  the gradients and pictures over it, a border (one solid color, or bands of color for
  sides of different colors) with its width on each side and its dashes, the four corner
  radii, an outline, the drop shadows and inner shadows, a layer blur and a background
  blur ([0460](decisions/0460-blurs.md)), and how far it is turned. From a text, it reads
  the words, one solid color, the font family, weight, italic, the font's other axes
  ([0443](decisions/0443-the-other-axes-of-a-font.md)), size, line height, letter spacing,
  case, decoration, how an underline is drawn
  ([0433](decisions/0433-how-an-underline-is-drawn.md)), horizontal alignment, vertical
  trim and the number of lines it is cut off after. A line height, a letter spacing, or an
  underline's thickness or offset in percent is read as the pixels it comes to at the
  text's font size ([0436](decisions/0436-a-line-height-in-percent.md)). From both, it
  reads the layer's opacity, its width and height as hug, fill or a fixed size, and its
  four sides. A side reads `auto` for a layer in the layout. For a layer with "absolute
  position", the plugin reads the distance to each side that the layer's constraints pin
  it to. From a frame, it also reads the order of its parts' layers. A layer that a
  designer drew is read as a drawing, with its markup, if its shapes say all there is to
  it: solid colors and gradients, and no text, picture or blend mode
  ([0417](decisions/0417-a-designers-drawing-goes-into-code-as-it-is.md)). In a new
  contract, a straight line is a box as thick as the line
  ([0557](decisions/0557-a-line-is-a-box-as-thick-as-it.md)). A value that isn't one plain
  value (two solid fills, a text in two font sizes, a blur that changes along the frame)
  reads `can't compare`, with the reason. An effect on a text, a border on the middle of
  the frame's edge, a border outside the frame that isn't read as an outline
  ([0189](decisions/0189-a-border-outside-its-frame.md)), and similar things are listed
  under `not carried`.
- **What is written.** A single operation, `look`, lists for each variant the layers to
  write, with the plain values to set and the variables to bind. If a layer is missing,
  the plugin creates it in its position among its siblings. A part that is drawn for the
  first time also gets its text, and its link to the text property that fills it or the
  true/false property that shows it. If the contract has a part in another box than its
  layer is in, the plugin moves the layer into that box with everything in it, and links
  it to the properties the part has now
  ([0472](decisions/0472-the-parts-follow-codes-elements.md)). The operation sets values
  and never adds to what is already there, so running it twice changes nothing more.
- **How it is drawn.** A box that has a direction gets auto layout. A frame hugs its
  contents when it first gets auto layout. After that, its size is the one the contract
  specifies. The plugin sets sizes after it has drawn every layer of a variant: first
  the layers that hug or have a fixed size, then the layers that fill. A variant's own
  frame has nothing to fill. If the contract sets the root to fill and declares a width
  for it (`shown-width`, 0050), the plugin draws the frame at that fixed width, and the
  frame's parts fill it. The frame's width is then Figma's value for the declared width.
  A designer who resizes the variants changes it, and sync carries the change to the
  contract. If such a frame hugs or fills its set instead, it hasn't been drawn at its
  declared width yet. That never counts as a change, so sync draws it at that width. If
  no width is declared and none was last agreed, the tool leaves the frame hugging, and
  any plain size the frame has (hug or a number) agrees with `fill`. If a width was
  agreed and has since been removed from the contract, the frame's number is Figma's
  value for that width, and sync sets the frame back to hugging. A variable bound to the
  frame's width counts as the declared width in every case, and the root keeps filling.
  While the root fills, the last agreed value for its width is `fill`, which stood for
  whatever size Figma had. So when the contract later sets a size for the root instead
  of having it fill, Figma hasn't changed from the agreed value, whatever size it reads.
  Figma is then behind the contract (sync writes the contract's size to it), not in
  conflict with it. A layer that a true/false property hides is made visible while the
  plugin sets its sizes, because on a hidden layer Figma doesn't apply a size setting as
  given. Figma also answers "fixed" when asked how a hidden layer is sized, so the
  plugin reads a hidden layer's sizing from the settings that stay on it. A border is
  drawn inside the frame and takes up space, as in CSS. A layer with a distance on any
  side is taken out of its frame's layout and kept in place by its constraints: to the
  left, to the right, to both sides or to the middle, and the same from top to bottom.
  The plugin positions such a layer after every size is set, a frame before the layers
  inside it, and it makes a layer that is pinned on both sides as large as the space
  between them. Every layer of a variant that was already out of the layout keeps its
  distances when the plugin writes to the variant, even if that changes the layer's
  size, or the size or the border of the frame it is in. Figma can't bind a position to
  a variable, so a distance that comes from a token is written as the value that the
  token's variable has in the Figma file, and the plugin notes the variable on the layer.
  The side reads as the token for as long as the layer's distance equals the variable's
  current value. The plugin puts a frame's
  layers in the contract's order after every layer exists and before it sets any size. A
  layer that isn't a part keeps its place in the order, and whenever the plugin creates
  a layer, it also sets the order of the layers in that layer's frame. A frame clips
  only if the contract has `overflow: hidden` for it. Figma draws a shadow's spread only
  on a frame that clips, or on a shape. So if a frame doesn't clip and one of its
  shadows has a spread, all of its shadows go on a separate rectangle: under everything
  else in the frame, out of its layout, pinned to all four edges, with the frame's
  corners and the frame's color at 1% opacity, which is enough for Figma to draw the
  shadows in full (seen live on 2026-12-06). The same rectangle holds the shadows of a
  frame that doesn't clip and has no visible fill
  ([0132](decisions/0132-a-shadow-on-a-box-with-no-background.md)), because Figma draws
  that frame's drop shadow from the layers inside it and draws none around the box. It
  also holds the shadows of a frame that doesn't clip and has a drop shadow and a layer
  that extends past its edge, because Figma doesn't draw the drop shadow under anything
  inside the frame ([0382](decisions/0382-a-layer-over-the-shadow.md)), and the shadows of a frame
  with no visible fill whose shadows are all inner shadows, even if it clips
  ([0149](decisions/0149-an-inner-shadow-of-a-box-with-no-fill.md)). A rectangle that
  holds only inner shadows sits inside the frame's border, where CSS starts them
  ([0317](decisions/0317-inner-shadows-inside-the-border.md)). If the frame has a border
  and both kinds of shadow, its inner shadows go on a rectangle of their own
  ([0320](decisions/0320-inner-shadows-apart-from-drop-shadows.md)). The plugin marks the
  rectangle, reads the frame's shadows from it, and moves the shadows
  when the frame starts or stops clipping. A frame that clips cuts off its own layers,
  and its outline is one of them. So a frame that both clips and has an outline is
  clipped by a mask instead of "Clip content". The mask is a rectangle inside the frame's
  border, where CSS clips, with each corner smaller by the border's width
  ([0318](decisions/0318-a-mask-inside-the-border.md)), and the plugin marks it. In Figma
  a mask cuts off the layers above it and nothing below it, so the layers are stacked in
  this order from the bottom: the shadow rectangles, the outline, the mask, the parts
  ([0020](decisions/0020-clip-with-a-mask.md)). A frame that clips and has a drop shadow
  and no fill is clipped by the mask too, because its shadows are on the rectangle and
  "Clip content" would cut them off
  ([0221](decisions/0221-a-ring-and-what-lies-over-it.md)). In any frame, an outline
  that lies outside the frame goes under the parts, as a browser paints it, so a knob
  that is larger than its track covers the outline. An outline inside the frame's edge
  goes over the parts. The tool's core package uses the contract's `overflow`, outline,
  fill and shadows together to decide which way a frame clips, and the plugin carries
  that out ([0022](decisions/0022-core-plans-how-a-frame-clips.md)). Both ways of
  clipping read as `hidden`. Along with the values it reads, the plugin reports which
  way a frame clips. If Figma and the contract agree that a frame clips, but it clips in
  a different way than planned (for example, a designer turned "Clip content" on for a
  frame that has the mask), the tool changes it back. That is the one thing the tool
  writes to Figma that is not a fact of the contract, and the report always shows it:
  under "Differs", and under "Would write" or "Written", with the part, the
  combinations, what the frame had and what it gets. Several shadows are written in
  reverse order, because CSS draws the first on top and Figma draws the last on top
  (seen live on 2026-12-06). A font is written as a family and one of the styles that
  the Figma file has for it. The weight selects the style by its usual name (500 is
  "Medium"). If the family has a weight axis in Figma, a weight with no style of its own
  is written as the style below it, set to that weight
  ([0265](decisions/0265-a-weight-between-styles.md)). The font's other axes are set on
  the text in the same way ([0443](decisions/0443-the-other-axes-of-a-font.md)). A family
  that the file can't use, or a weight that it has neither a style nor an axis for, isn't
  written, and the report lists it and points to `figma.fonts` in the setup file, which
  names the family Figma draws in its place
  ([0065](decisions/0065-the-family-figma-draws.md)). The thickness and the offset of an
  underline are written in pixels. If they come from a token, or are what the browser
  gives by itself, the plugin notes that on the text, and they read as that for as long as
  the note holds ([0433](decisions/0433-how-an-underline-is-drawn.md)). A line height or a
  letter spacing that Figma holds in percent keeps the pixels it came to when the tool
  changes the text's font size ([0436](decisions/0436-a-line-height-in-percent.md)).
- **Borders.** A border in one color is a single solid stroke inside the frame, with a
  width for each side. If the sides differ in color, the stroke is one gradient with
  hard steps. Its bands are horizontal when the left and right sides are the same color,
  and vertical when the top and bottom sides are. A band is as deep as its side is wide,
  so the plugin refits the bands each time it finishes writing to a set, as it does with
  gradients. A step whose color is a token is bound to its variable. When the plugin
  reads the
  stroke back, the first band is the top or the left side and the last band is the
  bottom or the right side. With only two bands, the thinner one is the side and the
  other is the rest of the border. The plugin can still read the bands when they no
  longer fit the frame. Dashes are set on the stroke itself. The tool renders code in a
  browser, and the dash lengths are the ones that browser draws for a border of that
  width. Dashes of another length read as `dashed`, or as `dotted` if a dash is no longer
  than the border is wide, and the report lists their length under `not carried`
  ([0207](decisions/0207-dashes-of-another-length.md)).
- **Gradients.** Each gradient is a linear gradient fill over the frame's solid fill. In
  Figma the last one is on top, and in CSS the first one is. CSS runs the gradient line
  through the middle of the box and makes it as long as the box measures along that
  angle, while Figma places a gradient in a unit square that it stretches over the
  frame. So the plugin calculates the fill from the angle and the frame's size, and when
  it reads, it calculates the angle back from the fill and the frame's size. Each time
  it finishes writing to a set, the plugin refits every gradient in the set, both the
  ones it wrote and the ones that were already there, because a frame can change size
  without its look being written. The plugin gives a fully transparent color the hue of
  the color next to it, so that Figma fades to it the way a browser does. A gradient that
  runs to a corner gets its angle from the corner keyword and the frame's size. The
  resulting fill is the same at every size, because Figma stretches a fill with its
  frame. The frame carries a note, `dsc-grade`, with the backgrounds the tool wrote. A
  fill reads as a corner only if the note records a corner there and the fill still runs
  to that corner, because on a square frame `135deg` gives the same fill. A gradient
  around the middle of the box is a radial fill around the middle of the frame that
  reaches 0.7071 of the frame's width and height, which is where the corners are, at
  every size. A color that is a token is bound to its variable, color by color
  ([0587](decisions/0587-a-token-in-a-gradient.md)).
- **Pictures.** A picture is an image fill, over the solid fill and in the same list as
  the gradients, set to "fill", "fit" or "tile", or cropped to its own size and
  position ([0214](decisions/0214-a-cropped-picture.md)). Figma identifies a picture by a
  hash of
  its bytes, and that hash is the SHA-1 that the tool's code reader computes (seen live
  on 2026-12-06). The bytes go to Figma as base64 inside the operation that draws the
  look, for the pictures that the operation sets on its layers. The plugin creates an
  image only if the Figma file has none for that hash. For a new component, the bytes go
  the other way: sync asks Figma for them by hash and writes the file beside the
  component ([0206](decisions/0206-the-picture-comes-along.md)). For a component that
  already exists, a picture that a designer puts into the set changes the hash. The
  contract records the new hash with no path, and the report lists the change to make in
  code by hand.
- **Sizes after writing to a set.** In Figma a layer that fills a frame that hugs keeps
  the size it had, so without a correction a variant would stay as wide as the text its
  text layers held before. After everything that is written to a set in one go (its
  properties, its text, its look), the plugin lets every layer that fills hug for a
  moment, so that each frame takes the size of what is in it now. Then it sets those
  layers to fill again, a frame before the layers inside it. So the same contract gives
  the same drawing, whatever the set held before
  ([0023](decisions/0023-a-set-is-left-as-a-fresh-draw-would-leave-it.md)). When the tool
  gives a variable a new value, it does the same in every set it has written to that has a
  layer bound to that variable
  ([0396](decisions/0396-a-changed-variable-settles-its-sets.md)).
- **How a set is laid out.** After drawing, the tool fits a set that it made to the
  set's variants. The variants keep the same rows and columns, and each column is as
  wide, and each row as high, as its biggest variant. The tool never rearranges a set
  that a person made.

## The plugin and the bridge

The tool has one Figma plugin and one transport, called the bridge, between the plugin
and the CLI. The CLI opens a WebSocket on `localhost:9410` for as long as a command that
reads Figma runs (`status`, `sync` and `generate --from figma`, when `figma.file` names a
file),
and the plugin's window keeps trying to connect to it, once a second. Only data crosses
the bridge, in `read` and `apply` messages, and in `tokens` (new values for variables),
`pictures` (pictures of a set's variants) and `images` (the picture files a set shows,
for a new component). The live loop (the project's test run against
a real Figma file) also sends `press`, which is described below. No script is ever sent
to Figma. Every message names the Figma file, and a plugin that is open on a different
file refuses it. The bridge accepts only a client whose origin is `null`, which is what
the plugin's window sends (seen live on 2026-12-06), and it turns away a plugin that
speaks a different version of the message protocol.

The plugin answers an `apply` by reading the component set again and returning what it
read, so every write is read back. A `read` can name a page, and the answer then lists
the sets on that page by name. That is how `generate --from figma` finds the sets that
have no contract. The answer to either request also reports what the file has: its
variables, with their value in every mode, and, for each font family that was asked about
or is in use, the styles the file can use.

When an answer arrives, the CLI checks its shape, but only the parts that later code
uses without checking: the lists it loops over and the names it looks things up by. An
answer that doesn't have the shape its request calls for is never passed on. The CLI
handles it like a plugin that went away: the run reports that Figma was not read, or
that it did not take the changes. The check doesn't cover what is inside a set (each
property's and each variant's fields, the tree of layers), what is inside `file` (each
variable's fields, each font family's list of styles), the `gone` field, or the message
of a refusal. A value of the wrong type there isn't caught on arrival, and it can still
end a run with an error message that comes straight from the engine.

An `apply` from sync carries the names that the setup file (`dsc.config.json`) declares:
the case of labels, the name of the state property and its resting value, and the prop
that disables a component. The plugin stores them in a note on every set it writes to,
and returns them with the set when it reads it.

The plugin keeps fourteen notes in the Figma file, as plugin data: `dsc` on a set it made,
`dsc-names` on a set sync or Paste wrote to (the names it was written under),
`dsc-pending` on a variant it made and hasn't drawn yet, `dsc-part` on a layer it made or
wrote to, `dsc-icon` on a drawing it made from an SVG and on the shapes in it that take
the text color, `dsc-drawn` on a drawing it made (the markup it was made from),
`dsc-print` on the same drawing (what its shapes were then, so that one a designer draws
over is noticed, [0461](decisions/0461-a-drawing-is-known-by-its-shapes.md)), `dsc-ring`
on the frame it draws an outline as, `dsc-place` on a layer whose distance to a side came
from a variable, `dsc-shade` on the rectangle it draws a frame's shadows on, `dsc-mask` on
the rectangle it clips a frame with, `dsc-exposed` on an instance it exposed itself,
`dsc-grade` on a frame with a gradient it wrote to run to a corner, and `dsc-pen` on a
text whose underline it drew (what its thickness and offset stand for). Each note counts
only while what it records is still true
([0029](decisions/0029-notes-that-check-what-they-say.md)).

A new variant starts as a gray placeholder with rounded corners, so a person can see that
nothing is drawn yet. The plugin removes the gray fill and the rounded corners before it
draws the variant, so that neither stays behind if the contract's look (the component's
visual properties) doesn't specify a fill or a corner radius
([0036](decisions/0036-paste-and-copy.md)).

### Paste and Copy, without the CLI

The plugin's window has a text box and two buttons, for someone who doesn't have the
repository at hand ([0036](decisions/0036-paste-and-copy.md)). The buttons are not CLI
commands.

- **Copy** builds the contract for the selected component set and puts it on the
  clipboard. It is the same contract that `generate --from figma` writes: both call
  `evaluate` with the parts (the component's named elements) proposed from the set's
  layers. Copy calls it in `contractOf` and the command calls it in its own rounds, and a
  test checks that the two produce the same bytes. If a variant property still has a name
  that Figma gave it, the command writes no contract, and Copy makes one without that
  property and says what to name ([0491](decisions/0491-names-figma-gives-by-itself.md)).
  Copy changes nothing in the file. The plugin has no setup file, so the contract's id
  comes from the set's name alone, and the window points that out.
- **Paste** draws the set that a pasted contract describes. It uses the set the contract
  is bound to in this file. If there isn't one, it uses the set the tool made for that
  contract on the open page, including one that a designer has moved into a section or a
  frame. If there isn't one of those either, it makes a new set directly on the open
  page, even if a set on another page of the file has the same name. If the open page
  already has a set with the contract's name that the tool didn't make for the contract,
  Paste draws nothing and asks you to rename one of them. Paste never picks a
  set by its name, and it writes nothing back. It evaluates a contract against the set
  the contract goes with, using that set's names. The only thing it decides before it
  looks up the set is whether the text is a contract at all.
  **What the window says** is built in the core package (`says.ts`), next to the code
  that produces the counts in the CLI's report. Each sentence has a test there, because
  the window itself has none. `window.ts` only calls Figma and shows the lines. After the
  last write that Figma accepted, the plugin reads the set once more, and the window
  reports what it found, starting with what is wrong: what Figma could not follow, what
  could not be compared (with the reason), and what still differs (by name). A closing
  sentence gives the counts. It says the set is as the contract says only if every value
  the contract specifies, both the values written in it and the resting values it leaves
  out (each field's default), was read from the set and agrees
  (`"Solo" on the page "DS Contracts" is as the contract says already: all 37 values
  agree. Nothing was drawn.`). Otherwise the sentence is `"Solo" on the page "DS Contracts" is
  not as the contract says: 7 values still differ, nothing was drawn, 74 values agree.`
  The window never says "Nothing was drawn" after a Paste that sent a write, however
  that Paste ends. Whether a write was sent is determined in one place, and every
  closing sentence is built from it. If a write changed no value the contract
  specifies, the closing sentence says that (`Wrote to "Solo" on
  the page "DS Contracts": no value the contract says changed, 37 values agree.`, or
  `... is not as the contract says: 7 values still differ, no value the contract says
  changed, 74 values agree.`). A write can also restore something that is not a value
  of the contract (how a frame clips). That always gets a separate line: `A write was sent
  to change how root clips from Clip content to its mask (every combination).`
  The values counted as drawn are the ones that agree now and did not agree when the
  button was pressed. If the contract doesn't specify a field and the field has no
  resting value (the width of a part, for example), Figma still has a value for it. That
  is not a difference, and the window reports it separately:
  `The contract does not say, and nothing is at rest for: 4 values of the look. Figma
  keeps what it has there.` Copy reports what the contract leaves out of the set in the
  same words that `generate --from figma` uses: what could not be compared and what is
  not carried. It says "Copied" only after the clipboard has accepted the text. It
  refuses a set whose name can't be turned into an id, and when Figma can't describe a
  set, it says which set.
  If the bound set is on a different page from the open one, Paste goes to that page and
  says that it did. It never makes a second set for a bound contract. If the contract
  isn't bound to a set and the open page has more than one set with the tool's mark for
  that contract (Figma copies the mark when someone duplicates a set), Paste draws
  nothing and says how many there are. It never picks the first one it finds.
- **Copy and Paste use the names a set was last written with.** The plugin keeps those
  names with the set (in the note `dsc-names`). They are the setup file's names, from the
  last sync that wrote to the set, or the tool's defaults (sentence case, a "State"
  property that rests at "Default") on a set that Paste made. So when a repository's
  contract is pasted onto its own set, the options in the contract are recognized as the
  ones the set already has. A set with no note has never been written to by sync or
  Paste, so its names aren't known. Copy then uses the defaults and says that it did, and
  Paste changes only the set's look. If the contract would change such a set's
  properties, variants or options under the default names, Paste draws nothing and
  explains that the difference may be only in the names.
- **Paste adds to a set only if the contract knows everything the set has.** A designer
  can rename a property or an option after the names were stored, and only the last
  agreed copy (the record sync keeps of what code, the contract and Figma last agreed on)
  can tell a rename from a new property or option. Paste has no such copy. So if the set
  has a property or an option that the contract has no name for, and the contract would
  add one, Paste draws nothing, names both, and points you to `dsc sync`. If the set has
  nothing the contract doesn't know, one more option in the contract becomes one more
  option in Figma.
- **Paste draws a whole contract or nothing.** It refuses, and the window gives the
  reason, if the text isn't a valid contract, if a token the contract names has no
  variable in the file, if a picture the contract shows isn't in the file, or if the
  contract has no props or states that Figma can show and doesn't describe a look (0170).
  It refuses because a half-drawn set would be read back as values nobody chose.
- **Without code, a token's value comes from its variable in the file**, read in the
  first mode of the variable's collection. The contract is also taken as complete: what
  it leaves out is drawn at its resting value, and wherever the set differs from the
  contract, the contract's value is used.

The core package decides what Paste may do, one round at a time (`pasteRound`). The
plugin supplies what the file has and carries out the operations, as it does for the
CLI.

The live loop presses both buttons, just as it makes the other changes a designer would
make. For that, the bridge carries `press`, which names the button and gives the set to
select first (for Copy) or the text for the box (for Paste). The plugin runs the same
code as the buttons and answers with what the window would say and, for Copy, the
contract. No CLI command sends it.

## Five commands

| Command | What it does |
|---|---|
| `dsc generate [files]` | Writes a contract for each component that doesn't have one: its props and states, its parts (its named elements) and its look (their visual properties). To find a file's component, it looks first for an export with the same name as the file, then for the default export, then for the only export whose name matches the file's apart from capitals, dashes and underscores (`icon-button.tsx` gives `IconButton`). `file#Export` picks another export. `file#Export=Name` also sets the component's name, for an export whose own name is not descriptive enough (`src/menu.tsx#Root=MenuRoot`), and the contract keeps that name from then on. With `--from figma [names]` it writes a contract for each component set on the configured Figma page that doesn't have one, from Figma alone. It reads the set without changing it, binds the contract to it, proposes the contract's parts from the set's layers, and writes the last agreed copy (the tool's record of what the sides last agreed on) along with the contract (decision record [0035](decisions/0035-generate-from-figma.md)). It writes no contract for a component that doesn't render ([0075](decisions/0075-no-contract-for-a-component-that-does-not-render.md)) or that shows nothing the way it is mounted ([0411](decisions/0411-a-component-that-shows-nothing.md)), and none for a component set with a variant property that still has a name Figma gave it ([0491](decisions/0491-names-figma-gives-by-itself.md)). |
| `dsc status [names]` | Reads all three sides (the contract, the code and Figma) and prints how they compare. It writes nothing. |
| `dsc sync [names]` | Prints what would change, including the variables it would create and the token values it would write. `--apply` writes the changes. `--allow-delete` lets it remove props, options and states. `--prefer contract`, `--prefer code` or `--prefer figma` settles conflicts in favor of that side ([0034](decisions/0034-prefer-a-side-in-a-conflict.md)). It creates the Figma component set if there is none, and draws it. |
| `dsc check [names]` | For CI. It compares code with the contracts only, and uses neither Figma nor the network. It needs a browser on the machine to read the look. |
| `dsc init <patterns>` | Writes a first setup file, `dsc.config.json`, in the folder where you run it ([0062](decisions/0062-init-writes-a-first-setup-file.md)). The patterns tell it where the components are, in the form `code.components` takes. Everything else gets the same starting values for every system, except `idPrefix`, which is the folder's name. It guesses nothing from the project and overwrites nothing. It prints what is left for you to do: how many files the patterns find, and what the file doesn't name yet: the stylesheets, a wrapper, the props that are attributes, the modes and the Figma file. It exits with code 0 if it wrote the file, and with 2 if it didn't. |

The commands exit with code 0 when everything agrees. They exit with 1 when anything
differs, is blocked or is waiting on you, when there are no contracts yet, or when Figma
or the look in code should have been read and couldn't be (including when the Figma plugin
connected and then didn't answer). They exit with 2 when the command can't run because of
a mistake in the command or in the setup file. A fact (a single value) that can't be
compared doesn't by itself make a run exit with 1, and neither does anything that is not
carried (something the tool reads but the contract format doesn't cover). A run that still
has something for `dsc sync --apply` to write does exit with 1, even if no fact differs (a
contract paired by hand that doesn't name its Figma file yet, or a picture file that
moved). The report then lists what is to be written and never says "all in agreement".

A run that stops on an error still reports what it changed. If any error is thrown after
a write, the tool prints the error first and then a line for everything the run had
written by then
(`Before that error, this run had changed, and it stays changed:`), and the command exits
with 2. Each write goes on that list as it happens. If the type check that follows an edit
to a props type throws, the tool first puts the file back, and the list doesn't include
that edit. The list contains what was changed, not what was decided: a conflict that
`--prefer` settled is on it only as the writes that followed.

## How sync decides

### When Figma can't represent a value

Three kinds of component set were reported as `differs` on every run, with "sync writes ... to Figma", because Figma can't represent the value being written. Each is now settled by decision [0070](decisions/0070-what-figma-cannot-hold.md), and all fifteen sets of the second real design system the tool was run on then reported "0 differ". The three kinds are the first three rows of the table.

| What | What happens now |
|---|---|
| A text part (an element that has text and is not a box itself) that hugs its width and fills its height, such as a `span` in a flex row that sets no `align-items` | A text layer in Figma that is set to fill its row takes a fixed width (a test drawn through the plugin read back 36px instead of "hug"). So in code, such a part is read with height `hug` and no line limit. The text stays in the same place. |
| A part that is out of the flow (`position: absolute`) and takes the full width or height of its box | It is read as `fill` only if it is pinned to both sides along that dimension, which is how Figma represents it. Otherwise it has the size that the browser laid it out at. |
| A component that isn't displayed in one of its combinations | The variant for that combination is drawn visible in Figma, and the tool counts no difference. The report's "Not carried" section says how many combinations are drawn visible. |
| A font weight that the family doesn't have in Figma, if the family has no weight axis there (`Menlo has no style for weight 300`). A family that has a weight axis is drawn at that weight ([0265](decisions/0265-a-weight-between-styles.md)). | It still differs on every run, and the report shows that message each time. |
| A component that gets `children` from React's own types and renders them, although it isn't meant to have any (a separator) | The new contract gets a `children` text prop ([0064](decisions/0064-children-that-react-gives.md)), and the set shows the tool's sample text. If you take the prop and its text part out of the contract by hand, sync doesn't add them back. |
| A component that shows nothing the way it is mounted (one that is closed until something opens it, or one that renders another tree when it has `children`) | It gets no contract. The report says `it shows nothing the way it is mounted`, and names the prop that brings it if there is one ([0411](decisions/0411-a-component-that-shows-nothing.md), [0541](decisions/0541-a-component-a-prop-opens.md)). If only some of its combinations show nothing, those can't be compared: `the component rendered nothing`. |

### The interface

The interface is a component's props, options, defaults and states. Sync compares it
across three sides (the contract, code and Figma), one fact at a time. A fact is one
value, such as a prop's default. The facts the sides last agreed on are kept in
`contracts/.base/<name>.json`, the last agreed copy. For each fact:

- If only one side has changed it since then, that side wins, and its value is written to
  the other sides.
- If two sides changed it in the same way, the third side gets the same change.
- If two sides changed it in different ways, that is a conflict. The report lists it, and
  sync writes nothing for that prop (or that state) until the sides agree.
- A prop that was removed on one side and changed on another is also a conflict.
- A removal is held back and reported unless you pass `--allow-delete`. Without that flag,
  sync removes no prop, option or state, except one that only sync itself had passed on
  (below).
- If you pass `--prefer` and name a side, a conflict is settled in that side's favor. The
  side's current value is written to every side that has a different one, even if the
  named side isn't one of the sides that changed. A prop that was removed on one side and
  changed on another is settled as a whole, the way the named side has it. A fact that the
  named side has no part in (where code finds the prop, how Figma shows the prop and what
  Figma calls it) follows the prop. If the prop is removed, the fact is removed with it.
  If the prop stays, the side that lost the fact gets it back. The flag affects only
  conflicts. A fact that only one side changed is handled the same way as without the
  flag, whichever side you name. If the tool can't read the fact on the named side, the
  conflict remains. The report says that the fact was in conflict, between which sides,
  and which side it was settled for. After sync writes, any row that is left for the fact
  says which side it was settled for and what still has to be done. A fact that only
  follows a prop settled as a whole is reported as
  `Part of a prop in conflict,
  settled for code by --prefer`. In the look, a settled conflict always gets a separate
  row, with both sides' values, for exactly the combinations that were in conflict. A row
  for look values that the contract doesn't have yet says what sync does on each side:
  `look of root: 90 values only in Figma; sync adds them to the contract; in code they
  are added by hand.`

A fact's last agreed value is updated only when every side that can read the fact reads
back the same value. So if a change to code was only listed for a person to make, the next
sync lists the same change for code again, and it never writes code's old value back to
the other sides. While Figma can't be read, the facts that Figma takes part in keep their
last agreed values, so that the tool doesn't mistake Figma coming back for a batch of
deletions.

**What sync passed on.** Suppose a designer adds an option in Figma, sync adds it to the
contract, and the type check rejects the edit in code. The contract now has the option
only because sync put it there, so the last agreed copy notes which side it came from.
If the designer then removes the option again, the contract drops it too, without
`--allow-delete`, because no other side ever had it. The note is removed once every side
has the value, or once a person changes that value in the contract. Sync acts on the note
only in a run that read the side the value came from.

**A prop with another name.** If a prop is gone from code and there is a new one of the
same kind that does what the old one did, the tool takes them for one prop
([0475](decisions/0475-a-prop-with-another-name.md)). For an enum prop, that means the
same options. A text prop's words stand where the old one's stood. A true/false prop shows
the part that the old one showed, or changes the parts that the old one changed. The
contract keeps its name for the prop and takes the new name in code, so the property in
Figma stays, with what instances set on it. The report says
`prop removable: in code it is dismissible now, and was removable`. If several props are
renamed in one edit and nothing tells them apart, the old ones count as removed and the
new ones as added.

**A prop that is new to a contract.** A text prop gets the true/false prop that says
whether it is given (`showHint` for `hint`) if it would get one in a new contract. A
true/false prop that changes the look is drawn as a variant, if the contract has no
`reach` and still has at most 6,000 combinations then. Otherwise it is a true/false
property in Figma, and "Not carried" lists what it changes
([0476](decisions/0476-new-props-in-a-contract-that-exists.md)). If a text prop that has
such a prop beside it becomes a true/false prop in code, the prop beside it stands for
that one from then on and keeps its property in Figma. The text prop is removed, which
needs `--allow-delete` ([0478](decisions/0478-a-text-that-became-a-switch.md)).

**A prop that the component does nothing with yet.** Sync adds a prop from Figma to the
props type, and a person makes the component use it. As long as the component takes its
props apart in its parameters and leaves the new one out, code has no say in that prop's
default. If a part is shown by the prop, or takes its words from it, a `By hand` line says
what to write: `show icon only where showDot is given: the component takes it and does not
use it yet` ([0477](decisions/0477-a-layer-tied-to-a-property.md)).

**Pairing.** A contract is paired with a set by the set's node id, which sync writes into
the contract when it creates the set. Sync never adopts a set only because it has the same
name. Instead, the report says where the set is and how to pair the contract with it by
hand. If the component that a contract names stands in a set now, the contract goes with
that set, and what was agreed stays agreed. If the components of two contracts stand in
one set, neither contract is compared until one of the components is taken out
([0491](decisions/0491-names-figma-gives-by-itself.md)). If a person takes a set apart,
the contract goes back to the variant that is left, if it is the only one of those last
agreed on that is still there ([0490](decisions/0490-a-set-made-around-a-component.md)).
When a contract and a set are paired for the first time, nothing has been agreed yet, so
nothing is deleted. Whatever one side lacks is added, and values that differ are
conflicts.

### The look

For the look (the fields of a component's parts, such as layout, sizes, colors and
borders), the contract is in the middle. Sync compares code with the contract and Figma
with the contract, each time against what that side and the contract last agreed on. For
this, the last agreed copy keeps a separate copy of the look for each side, written as
rules. For each address (one field of one part, in one combination and state) where a side
differs from the contract:

- If the side changed and the contract didn't, the side has a new value. That value is
  written to the contract, and the other side is then given it too.
- If only the contract changed, the side is behind and is given the contract's value.
- If both the side and the contract changed, or if code and Figma each have a new value
  and the two values differ, that is a conflict. The report lists it, and sync writes
  nothing for that address until they agree.
- If the contract has no value at that address, the sides supply it. If they would supply
  different values, that is a conflict.
- If you pass `--prefer` and name a side, a conflict is settled in that side's favor,
  provided the side has a value at that address. A person still changes code's styles,
  except for an edit that a render proves (described below). So when a conflict is
  settled against code, code gets either a line that tells a person what to change or the
  edit, and the value code has now is recorded in code's copy. From then on, code counts
  as behind and isn't in conflict again. The same applies for the rest of the run: once
  the other side has been put back, sync must not treat the value code still has as a
  change that only code made.

A side's copy is updated to the contract's value only after that side reads back that
value. This is why there is a separate copy for each side. What sync can't write to code's
styles is changed by hand, so code can be behind for many runs, and in each of them sync
must not treat the value code still has as a change made in code.

- **The parts follow code's elements**
  ([0472](decisions/0472-the-parts-follow-codes-elements.md)). The last agreed copy notes
  which elements code has: their tags, the text props they show and the components that
  made them. Classes don't count. If that has changed, or if a part's selector finds no
  element any more, the tool proposes the parts from code again and looks for each part of
  the contract among them. It takes the element that has the part's own words, drawing or
  component, first at the part's selector, then in the part's box, then anywhere. If there
  is none, it takes the element that the selector still finds, or the only one of the
  part's kind that is left in the box. The part gets the new selector and the new box, and
  takes its words and what shows it from code. Everything else a person wrote on it stays.
  An element that is new in code becomes a part. A part whose element is gone reads as not
  displayed, and stays in the contract and in the set until a person takes it out of both.
  In Figma, layers are moved, drawn, tied to another property or hidden to match. The
  report has a line under `Differs` for each part that moved, changed or is new, such as
  `label: in code it is span in content now, and was span in root. The contract follows.`
- **A part that the tool can't find again is yours to settle.** If code's elements are as
  they last were, a part's selector finds none of them, and an element with no part stands
  in the same box, the report asks under `Needs attention` for the part's new selector. It
  asks too if the component has no element left but its own. Two elements that are alike
  and have both moved can't be told apart: they become new parts, and the old parts are
  hidden.
- **What a designer does to layers.** If a designer ties a layer to a property, the
  contract follows: the part takes its words from that prop, or is shown by it. If the
  part goes by another prop already, the report names both and leaves it to you
  ([0477](decisions/0477-a-layer-tied-to-a-property.md)). A layer moved into another
  frame, a new layer and an instance swapped for another component ask for other elements
  in code, and sync writes no elements into a component that exists. Each is listed under
  `Needs attention`, and the command exits with code 1, until code has the change too or
  the layer is put back ([0470](decisions/0470-a-layer-that-was-moved.md),
  [0471](decisions/0471-layers-added-and-components-swapped.md)). In a slot, another
  component is a change like any other
  ([0552](decisions/0552-two-slots-and-what-each-is-shown-with.md)). For a layer that code
  need not have, add a part with `"only": "figma"`. A layer that had no part when the
  contract and the set first agreed is only listed under "Not carried".
- **A part that a side doesn't display** has no other value there
  ([0419](decisions/0419-what-is-hidden-says-nothing.md)). That side says only that the
  part isn't displayed, so nothing else about the part, or about the parts in it, can
  differ there.
- **When code's styles have no value to replace, sync adds one**, and proves it with a
  render, as it does for the swap in the next item. Sync tries this after the swap, for
  the changes the swap didn't make. It adds a declaration to the rule for the variant the
  change applies to, or writes a new rule after it
  ([0241](decisions/0241-a-line-for-one-variant.md)). An option that has no class in the
  stylesheet yet gets one named like those of the prop's other options, `.success` beside
  `.danger`, in the run that adds the option
  ([0487](decisions/0487-the-look-of-a-new-option.md)). Sync can also add a class to the
  class string that only that variant has, or put it in place of one there
  ([0242](decisions/0242-a-class-for-one-variant.md)), or move one that stands in its way
  from the string of all variants to those of the others
  ([0535](decisions/0535-one-class-for-a-property-on-an-element.md)), or add a line to the style object
  or template that applies to that variant in a script
  ([0247](decisions/0247-a-line-in-styles-written-in-a-script.md)). A rule for a
  `::before`, an `::after` or a placeholder ends the same way (`.tag::before`), and a
  class for one begins with its name (`before:[opacity:0.5]`)
  ([0532](decisions/0532-what-a-stylesheet-puts-into-an-element.md)). If a margin gives
  the room that is asked for as a gap or a padding, the new line is that margin
  ([0531](decisions/0531-the-room-of-one-option.md)). Where a value is what a part has
  with nothing said (shown, hug, no shadow), the line, the rule or the class that says
  otherwise goes ([0530](decisions/0530-a-line-can-go.md)). That is how a class that sync
  wrote is removed again when a designer undoes the change. Hug and fill, a gradient and a
  limit of lines have the words a new component's stylesheet would have
  ([0533](decisions/0533-the-words-a-stylesheet-has.md)). If adding the value also changes
  another value of the same part, sync tries again with that value kept as it was
  ([0244](decisions/0244-what-a-change-brings-with-it-is-held.md)). If the only rule that
  can say the value is for other combinations too, as the base rule is for a change to the
  default look, that rule takes the new value and the others say their own again, for at
  most three such values. That can't be done with utility classes, because the build's
  order decides between two of them ([0529](decisions/0529-the-default-look-alone.md)).
  Each time it tries several ways, sync renders at most eight, or as many as come to 3,000
  combinations if that is more, and the report names a change that it didn't get to. For a
  change that is still left to make by hand, the report says what stood in its way: what
  else it would have changed, how it comes out, or that nothing in the component's own
  files can say it for just those combinations. Sync has no words for a picture, the
  middle of a box as a side, the order of parts, a grid's columns, a part's own words,
  which drawing a part shows or what a component inside this one is given. Those are
  changed by hand.
- **Sync first tries to edit code's styles by replacing one value with another, and writes
  the edit only if a render proves it**
  ([0037](decisions/0037-a-token-swapped-by-trying.md) for a token,
  [0088](decisions/0088-a-plain-value-changed-by-trying.md) for a plain value). From the
  changes that code has to make, sync takes those that go from one value to another. It
  looks for a token as `var(--old)`. It looks for a plain value written as the contract
  writes it (`12px`, `#2563eb`, `center`), and a length in pixels also in `rem` or `em`
  (`0.75rem`): the new value is then written in that unit
  ([0486](decisions/0486-a-value-in-the-place-and-the-unit-it-stands-in.md)). The value
  has to appear as a whole word in a declaration whose property name contains the first
  word of the field's name or is another name for it (`inset` for the four sides,
  `inline-size` for a width), or in a custom property. A gap or a padding is also looked
  for in margins, one by one and all together, if the other places leave room among the
  eight that sync tries. Sync does this only for fields whose property accepts the
  contract's value unchanged: a size that hugs or fills is for the item above. A width,
  height or side in pixels is replaced like any other value
  ([0241](decisions/0241-a-line-for-one-variant.md)). A value that the stylesheet writes
  in another form (`calc(100% - 8px)`) isn't found this way, and sync handles it as
  described in the item above. The replacement is built from the contract's value in the
  same way as the lines of a new stylesheet, so no value from Figma goes into a stylesheet
  exactly as it arrived. Sync looks for both kinds of value in the component's own CSS
  Modules. A CSS Module is the component's own if it is a `*.module.css` file (or
  `.module.scss`, `.module.less` or `.module.pcss`) in the component's bundle, the
  component's file is the only file that imports it, that file exports nothing besides the
  component (an exported string, number or boolean doesn't count,
  [0091](decisions/0091-a-number-beside-the-component.md)), and no other imported
  stylesheet refers to it. A path that the tool can't resolve to a file (an alias, a
  package), in a source file or in a stylesheet, counts as a reference to every stylesheet
  whose file name the path ends in, and the report's line for that stylesheet notes this.
  A stylesheet that doesn't belong to the component alone also styles something the trial
  doesn't render, so sync tries nothing there, and the report explains why. Sync also
  tries nothing in a stylesheet that is a package's file, that a build makes, or that says
  at its top that it is generated or not to be edited
  ([0481](decisions/0481-a-new-value-reaches-each-place-that-says-it.md)): the report says
  that its source is to be changed. A proven swap is written only if the file still has
  the text the swap was proved on. What several components of one file ask for goes in
  together, and where a prop in the file was edited first, the swap is proved once more
  ([0485](decisions/0485-classes-the-build-has-yet-to-make.md)). Each place where
  the old value occurs is tried separately. Sync changes that one place in a copy of the
  stylesheet in memory and renders the whole component again, in every combination and
  state. A trial passes if every value that now reads differently in code is one that code
  was asked to change, and each is exactly the value that was asked for. If even one other
  value changes, the trial fails. A few values only follow from what was asked, and don't
  count: the other fields of a part that is hidden or shown again, how an underline is
  drawn where one comes or goes, whether code has a state, a part that hugs where it
  filled or fills where it hugged, and a gap that goes or comes back with a hidden part
  ([0528](decisions/0528-what-goes-by-another-value.md)). The places that pass are then
  tried together. If that trial passes too, sync writes all of them. Otherwise it writes
  only the first. The report then has a line such as
  `src/Button/Button.module.css: now uses --space-1 in place of --space-2 (line 7)`.
  A run without `--apply` runs the trials too. It writes nothing and reports what it would
  swap, and the row for such a value ends with "in code sync changes it in the stylesheet"
  instead of "in code it is changed by hand". If a component has more than eight places,
  sync tries none of them. `dsc status` and `dsc check` run no trials.
- **The value to replace can also be in a plain stylesheet, in a script or in a class**
  ([0173](decisions/0173-a-designers-change-lands-however-code-is-styled.md)). The trial
  is the same as above, but sync looks in more places. A plain
  stylesheet counts as the component's own under the same test, and only if no other file
  has one of its class names in a string. In a script, only the component's own statements
  count, along with files next to it that only the component imports. A place in a script
  is a value in a template or an object, a number, or a class whose rule sets the field to
  the old value. For a class, sync tries up to five replacement classes, one after
  another. If a class says several things (`text-sm` sets the size of the letters and the
  height of a line), what else it said is said again by classes of its own
  ([0485](decisions/0485-classes-the-build-has-yet-to-make.md)). If the project's build
  hasn't generated the new class yet, the trial and the rest of the run use the rule that
  the build is expected to generate, and the report asks you to run the build before the
  next run. If a part's look changed in code, and the part has a class of one of the
  setup's forms (`code.classes`) that no stylesheet has a rule for, the run doesn't read
  the look in code. It names the class and asks for a build, so that a style that isn't
  built yet can't pass for one that was taken out
  ([0527](decisions/0527-a-class-the-build-makes.md)).
- **The report lists each place that could not be judged.** If changing a place changes
  nothing that the tool renders, the trial proves nothing, because the old token may be
  under a media query, in a state that the reader doesn't force, or in a rule that never
  wins. Sync doesn't swap such a place by itself, and if no other change of the run takes it
  along, the report gives its location and the reason under "Needs attention":
  `src/Button/Button.module.css still uses --space-2 on line 31: changing it alone changed nothing the tool renders (...), so it was not judged and is left as it is.`
  The report does the same when there are more than eight places: it lists the lines and
  says that none was tried. A place whose trial changed something that wasn't asked for is
  left alone and isn't reported, because it isn't the place the change was meant for.
- **A contract that names no component in code gets one, if the setup file
  (`dsc.config.json`) says how to write it**
  ([0039](decisions/0039-a-component-from-a-template.md)). The component is written from
  the contract as it is after the run's merge
  ([0048](decisions/0048-a-new-component-comes-from-the-contract-the-run-leaves.md)). Sync
  reads Figma and does a first merge of the look before it creates any code file, and the
  contract is updated with the result of that merge. The component, its stylesheet and the
  proof of that stylesheet are therefore all based on the same contract, even if a
  designer has added an option or changed a value since the contract was written. Sync
  reads code again once the component exists. The tool's React writer fills in the design
  system's template with the component's name, the members of its props type, its
  parameters with the contract's defaults, and one element for each part. Every element
  carries the component's name and its part's name (`data-scope`, `data-part`), so the
  tool can find the part again even if someone changes its tag. Each enum and true/false
  prop is also set on the root element as `data-<prop>`. If an option changes which
  drawing a part shows, what its words are or whether it is there, the component asks for
  that option ([0417](decisions/0417-a-designers-drawing-goes-into-code-as-it-is.md),
  [0437](decisions/0437-words-that-change-by-option.md),
  [0465](decisions/0465-a-part-two-switches-bring.md)). A component isn't told its state,
  so words that change with a state, and a drawing that gets other shapes in one, are left
  to you. Sync creates the file only if no file is there already, and not while the set
  has names that Figma gave by itself
  ([0491](decisions/0491-names-figma-gives-by-itself.md)). It keeps the file only if the
  project's type check reports no new error and the reader reads back exactly the
  contract's props, options and defaults. Otherwise it deletes the file again in the same
  step. The contract then records the file and where each part is found. The look that the
  new component shows is recorded in code's copy and isn't treated as a change made in
  code, because it is only the browser's default. So every value in the contract's look
  becomes a line that tells a person what to change, and none becomes a conflict. Without
  `--apply`, and in `dsc status` and `dsc check`, the report names the file that sync
  would write, and the command exits with code 1.
- **A new component's stylesheet is written from the contract, if the setup file names
  one, and proved with a render** ([0040](decisions/0040-the-look-of-a-new-component.md)).
  The stylesheet is a CSS Module next to the component, written by the same writer. Each
  part has its own class on its element. A rule's selector is the part's path from the
  root, with each class a child of the one before it (`.root > .body > .label`), so the
  rule can't reach another component. A component inside this one has no class here. Its
  rules find it by the mark on its own element (`[data-scope="Badge"]`,
  [0194](decisions/0194-what-a-component-gives-one-in-it.md)). They find one of several by
  its place among those that are there
  ([0558](decisions/0558-counted-among-those-that-are-there.md)), and what stands in a
  slot by the parts around it
  ([0552](decisions/0552-two-slots-and-what-each-is-shown-with.md)). The conditions of a
  `when` rule (a contract rule that applies in certain combinations and states) are
  written on the root, inside `:where()`. A prop becomes its `data-` attribute with the
  option as a string. Hover, press and the focus ring become their pseudo-classes. The
  disabled state becomes the disabled prop's attribute, and the resting state becomes the
  absence of every state the contract has. `:where()` adds no specificity, so the later
  rule wins, as it does in the contract. A token is written as `var(--name)`, with one
  declaration per line, so that the token swap can edit the file later. The writer works
  out what each part looks like in every combination, and which CSS properties say that
  there ([0423](decisions/0423-a-stylesheet-worked-out-one-combination-at-a-time.md)). A
  property is written under the contract's own rules. If one of those rules would need two
  values of it, the property gets rules of its own. A box with a direction is made a flex
  box, and a box with columns a grid. Every box starts as the contract's resting box
  (`box-sizing: border-box` and `border: 0 solid transparent`). An outline's width comes
  with the contract's outline style
  ([0422](decisions/0422-the-style-of-an-outline-in-a-new-stylesheet.md)), and a named
  font with a generic one behind it (`"Inter", sans-serif`,
  [0446](decisions/0446-a-part-that-fills-has-no-least-size.md)). A part that isn't
  displayed gets `display: none` and nothing else. **A part's size is written the way the
  reader reads it** ([0041](decisions/0041-a-parts-hug-and-fill.md)). A length is written
  as that length, with `flex: none` along the direction of the parent box, unless that box
  hugs. Fill along the direction of the parent box is written as `flex: 1`, or, where the
  parts that fill it have different paddings or borders, with the most any of them has as
  its basis (`flex: 1 1 34px`,
  [0584](decisions/0584-parts-that-fill-share-alike.md)), and fill
  across it as `align-self: stretch`. Hug is written as nothing, or as `auto` in a rule
  that has another size to undo. On the root, fill and hug are written as `display: flex`
  and `inline-flex`. The direction of the parent box is the one the contract gives it in
  each combination, so in a box that turns from a row to a column a size is written once
  for each ([0204](decisions/0204-a-box-that-turns.md)). **The rest of the look is written
  too** ([0042](decisions/0042-the-rest-of-a-new-components-look.md)). A part that is out
  of the flow gets `position: absolute` and its sides, and the box it is in gets
  `position: relative`. If the part is centered along an axis, the side is written as
  `50%`, with a `translate` back. Parts that stand in another order than the contract
  lists them get an `order`, and a `z-index` only if which part lies over which doesn't
  follow from that. A text that is cut off after one line gets `white-space: nowrap` and
  an ellipsis ([0430](decisions/0430-one-line-ends-in-an-ellipsis.md)), and one that is
  cut off after more lines gets what `-webkit-line-clamp` needs. A text that shows a prop,
  or whose words have line breaks, gets `white-space: pre-line`, so that the breaks show
  ([0553](decisions/0553-line-breaks-and-blanks-in-a-text.md)). A state that only paints
  the shapes of a drawing another way is a rule for those shapes
  ([0463](decisions/0463-a-drawing-painted-by-a-state.md)). Gradients and shadows are
  written as the contract's text, with the colors in CSS form. A picture is written as the
  path from the stylesheet to its file, but only if the contract names the file, and the
  file exists or is written in the same run
  ([0206](decisions/0206-the-picture-comes-along.md)). The stylesheet file is first
  created with no declarations. Then everything is tried in memory. If sizes don't come
  out, one more trial holds them more firmly, with `flex: none` or `max-content`. If a
  rule of the project's own gives a part a value where the contract has the resting one,
  another trial writes out the resting value
  ([0454](decisions/0454-a-rule-that-reaches-a-new-component.md)). Each is kept only if
  fewer values are wrong with it. A declaration is kept only if the reader reads back
  exactly the contract's value in at least one of the combinations that it decides, and
  the render is repeated until a round removes nothing more, at most seven times. Only
  then is the file written, and the report counts the values written and those left
  `By hand`, the ones that still read differently. **A value that the stylesheet itself
  changed** (it matched the contract before the stylesheet was there and no longer does)
  is a `By hand` line like any other. The report lists these values separately, once, when
  the stylesheet is written, with the part, the field, the value read before and the value
  read now. Such a value is recorded in code's copy and is never treated as a change a
  person made in code, so sync doesn't pass it on to the contract or to Figma. If the
  contract leaves a value unsaid, and a rule of the project's own still gives it to the
  component, the contract takes it from code, and the same line counts and names it. The
  stylesheet has one declaration for each side and each corner, which is more than a
  person would write. That is what lets the token swap change one side alone.
- **Every other change to code's styles is one line under `By hand`**, written once for
  all the combinations it applies to:
  `src/Button/Button.tsx: change gap of root from {space-2} to {space-1} (every combination)`.
  Four sides or four corners that change in the same way are one line, under
  `border-width` or `border-radius`. The rows of the report are combined in the same way.
- **A new option that code hasn't shown yet.** When the contract has an option that was
  never agreed with code (a designer added it, or a person wrote it), the first look that
  code shows for it is recorded in code's copy and isn't treated as a change made in code.
  Otherwise the unstyled look of a new option would win over the look the contract has for
  it. The last agreed copy keeps a note of such an option until code has shown it,
  including across runs that have no browser. A new state is the same: what code shows
  under a press before it has a look of its own there is what it does under the pointer,
  and is no change ([0536](decisions/0536-a-state-a-designer-adds.md)).
- **What a run draws is recorded in Figma's copy.** After sync draws, Figma's copy is set
  to what Figma reads back at the addresses that were just written, even at addresses
  where Figma couldn't store the value as written. The difference then shows up as a
  difference and isn't taken for a change that a designer made.
- **Up to three rounds.** `sync --apply` first gives Figma its properties and variants.
  Once they exist, it draws the look in a second round. A third is for a change that waits
  on both ([0478](decisions/0478-a-text-that-became-a-switch.md)). Token values that
  changed are written before the first round. The variables that the run made get their
  values in the other modes at the end ([0161](decisions/0161-a-tokens-new-value.md)). In
  each round it writes the contract, edits the props in code, sends Figma its changes,
  reads back what it changed and decides again. It writes the last agreed copy at the end.
  If Figma doesn't accept a change, the report says that it wasn't accepted, and sync
  sends nothing more to Figma for that component during the run.
- **A set paired by hand** has nothing agreed with the contract yet, so every value in the
  set that differs from the contract is a conflict. `--prefer` settles these conflicts in
  favor of one side ([0034](decisions/0034-prefer-a-side-in-a-conflict.md)).

## What the report says

The report puts what is broken first, under `Needs attention`. After that it lists the
sets whose facts agree and whose pictures don't
(`Looks different (the facts agree, and the pictures do not)`), what was written, what
differs and what would be written, then the counts of differ, match and can't compare per
component, then how many variants of each set look the same as the component in pictures
(`Pictures`), then the facts (single values) that could not be compared and why, and last
what is not carried (what the tool reads but the contract format doesn't cover). Token
values have a separate section, `Tokens`, once for the whole run (decision record
[0161](decisions/0161-a-tokens-new-value.md)): what differs, what was or would be written,
and what could not be compared. The report's first line says whether Figma was read. Right
after it comes one line for each font that the code names and the machine doesn't have
(`This machine does not have the font Inter. ...`), or that comes from the web. The lines
after those name what can make a set look unlike its component although no fact differs:
files that the component's scripts asked for as they ran, something it shows elsewhere in
the page (a menu, a tooltip), a text without whose words it looks another way, a prop that
looks like none of its options when it's left out, what Figma has no word for (a box cut
to a shape, say, or a control that the browser draws), and a mode in which code shows
another look than the set. After the sections, one line counts the components: blocked,
with differences, waiting on you, in agreement, and looking different. If token values
differ, it counts those too. `dsc sync` adds a last line, which says either that nothing
was written and `--apply` writes the changes, or that there is nothing to write. Lines for
you to act on start with `By hand:` and appear under `Needs attention`, in the dry run and
after `--apply`. A row that sync can't settle (a change to the code's styles or its props that
sync can't make itself) is also under `Needs attention`, never under "dsc sync --apply
settles these". Where sync settles the other sides, the row says that code is changed by
hand ([0543](decisions/0543-an-edit-of-the-props-goes-where-they-are-declared.md)). So is a layer that a designer added, moved, or swapped for another component,
because the elements in code are yours to change
([0470](decisions/0470-a-layer-that-was-moved.md),
[0471](decisions/0471-layers-added-and-components-swapped.md)). What the contract follows
to where it is now, such as a prop with a new name or a part in another box, comes first
in the list of what differs. A run that creates a new component set, where some values
could not be compared or something is not carried, tells you to look at the set, right
under the line for that set, and gives the counts that "0 differ" leaves out
([0087](decisions/0087-a-new-set-is-to-be-looked-at.md)):
`Look at it beside the component: 170 values could not be compared and 12 things are not carried (both listed below). "0 differ" does not count them.`

A value in the look (a component's visual properties) is the same in many combinations, so
the report lists it once for each part (a named element of the component) and each field,
with the combinations it applies to: `size=sm, state=hover`, or how many of all the
combinations. A look that the contract doesn't have yet gets one line per part.

## Named gaps

Each of these is reported by name where it occurs. None is dropped silently.

### The interface

| Gap | Reported as |
|---|---|
| A text prop's default that code gives somewhere other than the component's parameters, or as a constant | can't compare: `no default found in the component's parameters`. The default of an option prop or a true/false prop is seen in the look instead (0055, 0538), and can't compare only where the look does not tell it. |
| A prop that takes text or a table (a margin that takes one step, or a step for each screen width) | `not carried`, with the reason `content other than children`, which it is not. Seen 406 times in the first reading of a real system. |
| A size stated below the part's own least size (`width: 1px; min-width: 48px`, a label hidden from view) | Read as the least size, which is what the browser lays out. Read as stated until 2026-12-11, the contract said 1px, Figma held the layer at 48px, and every sync wrote it again. |
| The mounts of a component with many elements, some thousand of them | Taken back from the browser a hundred at a time. In one answer Chrome refused them (`Object is too large to be returned by value`) and the look was not read. |
| A prop that only some shapes of a union props type have (a tag that is plain in one shape and can be dismissed in another) | Read as a prop that may be left out, where every shape that has it gives it the same type ([0069](decisions/0069-a-prop-some-shapes-have.md)), and said under `not carried`. Where the shapes give it different types it is not read. Until 2026-12-11 none was read, and the second system's Tag was drawn with no text. The component gets the props of every shape, also those that do nothing on it: name them in `code.attributes`. |
| A prop that takes what React can show: a text, a number and true/false alike (`labelText`, `helperText`, `fallback`) | A text prop, shown with a sample text made from its name, or with the contract's own words for it (0099), like every text prop ([0068](decisions/0068-content-given-as-a-prop.md)). Until 2026-12-11 it was `not carried` as `content other than children`, and 8 of the 20 beta components were drawn without their label. A prop meant for an icon or a badge gets the text too: name it in `code.attributes`. |
| A prop that takes one of its options, or a table of them with one for each screen width (`size` in the first real system) | The prop is a choice of its options ([0060](decisions/0060-a-prop-that-takes-a-table.md)). The table is `not carried`, said once a prop: "it also takes a table of its options (initial, lg, md, sm, xl, xs), and the table is not carried". A component used with a table is read as if it took one option. A number or true/false beside a table is "an object or mixed type", and text beside one is `content other than children`. |
| `ref` or `key` among a component's own props (a system that types its components for any element declares `ref` there) | `not carried`: "React's own, which is no prop of the component". Until 2026-12-10 `ref` was read as a text prop and given a sample text, and React refused the render: 11 components of the second system, its Button among them. |
| A field's `placeholder` where the component also has a prop for its value | Every text prop is mounted with words, and a browser shows the value and not the placeholder: `placeholder: no combination shows its text`, and the line says to name the prop of the value under `code.attributes`. The set is then the empty field with its placeholder. |
| A text prop that is an attribute and not something shown (`href`, `target`, `rel`, `locale`) | Named in the setup file under `code.attributes`, it is `not carried`: "an attribute (code.attributes in the setup file), which only code can express" (0063). Not named, it is read as text and given a sample text like any text prop, and a button given an `href` is then rendered as a link in every combination. The report says each text prop whose sample text no combination shows: "no combination shows its text. If it is an attribute, name it in the setup file (code.attributes)". What a browser shows inside a field (`placeholder`, `value`) is read for a new contract or one that has a part for it ([0166](decisions/0166-the-words-a-field-shows.md)). In any other contract it gets that line too. |
| `children` that the component gets from React's own types (`ComponentProps<'kbd'>`), not from a type of its own | Read where the contract has a prop bound to it. A new contract tries it: kept where a mount shows its sample text; where none does, or the component does not render with it (an `<input>`), the component is rendered again without it and the prop is counted among the props declared outside the project (0064). A contract made before 2026-12-10 has none: a set drawn from it is an empty box, with every value a match. |
| A true/false prop that only code can express and that changes what is rendered (`asChild`) | Read as a true/false prop and drawn as a property in Figma, unless the setup file names it under `code.attributes`. With `children` given, the first system's components throw in every mount that has it on ("Slot failed to slot onto its children"), and the report says how many mounts did not render. |
| A component that shows nothing the way it is mounted (a dialog that is closed until a prop opens it) | No contract is written for it, code 1. Where a true/false prop shows it, the line names the prop and what to write under `code.samples` ([0541](decisions/0541-a-component-a-prop-opens.md)); else it says that `code.samples` or `code.parents` can give it what opens it ([0411](decisions/0411-a-component-that-shows-nothing.md), [0413](decisions/0413-data-and-parents.md)). A prop given that way is an attribute, and is not in the contract. |
| A font family Figma does not have (`-apple-system`) | "Figma cannot follow yet": the line names the family and the key (`figma.fonts`, 0065). Until the setup file names a stand-in, the text is drawn in Figma's own font and its family differs. |
| A required prop that is a list or an object (`items`, `rows`) | `not carried`, and the component is mounted without it. Where code reads it without a check the render stops (`Cannot read properties of undefined`), a new component gets no contract, and the line names each prop that code requires and the tool does not give ([0284](decisions/0284-a-required-prop-not-given.md)). `code.samples` in the setup file gives one, a list or a function from a file of the project's too ([0092](decisions/0092-a-value-an-attribute-is-mounted-with.md), [0413](decisions/0413-data-and-parents.md)). |
| A default that neither the component's parameters nor the look give | can't compare, with the reason: code requires the prop, so it has none, or it depends on the other option props that have none written. An option prop that, left out, looks like none of its words has one word more, `none` ([0263](decisions/0263-a-prop-left-out-is-an-option.md)). Where `none` is a word of its own already the default can't compare, and the first lines of the report say that the set rests at one of its words. A true/false prop with no default written is `false`, or `true` where the look shows it on ([0279](decisions/0279-a-default-true-that-code-does-not-write.md)). |
| A function, a number, a list, an object, or an element alone (`ReactElement`) | not carried, but for a prop that `code.slots` names ([0168](decisions/0168-a-prop-that-takes-another-component.md)) |
| Props declared outside the project, including inherited `aria-*` | counted, not carried. The line names those a package declares ([0262](decisions/0262-a-package-s-props-are-named.md)) and those of React's own that the component uses by name ([0542](decisions/0542-props-of-reacts-own-a-component-uses.md)), with the key that reads them |
| A prop that takes a component, named under `code.slots` (an icon) | A true/false property that shows the layer, and an instance swap on it whose default is the component it is shown with (0168). Where that component's options change with this one's, the layer has no swap: a swap shows one component in every variant. Which component a designer swaps in where the set is used is theirs. Which one the set shows by default is a fact the contract and Figma share, compared and written both ways ([0552](decisions/0552-two-slots-and-what-each-is-shown-with.md)). |
| An instance swap in a set a designer drew, on an instance whose set has a contract | The prop that shows the layer, or the box it is in, takes a component (0168). One with no property that shows it is a slot that is always given something (0196) |
| What a slot of a component in another is given (0201) | The id of the contract it is made by, on both sides. Something no contract in the folder is for: can't compare, with the component and the prop named. |
| Figma's own slot property | A slot prop with `"open": true` in its Figma binding: the instance stands in a frame tied to the slot property, and is read through it (0248). One of a designer's that holds nothing, more than one layer or something other than an instance is not read as a slot. Figma gives such a slot no default, so where another component is to be shown in it, Figma cannot follow yet and a person puts the instance in ([0552](decisions/0552-two-slots-and-what-each-is-shown-with.md)) |
| An option of the state property in Figma that is none of the four states (`Selected`) | A true/false prop of its own ([0198](decisions/0198-selected-is-a-prop.md)). To add, rename or remove such an option is by hand in Figma: Figma cannot follow yet |
| The state the default variant is drawn in | not carried; left as the designer drew it |
| A true/false or text property in Figma whose code name is the disabled prop | not carried; draw it as an option of the state property |
| Two properties, or two options of one property, whose Figma labels give the same code name | The second is not carried, but for a true/false property beside a text of that name, or beside a choice where both are new: it is read as `show` and the name (`showSubtitle` beside `subtitle`). Where the contract has the true/false prop under the name already, the text is the name and `Text` ([0197](decisions/0197-two-properties-one-name.md)). |
| Two props, options or states in a contract that would get the same name on one side | blocked, by name |
| A prop that is true/false on one side and text on the other | Figma cannot follow yet; change it by hand. A text that may be left out and is a true/false prop in code now blocks the component, until `dsc sync --apply --allow-delete` takes the text out and lets the prop that said whether it is given stand for it ([0478](decisions/0478-a-text-that-became-a-switch.md)) |
| A true/false prop whose property in Figma is a variant with the options `True` and `False`, or the other way round | a fact that differs (`figma/kind`); sync changes the side that did not change |
| A true/false prop that is new to a contract, changes the look, and would give the set combinations it cannot have (the contract has a `reach`, or there are more than 6,000) ([0476](decisions/0476-new-props-in-a-contract-that-exists.md)) | A true/false property in Figma, which can only show and hide a layer. "Not carried" names what it changes: "it changes background-color of root, which a true/false property cannot carry". |
| A layer that a designer tied to a property whose prop the component does not use yet ([0477](decisions/0477-a-layer-tied-to-a-property.md)) | `By hand`, as long as the component does nothing with the prop: "show icon only where showDot is given". The tool writes no markup into a component that exists. |
| A prop that is an enum in the contract and true/false or text in Figma | Figma's property is not taken for the prop (not carried: its code name is already used), so the prop reads as missing in Figma: a conflict or a removal. Change both sides by hand. |
| A prop that is true/false in the contract and a variant property with options of its own in Figma | Read as the choice it is. Figma cannot follow yet; replace the property by hand in Figma |
| Removing the last variant property of a set | The set stays with the one variant at rest, under the names Figma gives such a set by itself (0490): `Property 1` is then under `not carried`, and the next option prop or state takes its place |
| The first option prop or the first state of a component Figma has with no variants | The plugin makes the set around the component, which keeps its id and stays in it as the variant at rest (0490) |
| A variant property or an option under a name Figma gives by itself (`Property 1`, `Default`, `Variant2`) | No prop and no option yet, and needs attention: the line says what to name in Figma. Until then the component is read at the option it has itself, the set gets no new property and no new option, and no contract or component is made from it. It is taken for the option prop or the states that wait only where nothing has to be guessed, as for a copy that still looks as the component does (0491) |
| A code edit the type check will refuse, such as a new option where a table in the script has a key for each (`TONES[tone]`, [0487](decisions/0487-the-look-of-a-new-option.md)) | status and the dry run still say "sync adds it to code"; `sync --apply` then lists it under `By hand` |
| A new default from Figma for a prop the component does not take apart in its parameters (behind a wrapper, or in `defaultProps`) ([0538](decisions/0538-a-default-code-does-not-spell-out.md)) | `By hand`, with that reason. |
| A source file that starts with a byte-order mark | never edited; on the change list, by hand |
| A contract written by hand and synced with Figma before its component is written | a prop that code lacks is then a conflict, not something to add to code. Add it in code by hand. A component is written from a contract only where the contract names none and the setup file has `code.create` (0039). With nothing agreed yet, sync adds the prop to the props type instead. |
| Renaming a prop in code | The same prop, where one went and one came that is of its kind and does the same: the contract takes the new name in code, and the property in Figma stays ([0475](decisions/0475-a-prop-with-another-name.md)). Two of one kind renamed in one edit, where nothing tells them apart, read as two removed and two added. |
| Changing a prop's type in the contract | true/false to text or back: on the change list, by hand. To or from an enum: on the change list when Figma is not read; with Figma read it is a conflict until the Figma property is replaced by hand. Change `bindings.figma.kind` and the default with the type, or the contract is blocked. |
| A component with no props or states that Figma can show | drawn, as a component with no properties, where its contract says a look (0170). Where it says none, nothing is made, and "Not carried" and Paste say so. |
| A contract pasted into a file that lacks a variable for one of its tokens, or a picture it shows | Paste draws nothing and lists them. Make the variables first (a sync from code makes them), or paste where they are. |
| A contract copied in the plugin, saved in a repo | Its id has no prefix. Its names are the ones the set was last written under, or the defaults for a set nothing was written to. The window says which. `generate --from figma` writes the repo's own. |
| A contract pasted onto a set where a designer renamed a property or an option, or added one, and the contract would add one too | Paste draws nothing and names both: what it would add may be what was renamed. `dsc sync` tells them apart by the last agreed copy. Seen on 2026-12-06 before the guard: "Size" renamed to "Scale", and the set's own contract added a second "Size" (90 variants became 270). |
| A contract that names no component in code, where the setup file has no `code.create` | not read in code: the contract is compared with Figma alone |
| A contract that names no component in code, where the setup file has `code.create`, before `dsc sync --apply` | needs attention: code has no component for it yet, and sync writes one |
| A new component whose file is there already | needs attention: nothing is written over it, and the words say what to do for each thing the file may be (name it in the contract where it is this component, with the lines to write; move it; delete it if a run that was cut short left it). That component is not written, the run goes on with the others, and it ends with code 1. |
| A contract with no parts (no `anatomy`) that names no component, where the setup file has `code.create` | With a set in Figma: its parts are taken from the set and the component is written from them, in one `dsc sync --apply` (0048). With no set that the run read: needs attention, nothing is written, and the line says to write its parts into the contract first. |
| A new component whose name gives no identifier ("2 up"), or whose file does not read back as the contract (a template that leaves a place out) | needs attention, with the reason. No file is left. |
| Two components side by side in a new component, one of them a slot, with no part between them that is always there ([0552](decisions/0552-two-slots-and-what-each-is-shown-with.md)) | needs attention: a stylesheet cannot tell the two apart. The size and color are written for the component the slot is shown with, and anything else put there keeps its own. |
| A new component whose file could not be written (its folder cannot be written to), or whose check threw once the file was there | needs attention, with the error as it came. It is not said as "is there already": only a file that is there is. No file is left, and no folder the write made. |
| A setup file whose `code.create.template` is not a file that is there | code 2 from every command, when the setup file is read, with the path. |
| A drawing in a contract a new component is written for, whose markup has a class of its own, or a brace | needs attention, by part: no element is written for it, and the line gives the mark to add it with. Its values read can't compare in code until a person adds it. Any other drawing is written as its markup, with the part's mark on its `svg` element, JSX's names for its attributes and a style as an object ([0082](decisions/0082-a-drawing-a-designer-made.md), [0417](decisions/0417-a-designers-drawing-goes-into-code-as-it-is.md)). The new stylesheet gives it its color and its size, with `flex: none` beside the size, because a browser shrinks an `svg` in a full row to the size its markup has and no layer in Figma shrinks. |
| A drawing with ids in it (a gradient, a mask) in a new component, where the template is a class or an arrow function that is only what it returns, or React is older than 18 ([0432](decisions/0432-each-copy-of-a-drawing-has-its-own-ids.md)) | needs attention, by part: every copy of the component has the same ids there, since React's `useId` could not be used. |
| A part of a new component whose drawing, or whose words, change under hover, focus or a press ([0463](decisions/0463-a-drawing-painted-by-a-state.md), [0437](decisions/0437-words-that-change-by-option.md)) | Where only the paint of the drawing changes, the stylesheet says it. Other shapes, and words, need attention, by part: a component is not told its state. |
| The look of a new component, where the setup file names no stylesheet | `By hand`, value by value: the component has no styles. |
| In a new component's stylesheet: a background with a picture the contract names no file for (one over 4 MB, or that Figma no longer has: 0206 writes every other), or a file that is not in the setup file's folder | `By hand`, the whole background of that part, its gradients too. Needs attention, before the component is written and when it is: put the file in the folder and name it in the contract before the "#" of its hash, or write the background into the stylesheet afterwards. |
| In a new component's stylesheet: a root that fills in height | `By hand`: the root hugs. |
| A value the stylesheet's trial does not read back exactly | `By hand`. A declaration that gives the contract's value in none of its combinations is not kept ([0423](decisions/0423-a-stylesheet-worked-out-one-combination-at-a-time.md)). The report counts the values, and nothing else. The proof is made against one contract, as the run leaves it: a combination the run's own merge took away is not asked for. Where a trial cannot be rendered, no declaration is written and the line says why. |
| A value a new stylesheet could be given in a form a browser drops (`#rrggbb/0%`), or a generic font family | written from the form the contract's check reads: `transparent`, and the keyword without quotes. In quotes it would be a font of that name; the reader keeps such a name in its quotes, so the two never read alike. Every value is built by the writer from that form, so no line a parser would drop goes into a stylesheet. |
| What the proof by render cannot catch | where the reader makes two computed values into one word, a declaration that gives the wrong one of the two still reads back. The pairs the reader has: the first family of a font list for the whole list; `start` for `left`; the words a box's alignment has for the start (`normal`, `stretch`, `start`); `clip`, `auto` and `scroll` for `hidden`; any color with no alpha for `transparent`. The writer writes none of these but in the contract's own word, except that a font's name gets other families behind it, for a machine that lacks it ([0446](decisions/0446-a-part-that-fills-has-no-least-size.md)). |
| A value a new component's stylesheet itself changed: right without it, wrong with it (a block that filled its row, in a root that the contract makes a row) | `By hand`, and needs attention once, when the stylesheet is written: the part, the field, what it read before and reads now. Everything a render proved is still written. Seen on 2026-12-06 with a copy of the Alert and of the Toast. |
| A new component whose template does not import the stylesheet as `styles`, or imports it from another place than the setup file names | needs attention, with exactly that reason. Both files are taken away again. |
| A new component whose look did not come back in the run that would write it (no browser, a browser that does not answer in time, more mounts than the reader takes, a component that does not build or throws on the page) | needs attention, with the true reason: the reader's own, or the template where it is the template's. Nothing of it stays: no component, no stylesheet, no binding. A new component is written only in a run that read its look, because its stylesheet is written in that run and no other. A run that can read the look writes it. Code 1. A component with more combinations than the reader mounts (6,000) can therefore never be written by the tool: write it by hand and name it in the contract. |
| A change of code's styles that no trial proves ([0037](decisions/0037-a-token-swapped-by-trying.md), [0241](decisions/0241-a-line-for-one-variant.md), [0242](decisions/0242-a-class-for-one-variant.md), [0530](decisions/0530-a-line-can-go.md)) | `By hand`, and needs attention with what stood in the way: no rule, no class and no block of styles in the component's own files can say it for just those combinations, or it would also change another value. |
| A change in Figma of a picture (only a new component gets its pictures written, [0206](decisions/0206-the-picture-comes-along.md)), of a side held to the middle, of the order of a box's parts, of the columns of a grid or of which drawing a part shows, for a component that exists ([0533](decisions/0533-the-words-a-stylesheet-has.md)) | `By hand`: "sync does not write this field in styles that exist". So are other words of a part's own ([0437](decisions/0437-words-that-change-by-option.md)). |
| A variable with modes (light and dark), written as a token code did not have (0077, 0483) | The token gets the values of the modes `code.modes` names. A mode it does not name is not carried, and "Tokens" says so (0484). |
| A theme a stylesheet has beside those of `code.modes`, whose values are not all the same as one of theirs (0483) | A line that is new for a mode is not written there. "Tokens" names the theme (0484): name it in `code.modes`, and its values are held too. |
| A theme in a mixin of another file or in one that takes content (`@content`), or under a build tool's own word (Tailwind's `@variant dark`) (0484) | "Tokens" does not name it where `code.modes` does not. Named there it is compared, and a new line for it goes into a rule of its own. |
| A theme behind two switches at once (`.acme .dark`), or one that depends on the window's width (0484) | Not compared, and `code.modes` cannot name it. "Tokens" says so only where Figma has a mode for it. |
| A component's own look in a further mode (0484): a `::before` or `::after` that is there only in it, a hover or a press that changes something only in it, a mask that reads as a drawing | Not seen, so "Not carried" has no line for it, as it has for any other field a rule changes in that mode. |
| A token's value changed in Figma where its declaration is made of other ones (`var(…)`, `calc(…)`) and its variable has a plain value or takes it from one code has no token for (0482), or where it is in a stylesheet that a build makes, that is a package's or that says it is generated or not to be edited (0481) | `By hand` under "Tokens", with the reason and the line. |
| A token that has its old value once more in a block no page of the tool's shows (print, high contrast, the fallback beside `@supports`), or in a theme with other values (0481) | Left, and named under "Tokens" with its line, once, in the run that writes the new value. Code 1 in that run. |
| A generated stylesheet that git keeps and that does not say so in a comment before its first rule (0481) | Not noticed: a new value is written into it, and the next build takes it away. The report names the file it wrote. |
| A variable that takes its value from another one, where the token got a plain value in code, or one made of a token no variable stands for (0482) | `By hand` under "Tokens", with that variable's name. Where the token it takes its value from changed, that one's variable is written and this one follows. |
| A token no contract names, whose variable has another value than code (0482) | Held against its variable only in a run in which something it is made of, or that is made of it, changed, and in no later one. |
| A token whose declaration names another one, and whose variable this tool made (0482) | The variable holds the plain value, and the tool keeps it so in each run. A designer who changes the first tier's variable changes this one only once a sync has run. |
| A layer whose font weight comes from a text variable (0482) | Can't compare, with that variable's name. |
| A mode named in `code.modes` that a collection other than the tool's own does not have (0161) | Not compared there, under "Tokens", with the modes the collection has and the tokens that have another value in that mode in code. |
| A collection whose first mode is one `code.modes` names, or whose modes changed places in Figma; a mode of the tool's own collection renamed in Figma (0480) | Nothing of it is compared or written, whatever `--prefer` says for the first, and a line under "Tokens" says what to put right. Code 1. |
| A mode Figma refuses (the plan's limit of modes in a collection) (0161) | Under "Tokens", in Figma's own words. The other values are written. |
| A token code does not have, where no stylesheet named under `code.styles` has a token at rest, each one that has is a package's, generated or made by a build, or the variable's name is none the tool writes into a stylesheet (it has a quote, a semicolon or a backslash in it, 0550) (0483) | Under "Tokens", with the reason and its value in Figma, and in each `By hand` line that names it. `figma.variables` can give such a variable another name. |
| A token no layer uses any more once a layer was bound to another variable (0483) | It stays in the stylesheet: whether anything else uses it is not asked. |
| A token that a component's own rule declares, where a layer is bound to its variable (0483) | `By hand`, with the declaration's place: tokens are read at the page's root, so it has to be declared there, or its variable to have another name. |
| A variable whose token was renamed in code or taken out of it, after the run that took the token out of the contracts (0483) | Held against nothing, so what a designer changes on it goes nowhere. The runs before it say what keeps the two one, and that run says the variable stays. |
| A new component for a set with layers a designer drew (an instance, a vector, an ellipse that is no whole circle, a group: an icon, a check mark, a spinner, a slot) | One that holds no text, picture or blend mode is a drawing ([0082](decisions/0082-a-drawing-a-designer-made.md), [0417](decisions/0417-a-designers-drawing-goes-into-code-as-it-is.md)): it gets a part with Figma's own markup of it, one color as the text color and several, or a gradient, as they are, and is written into the component, which can also be nothing but that ([0556](decisions/0556-a-component-that-is-a-logo.md)). The contract then holds the markup as code shows it. Any other such layer gets no part, by name, when the contract is made, and so does a drawing that is hidden in every variant where a mask, an effect or a gradient keeps its outlines from saying all of it. The component is written without those and can read "0 differ": look at it. A frame that hugs such a layer and nothing else reads the size it stands at ([0080](decisions/0080-a-box-that-hugs-what-is-not-read.md)), as an empty box does in code: a card with a slot is written at the size the designer's placeholder gave it. A spinner does not turn. Seen on 2026-12-12 on ten sets of a kit. |
| A line a designer drew, level or upright, with Figma's Line tool or the pen ([0557](decisions/0557-a-line-is-a-box-as-thick-as-it.md)) | In a new contract it is a box as thick as it, in its color, or with a border along it where it has dashes. Down a column Figma gives a line no room and code gives the box what it is thick: "Not carried" says so by name. A line with an arrow or round ends is a drawing 0 high, of which a browser shows nothing, and so is any line in a contract made before: also named there. |
| A rectangle or a whole circle a designer drew ([0079](decisions/0079-a-rectangle-is-a-box.md), [0417](decisions/0417-a-designers-drawing-goes-into-code-as-it-is.md)) | It is read as a box with nothing in it, a circle with corners as round as it is, and gets a part. A contract that has the circle as a drawing goes on reading that. Nothing is written to it: a difference that would be is said by name (`its layer in Figma is a shape`), and changed in Figma by hand. One with a blend mode gets no part. |
| A frame in Figma that has no auto layout ([0081](decisions/0081-a-frame-with-no-auto-layout.md)) | It is read at its size in pixels, and a layer in it as one out of the layout: where its constraints hold it, "fill" along a pair it is held to on both sides. Its direction, gap and padding stay can't compare (`it has no auto layout`). **Read only:** a place or a "hug" the contract gets later for a layer in such a frame is not written to Figma, and the variant stays in the count of those not drawn as the contract says. In a set the tool drew, a designer who takes the auto layout off a frame has changed its sizes and places: the contract takes them, and sync tries them in code like any other change. |
| A layer that has another name in some variants of a set a contract is made from | It reads as two layers, each missing where the other is: two parts, each not displayed where its layer is not ([0078](decisions/0078-a-layer-some-variants-do-not-have.md)). |
| A value in a stylesheet that is not the component's alone (another file of the project takes it, by an import, a require, an `import()` or a re-export, or has one of its class names in a string; the component's file exports something besides the component that is rendered; another stylesheet names its path, to build on it; or it lies outside the setup file's folder), or where the token is written with a fallback (`var(--x, 8px)`) | `By hand`: nothing is tried there. For a stylesheet of the bundle that is not the component's alone, needs attention too: which stylesheet, on which lines, and why; more than three for one value are one line, with the first three named ([0261](decisions/0261-other-stylesheets-in-one-line.md)). |
| Values asked for in one run that together stand in more than eight places of the component's own files | None of those places is tried, since each trial renders the whole component once more. A rule or a class of its own is tried as for any other change ([0241](decisions/0241-a-line-for-one-variant.md)), and what that leaves is `By hand`. |
| A contract that is bound to no set, pasted on a page with more than one set the tool made for it (a designer duplicated one) | Paste draws nothing and says how many there are. Delete all but one, or bind the contract to the one that is meant: Copy on that set gives its node under `bindings`. Seen on 2026-12-06 before the guard: Paste drew on the first on the page and said nothing of the copy. |
| A contract pasted onto a set that neither sync nor Paste ever wrote to, where it would change properties, variants or options | Paste draws nothing and says that the set's names are not known. `dsc sync` is the way for that set; after it wrote to the set, Paste knows the names. Reading leaves no note, so `generate --from figma` and a sync with nothing to write do not make a set known. |
| Settling one conflict for code and the next for Figma in one run | `--prefer` names one side for the whole run. Name the components and run twice, or edit a side. |

### The look

| Gap | Reported as |
|---|---|
| No browser was found; a component cannot be bundled or mounted; it needs more than 6,000 mounts and its contract does not say how far it reaches (0056) | needs attention, with the reason; the look in code reads can't compare |
| A look with more than 6,000 combinations of options and states. Seen where a contract made from code was paired with a set that has other props: every prop of both sides multiplies, unless the contract keeps a prop on one side ([0054](decisions/0054-combinations-that-do-not-multiply.md)) | blocked, with the count and the props that multiply (`radius 5 × color 26 × variant 2 × size 9 × fallback 3`; with something kept on one side, each side's own: `in code …, in Figma …`). Nothing of it is compared or written. Before, the run ended with the heap full. |
| A prop, or options of one, that the contract keeps on one side (`only`, 0054) | `not carried`, once, for the other side: "the contract keeps this prop in code alone, so Figma is not given it". Not said of a text that only a component in this one shows: Figma has it as a property of the instance (0559). |
| The combinations beyond a contract's reach (`reach`, 0056) | `not carried`, once: "the contract holds 1575 of its 7800 combinations of options and states: those with at most 2 props away from rest". The others are in no count: not read, not compared, not drawn. |
| A variant in Figma that is further from rest than the contract reaches, counted in the props code also has | `not carried`, for Figma, with how many there are. It is not read and not written. |
| A part the contract keeps on one side (`only` on the part, 0057), and the parts under it | `not carried`, once a part, for the other side: "span-3: the contract keeps this part in code alone, so Figma is not given it". Its values are in no count for that side. |
| A set the tool would have to make with combinations beyond the contract's reach | needs attention, under "Figma cannot follow yet", with both counts and what to do: no variants are made. |
| A part that a true/false prop shows, in the combinations at the edge of a contract's reach that have the prop off | `not carried`, once, with how many such parts there are: no side has a word on it there. |
| A new component (`code.create`) for a contract that keeps a prop or an option in Figma | needs attention: it is not written, with the prop. Its stylesheet would have to leave out the rules that hold only in Figma. |
| A component that throws in some of its mounts | needs attention ("read only in part: N of its M mounts did not render"); those values read can't compare |
| Variants Figma has not drawn yet, or a part that no variant has a layer for yet | a difference ("Figma has N variants that are not drawn as the contract says yet"); sync draws them. A layer a designer deleted is not drawn again: its part is not displayed there ([0078](decisions/0078-a-layer-some-variants-do-not-have.md), [0469](decisions/0469-a-layer-taken-out-of-every-variant.md)). |
| Hover, active or focus-visible changes nothing the look carries (the browser's own focus ring), in any combination: a state that shows only while a true/false prop is on counts, held against the same mount at rest | the state is not added from code. Where the contract lists it and gives it no look of its own, the two sides agree ([0428](decisions/0428-a-state-that-looks-like-rest.md)). Where the contract gives it one, code reads can't compare. Where no side lists it, nothing is said about the state. |
| A hover, active or focus-visible state taken out in Figma or the contract while code still styles it | in code it is taken out by hand: `By hand: ... take out its :hover styles` once the contract has let it go |
| A state the contract gives a look of its own and code no longer styles | can't compare. Code never removes a pointer state; take it out of the contract by hand. |
| A shadow on a text | not carried, by part |
| An outline or a shadow around a drawing that is the component's own element, or in a contract made before [0455](decisions/0455-a-ring-around-a-drawing.md) | not carried, by part ([0326](decisions/0326-an-outline-around-a-drawing.md)). In a new contract an `svg` that has one is a box that has the ring, with the drawing in it. |
| An effect on a text, a border on the middle of the frame's edge, a border outside the frame that is not read as an outline (0189) | not carried, by layer |
| A combination in which the component is not displayed (`display: none` on its own element) | not carried, once, with how many there are: a variant's own frame cannot be hidden in Figma, so it is drawn shown. It is no difference ([0070](decisions/0070-what-figma-cannot-hold.md)), and no picture is held of it. |
| A drawing or an image that is not displayed, by itself or with a part that holds it | read at the size it has in the nearest mount that shows it (0047). While it is hidden, only that it is hidden is compared ([0419](decisions/0419-what-is-hidden-says-nothing.md)). One that no mount shows has no size to read, and the report says so only where Figma shows it ([0235](decisions/0235-a-part-nobody-sees-cannot-be-misread.md)). |
| A size in code that is a share, or a sum with one (`50%`, `calc(50% - 8px)`), of a box that hugs, or of one that fills a component with no declared width; a height in percent of a box that states none | can't compare, with the value. Of a box whose size is set it is the pixels it comes to: one set in pixels, in percent of a box that is set, at its least size, or held to both sides ([0107](decisions/0107-a-percent-of-a-box-set-in-pixels.md), [0155](decisions/0155-a-size-worked-out-from-a-percent.md), [0270](decisions/0270-a-box-at-its-least-size.md), [0294](decisions/0294-a-box-held-by-its-sides.md)). So is a width in percent of a box that fills, through every box that fills, up to the width the component is shown at ([0125](decisions/0125-a-percent-of-a-box-that-fills.md)). `min-content` is the width the browser laid out where the words break there, and hugs where they do not ([0499](decisions/0499-a-width-of-min-content.md)). |
| A frame in Figma with no auto layout that is not inside one | can't compare for its smallest and its largest size, which Figma does not take there. Its width and height are the pixels it stands at ([0081](decisions/0081-a-frame-with-no-auto-layout.md)). |
| A frame in Figma with a visible effect that is neither a plain shadow nor a plain blur (a shadow with a blend mode, noise, glass); a blur that changes along the frame; a shadow in code with a color in `lab(…)` or `lch(…)` | can't compare, for all of the box's shadows or for that blur. A plain blur is carried ([0460](decisions/0460-blurs.md)). |
| Two decorations at once, an overline; in Figma, small caps, or a text with more than one case, decoration or alignment | can't compare |
| An element in code that is no part of the contract; a layer in Figma that had no part when the sides first agreed | not carried. An element that is new in code gets a part ([0472](decisions/0472-the-parts-follow-codes-elements.md)). A layer a designer added since, or an instance swapped for one of another component, needs attention, with code 1, until the contract has it ([0471](decisions/0471-layers-added-and-components-swapped.md)). |
| A pseudo-element whose content is anything but one piece of words or a counter (a picture, quotation marks, two pieces); a counter in anything but digits or letters (`lower-roman`) | not carried, by part, with the value. A counter in digits or letters is the words it shows ([0521](decisions/0521-counters.md)). |
| An element out of the flow that is placed against the window (`position: fixed`), or, with a side stated, against an element outside the component | can't compare for its four sides. One placed against an element further up in the component has the sides it comes to in the box it is in ([0174](decisions/0174-placed-against-a-box-further-up.md)), and so has one placed against a box that holds it by a `transform`, a filter or the like ([0395](decisions/0395-a-transform-holds-as-a-position.md)). |
| A pair of sides of which neither is stated (`top` alone: nothing says where it stands from left to right), of a `::before` or an `::after` in a box with no position of its own, or of anything in a box that holds it by a `transform` or a filter alone | can't compare for that pair. Any other element has the place in its box that the browser gave it ([0103](decisions/0103-a-part-out-of-the-layout-with-no-side-stated.md), [0441](decisions/0441-a-part-with-nothing-to-place-it-against.md)). |
| A side in percent, or a sum with one (`10%`, `calc(50% - 8px)`), of a box whose size is not set | can't compare for that side, with the value. Of a box whose size is set it is the pixels it comes to ([0107](decisions/0107-a-percent-of-a-box-set-in-pixels.md), [0155](decisions/0155-a-size-worked-out-from-a-percent.md)), but for `50%`, which is read only as the middle: with a shift or a margin back by half the element's size ([0307](decisions/0307-a-margin-back-to-the-middle.md)), by auto margins between two sides ([0517](decisions/0517-auto-margins-out-of-the-layout.md)), or by a flex box or a grid that centers it ([0442](decisions/0442-a-part-a-flex-box-centers-stands-in-the-middle.md)). `100%`, with a length or without, is the same place told from the other side ([0514](decisions/0514-past-the-other-side.md)). |
| In Figma: a layer out of the layout, or in a frame that has no auto layout, that is held to the middle and does not stand there, or that scales with its frame | It reads the place and the size it stands at, or is held to both sides where it covers its frame (0205). Nothing says that it scales: where its component stands in another at another size, code keeps the pixels and Figma scales the layer, and only the pictures of that other component say so (a kit's Slider in a table cell: its bar is 75px wide in code and 71px in Figma). |
| In Figma: a box whose layers are not in their own order, in a variant where one of its parts has no layer (a designer deleted it) | The part is not displayed in that variant ([0078](decisions/0078-a-layer-some-variants-do-not-have.md)): a designer's change, which the contract takes and sync tries in code, and no layer is made. The order is can't compare there, with the layer's name. A person who says in the contract that the part is shown gets the layer drawn again, and the order reads again after that. |
| A part out of the flow that lies under a part in the flow, which comes before another part it lies over (a label lifted with `z-index` over an overlay, before a second label that is not) | not carried, by part: it is drawn over both. Its one place among Figma's layers cannot be over the one and under the other, because the parts in the flow keep their order. |
| `overflow` with two values that differ (`hidden auto`) | can't compare |
| A text whose lines are limited while what is over them still shows (`-webkit-line-clamp` with `overflow: visible`); in Figma, a text that is cut off at its height, with no number of lines | can't compare |
| A shift of an element in the flow (a `transform`, a `translate`, or `position: relative` with a side) that no margin says: of a drawing or a float, of the component's own element, beside an `auto` margin or one in percent, of an item that gives its column its width, or in a contract that exists and has no box for it ([0439](decisions/0439-a-shift-in-the-flow-is-margins.md), [0567](decisions/0567-what-hangs-out-of-its-column.md)); a scale that is not the same both ways, or of the component's own element, a drawing, an image or an empty box in the flow, an inline block in a line of words, or an element with a `::before` or an `::after` in it; a skew; a shift with depth; a `rotate` beside a `transform` that moves something, or not in degrees | not carried, by part, with the value. An element alone in a box whose size does not come from it, and an empty one out of the layout, have the place and the size they are seen at ([0138](decisions/0138-a-part-moved-in-its-row.md), [0297](decisions/0297-a-scaled-box-out-of-the-layout.md)). Any other shift in the flow is margins, and other content that is scaled has the size it is seen at ([0459](decisions/0459-content-at-the-size-it-is-seen-at.md)). With more than a turn and a shift the part's `rotate` is can't compare too. So it is for a turn of a part in the flow where a browser leaves other room than Figma (by 45 degrees, say, with no margins that make up for it), if the part has words in it or grows, or if the contract was made before such a shape got a box of its own ([0233](decisions/0233-a-turn-in-the-layout.md), [0586](decisions/0586-a-shape-turned-in-the-flow.md)). |
| A turn of a text, or of a component in this one | not carried: `rotate` is a field of a box and of a drawing ([0100](decisions/0100-a-part-that-is-turned.md)). |
| A designer's turn of a layer | Read, and tried in code like any other change. A turned layer in an auto layout takes the room that the turned box covers: a new stylesheet gives the part margins for that ([0583](decisions/0583-a-turn-by-any-angle-in-the-layout.md)), and in styles that exist a person writes them. |
| Two or more items of one flex box that fill it along its direction, where the browser did not lay them out evenly: items that grow from what is in them (`flex-grow: 1` with no basis of 0, which `flex: 1` has) with more in one than in another, items that grow by different shares, an item with more in it than its share. So the items of a grid whose `1fr` tracks came out uneven ([0488](decisions/0488-lengths-as-the-browser-lays-them-out.md)) | Where a flex box's size along it is set, up to the width the component is shown at, each has the size it is laid out at, and "Not carried" says that its share is not its neighbors' ([0518](decisions/0518-shares-of-the-room-that-are-not-even.md)). Else can't compare for their size along the box, with the reason: Figma draws parts that fill evenly ([0043](decisions/0043-parts-that-fill-unevenly.md)). An item that grows alone reads `fill`. |
| A column that wraps, a row that wraps upward (`wrap-reverse`), and lines packed another way than the items in them (`align-content`); on an item of a flex box, a `flex-basis` the size is not read from (a percent other than `0%`, a calculation), a `flex-shrink` that is neither `0` nor `1` | not carried, by part, with the value. A basis in pixels, of `0%` or of `content` is read as the length the item states (0046). |
| A `filter` or a `backdrop-filter` that does more than blur, but for a `filter` of colors alone, which is told in the colors that show ([0448](decisions/0448-a-filter-that-only-changes-colors.md)); a filter of colors over a picture or another component; a blur on a text or a drawing; a `mix-blend-mode` or `background-blend-mode`, a `clip-path` (but a polygon on an empty box of one color, which is a drawing: [0230](decisions/0230-a-box-cut-to-a-shape-is-a-drawing.md)), a `mask-image` (but one SVG written into the stylesheet, whole and in the middle, on such a box: [0271](decisions/0271-a-box-masked-by-a-drawing.md)), a `border-image-source`, `visibility` that hides where something in it shows again (anything else it hides reads `opacity: 0`, which keeps its room as it does: [0122](decisions/0122-what-visibility-hides-has-no-opacity.md)), a `writing-mode` that is not left to right in lines | not carried, by part, with the value |
| What else the look has no field for and shows (0049): `zoom`, `contain`, `isolation`, `column-count`, `column-width`, `object-position`, `content-visibility: hidden`, `overflow-clip-margin`, the scroll bar's width and gutter, `background-clip` (but one color inside the padding, or a background inside a border that is seen through: each is a box of its own, [0324](decisions/0324-a-background-clipped-to-its-content.md), [0450](decisions/0450-a-background-inside-a-clear-border.md)), `background-origin`, `background-attachment`, a mask on the border, a list item's marker (`list-style-type`), `unicode-bidi` that overrides, `align-content` in a box that has lines, the gap between the lines of a column that wraps or of a row that wraps upward | not carried, by part, with the value (cut short after 80 letters) |
| The same, for what is handed down to everything in an element: `white-space` that keeps a text on one line (`nowrap`, `pre`) with no ellipsis, `accent-color`, `image-rendering`, letters filled with nothing (`-webkit-text-fill-color: transparent`), a stroke on the letters, `font-synthesis`, `font-stretch`, `font-kerning`, `font-optical-sizing`, `font-size-adjust`, `font-palette`, the font's feature settings, `font-variant-numeric`, `-caps`, `-position`, `-ligatures`, `-east-asian` and `-alternates`, how a line through the words is drawn (its style, color and thickness; an underline's are carried, [0433](decisions/0433-how-an-underline-is-drawn.md)), `text-decoration-skip-ink`, `text-emphasis-style`, `text-combine-upright`, `text-align-last`, `text-indent`, `word-spacing`, `tab-size` in words kept as written, `line-break`, `word-break`, `hyphens`, `text-wrap-style` | not carried, with the value, on the part where it starts: one line, not one for every part under it. A line leaves the watch as carried only where the call that reads the carrying fact says so there: `white-space` where a text part reads that element's `line-clamp` as 1, an auto margin where a side reads `center`, a shift where the part's sides read values along each way it moves and one of them is stated. |
| `display: contents`; an inline box with a padding, a background or a border that breaks over several lines; a token for the spread of an inner shadow in a box with a border ([0249](decisions/0249-a-length-token-in-a-shadow.md)) | not carried, by part: `it has no box of its own in code (display: contents), and is read as one`; `it breaks over 3 lines in code, each piece with the padding, background or border`; `its shadow takes space-1 in code, and a token in a shadow is not carried: the shadow has the plain value` |
| A part that would fill across its box and is not laid out as large as the room the box has (a width of `100%` with margins beside it); a part that would hug and is narrower than what is in its flow (0046, rule 10) | can't compare for that size, with both numbers or with what happened. What runs past a part is measured over what lies in its flow, with transforms off: a badge placed on a button's corner, a child a transform or a `position: relative` moves, or one a margin below zero pulls out is not in it. |
| A font the machine does not have, one a stylesheet takes from the web ([0374](decisions/0374-a-font-from-the-web.md)), or one the page declares that has not come after three seconds | one line per family at the top of the report; can't compare for the room of white space in a row with that font and for a corner in percent of a box whose size comes from words in it |
| A part held to the middle of its box by auto margins and moved from there by a `transform` or a `translate` | can't compare for that side, with the reason; the shift is named as not carried |
| A table cell that places what is in it by `vertical-align: middle` or `bottom`, in a table that is not told as rows of cells (one with a `rowspan`, [0414](decisions/0414-a-table-is-rows-of-cells.md)) | can't compare for where its items stand |
| A row written right to left (`direction: rtl` on a flex row or on a line of inline items) | can't compare for its direction. A reversed row written right to left runs from the left and reads `row`; a reversed column written right to left is can't compare. |
| A size an `aspect-ratio` leaves open, where the layout gives neither size (a box as wide as its words), or the browser did not lay the part out as the ratio says (what is in it pushes it) | can't compare for that size. Where the other size is in pixels or the layout gives it (a block fills its box, 0488), and the ratio holds, the size is carried in pixels. |
| A `font-style` that leans by an angle (`oblique`); in Figma, a text with more than one font | can't compare |
| A font that has no italic for the weight, in the Figma file | needs attention, by name. The text is left upright. |
| An axis of a variable font (`font-variation-settings`) that the family does not have in the Figma file ([0443](decisions/0443-the-other-axes-of-a-font.md)) | needs attention, by name. The axes it has are written. |
| An underline that is `double` or `dashed`, or moved by `text-underline-position` ([0433](decisions/0433-how-an-underline-is-drawn.md)) | can't compare, for its style or for its distance |
| In Figma: a rotation of a text or of a component in this one, a mirror of a text or of a frame with layers in it, a turn in an auto layout that is no quarter turn, a blend mode, a column that wraps | not carried, by layer |
| A set in Figma whose name has no letter or digit a file can be named with (a name in another script, or only signs) | `dsc generate --from figma` refuses it by name: a contract's file and id come from the set's name in ASCII letters and digits, and such a name gives none. Nothing is written for it. Rename the set. |
| A layer of a set whose contract is made from Figma that is none of a frame, a text, a drawing (0082, 0417), a line (0557) and another component (0167), is another kind of layer or another component in some variants, has a name that the tool's mark gives to another layer beside it, is a text with no words, or is a drawing hidden in every variant whose outlines do not say all of it | no part. A layer the tool marked is found by its mark, as the reader finds it, also after a designer renamed it. Named, with why, and counted for the set: `1 of the 9 layers of its default variant got no part: ...` |
| That a component's own frame fills, in a contract made from Figma | not known: Figma has no word for a variant that fills. A frame that hugs reads `width: hug`, and one drawn at a width reads that width (`width: 320px`), which is how the tool itself draws a root that fills with a width declared (0050). A person writes `width: fill` on the root, and for a frame drawn at a width also `shown-width` with that width. |
| A box in a line of words that stands off the baseline, in a line that no row can say without moving something: words in more than one piece around an icon ([0342](decisions/0342-a-line-that-is-a-row-in-its-middle.md), [0457](decisions/0457-a-box-in-a-line-of-words.md)) | can't compare for the direction of its box |
| The elements among words that are read as one text (`Press <kbd>Esc</kbd> to dismiss.`) | not carried, by part, with their tags: their own styles (bold, a color, an underline, a background) are not drawn. The words are. |
| Words in more than one piece with elements between them that are parts of their own ([0510](decisions/0510-words-in-pieces.md)) | not carried, by part: the set has the words as one text, after the elements or before them. |
| A text that shows a text prop's words among others (`{label}:`) ([0347](decisions/0347-a-text-prop-among-other-words.md)) | not carried, by part, with the words the set shows there: a text property replaces all the words of a layer. |
| A first letter in styles of its own (`::first-letter`) ([0375](decisions/0375-a-first-letter-of-its-own.md)) | not carried, by part, and named in the first lines of the report. |
| What the browser itself draws in a slider, a date, time, color or file field, a progress bar, a meter, a video, an audio player, a canvas or another page in an `iframe` ([0505](decisions/0505-what-the-browser-draws-itself.md)) | not carried, by part, and named in the first lines of the report: the set has the element's box. The browser's own check box and radio button are drawings in a new contract ([0276](decisions/0276-the-browsers-own-check-box.md)). |
| The room a fieldset's border leaves free behind its legend ([0501](decisions/0501-a-fieldset-and-its-legend.md)) | not carried, by part, and named in the first lines of the report: the set's border runs on behind the words. |
| Something a component shows elsewhere in the page beside what it shows in place (a menu under its button) ([0412](decisions/0412-what-is-drawn-elsewhere.md)) | not read. The first lines of the report say so, and to give it a contract of its own, with what it stands inside named in `code.parents`. |
| A file the component's scripts ask for as they run (icons from a folder the app serves) ([0367](decisions/0367-what-a-script-asks-for.md)) | The reader's page gives none, so what it brings is in neither the look nor the set. The first lines of the report name the file. `code.serve` in the setup file names the folders to give files from ([0368](decisions/0368-files-the-project-serves.md)). |
| A class whose rule the project's build has not made yet, in one of the forms of `code.classes` ([0527](decisions/0527-a-class-the-build-makes.md)) | The component's look in code is not read in that run, and the report says which class it is and to build the styles. Not asked where a script under `code.plugins` makes the stylesheet. |
| A component in this one that is given a class or a style of its own, or elements, or that says other words in some combinations (0167) | not carried, by part: an instance in Figma has its component's look and the same words in every variant. |
| The picture of an `img` that is no file of the bundle (an address on another site, a path the bundler does not see) | not carried, by part. The image is a box with its size, so the layout is right. |
| A picture larger than 4 MB; a picture Figma does not take as a fill (WebP, or an SVG file that is cropped, moved or laid in tiles) | can't compare, with which of the two it is. It is not sent. An SVG file that an `img` shows whole ([0464](decisions/0464-an-svg-file-is-a-drawing.md)), or a background shows once ([0332](decisions/0332-a-drawing-fitted-in-the-middle.md)), is a drawing in a new contract. |
| A picture that leaves room free in its box and is no box of its own: an `img` with `object-fit: none` or `scale-down`, a background picture in tiles at another size than its own, or one shown once that stands partly outside its box; in Figma, a crop that is turned or shows room beside the picture, or a tile at another size than its own | can't compare, and for a background picture a line by the component's name in the first lines of the report (0131): the set does not show it. A background picture shown once inside its box is a part of its own, `::picture`, in a new contract ([0135](decisions/0135-a-picture-shown-once-is-a-part.md), [0568](decisions/0568-where-a-picture-shown-once-is-held.md)). One that leaves no room is carried ([0214](decisions/0214-a-cropped-picture.md)). |
| A drawing in code whose shapes are not the contract's | a difference in its `drawing` ([0139](decisions/0139-a-drawing-for-each-combination.md)): sync draws the contract's shapes in Figma, and in code a person changes the markup. The size its `svg` element is laid out at is no part of that: it is carried by `width` and `height`. |
| A drawing with a shape its styles change beyond its paint, its place and its size ([0290](decisions/0290-a-shape-sized-by-its-styles.md)): moved or turned (`transform`, but for a turn of the whole drawing or of a circle about its middle ([0323](decisions/0323-a-drawing-turned-about-its-middle.md), [0386](decisions/0386-a-turned-arc.md))), given another form (`d`), a filter, a clip or a mask | can't compare, every field of the drawing in that combination, with the properties named. The markup does not carry it. A shape its styles hide (`display: none`, `visibility: hidden`), by itself or with a group that holds it, is left out of the markup, as the browser leaves it out, and takes no part in that comparison. |
| A row of inline items whose line is spread over the width (`text-align: justify`) | can't compare, for where the items stand |
| A contained picture that repeats in the room it leaves free (`background-size: contain` without `no-repeat`) | can't compare, with that reason. A covering picture leaves no room and is carried. |
| A part whose layer in Figma is not of the part's kind (a designer's frame where a text or a drawing should be), where something is to be written to it | Figma cannot follow yet, by part, in the words the reader uses for it. Nothing is written to that layer, in a new variant either. |
| A layer in Figma that stands where a drawing should be and is not one the tool made (an instance of an icon, a vector) | Read as a drawing (0082, 0417): its shapes, its color, its size, its opacity and whether it is displayed are compared, and nothing is written to it. A difference Figma should take is named, to change by hand. With a text, a picture or a blend mode in it, all of it is can't compare. |
| A true/false prop that is a true/false property in Figma and changes a style, or takes a part away that no `visible` names | not carried. For a style, the line says how to make it a variant: `"kind": "VARIANT"` on the prop. |
| A true/false prop that shows a part and also changes the look | showing the part is carried. What the prop changes besides, on the box around the part and on the parts beside it, is not carried, by the prop's name and field by field, with how to carry it: as a variant. |
| An enum prop that becomes a true/false prop, or the other way round, while Figma still has the old property | differs: Figma's property is read as what it is, never as the switch the contract now expects under its name. A true/false prop is drawn as a variant only where someone declared that for it; what an enum carried is not that. Where it is declared and Figma still has the enum's property under the name, nothing is written: the plan names it, `"Size" is a variant property with options of its own in Figma, and a true/false prop in the contract; replace it by hand in Figma`. |
| A switch a designer removed, with a variant property added in the same step | a removal and an addition. It is a rename only where the variants show it: more than one of the old options is still there on the same variants. |
| The full-width form of a component (`width: fill` on its root, under a prop drawn as a variant) | the property, its variants and the rule are carried. With a width declared for it (`shown-width` in that rule, 0050) the variant is drawn at that width. With none it is drawn hugging, because a variant has nothing to fill, so it looks like the one beside it. |
| A component that fills, with no width declared for it | not carried, once, where code's root fills too: `root: it is as wide as what holds it, and no width is declared for it (shown-width), so code shows it as wide as the page, and Figma as wide as what is in it or as a designer made it`. A plain size it has in Figma, hug or a number, agrees with `fill` where no width was last agreed; where one was and has been taken out, sync writes the frame back to hugging. |
| A `shown-width` stated where it says nothing: on a box that is not the component's own, or on a root in a combination where the contract says the root does not fill | The contract is refused, by name: `a box other than the component's own (root) is not shown at a width`, or `"320px" is said where the root does not fill (size=sm), and a root is shown at a width only where it fills: take it out there, or let the root fill`. A person takes it out. The tool does only in the step where its own merge moves the root off `fill`. |
| A root that is not as wide as the width its contract declares, in a box that wide (it fills up to a largest width, has margins of its own, states `100%` and has paddings, is out of the flow at `100%`, is a table or an image, or the width is a token that gives no length) | a `By hand` line, and code 1 with and without `--apply`: `root is declared 320px wide (shown-width), and the component is 200px wide in a box that wide`, with the combinations. `generate` declares no width for such a root, and says `root: the setup file gives a width of 320px (code.width), and the component is 200px wide in a box that wide, so no width is declared for it`. |
| A component that reads differently at each width it is mounted at (its styles ask what holds it) | nothing is written for it, and the run says `root reads differently at each width it is mounted at, so the width it is shown at (shown-width) could not be checked`. |
| A root with a declared width whose frame Figma cannot say the width of | can't compare for `shown-width` in Figma, with the reason `width` gives. |
| A text that has padding, a background or a border in code | not carried: a text cannot carry them |
| A smallest or largest size that holds a text which states no length of its own, or a drawing that is told to fill its box ([0426](decisions/0426-a-size-with-two-words.md)) | not carried, by part, with the value: neither has such a field. The layer is then wider or narrower than it is in code. Words that stand at their largest width are that wide ([0525](decisions/0525-words-at-their-largest-width.md)), and in a new contract a text that a least size holds is a box with the text in it ([0570](decisions/0570-a-least-size-that-holds-words.md)). |
| A smallest or largest size that is no length in pixels (`max-width: 100%`) and limits nothing at the size the part is shown at ([0421](decisions/0421-a-least-or-largest-size-that-limits-nothing.md)) | not carried, by part, with the value. |
| An item of a flex box that stands elsewhere across it than the others (`align-self`), in a contract with no box for it ([0172](decisions/0172-an-item-that-stands-elsewhere-in-its-row.md)), or by a word Figma has nothing for (`last baseline`) | not carried, by part, with the word. With any other word the item has a box of its own in a new contract. |
| A color in a form the tool does not read (`color(display-p3 …)`) | can't compare, by part, with the color as the browser gives it. `oklab(…)`, `oklch(…)`, `lab(…)`, `lch(…)`, `color(srgb …)` and `color(srgb-linear …)` are read as the red, green and blue they come to ([0314](decisions/0314-a-color-in-linear-light.md), [0508](decisions/0508-lab-and-lch-colors.md)). |
| A border with two sides that meet (top or bottom with left or right) in different colors, both wider than 1px | can't compare for the whole border, with the reason: code joins them in a diagonal, and Figma draws each side to the corner ([0045](decisions/0045-sides-that-meet-in-two-colors.md)). A tooltip's arrow made of borders is all joints: in a new contract it is a drawing ([0513](decisions/0513-an-arrow-made-of-borders.md)). Beside a side of 1px the joint is a hairline, and the border is carried. Drawing the joints exactly is not built. A contract written by hand that asks for such a border is still drawn in bands; a box that is all border then does not settle in Figma (seen on 2026-12-06). |
| A border whose colors differ from left to right and from top to bottom too, or with a color the tool does not read | can't compare for the whole border: its colors, its widths and its style. Widths with no color would be no border in Figma. A contract that says four colors by hand is not written to Figma: needs attention. |
| Two layers under one frame in Figma that both carry the tool's mark for one part (a designer copied the layer, or pasted one in from another set) | can't compare for that part and every part under it, with the layers' names. Nothing is written to them and none is drawn in their place. Delete the copy. |
| A part's layer that a designer moved into another frame ([0470](decisions/0470-a-layer-that-was-moved.md)) | needs attention, with code 1, until the element stands there in code too or the layer is put back: where elements stand is a person's to write. Its values are read and written where the layer stands. The new frame's own look is not read. |
| A border whose sides have different styles; a dashed or dotted border whose sides differ in width | can't compare |
| A border or an outline that is `double`, `groove`, `ridge`, `inset` or `outset` ([0504](decisions/0504-lines-figma-has-no-word-for.md)) | a solid one, as wide and in the same color. It is named under "Not carried" and in the first lines of the report. |
| In Figma: more than one stroke, or a stroke that is not one solid color or bands of color straight down or across | can't compare |
| In Figma: dashes of other lengths than a browser draws for a border that wide ([0207](decisions/0207-dashes-of-another-length.md)) | read as dashed or dotted. The lengths are named under "Not carried", and a border that is dashed on every side keeps them. |
| A corner that is an oval's (`50%` on a box that is wider than it is high, or a radius for each way) | carried as round as the shorter of the two lets it be, which makes the ends of a pill, and named under "Not carried" ([0572](decisions/0572-a-corner-that-is-an-ovals.md)) |
| A corner in percent on an element in the line, whose size the browser does not give | can't compare |
| A background that is not a picture of the bundle, a gradient along a line or the plain one around the middle: a gradient around a center (`conic-`), a picture from another site; a repeating gradient, but for one at an angle in degrees over a box whose size is known ([0364](decisions/0364-a-gradient-written-out.md)) | can't compare for `background-image`. The color under it is still read. |
| A gradient around the middle that says more: a circle, a size (`closest-side`, lengths), a place (`at top left`) | can't compare. On a box that is not square a circle is not the ellipse, and the others move or resize it. One to the closest side that is drawn once at a size of its own is read ([0409](decisions/0409-a-gradient-at-a-size-of-its-own.md)). |
| A gradient whose angle is in another unit than degrees, with a color the tool does not read, or one whose place is neither a percent nor a length along a line whose size is known ([0352](decisions/0352-stops-in-pixels.md)), or told to mix in another space than oklab (`in oklch`, `in srgb`) | can't compare. A place before 0% or after 100% is cut at the box's edge, with the color it has there ([0224](decisions/0224-a-gradient-that-starts-outside.md)). |
| A gradient that does not fill its box and is neither a box of its own (0409) nor a tile repeated along its line; one larger than its box that does not run straight across it or down it | can't compare, and a line by the component's name in the first lines of the report (0131) |
| A gradient laid in tiles of its own size along the line it runs on (`background-size: 64px`) ([0573](decisions/0573-a-gradient-in-tiles.md)) | One gradient over its box, as the tiles draw it at the size the box was laid out at. Where the box's width or height is no number of pixels, "Not carried" says that the tiles change with the box. |
| A picture whose file's path has a `#`, a quote or a backslash in it | the contract keeps the picture's hash and no path for it (or the path it had): the check of a contract would not read such a path back. Code's line for the picture then names no file. |
| In Figma: a color bound to a variable whose paint is at an opacity that is neither full nor the variable's own (a fill, a border, an outline, a text) | reads as the color that shows (`#1e40af/50%`), and the token no longer reads. A write binds the color at full opacity again. |
| In Figma: an outline, shadows or a mask whose layer a designer hid (the plugin's "outline", "shadow" or "clip" layer) | read as none: the set shows none, and a frame whose mask is hidden reads as not clipped by it. A write that gives an outline, shadows or the mask shows the layer again. Those three (shadows on two rectangles, where an inner one stands beside a drop shadow in a frame with a border, [0320](decisions/0320-inner-shadows-apart-from-drop-shadows.md)), and the frame around what stands in a slot of Figma's own (0248), are every layer the plugin adds to a frame. A drawing's shape that is hidden shows no color, so the drawing's color is read from the shapes that show. |
| In Figma: a solid fill, a text color, an outline color or a drawing's color in a blend mode other than normal; a picture that is turned or filtered | can't compare, with the reason: neither shows as the color or the bytes it has. |
| In Figma: a frame that starts or stops clipping while it has a shadow with a spread | its shadows move to the plugin's "shadow" layer or back, as the effects they are: one that is turned off, their variables and their numbers stay. An effect style on them is taken off: Figma takes a style off a layer whose effects are set. A write that leaves the clipping as it is touches no effect. |
| In Figma: a border in bands of color that is not drawn as the tool draws it (a person's own gradient with hard steps, or the tool's after a person moved a step) | reads as sides in colors of their own where it can, and is not fitted again when its frame's size changes: only a border that stands as the tool would draw it is. |
| In Figma: a border that takes no room in its layout, Figma's default, on a box that hugs, where it is not read as an outline or a shadow ([0191](decisions/0191-a-border-that-takes-no-room.md), [0554](decisions/0554-a-line-on-one-side-that-takes-no-room.md)); a line in a column ([0557](decisions/0557-a-line-is-a-box-as-thick-as-it.md)) | read as a border, or as a box as thick as the line. "Not carried" says that the box is larger in code by it. |
| In Figma: a width bound to a variable, on a line at the right or at the bottom that takes no room and is read as an inner shadow ([0554](decisions/0554-a-line-on-one-side-that-takes-no-room.md)) | The line is carried in pixels, and "Not carried" names "the variable of its border's width". At the top and at the left the variable is carried. |
| In Figma: a line that is aslant, has round ends or an arrow, or is in more than one piece, and is 0 high or 0 wide ([0557](decisions/0557-a-line-is-a-box-as-thick-as-it.md)) | read as a drawing. "Not carried" says that a browser shows nothing of it, and that Outline stroke in Figma gives it a height. |
| In Figma: a drawing whose shapes that take the text color do not all show one color (a designer recolored one) | can't compare for the drawing's color. |
| In Figma: a fill that is not a solid color, a gradient that runs through the middle of the frame from edge to edge, or a radial one around the middle that reaches the corners (Figma's own new radial fill reaches the sides); an angular or diamond fill; a solid fill over another fill | can't compare |
| A box in code that is not a flex box or a grid, and is neither a column of blocks nor a row of elements in the line: words that run around a float and go on under it ([0522](decisions/0522-floats.md)), words in more than one piece that cannot be one text, among blocks or around an icon ([0453](decisions/0453-boxes-beside-words.md), [0457](decisions/0457-a-box-in-a-line-of-words.md)), a table with a cell over more than one row ([0414](decisions/0414-a-table-is-rows-of-cells.md)). Pseudo-elements and elements around the box's own words in one piece are not such a case: they read as a row or a column. | can't compare for its direction and for where its items sit. A variant's own frame then gets no auto layout, and its gap and paddings read can't compare there. A frame the tool makes for any other part starts as a row, so Figma reads `row` there and the next sync takes it into the contract. |
| Something in the line between blocks, with a `text-align` that puts it elsewhere than at the start, where a block beside it is not as wide as the room ([0502](decisions/0502-one-in-the-line-between-blocks.md)) | can't compare for where the items stand: one word cannot place both |
| Items that are not spaced evenly in a contract made before [0164](decisions/0164-every-margin-that-shows.md), or in a grid; a margin between them that is a percentage, or a space under zero that is not the same between every two | can't compare for the gap, with the reason. In any other new contract each item has a box with the space before it as its padding, also in a row that wraps ([0566](decisions/0566-a-row-on-more-than-one-line.md)). |
| An item of a flex box that states a length along the box and is laid out at another, after its own minimum and maximum | what shows is read. Where it grows past its length it reads `fill`, alone or with others that fill evenly, and can't compare where they fill unevenly in a box whose size is not set (0043, 0518). Where it is laid out smaller (it shrinks), or larger without growing (what is in it keeps it larger), it reads can't compare, with which of the two and both numbers. |
| A drawing or an image that is itself scaled by a `transform` | read as the layout has it, before the transform. The transform is not carried, by part. |
| A width or height of `0` | the whole box, like any length: with its paddings and borders where CSS leaves them out ([0008](decisions/0008-size.md)). Only a minimum of `0` means none. A tooltip's arrow made of borders is as large as its borders; in a new contract it is a drawing (0513). In Figma a size of 0 is drawn at the smallest size Figma takes (0.01) and read back as 0: seen there, a second write has nothing to do. Every size the plugin gives a layer goes through one place, which hands Figma no size under that and none that is not a number. |
| A text whose own element has a shadow or a background image | proposed as a box with the text in it, like one with a padding, a background color or a border: a text cannot carry them. |
| The room white space takes between two pieces in a line | measured in the layout itself, with a space put into the element out of its flow, so it is the element's own font whatever font properties it states. Where that gives no width: can't compare for the gap, with the reason. |
| An item pushed away by an `auto` margin where another is pushed too, where one of them grows, or in a row that wraps | can't compare for the gap. One alone that is pushed is read as what its line comes to: `justify-content: space-between` for two items ([0032](decisions/0032-two-items-pushed-apart.md)), the whole line in the middle or at its end, or a box around the item that takes the room ([0506](decisions/0506-an-item-pushed-along-its-row.md)). Figma reads the gap of a `space-between` as automatic, which is no comparison there ([0420](decisions/0420-a-value-that-nothing-shows.md)). |
| A margin of the component itself; one that is a percent; one under zero that reaches past the padding of its box, on an item that grows or is as wide as the words it is given ([0444](decisions/0444-an-item-that-reaches-past-its-box.md)); two under zero across an item that are not the same, but for an item at the start of a row or stretched in it ([0322](decisions/0322-an-item-that-hangs-out-of-its-row.md), [0449](decisions/0449-a-margin-under-zero-across-a-column.md)); any in a contract made before 0164 that has no box for it ([0569](decisions/0569-the-first-that-keeps-its-margin.md)) | not carried, by part. Any other margin around an item is the padding of a box around it, or is taken from its box's own padding where it is under zero (0164). |
| A grid in code that is none of these: one row, one column, rows made of areas, of lines or of items over several columns ([0148](decisions/0148-rows-of-named-areas.md), [0280](decisions/0280-an-area-beside-rows-of-areas.md), [0321](decisions/0321-a-grid-placed-by-lines-as-its-areas.md), [0523](decisions/0523-a-grid-with-items-that-span.md)), or cells that its items fill in their order ([0182](decisions/0182-a-grid-of-rows-and-columns.md)). One with rows of a height of their own, with columns in percent, or with an item that stands elsewhere in its cell than at its start is none of them | can't compare for its direction and for where its items sit, with the reason. Its frame gets no auto layout, and its gap reads `0px`. |
| A grid of one row whose columns are as wide as what is in them, with no `1fr`, nothing said about packing, more than one item, and a box that does not hug its width; a grid of one column that states its height, likewise | can't compare for `justify-content`: a browser shares the room that is left among the tracks. |
| A grid in Figma whose items are not in the order of their layers, span cells, or stand elsewhere than at the start of their cell, or with a row that is not as high as what is in it (0182); a line height or a letter spacing in percent in Figma, on a text with more than one font size ([0436](decisions/0436-a-line-height-in-percent.md)) | can't compare, with the reason |
| Two items of a reversed row or column that overlap (a margin under zero) | The one that stands later is drawn on top. In code the one written later is ([0105](decisions/0105-a-reversed-row.md)). `flex-wrap: wrap-reverse` is not read. |
| Items that Figma spaces itself (`space-between`, `space-around`, `space-evenly`) | the gap in Figma reads can't compare, but where the contract shares out the room there too: the gap is then in no count ([0420](decisions/0420-a-value-that-nothing-shows.md)) |
| An alignment the look has no word for (`last baseline`) | can't compare, with the value |
| A length that is not in pixels once computed | can't compare |
| A part's element is in no combination | One that was there when the sides last agreed is looked for by what it is and where it was, and the part follows it ([0472](decisions/0472-the-parts-follow-codes-elements.md)). Where nothing in code is the part any more it reads as not displayed, and its layer is hidden; where something stands beside it that nobody knows, or nothing else is left of the component, it needs attention, for a person to say what became of it. For a part whose selector never found one: can't compare, nothing in code matches the selector. |
| A part's element is there in some combinations and not in others (a status icon, a warning mark) | Not displayed where it is not there ([0084](decisions/0084-an-element-only-some-options-show.md)); its other values are read in the nearest combination that has it. A new contract gets a part for an element that an option brings. Beside others of its tag it needs a class of its own, or each of the others has to have one or show a text prop's words ([0537](decisions/0537-an-element-told-by-what-it-shows.md)); else the report says "an element has no part". A drawing that changes its markup with an option and keeps its classes is one part, which shows another drawing there (0139). |
| An element kept for a screen reader and hidden from sight: out of the layout, a pixel wide and high at most, and clipped (`sr-only`, `visually-hidden`); or clipped to a rectangle with nothing in it, whatever its size | Not displayed (`display: none`): the reader's page says so, and nothing after it knows ([0086](decisions/0086-an-element-hidden-from-sight.md), [0183](decisions/0183-what-is-clipped-to-nothing.md)). Its layer is hidden and takes no room. In a contract that exists, one that a true/false prop shows stays a difference until the part is taken out. |
| An element its `transform` scales to nothing, along one way or both (`scale(0)`, `scaleX(0)`: a tick that is not there yet, a bar at nothing) | Not displayed (`display: none`): the reader's page says so, and gives it no transform ([0102](decisions/0102-a-part-scaled-to-nothing.md)). The `scale` property at 0 is not read this way: it stays not carried. |
| An element with a size that lies wholly outside a box above it that clips (`overflow` of `hidden` or `clip`): a fill moved out of its track | Out of the layout it is not displayed (`display: none`): the reader's page says so, from where the browser laid both out ([0104](decisions/0104-a-part-outside-the-box-that-clips-it.md)). In the flow it has no opacity and keeps its room ([0296](decisions/0296-what-a-clip-hides-in-the-flow-keeps-its-room.md)). A box that scrolls hides nothing, and what a stylesheet puts before or after an element's content is not asked. An element out of the layout that stands wholly to the left of the page or above it is not displayed either ([0381](decisions/0381-moved-off-the-page.md)). That does not hold for the component's own element: a transform that put it there is taken off ([0415](decisions/0415-a-popup-off-the-page.md)). |
| A part that fills a box that hugs, beside other parts none of which is as large (words that fill a block between two empty elements) | "hug": it is what makes the box that large, and in Figma only a layer that hugs does that ([0094](decisions/0094-a-part-that-fills-a-box-that-hugs.md)). It reaches through a box that fills a box that hugs. Alone in its box, or only among parts that fill, it fills as before |
| Items a margin under zero pulls over each other, by the same amount between every two | A gap under zero, where each item is as deep as the overlap ([0095](decisions/0095-items-that-overlap-evenly.md)). Where one is thinner, can't compare, with the amount: Figma draws an overlap only as deep as the thinner item. |
| A part found by its place (`span:nth-of-type(3)`), where an option brings or takes another element of its tag before it | It is counted among the elements that no part beside it finds by a tag or a class, by the words of a text prop or by a drawing ([0537](decisions/0537-an-element-told-by-what-it-shows.md)): the words after a dot stay the words. Where that tells nothing and the element at its place is another part's, it is not displayed in that combination, with everything in it ([0096](decisions/0096-an-element-is-one-parts.md)). |
| A box whose every element is not displayed, or out of the layout with a side that is read, and with no words of its own | The size it is laid out at, as a box with nothing in it ([0097](decisions/0097-a-box-whose-parts-are-all-out-of-the-layout.md)). An element out of the layout whose sides are not read is drawn in the layout in Figma, and the box hugs it |
| A text whose line is trimmed to its capitals: by `text-box` on its block, on a block it is alone in, or by two empty elements before and after the words (`display: table`, a margin under zero toward the words) where the line less the two margins is a capital high | `text-box: cap alphabetic`, and the two elements are no parts ([0098](decisions/0098-a-text-trimmed-to-its-capitals.md)). A row or a grid has no line of its own: the property on one says nothing |
| Another element now stands where a text that shows a prop was | can't compare: the element found does not show the prop |
| The element of a text that shows a prop is there and has no words of its own in a combination (a card that shows a skeleton while it loads) | The text is not displayed there ([0124](decisions/0124-a-part-a-variant-shows-and-a-text-with-no-words.md)); its other values are read in the nearest combination that has the words, and its box stays as it is. |
| A part that a true/false prop shows, where the contract draws the prop as a variant | Read in each combination's own mount (0124): not displayed where the prop is off, on both sides. As a true/false property it is read with the prop on, as before. |
| A box whose elements have no part in the contract (a track whose bar is not carried), where it hugs them | As large as the browser laid it out, as a box with nothing in it: a frame in Figma would hug nothing and keep the size it was made at. Before 2026-12-12 it read "hug", and Figma's 100px differed in every run. |
| A text's element shows another prop's words in a combination (a toggle's "On" and "Off"), and the contract has a part for that prop on the same element | Not displayed there (`display: none`), with its other values as where it shows its own prop ([0085](decisions/0085-a-text-that-shows-one-prop-here-and-another-there.md)). A new contract gets a part for each prop the element shows, also where the element is a box with the words in it ([0578](decisions/0578-one-text-or-another-in-a-box-of-its-own.md)). One that exists gets the second part where its words came into code after the sides last agreed ([0472](decisions/0472-the-parts-follow-codes-elements.md)). Else it keeps its one text, which reads can't compare there, until a person adds the part or the contract is made again. |
| A text's element shows words of code's own in a combination ("Loading…" while a button is busy), or the prop's words with others around them, and the prop's words stand nowhere else there | Its look is read as anywhere, and "Not carried" says that its text is not the prop's ([0540](decisions/0540-words-of-codes-own-in-a-props-place.md)): Figma shows the prop's words there. |
| A part's layer in Figma is of another kind (a text where the part is a box) | can't compare, with the layer's name and what it is not |
| A token with no variable in Figma, and no `figma.collection` | needs attention; the plain value is written |
| A token code does not have and Figma has no variable for | needs attention; nothing is written for it |
| A font the Figma file cannot use, or has no style for the weight | needs attention, by name |
| A part that shows a prop Figma has no property for yet | needs attention |
| A conflict in the look | needs attention; nothing is written for that address, except that a part Figma has not drawn yet is drawn in full from the contract |
| An enum prop named `state` in a contract that a person wrote | not carried: rules use that word for the state. The tool calls a prop of that name `stateProp` ([0200](decisions/0200-a-prop-called-state.md)). |

## Known limits the tool does not report

These were found by review or by probing. When they happen the tool says nothing, or says
something that does not fit, so they are written here. Some are what is left of a thing
the tool now carries or names.

### The interface

| What | What happens |
|---|---|
| A family written on a layer as a plain value, in a set drawn before `figma.fonts` named its stand-in (0268) | The layer keeps the family, and reads back as code's: "0 differ". Figma may list the family and draw no words in it (0267). Remove the set and draw it again. A family given through a token is put right by the next sync. |
| A family written on a layer as a plain value, where `figma.fonts` has Figma draw two or more families as the same one (0402) | The layer reads back as the last of those families in the table, so a set whose layer has another reads a change in Figma. Through a token it reads right. |
| A type written in the component's file that several of its props share, or that other components take from there | An edit made for one changes it for all. Another prop of the same component is passed on to the contract and Figma in the same run, without showing in the dry run; another component shows as changed in code on the next status. |
| The order of a box's parts (`z-order`) where the mount one of the parts is read from did not come back | `can't compare`: "it was not rendered this way". Until 2026-12-10 the order was told from the parts that were there, as if the missing one were not shown. A new contract then wrote that order down in its first look, read code again with the true/false props it had just drawn as variants, and ended with a conflict against code on a contract nobody had touched (seen on the second system: 75 of 1,090 combinations of one component). At the edge of a reach (0056), where a part a true/false prop shows is not held, the order of the box it is in is not held either. |
| A value code works out from where the component stands on the page (a list that takes its largest height from the room under it) | Read as it is in each mount, and the mounts stand one under the other: the same field reads 24px, 200px and 376px in three states. Nothing says so. |
| A folder of components that is a link to a folder (`src` linked from elsewhere) | The patterns of `code.components` find no file in it: the search does not follow a link. A file named on the command line is read all the same. Seen on 2026-12-10, when `dsc init` counted no file in such a folder. |
| A true/false prop that puts another element around the parts, or moves them to another box (`inline` on a text input) | In a new contract the prop is drawn as a variant ([0539](decisions/0539-a-text-that-changes-more-than-it-brings.md)), and the parts in the other box are parts of their own: each combination has the right ones, and what is changed on one is not carried to its twin. In a contract that has the prop as a property, its layers are shown beside the ones at rest. |
| An element a true/false prop brings that its styles do not display in the mount that brings it (a warning text that only shows inside a group) | It is no part, and the report names it: "an element has no part". Until 2026-12-11 it was a part shown by the prop, and since a layer that a property shows cannot also be hidden, the drawn set differed from code in every run. |
| A box that counts padding and border in its size and states less than they are (`width: 1px` with `padding-left: 10px`, the usual way to hide a label from the eye) | Read at the size the padding and border make it, which is what the browser lays out and what Figma keeps a frame at. Along a flex box it is `can't compare`, as before: "it states 1px and is laid out at 10px". |
| A union that also takes any string (`"a" \| (string & {})`) | A choice of the listed words ([0109](decisions/0109-words-or-any-other-text.md)); "Not carried" says it also takes any other text. With a number beside them (`"a" \| (string & {}) \| number`) it is read as before, and not carried. |
| A choice whose words include `inherit`, `initial` and `unset` (a CSS property handed through as a prop) | Not carried, by name: `a CSS property handed through, which only code can express` (0109). |
| A true/false prop with a third look: left out it is one thing, `false` another, `true` a third or the first again (`valid = null`, where only `valid={false}` is the error look) | Read as left out at rest and `true` where it is on ([0129](decisions/0129-a-default-of-nothing-is-no-default.md)). The look with `false` given is read to tell the default and for nothing else ([0279](decisions/0279-a-default-true-that-code-does-not-write.md)): it is not drawn and not said. Seen on the ninth system's Checkbox and Input on 2026-12-13. |
| A prop typed `any` by TypeScript itself (a component passed through `forwardRef` whose props have an index signature: the named props are lost on the way) | Not carried, by name: `typed any or unknown`. The component's options are then not in the contract, and its set has one look. Seen on the ninth system's Badge on 2026-12-13: its `type` of nine words. |
| A component with two fields, or one that moves the focus itself in a script | The focus state is shown on the first field ([0128](decisions/0128-focus-is-shown-on-what-can-take-it.md)). |
| A control that is a `button` in a box, with no role of a field (a switch drawn as a plain button in a `div`) | Its focus is asked of the box, which shows nothing: the set has no focus state. A button or a link in a component is taken for another control, whose state is its own (0128). |
| A component that cannot take the focus, in a system with a rule for everything that has it (`:focus-visible { outline … }`) | It gets a focus state with that rule's ring, which no person can bring about: the state is asked of the component's own element where it has no field in it (0128). Seen on the ninth system's Badge and Card on 2026-12-13. |
| Something a designer changes inside an instance in a set, past its properties (a layer in it shown, hidden or given another color, other words, a component in it at other options) | Not carried, and named by what was changed and on which instance ([0209](decisions/0209-changed-inside-an-instance.md)). A property on the component is the way to carry it. |
| The color around a component in another one ([0169](decisions/0169-the-color-and-the-size-of-an-icon.md)), where that component got its first drawing in the text color after the part was made | The part has no `color`, so a change of it on either side is not told: only the props and the states of a component in another one are followed as they come ([0490](decisions/0490-a-set-made-around-a-component.md)). Write `"color": "own"` into the part's styles by hand. |
| What a designer exposed of an instance in a set, so that it can be set on this component from outside ([0559](decisions/0559-what-can-be-set-on-a-component-in-this-one.md)) | In a new contract its texts are props of this component, kept in code. The rest is "Not carried": `"Btn" is exposed, so "Hierarchy" can be set on each Promo, and the component has no prop for it`. A contract that exists is told of the texts there too, and how it names a prop for one. |
| How large a set shows the stand-in of a slot that hugs | Under "Not carried", with the size ([0210](decisions/0210-a-slot-that-hugs-nothing.md)): the component makes the slot as large as what it is given, so its pictures look different by that. |
| A layer that is always shown in some variants and shown by a property in others | The contract says where: `"visible": { "prop": "badge", "always": { "type": ["badge"] } }` ([0216](decisions/0216-shown-by-a-property-and-always-in-some-variants.md)). So it does where the variants are those of a true/false property, and for a slot, which its picture then shows with its stand-in ([0232](decisions/0232-always-shown-by-a-true-false-prop.md)). Where no one option says it, or the contract is older, it is under "Not carried", told from Figma and from code. So is a layer in a set drawn before the contract said it, which still goes by the property: take that off it by hand. |
| A hand edit to a prop the contract only has because sync passed it on | Lost when the prop is taken back. |
| The side a passed-on value came from was not read | The contract is shown as the one that added it. |
| The contract edited by hand while sync waits for the plugin | Sync writes over the edit. |
| The resting state's variants deleted in Figma | Sync draws them again, as copies of another state. The row for it reads as a removal that waits for `--allow-delete`. |
| The default option of a variant property is one that is not carried | Its default reads as removed in Figma. Give the option a label of its own. |
| Two true/false properties, or two text properties, in Figma with the same label | The first one Figma lists is read and written to; the other is not carried. Nothing says which was taken. |
| A set that lacks some combinations, say an option a designer added on one variant only | The interface reads as complete. The look of the missing ones reads `can't compare`, and they are not drawn. The contract and a new component have them look as their options do elsewhere ([0551](decisions/0551-a-combination-the-set-does-not-draw.md)). In a component that exists, the look another option or a state gives stays there. |
| A set that grew | A set a person made is never shrunk or tidied. A new row of variants can cover what a designer put below any set. |
| Creating a set fails on a page the tool just made | The empty page stays. |
| The plugin's `id` in its manifest changes | Sets it made are no longer known as its own, so the loop cannot remove the ones its last run made. Remove them by hand. |

### The look, in code

| What | What happens |
|---|---|
| Two parts that both fill a box that hugs, beside a smaller part (0094) | Each hugs. The narrower one is narrower in Figma than in the browser, which shows where it has a background or a border of its own, or stands at the center. |
| A system rule for every child of a row (`> *`) that sets a size or a place, where the reader makes a box around an item (0301) | The reader's empty box takes the rule, and the box is read at that size. Rules that name a tag (`> div`) do not reach it. |
| Two parts both found by their place, neither with the words of a text prop or a drawing of its own, that meet on one element in some combination (0096, 0537) | Both read it, and its words or its fill are drawn twice there. |
| Two true/false props that each bring a drawing to one place, where both drawings have the same shapes, or a third one shows with both on ([0140](decisions/0140-two-drawings-at-one-place.md), [0452](decisions/0452-two-drawings-of-one-class.md)) | The two parts are not told apart: each is found on the drawing that is there. |
| One of several parts that are the same component, taken out in code ([0558](decisions/0558-counted-among-those-that-are-there.md)) | Nothing says which of them it was: they are counted from the first. |
| A part out of the layout with no side stated, in a frame a designer makes larger by hand | It has the place the browser gave it, in pixels from the top and the left ([0103](decisions/0103-a-part-out-of-the-layout-with-no-side-stated.md)), and keeps it. In code it would have moved with what stands before it. |
| A trim of a text's box on one side only, or to anything but the capitals and the baseline (`text-box: trim-start …`, `ex`) | can't compare, with the browser's words for it: Figma trims both sides to the capitals or not at all. Two empty elements that cut a line by another amount than a capital's height (more than a tenth of the font size off) are parts as before, and 0095 says what their gap is. |
| A trimmed text beside something higher in its line (an icon in a Button's words) | The browser lets it stick out of the trimmed line; in Figma the row hugs it and is that much higher. Not reported. |
| A trimmed text where Figma draws another font family than code (`figma.fonts`) | The text is as high as that family's capitals: the sixth system's Button is 1.5px lower in Figma (Inter's capitals are 0.73 of the font size, its own font's 0.78). Not reported beyond the line that names the font. |
| A token that an element of the component sets again for itself (the first real system gives a component its corners by setting the corner tokens again on the component's own element) | It is not known as a token there. A value that comes from it reads as its plain value, with no word that a token stands behind it. |
| The order of a prop's options, where code does not write them at the prop (a type worked out from a list elsewhere) | The options come in the alphabet's order ([0123](decisions/0123-options-not-written-out-are-in-the-alphabets-order.md)), which is not the order of the list (`lg`, `md`, `sm` for a list written `sm`, `md`, `lg`). The first of them is what a new contract takes as the default where none is found, and the order Figma's property gets. Until 0123 it was the order TypeScript holds them in, which changes with what else a run reads. Seen on the first real system, and on the eighth. |
| A default seen in the look (0055), in a component whose width by rule differs with the prop that is left out | The mount without the prop is held only against mounts of the same width, so the option at another width is not found, and the prop gets the word `none` beside it ([0263](decisions/0263-a-prop-left-out-is-an-option.md)). Not tried. |
| A default that depends on another prop (0090, 0119), where the component with every such prop left out looks like no option given alone and like no combination that was mounted (another of them is the theme's, or the combination is three or more props from the defaults seen, beyond the reach) | Each of them gets the word `none` ([0263](decisions/0263-a-prop-left-out-is-an-option.md)), and a new contract rests there. Nothing says that one may depend on another. |
| Several options that look the same where a default is seen (two names for one size, an option prop that is not used while two others are given) | The default of a new contract is the first of them (0119). They can differ in a combination that was not mounted. An option prop that changes nothing in any combination of the contract is not named: its variants are drawn alike. Seen on the eighth system's Button (`type`, with `color` and `variant` given). |
| A prop that, left out, looks like none of its options, where `none` is one of its words already | The contract has no other word for "left out": it rests at the first option, and the report's first lines say so and say to name the prop under `code.attributes` (0120). Without a word `none` the prop gets that word, mounted by leaving it out ([0263](decisions/0263-a-prop-left-out-is-an-option.md)). |
| A rule of the system that looks for the class names its own build gives (a base stylesheet that styles every link whose class does not start with the system's prefix) | The reader's bundle names the classes of a CSS Module its own way, so the rule takes hold where it should not. Seen on 2026-12-12 on the fifth system: its link's muted color read as no change ("muted: switching it changes nothing the look carries" was the one hint). A wrapper without that stylesheet read it right. |
| A default seen in the look, under a theme | What the theme gives is read as the option that looks like it (`indigo` for a color left to the theme's accent). Nothing says the default is the theme's. |
| A look that takes more props together than a contract reaches (0056) | It is not in the contract, and nothing says what was lost: the report gives how many combinations are held, not what the others would have shown. On the first real system the Button is held with two props together, and its color, variant and high contrast act as three. |
| A set with many combinations of what Figma alone has, under a contract with a reach | They are all held: the reach does not cut them. Past 6,000 combinations the component is blocked with the count, as without a reach. |
| A read from a Figma file whose tab is in the background, of a page the file has not loaded yet | Figma answers "Unable to establish connection to Figma after 10 seconds", and the report passes that on as `Figma could not read it`. Nothing says the tab has to be in view. Seen on the first real kit, which keeps each component on a page of its own. |
| A part a true/false prop shows, in a set the tool draws, in a combination at the edge of the reach | Its layer is drawn from what the rules say for it there, which nobody read. |
| A default that changes, in a contract that says how far it reaches | What is within reach moves with it. Not tried on a contract that has been agreed for a while. |
| A prop the contract keeps on one side (`only`, 0054), where the other side has one of that name | Nothing says so. In Figma the property is read as a new one, and its facts are left out of the comparison; in code the prop is left alone. |
| A state only one side has, in a contract that keeps props on one side | A state is on both sides or on neither: it reads as a difference, and sync would add it. |
| The first value a new contract takes from `code.width` (0050), in a combination only Figma shows | Not given: the first value goes where code's root fills, and code does not show that combination. Not tried. |
| The resting value of a prop, for a side that lacks the prop | The side is compared with the prop at its default, written or seen (0055), or at its first option where the contract has none. In a contract made before [0263](decisions/0263-a-prop-left-out-is-an-option.md), a prop that, left out, looks like none of its options rests at the first of them until the next sync, which takes the word `none` from code and rests it there. |
| A component that only looks right inside something else, in a setup file that names no wrapper (`code.wrapper`, 0053) | It is mounted bare. Every value that comes from a token the wrapper sets reads as if nothing was said, the contract is written from that, and the report counts it as match. Nothing says a wrapper is missing: the tool cannot know one is. Seen on 2026-12-08, before the key was there: a card whose contract has no padding, no corners, no fill and no outline. |
| A kit that keeps each component on a page of its own (the first real kit has 42 pages) | `dsc generate --from figma` reads the one page `figma.page` names, so such a kit takes a setup file for each page. A contract that is paired already is found on any page. |
| Two sets of one name on two pages of a kit, or two sets whose names give one file name (`Card` and `_card`) | The second is said to have a contract already, or its file is said to be taken. No contract is written for it, and nothing says the two are different sets. |
| A set's own default where the kit marks another (the first real kit marks code's default in the label, `soft ✦`, and stands another variant first) | The contract takes the variant Figma gives an instance first. The mark is read as part of the label and means nothing to the tool. |
| A property of a set and a prop in code that are the same thing under labels the setup file's `labelCase` does not give (`variant` in a kit where the contract expects `Variant`; an option written `soft ✦`) | At a first pairing they are two props: one reported as missing in Figma, one as only in Figma. The look is then compared over both. Each label has to be written into the contract by hand. |
| A kit whose variables name no token in their code syntax, in a setup that has no line for them (`figma.variables`, 0058) | A variable stands for its own name (`Spacing-4`), so no value that names a token in code (`space-4`) agrees with it. Each reads as a conflict, and a sync that writes would make a second variable beside the kit's. |
| A focus ring a kit draws as a true/false property | Read as a prop of its own, not as the state `focus-visible`. |
| A contract pasted in the plugin's window whose look has more than 6,000 combinations | Its look is not drawn, and the window does not say that the limit is why: a new set keeps its gray placeholders. Read from the code, not tried in Figma. |
| A value that is a sum over a token (`calc(var(--spacing) * 4)`, which is how Tailwind writes `p-4`) | Read as its plain value (`16px`), with no word that a token stands behind it. A token is known only where a value is the token itself. |
| The element a new component should be (a button, a link, a heading) | Not known: every box is the element `code.create.box` names, and every text the one `text` names. The report says so once, when the file is written. A person changes the tag; a part is found by its mark, not its tag. |
| A new component's events, its children, and anything else a contract does not carry | Not written. |
| A new component with more combinations than the reader mounts (6,000) | never written by the tool: a new component is written only in a run that read its look, and that look is never read. Write the component by hand and name it in the contract. |
| A run of `dsc sync --apply` that is cut short (the process is killed) between writing a new component and writing its contract | The file is left, and the contract does not name it. The next run says the file is there already, and what to do. A run that goes on, or throws, takes the file away again where the contract was not written. Once a contract that names the file is on disk the file stays, whatever the run does after that. |
| A token swap, in a look the reader does not render | A trial sees what the reader sees: the plain light look, at one width, in the states the reader forces. A declaration that was swapped because it gives the rendered look what was asked may also hold in dark mode, in a state the reader does not force, or for an attribute no prop sets. What the swap does there is not seen. (A place that holds only there is not swapped: its trial moves nothing, and it is named.) Read from the code, not tried. |
| A place the swap left because it could not be judged, on the runs after | It is named in the run that asks for the swap. Once code has followed in the places that could be judged, nothing asks any more, and later runs do not name it again. |
| A token swap in a stylesheet that something outside the project's TypeScript files builds on (a global stylesheet's `@import`, `composes ... from` in a file no project file imports, a path alias that gives the stylesheet another file name) | Not seen: the stylesheet counts as the component's alone, and what the swap does to the other user is not checked. |
| Two elements of one tag in a box, with no class, no words of a text prop and no drawing that tell them apart, of which some combination lacks one ([0537](decisions/0537-an-element-told-by-what-it-shows.md)) | They are told apart by their place alone, so a part can take the other's look there without a word. |
| A state styled on an inner element (a close button's own hover) | Not read. Hover and a press are forced on the component's own element and on the first field in it, and focus on that field, or on the component's own element where it has none ([0128](decisions/0128-focus-is-shown-on-what-can-take-it.md), [0378](decisions/0378-a-pointer-over-the-field.md)). |
| Two true/false props on together, neither drawn as a variant | Not read: each is switched on alone. What code shows only with both on has no part, and what looks different with both on is in no line. With one of them drawn as a variant both are read, and a new contract has a part for what they bring together ([0574](decisions/0574-what-two-props-bring-together.md)). That part goes by one prop: an error that code shows only beside a label is shown in the set with the label off too, unless the label is a variant. |
| A variant property a designer made for a true/false prop with other labels (`On`, `Off`) | Read as an enum with two options, so it is not taken for the prop, until a person writes the two labels in the contract, under `bindings.figma.values` ([0258](decisions/0258-a-switch-in-a-kits-own-words.md)). |
| A true/false prop that starts to change the look after its contract was written | Not turned into a variant by itself. It is named, and the line says what to write. |
| A value the browser itself supplies (a button's own padding or font) | A fact like any other. The contract records it, and Figma is drawn with it. |
| A component that changes itself after it mounts (an effect, a timer) | Read once a frame has passed with nothing changed in the page ([0293](decisions/0293-the-page-settles-before-it-is-read.md)), with its timers of two seconds or less run at once ([0329](decisions/0329-what-a-timer-brings.md)). What changes later is not seen. |
| A custom property the component sets on its own element or below it (`--btn-bg: var(--accent)`) | Not a token. A value that comes from it reads as the token it is made of (`accent`), or else as a plain value. |
| A token on a color that stands under a `filter` of colors ([0448](decisions/0448-a-filter-that-only-changes-colors.md)) | The color is told as it shows, and is a plain value. The layer in Figma does not follow the token's variable. |
| More than about 900 custom properties | A font weight token after the 900th is not named. Its values read as plain values. |
| A custom property made of bare words that is not a font | Typed as a font family. That only matters if a font family uses it. |
| A token of one kind used on a field of another | Not checked. |
| A custom property that is a whole number from 1 to 1000 and gives an opacity (`--opacity-full: 1`) | Typed as a font weight, so it is not named where it gives an opacity. The value is carried as a plain number. An opacity written as a percentage in a custom property is not a token either. |
| The gap of a grid that is not read as a row or a column | Reads `0px`. |
| Elements in the line, in a box that is no flex box, that break into two lines | Read as a row that does not wrap: in Figma they stay side by side. A flex box that wraps is carried ([0176](decisions/0176-a-row-that-wraps.md)). |
| A row that wraps and shares out the room in its lines (`space-between`), whose items miss fitting by less than its gap | Figma counts no least room between items it shares the room among, so such a row stays on one line there and breaks in code. The gap reads can't compare (`its gap is automatic`). |
| A row that wraps, higher than its lines need, whose items do not stretch | A browser shares the height that is left among the lines. Figma packs them at the top. |
| An item that stands in the middle or at the end of its line, in a row that wraps ([0566](decisions/0566-a-row-on-more-than-one-line.md)) | The room above and under it is that of the line it was read in. In a line that later holds a higher item it stands at another height. |
| White space next to a pseudo-element in a line | The browser gives no place for a pseudo-element, so the room is not found, and reads as none. |
| The gap beside an element that has no words with some option ([0437](decisions/0437-words-that-change-by-option.md)) | Code keeps it beside the empty element. In the set the text is not displayed there, and the gap goes with it. |
| Where a box with words in it sits on the baseline of a row | Figma puts a frame's bottom on the baseline. A browser puts the baseline of the words inside an `inline-block` there. With no padding under the words the two are one line. |
| Styles on parts of one text's words | Figma can carry them as ranges. Not built: replacing a text's words throws its ranges away, so such a text could not follow a property, and a range has no layer for the plugin's mark (tried on 2026-12-06). |
| Where the dashes of a border fall | A browser fits whole dashes to each side and starts again at each corner. Figma runs them around the frame. The lengths are the same, their places are not. They are the lengths Chrome draws; another browser has its own. |
| The dots of a dotted border | Square in Figma, round in a browser: round ends on a stroke inside a frame come out twice as wide and cut in half. On a border of 1 or 2 pixels they look alike. |
| Where two colors of a border meet at a corner, one of the two sides at most 1px wide (two wider ones are can't compare, [0045](decisions/0045-sides-that-meet-in-two-colors.md)) | A browser cuts the corner on the slant, and on a round corner carries each color halfway around. In Figma the band ends straight. |
| A border whose colors code cannot say (they differ both ways, or one is a color the tool does not read) | Named as a whole: its widths and its style read can't compare too ([0029](decisions/0029-notes-that-check-what-they-say.md)). A set drawn from nothing with such a border has no border in Figma, so each frame is smaller there by the border's widths. |
| A field code cannot say, on a part of a set that is drawn from nothing | The drawn layer has a value in Figma all the same: no border, or a place of its own (Figma holds a layer that is out of the layout to a side along each pair, at 0, also where the write named no side of that pair). The contract takes those values in the run that draws the set, and the run decides once more: it ends with can't compare, with code's reason, and code 0, as the next run does. So the contract can hold `top: 0px` on a part that code places by its left side alone: Figma's word, where code has none, and the layer is drawn at the top of its frame, not where code's flow puts it. Until 2026-12-10 the run ended with "Still differs: N values only in Figma" and code 1, and with a value that is not at rest (the place) every later run differed too; seen that day on two of the first ten real sets drawn. How a text looks where neither code nor the contract can say is no such value (0540): it is drawn as in the nearest combination that has a word on it, and the contract does not take it until a person changes it in Figma. Before, it was drawn in the style Figma starts a text in (black, 12px), and the contract took that. |
| A frame with a border in bands of color that a designer resizes | The bands keep their share of the frame until the plugin next writes to its set. The colors still read right. |
| A set a person made, or a tool-made set a person put into a frame or a section, that grows after a write | It stays where it is and can lie over what is next to it. Only a tool-made set on its page is placed again, and only once it lies over something. |
| A tool-made set a designer moved by hand, that grows over a neighbor | It jumps to the right of everything on the page. |
| A grid of one column that is higher than its rows need, because a neighbor is higher | A browser shares the room among the rows. It is read as rows as high as what is in them, from the top. |
| `justify-self` on one item of a grid of one column | Only whether the item stretches is read, not where it then stands across the column. |
| A grid's one `1fr` track with something in it that is wider than the room left | In a browser the track is never smaller than what is in it, and runs out of the box. In Figma a layer that fills is as wide as the room. (Of two or more such tracks, uneven ones are named, [0488](decisions/0488-lengths-as-the-browser-lays-them-out.md).) |
| A screen set to more contrast or less motion | Not pinned. A component that styles for either is read as the machine is set. |
| An option added in code and in Figma in the same run | Code's look of it counts as where code stands, so Figma's look of it wins where they differ. |
| `flex-shrink` at `0` or `1` | No line. `0` is what Figma draws: a layer that hugs or has a size does not get smaller with its frame. `1` is what every element has, and shows only in a box that is too small for what is in it: there a browser makes the items smaller and Figma lets them stick out. |
| Text styles with no field and no line: two decorations on one text (a line-through from the element above and an underline of its own read as the underline), `overflow-wrap`, `text-justify`, `hanging-punctuation` | Not read. |
| Box styles with no field and no line: `list-style-image`, `list-style-position`, `forced-color-adjust`, `box-decoration-break` by its name (the pieces are named) | Not read. |
| What moves over time or with the pointer: transitions, animations, `cursor` | Not named. An animation is read where it ends, an endless one after one turn ([0264](decisions/0264-an-animation-rests-where-it-ends.md)), but for two things: a line whose dashes it changes has those of the middle ([0319](decisions/0319-a-spinner-halfway-through-its-turn.md)), and an element that is clear at rest and that it never makes clear stands as in its last frame ([0388](decisions/0388-a-loader-never-gone.md)). |
| A component that fills and has no width declared, as Figma has it | Whatever size the variant has agrees with `fill`, so a width a designer gives it is never reported. With a width declared (`shown-width`, 0050) it is reported and carried. |
| A look that changes with the width, when a designer's width arrives (a title that breaks into two lines at it) | Reported as `Changed in code; sync writes ... to the contract and Figma`, though nobody changed code. The contract and Figma take what code shows at the new width, in the same run. |
| A width under the least width Figma has for a variant's own frame | Asked for 24 on the loop's Alert through the plugin, Figma gave 45; with a variable of 24 bound to the width it kept the variable and drew the frame 45 wide (both seen on 2026-12-07). 45 is that Alert's paddings and borders; one case, the rule is not known. The stand-in for Figma in the tests takes any width. With the variable, status named the Alert as 45 wide in a box of `{space-6}`, in a run that wrote nothing. Read and not run: a contract that declares a plain width under the floor is drawn at the floor, and the next run carries the floor to the contract as a designer's width. |
| A variant a designer sets back to hugging, or to fill its set, on a root with a declared width | Drawn at the width again by the next sync, with `Changed in the contract` in the report, though nobody changed the contract. A size word is never taken as the designer's wish there: it says nothing of a width. Seen for hugging; `fill` for a variant's own frame is held by tests that set the reading by hand. |
| Other pseudo-elements (`::selection`, `::backdrop`; `::marker` beyond the line that names a list item's marker) | Not read. (A placeholder is a part since 0166; a first letter in styles of its own is named, 0375.) |
| An element or a pseudo-element that is only there in a state (a focus ring of its own) | A new contract has a part for it, not displayed in the other states ([0178](decisions/0178-a-part-that-a-state-brings.md)). A contract that exists gets one where the element came into code after the sides last agreed ([0472](decisions/0472-the-parts-follow-codes-elements.md)). For one that was there before, a person writes the part or the contract is made again. |
| Spaces in a pseudo-element's words that a browser folds into one | Kept as written. Figma shows them all. |
| An underline that runs on through the room between the words and a pseudo-element | In Figma each text has its own underline, and the room between has none. |
| `content` on an element that shows none (`img`, `input`) | Read as if it were shown. |
| The room a line of words keeps above and under one box or drawing that stands alone in it | The padding of a box around the item, in a new contract ([0218](decisions/0218-the-room-a-line-keeps.md)). So is an element that is no box of its own and has only boxes in it (a label around a switch). Beside a block it is more of that box's margin ([0511](decisions/0511-the-room-a-line-keeps-beside-a-block.md)). It is measured in the component's font: where the machine does not have it, the number holds within a pixel, and "Not carried" names the font. A contract made before has no such box, and its set is lower by that room. |
| Words smaller than the line they stand in, over several lines | They stand at their own line height in Figma, where a browser stands each at the height of the larger line. On one line the room above and under them is their box's ([0564](decisions/0564-small-words-in-a-line.md)). |
| A line of items of different heights, or with words of different sizes, in a `button` that is higher than the line ([0445](decisions/0445-a-button-centers-its-line-of-items.md)) | In Figma each stands in the middle for itself. A browser keeps them on one baseline and centers the line as a whole. |
| A slot whose stand-in in the set has a size of its own | The fact says `own` ([0210](decisions/0210-a-slot-that-hugs-nothing.md)). The pictures show the slot at the set's size, so that what is around it is held ([0225](decisions/0225-a-slot-in-the-pictures.md)). |
| A component placed against the window (`position: fixed`) | Its set is as large as what is in it, and the pictures show the component at that size. A combination in which it shows nothing has no picture ([0228](decisions/0228-a-component-that-covers-the-page.md)). |
| Words in a font one side does not have | The pictures ask whether each run of words is there ([0266](decisions/0266-words-that-are-missing.md)) and, for one that begins its row, whether it begins where the browser's does ([0351](decisions/0351-where-words-begin.md)). Its letters are not held against each other. What stands after it may stand further along by as much as the words may be wider: a gap there that is wrong by a few pixels shows in the facts alone ([0226](decisions/0226-what-wider-words-push-along.md)). |
| The ring a browser draws of its own around what has the focus (`outline: auto`) | Named once for each part under "Not carried" where the component has a focus state, and left out of the pictures: it is not the component's ([0222](decisions/0222-the-browsers-own-focus-ring.md)). |
| A circle drawn in part with a dash and an offset (a spinner's arc) | Drawn as the arc it shows ([0220](decisions/0220-a-ring-drawn-in-part.md)). A circle in several stretches that start at an offset is drawn from its start, and the report names it. |
| Two parts in the flow whose `z-index` puts the later one under the earlier | They keep the order of the elements. Where they overlap (a gap or a margin under zero), the later one lies over the earlier in Figma. |
| Which lies over which among elements deeper down | Each box orders its own parts. In CSS an element with no stacking context of its own lets what is in it mix with what is around it: a part with `z-index: 2` inside one box can lie over a part of the next box. |
| Some of what makes a browser draw an element over others that come later: `clip-path`, a mask, `will-change: opacity`; an opacity, a transform or a filter on an item that stands in a box for its margin | Not counted in the order. Opacity, a blend mode, a transform and a filter are, on any other element ([0434](decisions/0434-what-is-faded-or-moved-lies-on-top.md)). |
| A contract that puts two parts that are in the flow in another order | Figma moves the layers, so they also change places in the layout. Code is told to change the order by hand. |
| A layer that is no part of the contract, between layers that are | Keeps its place when the tool puts the others in order, so it can end up over or under another part than before. |
| A part out of the layout that lies over the box beside it, and under something in that box | Drawn over both. Figma draws a frame with all that is in it. |
| A part that lies over the border of its box, read from a designer's set | Carried since [0217](decisions/0217-a-clip-at-the-outer-edge-of-a-border.md): a new component's box is clipped along the outer edge of its border, as Figma clips. Not where the box has a shadow around it or an outline: there the part is cut off at the inside of the border, the facts agree, and the pictures (0162) show it. |
| A border a designer drew outside the frame on one side only (the bar of a quote) | Read as a border, which makes the component's box wider by it. It looks the same, moved by the width of the bar. Named under "Not carried" (0189). |
| An outline that lies inside a box that clips (a distance below zero) | Drawn under the parts, because the outline is under the mask. A browser draws it over them. |
| What a designer changes about the layers the plugin makes, other than the way a frame clips (the outline moved over the mask, the shadows' rectangle moved or recolored) | Not looked at. |
| Where a box that clips cuts off | In Figma at the outer edge of the frame with "Clip content", and at the inside of its border with the mask ([0318](decisions/0318-a-mask-inside-the-border.md)). In code at the inside of the border, or, with `clip-path: border-box` (0217), at its outer edge. The facts do not say which of the two it is. The pictures show it. |
| `overflow` that scrolls (`auto`, `scroll`) | Read as `hidden`. A scroll bar is not drawn, and a gutter kept for one (`scrollbar-gutter`) takes no room and is named as not carried ([0410](decisions/0410-a-gutter-kept-for-a-scroll-bar.md)). |
| A gutter kept for a scroll bar on what a stylesheet puts before or after an element's content, or one that comes only once a script has seen the component's size | Read as the machine has it: 15px of room on a machine that always shows scroll bars, none on one that shows them only while scrolling (0410). |
| A `select` or a text area the browser draws itself, with no width in its styles | Drawn by the machine's scroll bars: where they are always shown the `select` is 4px wider and the text area 1px narrower (seen with Chrome 159 on a Mac). The tool reads the size the machine gives, so one component can read two widths on two machines. With a width in its styles it reads the same on both (0410). |
| `overflow` on a text that is not cut off with an ellipsis | Not read. |
| A designer turning on "Clip content" on a frame whose shadows are on the rectangle | The contract takes `hidden`. Until the tool next writes that frame, the shadows are cut off in Figma: they are still on the rectangle, inside the clip. |
| An inner shadow in a box whose border is not as wide on all four sides | In Figma it starts at the outer edge of the frame, under the border, and in CSS inside the border. With one width all around the tool adds it ([0165](decisions/0165-an-inner-shadow-starts-inside-the-border.md)). With sides of their own widths it does not, and the shadow looks thinner in Figma by the width of each side. |
| A set the tool drew before `overflow` was carried, with a spread | Its frame clips, so it reads `hidden` where code says `visible`. The next sync stops it clipping and moves the shadows. |
| `position: sticky` | Read at the place it is laid out in ([0515](decisions/0515-what-sticks-stands-where-it-is-laid-out.md)). Where it stands once the page is scrolled is not in the set. |
| A look the reader never brings up: a state it does not force (`:focus` without `:focus-visible`, `:placeholder-shown`, `:indeterminate`, `:disabled` under a prop that only sets `aria-disabled`); an attribute or a class the component sets by itself on a pointer or from its own state (`data-highlighted`, `aria-expanded`, a hover class from `onMouseEnter`); a width it does not render at (`@media` below 1280px or in portrait, `@container`); an open `<dialog>`'s backdrop | Not seen, so no line can name it. The look is the one at rest in a window of 1280 by 800. |
| Viewport units (`100vh`, `50vw`, `2vw` in a `clamp()`) | Read as the pixels they come to in the reader's window: `100vh` reads `800px`. The styles' own unit is not in what the browser computes. |
| `ch` and `ex`, in a font the machine does not have | A length in them is counted from the letters of the font that stood in, before the reader sees it, and reads as plain pixels. |
| The arrow a browser draws in a `select` | Not in the look, and not named. |
| A check box or a radio button the browser draws itself, in a dark scheme or in another browser than Chrome | Drawn as Chrome's light look has it ([0276](decisions/0276-the-browsers-own-check-box.md)). |
| A property that is handed down, set above the component (on `body`, by a reset) | Named on the component's own element, in every component: it starts there as far as the reader sees. |
| The words of a pseudo-element, in how far what is in a part runs past it | Not counted: the browser gives no place for a pseudo-element. A part that hugs and is narrower than those words reads `hug`. |
| A part that reads `hug` for its height and is lower than what is in it; `height: 100%` with nothing to take the percent of | The first is not held against the layout: a line of text is often a pixel higher than its line height. The second reads `fill`, and the box hugs: both come to the same height. |
| What is in a `display: contents` element | Read as lying in a box, with the sizes that gives. The element itself is named. |
| A page written right to left | A browser then leaves out `left`, not `right`, where both are stated with a size. The tool leaves out `right`. |
| A contract that gives a part both sides of a pair and a size in pixels | Figma holds the layer on both sides, so its size reads `fill` and differs on every run until one of the three is taken out. |
| A contract that gives the component's own part a distance on a side | Never written: a variant has no place of its own. It differs on every run. |
| A state that only changes a scale or a shift by `transform` that is not carried ("Named gaps" lists them): a button that shrinks as it is pressed | Not counted as a state. Content that is read at the size it is seen at ([0459](decisions/0459-content-at-the-size-it-is-seen-at.md)) and a shift that is read as margins ([0439](decisions/0439-a-shift-in-the-flow-is-margins.md)) do count. So do a turn of a box or of a drawing, and a move of a part out of the layout, whose sides say it (0433). |
| An element taken out of the flow or put back in it after the contract was written | The four sides change like any other value. The layer keeps its place among its siblings. |
| A designer giving a frame a border, or taking it away, in Figma's own panel | The layers placed against that frame do not move, and their distances are from the inside of the border. So each reads one border width off, as if the designer had moved it. |
| `white-space: nowrap` with no ellipsis | Named as not carried, on the part where it starts. In code a text that is too long then stays on one line and runs out of its box, or is cut off with no ellipsis. In Figma a text whose width is `fill` or pixels wraps. They look the same until the text is too long. |
| Parts that fill one box and come out even with the words the reader mounts | Read `fill`. Items that grow from what is in them (`flex-grow: 1` with no basis of 0) come out uneven with other words. The reader sees one set of words, at one width. |
| A text cut off after one line with an ellipsis that is narrower than its words (a flex item that shrinks, a letter in a circle) | Its width is the pixels the browser laid it out at ([0118](decisions/0118-a-text-cut-with-an-ellipsis.md)), so the layer ends in the ellipsis where the browser's does. It is the width of the mount it was read in: in a wider row the layer does not follow. Any other part narrower than what is in it is can't compare. |
| A text cut off after one line by a count (`-webkit-line-clamp: 1`), in a component that exists | Reads `1`, as a text kept on one line that ends in an ellipsis does (`white-space: nowrap`). The two cut at different places: the first at the last word that fits, the second, as Figma does, at the last letter. The facts agree, and only the pictures can show it ([0430](decisions/0430-one-line-ends-in-an-ellipsis.md)). |
| In a new component's stylesheet, a box that holds an out-of-flow part | It gets `position: relative`, also where it is itself a part among others. Nothing the tool reads changes with that. A `z-index` on a part makes it a layer of its own for what is in it. |
| A picture's file named in the contract after its component was written | The stylesheet is not written again: it is written once. The path stays in the contract while its hash is the contract's, and code's `By hand` line names the file. |
| A path in the contract for a picture code does not show, whose file is not there (a person's slip, or a file deleted after a conflict was settled against code) | The path stays, and the `By hand` line names a file that is not there. Nothing checks it, but for a new component's stylesheet, which says so. |
| A text that hugs and runs out of room | In code it wraps, or shrinks and is cut off. In Figma a text that hugs is one line, and its frame grows. |
| A text that is cut off, in a variant whose own frame hugs | Not cut off in the drawn variant: the frame is as wide as the words. It is cut off in an instance that is made narrower. In code the component is as wide as the place it is put in. |
| A line break, or blanks in a row, in a text | A new component's stylesheet keeps them (`white-space: pre-line` or `pre-wrap`, [0553](decisions/0553-line-breaks-and-blanks-in-a-text.md)). In a component that exists they show where its own styles keep them. A blank at the end of words that hug or stand in the middle takes room in Figma, and none in code. |
| A border or an outline of a width between two halves of a pixel (0.75px) | A browser rounds it down to half a pixel. The width the styles state counts as well as the one that is drawn ([0555](decisions/0555-a-hairline-between-two-halves-of-a-pixel.md)), so 0.75px in code agrees with a contract that says 0.75px and with one that says 0.5px, and nothing says which of the two the styles have. |
| A border or an outline of a width such as 1.2px, when its contract is made ([0489](decisions/0489-what-a-browser-makes-of-a-value.md)) | The contract says 1px, as the line is drawn on nearly every screen. |
| `text-overflow` with other words than an ellipsis, a fade | Not read. |
| Where a repeated picture starts | Not read. Figma starts a tiled one at the top left. |
| Which picture a browser picks from `srcset`, `picture` or `image-set()` | The one the reader's browser picked is carried. |
| A picture a contract names that neither code nor Figma has | Figma cannot be given it: the plugin refuses the change, by the picture's hash. |
| A gradient that fills a box with a border | In CSS it covers the box inside the border, and starts again under the border. In Figma it covers the whole frame. |
| A gradient in the letters (`background-clip: text`) | `background-clip` is named under "Not carried", and the gradient is read as the fill of the box: the set has a box with a gradient. |
| Two colors of different opacity next to each other in a gradient that a designer draws, neither of them none | Code gets the two colors, and a browser mixes them differently on the way from one to the other. The picture check says so where it shows. |
| A gradient that a browser mixes another way than Figma: in oklab, as Tailwind's are, or between two opacities ([0489](decisions/0489-what-a-browser-makes-of-a-value.md)) | The contract and Figma have more colors between two of its own, so that it looks the same. A designer who changes one of its own has those between to change too, and the change is by hand in code. The colors between are plain, also between two that are tokens, so in another mode they stay as they were made ([0587](decisions/0587-a-token-in-a-gradient.md)). |
| A frame with a gradient that a designer resizes in Figma's own panels | It keeps its fill. A gradient at an angle that is not straight up, down or sideways then stands at another angle, and reads as changed. A line to a corner and a gradient around the middle stay right. |
| A gradient a designer draws from corner to corner | Reads as an angle in degrees, true for the size the frame has. Code gets that angle, and the two are the same picture only at that size. Only a corner the tool wrote reads as the word. |
| A resting value a person writes for a field that no side has ever agreed on (a `gap` of `0px` on a box neither side can read a gap from) | Left out the next time the tool writes the contract, and then read as not said. A value that is not at rest is kept. |
| A contract whose last agreed copy is lost | Every field its parts leave out has no value, and the sides fill it again. Where code and Figma then say different things, it is a conflict. |
| A contract in the long form, with every resting value written out | Means the same. It is written short the next time one of its values changes, and not before. |
| A corner in percent on a box whose size comes from what is in it | Carried as the pixels it has with the text the reader mounts. With other words in it the box has another size, and the corner in Figma stays as it was. |
| A token that holds a percent, on a corner | Not named. The corner is carried as its pixels. Figma has no variable that could stand for a percent. |
| A change to such a corner that starts in Figma or in the contract | Code gets pixels, where it said a percent. |
| A corner in percent in a page that is written top to bottom (`writing-mode`) | The width and the height are taken for each other. A corner with one share (`50%`) still reads right. One with two (`50% / 25%`) can read as round when it is not, or the other way. |
| An icon the tool drew before it kept a note of the shapes ([0461](decisions/0461-a-drawing-is-known-by-its-shapes.md)) | A person's change of its shapes is not seen until it is drawn again. |
| A drawing whose shape is written another way and looks the same: another path, a circle as a path ([0425](decisions/0425-drawings-are-held-by-what-they-draw.md)) | Reads as another drawing. Nothing reads a path. |
| A drawing with a picture in it (`<image>`) or with words (`<text>`) | Figma's import leaves a picture out. Of words it makes a text and keeps their paint. Their font is written on them ([0429](decisions/0429-a-drawing-with-rules-of-its-own.md)); whether Figma draws them in it was not tried. A `use` on a symbol inside the drawing keeps its paint, and `preserveAspectRatio` is kept: Figma's import follows both (tried 2026-12-07). A shape used from outside the drawing is in its markup ([0369](decisions/0369-a-shape-used-from-elsewhere.md)). |
| A color in a drawing that is not the text color | A plain value inside the markup. A token that gives it is not named. The color `#010203` stands in for the text color while Figma imports the markup, so a shape that really has that color would take the text color. |
| A table with a cell that takes several rows; a cell's width when the table is resized in Figma | The first reads can't compare. A cell has the pixels it has at the table's declared width ([0414](decisions/0414-a-table-is-rows-of-cells.md)). |
| A component that renders a fragment; a backdrop drawn beside its dialog | Only the first element is read, and for one drawn elsewhere in the page the first that holds something ([0412](decisions/0412-what-is-drawn-elsewhere.md)). |
| A prop the reader does not carry that the component needs to render (a function, an object) | Not passed unless `code.samples` gives it a value, so the component may throw, which is reported, or render less, which is not. |
| How the two draw letters | Chrome draws the same font a little heavier than Figma at the same size and weight, most of all light letters on a dark fill. Seen by eye. While the pictures are taken the browser draws them the thinner way ([0190](decisions/0190-letters-as-thick-as-figma-draws-them.md)), so no line says it. Still so with both sides drawing the same file (looked at again on 2026-12-07, with the font the fixtures ship): it is how each draws letters, not the font. |
| Two files of one family: the font Figma draws a family with is another file than the one code ships or the machine has | Nothing says which file a side drew, and the width of a text that hugs is not compared. Seen on 2026-12-07: Figma draws "Inter" from a copy of its own (Inter 3 by its style names; its widths are those of 3.19), and Chrome drew the fixture with the Mac's Inter 4.001. At 14 px the semibold was up to 1.6 percent wider in Figma, the regular up to 0.8 percent narrower, the medium about the same; at 16 px another 0.7 percent, because Inter 4 has an optical size and Inter 3 has none. The Toast's long title was 2.5 px wider, and of 32 paragraphs in a box 288 px wide one broke into another number of lines. With a font both sides take from the same file none of 24 did. The fixtures now ship Inter 3.19, so their two sides draw the same letters; a system whose Figma font and web font differ still gets no word. |
| An optical size that the browser chooses by itself (`font-optical-sizing: auto`), in a font with that axis ([0443](decisions/0443-the-other-axes-of-a-font.md)) | Not read. The letters can have another shape and width in Figma. |
| A font with serifs, or one with letters of one width whose name does not tell (Hack), in the stylesheet of a new component ([0446](decisions/0446-a-part-that-fills-has-no-least-size.md)) | Its name is followed by `sans-serif`: a contract does not say which kind a font is. Where the font is not there, the words have no serifs. |
| The size of a text box that hugs, in Figma | Figma rounds it up to a whole pixel, so each such text is up to a pixel wider than in the browser, and so is what hugs around it. A text that fills is not rounded. |
| The letter spacing after the last letter | CSS adds it after every letter, Figma not after the last. A text with letter spacing is one spacing narrower in Figma (the Badge's capitals: 0.5 px). |
| A long run of letters, even from the same file | Of 15 strings tried in Figma in a font both sides take from the same file, 4 came out one pixel more than the browser's width rounded up (a title of 44 letters, a hundred of one letter). Under a pixel. Kerning and ligatures agree. The rule was not found: "each letter's advance taken up to the next hundredth of a pixel" fits all 15, and may be chance. |
| An italic (or a weight) the family has no file for | The browser slants the upright letters, or thickens them, by itself. Figma has a real italic for its own fonts, so the letters differ in shape. Nothing says it: the question about fonts the machine lacks is asked of the family, not of a style. So a family the page declares is not named either while one of its fonts came and another, which the words need, did not. Seen on 2026-12-07 with the Mac's Inter, which has no italic; the fixtures ship one now. |
| A picture's path where the project's source folder is a link | The bundler follows the link, so the contract names the picture by the link's target, which can lie outside the project and hold a person's home folder. A contract written in a real folder and then read through a link has that path written anew by sync. |
| A part that is hidden in some combinations | Where a side hides it, nothing of it is compared there but that it is hidden ([0419](decisions/0419-what-is-hidden-says-nothing.md)). Where code shows it first, sync writes only its `display` to Figma. An old value the layer still has then reads as a designer's change. |
| A built stylesheet that is older than the components (a class added and no build after it), where git does not pass over the stylesheet, or there is no git | The class has no style, which reads as the style being gone: "code has 0px", and sync writes that to the contract and to Figma. A stylesheet git passes over is held against the scripts of the component ([0073](decisions/0073-a-built-stylesheet-older-than-a-component.md)): there the look is not read and the report says to build. A committed one, or one in a folder with no git, is read as it is, but where a class of a form named in `code.classes` has no rule in it: then code's look is not read, and the report names the class ([0527](decisions/0527-a-class-the-build-makes.md)). Seen on 2026-12-11 on the first Tailwind project. |
| A stylesheet a library writes at build time from what the project's pages use (Panda CSS; the fifteenth system, 2026-12-13) | A variant no page uses has no rule. The reader mounts it, reads the bare element, and the set is drawn that way with "all in agreement": the first Button read had a layout and a transparent background and nothing else. The tool cannot tell a variant with no styles from one that is meant to be bare. The guide says to have the library write every variant (`staticCss: { recipes: "*" }`). |
| A setup file without `code.styles` while the styles use the tokens | The tokens are undefined in the page, so the browser falls back: zero paddings, no fill, black borders. That is read as the look, and nothing says a custom property was undefined. |
| A number typed into a Figma field that is bound to a variable | Figma may bind a variable whose name matches what was typed (6 becomes `space-6`, 24px). The tool reads the token it finds, which is right, but it is not what the person meant. |
| Text that runs right to left | `text-align: start` and `end` are read by the direction, and a row's direction reads can't compare. Where a column's items stand across it, and a grid, are read as written left to right. |
| A press with hover | A press is read with hover on as well, so `active` is a state only when it changes something hover does not. |
| A state a script marks with an attribute (`[data-hovered]`, `[data-pressed]`, `[data-focus-visible]`; the fourteenth system, 2026-12-13), in a setup that does not name the attributes | The reader forces the pseudo-classes and no script runs, so no rule is met: the contract has no state and the set is drawn at rest, with no line that says a state is missing. `code.states` names the attributes ([0144](decisions/0144-a-state-a-script-marks.md)); nothing tells a person the key is needed but the guide. A class a script adds is not set. |
| A font family that is the system's by a word of its own (`ui-sans-serif`, `-apple-system`, `system-ui`) | Read as what the browser shows in its place, and never called lacking ([0229](decisions/0229-a-word-for-the-systems-font.md)). Figma needs a family named for it under `figma.fonts`. |

### The look, in Figma

| What | What happens |
|---|---|
| A component whose own box is no row and no column in code (words that run around a float), once drawn | The variant's frame has no auto layout, so its layers stand one on another at the top left. Every report after it counts their sizes and places as differences ("Changed in the contract; sync writes \"auto\" to Figma") and says `dsc sync --apply` settles them. It does not: Figma takes no "auto" and no "hug" in a frame with no auto layout, and the same lines stand after every write. The report's first lines do not say why; "Can't compare" does (`its layout is not a row or a column`). Words that run around a float and go on under it are this case ([0522](decisions/0522-floats.md)). |
| A token with a dot in its name (`--space-0\.5`), as a variable's code syntax (0137) | The syntax is `var(--space-0.5)`, which is no valid CSS: a stylesheet writes the dot with a backslash before it. The tool reads and writes it the same way; a person who copies it out of Figma adds the backslash. |
| A box with no background whose shadows are on the rectangle (0132) | The rectangle has a color at 1%, black where the frame has none: the inside of the box is a hair darker than what is behind it. |
| A set whose top layer is not what code calls the root (a column with a label above the control) | The two are compared as if they were one thing, and the parts under code's root read `Figma has no layer`, until a person names the layer that is the root, in `bindings.figma.layer` on the root part ([0254](decisions/0254-a-root-inside-the-variant.md)). A variant that does not have that layer reads can't compare. |
| A part whose layer is named by a path (0059), where the layer is not there: a new set, a new variant | `Figma cannot follow yet`: "its layer is named by a path ("wrap/label"), and the tool makes no layer at a path. Draw it in Figma first". The part, and the parts under it, are not drawn. |
| A part whose layer's own name has a slash in it (a kit's `Icons / check`) | Read and written as that layer, where a layer under the layer of the part above has the whole name. Where none has (a variant that is still to be drawn), the name is taken for a path, and the line above says the tool makes no layer at one: the tool never makes a layer with a slash in its name. |
| A state code has and a set does not draw (a kit with no `focus-visible`), where the set is not the tool's to write to | `can't compare`, every value of every combination in that state: "Figma has no variant for this combination". The line that the state is missing is under "Differs", as something sync would settle by drawing it. A prop or a part can be kept on one side (0054, 0057); a state cannot. At least 33,000 values against the first real kit. |
| Two options that each have a word on one value, where the set does not draw the two together ([0551](decisions/0551-a-combination-the-set-does-not-draw.md)) | The first of the two in the contract has the say there. |
| A contract paired by hand with a set, in a system whose Figma file is not the tool's to write to | `dsc sync --apply` would write to the file, so what the sides agree on is never recorded, and values the pairing brought in stay "only in code". Reading code alone first (a setup file with no `figma.file`) records them. 18,564 values against the first real kit. |
| A part one side draws as many pieces and the other as one (a spinner of twenty elements in code, one instance in the set) | Kept in code (0057) it is not compared at all. Nothing says the two are the same thing. |
| A new component written from a contract (0039) that keeps a part in Figma | The part gets an element like any other. |
| A run in which Figma could not be read | The line saying so is first under "Needs attention", but the counts under "Facts" are then the contract against code alone and look like any other counts. Seen on 2026-12-09: a Card read as "0 differ" while its page in Figma had not loaded. |
| A part renamed in the contract | The tool draws a second layer under the new name, and the old layer is listed as no part of the contract. Name the old layer in `bindings.figma.layer` to keep it. Renaming a part and changing its look in one edit gives conflicts; sync once in between. |
| A layer renamed in a set a person drew, before the tool ever wrote to it | Found by name only, so it is lost. Where the sides had agreed on it, its part reads as taken out, and the contract and code are to hide it ([0469](decisions/0469-a-layer-taken-out-of-every-variant.md)). The report lists the layer under its new name as one with no part ([0471](decisions/0471-layers-added-and-components-swapped.md)). Give it its old name back, or write the new one in `bindings.figma.layer`, before the next sync. |
| A part out of the flow that one pair of sides holds while the contract leaves the other pair at `auto` (`top: 4px` with `left` and `right` at `auto`), written by hand | A layer out of Figma's layout always stands somewhere, so its place along the other pair reads as a distance (seen in Figma on 2026-12-06). The run of sync that draws the layer puts that distance into the contract, where the contract says nothing there. Paste takes nothing from Figma: the distance differs from `auto` at each Paste, and the window says which side it is. |
| A picture tiled at another size that is then changed to cover or fit | Carried: the scale Figma keeps in the paint counts only for a tile. Seen in Figma on 2026-12-06: a tile at 50% changed to Fill keeps `scalingFactor: 0.5`, and reads `cover`. |
| A marked layer renamed to the name of another part that has no layer yet | Taken for both parts. |
| A set made by the Stage 1 build (gray boxes without the not-drawn mark) | Read as a designer's drawing, not as something still to draw. |
| A designer's edit to a copy the tool made and has not drawn yet | Drawn over without a word. |
| A layer's link to its text property, where a designer takes it off | Nothing says so: the text keeps the words it has in each variant, whatever the property says. A layer tied to another property is followed ([0477](decisions/0477-a-layer-tied-to-a-property.md)), and one whose true/false property was taken off has a line under "Not carried". |
| A value code has plain and the kit as a variable, where the two are worth the same (a corner code computes with `max()` that the kit has a variable for) | A match where code has no token of the variable's name, said once under "Not carried" ([0061](decisions/0061-a-variable-compared-by-its-worth.md)). Still a conflict where code has such a token (a corner code computes to `9999px` that the kit binds to `radius-full`), where the worth is another, and the other way round (a token in code, plain in the kit). Against the first real kit on 2026-12-10, of 41,023 values that differed: 6,360 became a match, 345 of the same worth stay a conflict because code has the token, 5,664 are a variable of another worth, and 3,649 the other way round were not counted for their worth. |
| An outline code draws as a shadow of one spread and no blur (`inset 0 0 0 1px`) and the kit as a stroke | Several conflicts for one line: code's shadow against none, and the stroke's width, color and place against none. The stroke reads as an outline where it takes no room in its layout, and as a border where it does ([0191](decisions/0191-a-border-that-takes-no-room.md)). |
| A variable that is another value in another mode (a kit's accent), named for a token that is not (`figma.variables`) | The line is true in one mode. With that mode named in `code.modes` the value differs there and "Tokens" says so (0161); else nothing does. |
| Two variables that stand for one token | Both read as the token. A write binds to the one in the collection the setup file names, or else to the first in the file's list. |
| A family named as a stand-in in `figma.fonts`, used as itself too in the same system | Read from Figma it is taken for the family it stands for, so the text that really is in it differs. |
| The line `created variable ... = ...` for a family's token with a stand-in | It prints code's family. The variable in Figma holds the stand-in. |
| A paint bound to a color variable, at an opacity that is neither full nor the variable's own | Reads as its plain color at that opacity: a designer changed it. |
| A text a designer binds to a see-through color variable | Figma leaves the text's paint at full opacity, and a text shows at its paint's, so the words stand stronger than in code. What the plugin binds itself gets the variable's opacity ([0163](decisions/0163-words-in-a-see-through-color.md)). Both read as the token, and only the pictures show the difference. |
| A frame that hugs and has nothing in it | Figma keeps it at the size it was made at, 100 by 100. So code never says "hug" for a box with nothing in it (a field to type in, an empty element held open by its padding): it reads the size the browser laid it out at, and Figma gets that. Seen on 2026-12-10: a first `<input>` was drawn 100 high where the browser shows 38, and the report said 0 differ. An element in the line with nothing in it still reads "hug". A frame the tool makes starts at no size ([0083](decisions/0083-a-new-frame-with-nothing-in-it.md)): where code cannot state the size of a box with nothing in it (a bar's fill at `0%`), the box is drawn at none, not at Figma's 100. A set drawn before 2026-12-12 keeps such frames at 100, and its report says `Changed in Figma`: remove the set and draw it again. |
| A part a true/false prop shows, which its own styles hide as well | By `display: none` in some variants it is drawn with no property there, and hidden (0236). By a largest height of 0 it differs in every run: Figma takes none, so it reads "none". Nothing says that Figma cannot have it. Seen on 2026-12-10 on the second system's radio button, whose warning text is in the page and shown only by a rule of its group. |
| A look that code picks by what a text says (an avatar that sets two initials larger than a longer text; a round tag that is a circle around one letter) | Read with the words the contract has under the prop's `default`, where they are a person's or code's ([0099](decisions/0099-the-words-a-contract-has-are-the-words-code-is-shown-with.md)). With the words the tool makes from the prop's name it is read with the sample text, which is long, and nothing says that the look goes by the words: a person has to know to write some. One set of words holds for every variant: a tag whose round variant is right with one letter shows that letter in its other variants too. |
| A text that may be left out, where the component is then another element (a link with no address is a button), or other words then stand in other elements | No property can say both, so the set has the look with words and the first lines of the report say so, by component and prop ([0108](decisions/0108-other-elements-with-no-words.md)). Where the element is only left out, a new contract has a true/false prop that shows it ([0236](decisions/0236-a-text-that-may-be-left-out.md)), and where something else then shows or looks different, a variant ([0539](decisions/0539-a-text-that-changes-more-than-it-brings.md)). |
| Two texts that may be left out, both off, where the component then leaves out the box they share (a card with neither title nor extra) | Each text has a property that shows it, and the box has none: the set keeps it, empty. No line says so: the component is read with one text off at a time. Seen on two of 22 sets on 2026-12-14 (0236). |
| A title, a text that may be left out and a line that a true/false prop shows, in a block's flow ([0576](decisions/0576-the-last-that-keeps-its-margin.md)) | Two margins that meet fall together in a browser, and no gaps and paddings are right for all four combinations. With the text off and the line off too, the set lacks the room under the title. "Not carried" names the margin where that room is a gap. |
| A tag in the line (`display` not said) with an icon in it, or beside other words or boxes inside a component; a link whose focus ring stands around its letters | A browser paints such a box as high as the letters, and the set as high as the line. Carried for a component that holds words alone and shows a background, a border or a shadow ([0240](decisions/0240-a-tag-as-high-as-its-letters.md)), and for such words inside one, alone in their line in a block ([0564](decisions/0564-small-words-in-a-line.md)). Radix's Link has its ring 2.5px too far out, over and under. The pictures say it. |
| A contract made before 2026-12-14 whose component leaves a text's element out (`error?: string`, `hint = ''`) | It has no property that shows the text. The line of 0108 stands in the report until the contract is made again, or a person adds the prop and the part's `visible`. So it is for one made before 0539 whose text changes more than its own element. |
| A stylesheet in the indented form of Sass (`.sass`), and a plain one in Sass or Less that puts its class names together (`.m-#{$size}`) | A designer's change of a style is left as a `By hand` line ([0246](decisions/0246-a-change-through-the-projects-own-build-step.md)) |
| A person's words for a text prop that stand in one element with other words (`Name: {children}`) | The element found does not show the prop alone, and the report says so (`the element found in code does not show the … prop`). With the sample text the tool keeps such an element apart. |
| Two systems drawn into one Figma file | A variable is found by its code syntax or its name, and one in the collection the setup file names counts first. Where that collection has none of the name, a token of the second system that is named like one of the first takes the first one's variable, and each system's sync writes its own value to it (0161). |
| `figma.variables`, under Paste in the plugin's window | Paste has no setup file: a variable stands for its code syntax or its own name. |
| A line of `figma.variables` that fits no variable of the file | Nothing says so. |
| A variable named like a token, whose code syntax names another token | Used as the token's variable when one has to be made. |
| Rules the tool added over many runs | Never folded together. The contract can say in five rules what two could say. |
| `sync --apply` on a new set, or on new variants | Figma gets two changes, so undoing takes two steps. |
| Variables from a library | Not seen. A layer bound to one reads can't compare; a token whose variable is in a library gets a second, local variable. |
| The collection named in `figma.collection` is not in the file | The plugin makes it, and no line says so. A misspelled name gives a second collection. |
| A part's `text` changed by hand in the contract, from words of its own to a text prop, after its layer was drawn | The layer is not tied to the property, and no line says so. Where code makes that change, the contract and the layer follow it ([0472](decisions/0472-the-parts-follow-codes-elements.md)). |
| A layer a designer puts under the rectangle that holds a frame's shadows, or a shadow they add to the frame itself beside it | The layer keeps its place. The frame's own shadows are read before the rectangle's, and all of them go where the next write puts them. |
| A hidden layer that a designer moves among the others ([0424](decisions/0424-the-order-of-what-is-displayed.md)) | Nothing in the contract changes, and no line says so. The new order counts where the layer is displayed. |
| Two lines on sides that meet, each read as an inner shadow ([0554](decisions/0554-a-line-on-one-side-that-takes-no-room.md)) | The corner they share is drawn twice in code, which shows where their color is see-through. |
| A whole shadow or a whole gradient in a custom property (`--shadow-2: 0 4px 12px #0f172a29`) | Carried as its values, with the colors and lengths in it that are tokens ([0243](decisions/0243-a-color-token-in-a-shadow.md), [0249](decisions/0249-a-length-token-in-a-shadow.md), [0587](decisions/0587-a-token-in-a-gradient.md)). Nothing says that one token stood for the whole. |
| A focus ring a designer drew by hand | Not a frame the plugin marked, so it is a layer that is no part of the contract, and the outline reads `0px`. Sync then draws a second ring. |
| An outline's distance, or a layer's distance to a side, from a token | Figma cannot bind a position, so the value is written and the variable is noted on the layer. The distance reads as the token while the layer stands at what the variable is worth. It does not follow when the variable changes: it then reads as its pixels, a change from the token ([0029](decisions/0029-notes-that-check-what-they-say.md)). |
| An underline, after the font size of its text or a variable changes in Figma ([0433](decisions/0433-how-an-underline-is-drawn.md)) | It stays as thick and as far off as it was until the next sync. |
| A line height or a letter spacing in percent in Figma ([0436](decisions/0436-a-line-height-in-percent.md)) | The contract and code have the pixels it comes to at the text's font size. A font size changed later in Figma changes them too, and what they come to in another mode is not read. |
| A layer out of the layout that a designer only drags ([0533](decisions/0533-the-words-a-stylesheet-has.md)) | It keeps the side it is held to, and only the distance changes. |
| A later write to a border that a designer put on the middle of its frame's edge | Puts it inside the edge without a word. Until then the report names it (`a border on the middle of its frame's edge`). |
| A font weight the file has no style for, or a style spelled another way ("Semibold") | Needs attention, by name. The text gets the family's regular style, and the same write goes out on every run. A family Figma draws at any weight takes the weight all the same ([0265](decisions/0265-a-weight-between-styles.md)). |
| A border width of `0px` written in the contract | The border color becomes `transparent` on both sides, and putting the width back does not bring the color's token back. |
| A frame drawn without auto layout whose box becomes a flex box in code | The contract takes the direction, gap and paddings; Figma is sent nothing for them, because it reads can't compare there. |
| Edits to the contract that are malformed in ways the check lets through (`"bindings": null` on a part, a root that is a text, a font family written as a CSS list) | The check passes, and a later step stops with an engine message or never settles. |
| A rule's note, or two rules that do not overlap swapped | `dsc check` reports the agreement as not recorded yet, though every fact matches. |
| The answer to an apply lost after Figma made the change | Sync says Figma did not take the changes; the next run reads what is there. |
| Anything a Figma layer has outside the fields and the named list (a text's alignment from top to bottom, its paragraph spacing) | Not read. |
| A token whose variable has another value in a second mode, under Paste | Paste takes what the variable is worth in its collection's first mode. The layer is bound to the variable all the same, so it follows the mode in Figma; only the plain value Paste sets beside the binding is the first mode's. |
| A number variable that stands for something other than pixels, a font weight or an opacity, under Paste | Read as pixels. |
| A set a sync wrote to before the plugin kept names (a plugin built before 0036) | It has no note, so it counts as never written to, until the next sync that writes to it. |
| A font the file does not have, under Paste | The set is drawn with the font it had, and the window names it. It does not stop Paste. |
| A write by Paste that stops halfway | What was done stays: a set whose variants are partly still gray placeholders. The window says the set is not drawn in full. |
| A shape in a drawing the tool made, after a designer takes its fill away | The plugin's note still says the shape takes the text color that way. So it is not seen as a change, and the next write of the color puts the fill back. Read from the code, not tried. |
| The Figma window with the file is behind another window, or another app is in front of it | Figma runs the plugin slowly there. A read still answers at once, and a write of a few values goes through. A first draw does not: on 2026-12-08 the four fixture sets took 30 seconds with the window in front, and with Chrome in front of it the Alert's four variants alone took about nine minutes. Sync waits 120 seconds and 2 more for each variant the write makes or draws ([0066](decisions/0066-a-big-write-gets-more-time.md)), then says `Figma did not take the changes: the plugin did not answer within 128 seconds` (the seconds it waited), and Figma goes on drawing after that. While it draws, the plugin answers nothing else. The message does not say that the draw may still be going on, or to bring the window to the front. Seen once each way, with the plugin started again in between; what Figma does with a hidden window is not written down by Figma. What a sync that was cut off this way leaves for the next one was not tried. |
| A part over the border of a frame that clips with "Clip content" (no outline beside it) | CSS cuts it off at the inside of the border, Figma at the frame's outer edge, so Figma shows it. The facts agree; the picture check says the set looks different (0318). |

### Not checked anywhere yet

- `children` from React's types (0064) and `figma.fonts` (0065), by a person. The agent
  has used both on the systems it read; nobody else is known to have.
- A prop named as an attribute (0063), by a person: the agent chose the fourteen
  names for the second system from the lines the tool printed and from what it knows
  of HTML. Nobody who owns that system has looked at the list.
- `dsc init` (0062), by a person new to the tool. Tests hold what it writes and prints,
  and the agent began with it on systems it read.
- An option that sync adds in code to a prop that also takes a table of its options
  (0060). No test holds it.
- A prop kept in code (0054) where the set already has a property of that name, in Figma
  itself. Only the stand-in has drawn it.
- Most edits made in Figma's own panels during Stage 2. In the loop the designer's changes
  go through the plugin. By hand, once (2026-12-06): a corner radius set on ten variants,
  and one text layer renamed; both were read as the demo says. Whether a layer keeps its
  mark when a person copies or regroups it was not tried.
- A part that fills inside a frame that hugs: the plugin sets it and Figma keeps both as
  they are (seen on 2026-12-06). What Figma's own panels do with that pair when a designer
  touches it was not tried.
- As pictures: a set larger than life, a page as a whole, and instances of a set. The
  picture check ([0162](decisions/0162-pictures-beside-the-facts.md)) takes each variant
  at one pixel for each pixel of CSS, and no picture is kept.
- Instances of a set the tool draws or changes: whether they keep their overrides.
- An instance that a designer exposed
  ([0559](decisions/0559-what-can-be-set-on-a-component-in-this-one.md)), in a running
  Figma. Only the tests have had one.
- A copied variant's layer links inside nested instances, and what is left after a failure
  halfway through adding an option.
- Whether a true/false or text property renamed in Figma's own panel keeps its id. One
  renamed by the tool does.
- Any browser other than Chrome, and any system other than macOS. In CI the tests run on
  macOS; on Linux the tool is built, and its types and its size are checked. Nothing ran
  on Windows.
- A whole component styled any other way than with CSS Modules or Tailwind, in a test.
  The reader looks only at what the browser computed, so it should not matter. The same
  four components styled with Tailwind's utility classes give the same facts
  ([0038](decisions/0038-the-same-components-in-tailwind.md)): a test compares the two
  fixtures, fact by fact. Small cases hold a plain stylesheet, styles in a script and a
  Sass step. Systems styled with styled-components
  ([0074](decisions/0074-a-value-the-build-puts-in.md)), Sass
  ([0126](decisions/0126-what-the-bundle-could-not-build.md)) and Panda
  ([0150](decisions/0150-a-folder-whose-index-ends-in-mjs.md)) were read outside the
  repository.
- The stand-in for Figma in the tests is more forgiving than the plugin in a few corners.
  Only the live loop checks the plugin itself.
- Live, a render of the fixture's components at the wrong width, but for two places.
  Nothing the tool reads of these four components changes between 320 px and the page's
  width. The loop's step 16 uses two widths that do change something, each in a run
  that writes nothing: 100, where the Alert's title breaks into two lines, and 400 with
  a largest width in the Alert's CSS, where the Alert is not as wide as its box. A render
  that was not made again fails either check, and a comparison that passes any width
  fails the second (each seen on 2026-12-07, with the fault in a copy of the tool). At
  the 400 the step ends with, in the run that writes, the loop cannot tell whether code
  was rendered again. That `generate` renders at the declared width before it writes it
  is held by tests, not live.
- A variant's own frame that Figma reads as filling its set. The tests set that reading
  by hand: their stand-in for Figma never gives it, and the loop's sets are not made
  that way. Making one is a person's work in Figma's own panels (see the demo page).
- A first run in which the tool edits code and the render after that edit fails. Read
  and not run: the last agreed copy would then be recorded from a look made without
  code, while the contract was written from code's look.
- The window's own wiring for Paste and Copy: the click, the text box, the clipboard. The
  live loop presses the buttons over the bridge, which runs the same code behind them
  and passes the window by. The window itself was tried once, on 2026-12-06, by driving
  it through the Mac's accessibility: the box filled, a button given the focus and
  pressed with the space key. The pointer was never used, so a set was only ever
  selected by the plugin. Not tried: Copy on a set a person selected by hand, or on a
  set a designer made; Paste into a second file; the clipboard in Figma in the browser.
- Names other than the defaults are not in the live loop. They were tried once, on
  2026-12-06, in the loop's copy under title case and a "Status" property that rests
  at "Rest": the repo's contracts pasted onto their own sets had nothing to do, one
  more option in the contract came out as one more option, and Copy gave the file
  `generate --from figma` wrote, apart from the id.

## Known limits of the bridge

The bridge listens only on this machine (`127.0.0.1`) and only while a command runs.
The plugin dials `localhost`, the one form Figma's manifest takes for a development
server; a program listening on `[::1]` beside the CLI might get the plugin instead. It
takes the first client whose origin is `null` (or that sends none) and presents the
right file key. A client whose hello is wrong (another build, no file key, another file)
has its socket closed, and the wait goes on. The other way round is open too: the
plugin's window connects to whatever listens on that port, tells it the file's key and
name, and carries out what the bridge can ask (a read, a write, new values for variables,
pictures, a press of a button) where it names the key. Its window passes on nothing else
that comes over the socket.

Another program on the same machine that knows the file key could pose as the plugin,
and so could a sandboxed web page, which sends the origin `null` just as the plugin's
window does. The key is no secret: it is in the Figma link and in the setup file.

- **What a poser reads:** what the CLI sends Figma: names, tokens with their values,
  texts, the markup of drawings and the bytes of pictures.
- **What a poser can make the CLI write:** its answers are taken for Figma's reading.
  `dsc sync --apply` and `dsc generate --from figma` write them into contracts, last
  agreed copies, props types and defaults. **With `code.create` in the setup file they
  also become a new component, its stylesheet and its pictures.** What is written there
  is quoted and checked as any name from Figma is (0039, 0040, 0044), and those files
  stay inside the setup file's folder. **A component's styles too:** where a render
  proves the change, sync changes a value or the name of a token, adds a declaration, a
  rule or a class, or takes one out, in the component's own stylesheet or script (0037,
  0088, 0173, 0241, 0242, 0247, 0530). A value is written as the writer of a new
  stylesheet would write it: a length, a number, a color, one of the field's words, a
  token. The trial must move exactly what was asked, and a stylesheet outside the setup
  file's folder is never the component's own. **And tokens:** a new value, and a token
  code does not have, go into the stylesheets that `code.styles` names (0161, 0483).

That is accepted for a development tool; it is written here so nobody is surprised. A
secret the CLI and the plugin share would close it, and is the owner's to decide
([0044](decisions/0044-harder-edges.md)). One Figma file runs one plugin at a time, so
the plugin has to be the one running while a command needs Figma.

Two more things a setup file's owner should know, listed and not fixed:

- **A symlinked folder on the way to a new component is followed**, so the file can land
  outside the setup file's folder. It never replaces a file.
- **`code.browser` and `code.plugins` are run as given.** A setup file names a program
  and a script, so a setup file from someone else is to be treated like code.

## Stages

Each stage ends with a demo the owner runs. The next does not start before that. For
Stage 3, record [0051](decisions/0051-the-stage-is-ours-to-evaluate.md) holds the owner's
words of 2026-12-07 and how his coordinator reads them.

- **Stage 1 (built, accepted): the interface loop.** Props, options, defaults and states
  through every joint: CLI, core, plugin, bridge, both writers. Demo:
  [demo-stage-1.md](demo-stage-1.md).
- **Stage 2 (built, accepted): the look loop.** Parts, fifteen style fields,
  tokens and variables, `when` rules. Figma is drawn and kept in step. Code's styles were
  still changed by hand, line by line. Demo: [demo-stage-2.md](demo-stage-2.md).
- **Stage 3 (built; checked by the agent on 2026-12-08; merged that day): the rest of the look, and the
  Figma-first half.** More of the vocabulary first: the owner handed the picks to the
  agent on 2026-12-06, and each is a record in [decisions](decisions), 0002 onward.
  Then: `--prefer` for conflicts (built, 0034). A token swap in CSS Modules where a
  render proves it (built, 0037). The plugin gains Paste and Copy (built, 0036), and
  `generate --from figma` arrives (built, 0035). The same components styled another way
  (Tailwind) give the same facts (built, 0038, as a second fixture and a test; planned
  for Stage 2 at first). A new component from a template (built, 0039: the
  component's file with its interface; and 0040, which goes beyond the plan's words:
  its stylesheet, written from the contract). After five review rounds: a part that
  is not displayed (built, 0047), a table of ordinary CSS (0049), and a component that
  fills shown at a declared width on both sides (built, 0050). A part that is there
  only where its text is given was recorded (0052) and built later, with a true/false
  prop beside the text ([0236](decisions/0236-a-text-that-may-be-left-out.md)). Demo:
  [demo-stage-3.md](demo-stage-3.md).
- **Stage 4: first reading on a real system.** The owner names one React library and one
  Figma kit. The tool runs unchanged. Only general rules get fixed. Its demo ran against
  a kit in the owner's own files, outside the repository.
- **After Stage 4 (the agent calls it Stage 5; the owner has named no stage after the
  fourth): counts that mean what they say.** A prop that takes one of its options or
  a table of them is a choice (built, 0060). A variable code has no token for is
  compared by what it is worth (built, 0061). `dsc init` (built, 0062). A second
  system is read from code alone, and a prop that is an attribute is declared
  (built, 0063). Its kit is not read yet. Its demo ran outside the repository, as Stage 4's did.
- **The betas.** A private one was the goal from 2026-12-10 ("Yes, code first"): code
  comes first and the tool draws the set. The first public one is `v0.1.0-beta`
  ([releasing.md](releasing.md)). What was built for them, and since, is in the records
  from [0064](decisions/0064-children-that-react-gives.md) on.

Not planned; each needs the owner's decision: Code Connect output, YAML. Nothing styled
with StyleX was read. A package on npm and a plugin in the Figma Community are to come
([releasing.md](releasing.md)).

## Calls the owner has not confirmed

From the plan:

1. No code is carried over from the earlier attempt.
2. Our own plugin with one localhost WebSocket, so the tool depends on no other tool.
3. JSON only.
4. A rename in Figma changes only the Figma label.
5. Deleting needs `--allow-delete`.
6. Code-side changes are automatic only where the type check proves them safe. A change
    of styles is proved by a render instead (0037, 0088, 0241, 0242).
7. Paste, Copy and creating a React component from Figma wait for Stage 3.
8. Real systems are rendered through their own Storybook. This is not built: the tool
    mounts each component itself, with the stylesheets the setup file names, and inside
    a component of the system's own where the file names one
    ([0053](decisions/0053-what-a-component-is-mounted-inside.md)).
9. Names: `dsc`, `core`, `cli`, `plugin`, pnpm, Node 20 (20.19 or newer).
10. The size budgets.
11. A same-named Figma set is offered for pairing, never adopted silently.

Made while building Stage 1:

12. **Inherited props are not carried.** An `aria-label` the component declares itself
    becomes a Figma property. The dozens of `aria-*` and DOM attributes a component
    inherits from React's types do not; they are counted in the report. Carrying them all
    would put some fifty text properties on every Figma component. Since
    [0113](decisions/0113-props-a-component-is-given.md) the setup file can name the
    ones a system wants read (`code.props`).
13. **A text prop with no default in code gets its own label as the default** (`children`
    gets "Children"), and an `aria-*` prop gets an empty one, because Figma needs every
    property to have a default. Edit the contract to change it.
14. **`contracts/.base/` is meant to be committed** with the contracts. It is the last
    agreed copy the merge compares against, not a measurement. Without it a teammate's
    sync cannot tell a removal from an addition.
15. **Option labels come from the naming rule** (`md` becomes "Md"). A nicer label
    ("Medium") is written once in the contract under `bindings.figma.values`.
16. **A state property a designer leaves with only its resting option is left alone.**
    It says the same as "no states". When the tool itself removes the last state, it
    removes the property.
17. **The exit codes** above, including code 1 when Figma is named in the setup file but
    could not be reached.
18. **What sync passed on goes back with its source**, without `--allow-delete` (see
    "How sync decides"). The other choice was to leave it in the contract until a person
    removed it.
19. **The state of the default variant is the designer's.** The tool sets it once, when it
    makes the state property, and reports it after that instead of moving it back.
20. **Names that would collide on one side block the contract**, by name, instead of one
    silently winning.
21. **`dsc sync` (the dry run) and `dsc status` write nothing, not even the last agreed
    copy.** When only that copy is behind, they say so and point at `dsc sync --apply`.

Made while building Stage 2:

22. **Fifteen fields first.** Decision 0001 lists more: hug, fill or fixed size, shadow,
    opacity, letter spacing. Stage 3 added those, and alignment, which is not in the
    decision (0002 to 0008).
23. **Three short names.** `border-width`, `border-color` and `border-radius` each stood
    for one value on all sides or corners. Stage 3 replaced the first and the last with
    the CSS longhand names ([0006](decisions/0006-border-sides-and-corners.md)).
24. **The installed browser, driven directly.** No browser package was added. The reader
    starts Chrome, Chromium or Edge and talks to it over its own pipe. So `dsc check`
    needs a browser on the CI machine.
25. **How a token finds its variable is a rule in the engine**, not something declared:
    the variable's code syntax for the web, else its name with `/` as `-`. The plan had
    it in the setup file, which now names a variable only where neither gives the token
    (`figma.variables`, [0058](decisions/0058-a-variable-named-for-its-token.md)).
26. **New variables** go into the one collection named in the setup file, named after
    the token, with the token's value in every mode the collection has
    ([0484](decisions/0484-a-theme-that-is-not-compared-is-named.md)). A mode the setup
    file names gets the value the token has there (0161).
27. **One last agreed copy of the look per side.** The interface has one shared copy.
    The look needs two because code's styles follow only where a render proves the
    change, so code can be behind.
28. **By-hand lines name the component's file, the part, the field, both values and the
    combinations.** They do not name a place in the CSS. Where the tool knows one, a
    line of its own names the file and the line: a value it could not judge (0037), or a
    margin that gives the room ([0531](decisions/0531-the-room-of-one-option.md)).
29. **A part is found in code by one selector step**, and in Figma by its mark, then by
    its layer's name. Where code's elements have changed, each part is found among them
    again, by where it was and what it is
    ([0472](decisions/0472-the-parts-follow-codes-elements.md)).
30. **The plugin writes notes into the file**: on every layer it makes or writes to, and
    on variants it has not drawn yet. Stage 1 already marked the sets it made.
31. **The tool rearranges the variants inside a set it made**, because drawn variants
    change size. It never lays out again a set a person made, and never moves one. It
    moves a set of its own only where that grew over something (call 77). In a person's
    set the one thing it moves is the default variant: when the default changes, two
    variants trade places.
32. **Parts are proposed once, when the contract is made**, from the default combination
    at rest and from what other options bring (0084, 0299). After that they follow
    code's elements, and what a person wrote on them stays
    ([0472](decisions/0472-the-parts-follow-codes-elements.md)).
33. **Pointer states come from the look.** Code adds hover, active or focus-visible to the
    contract when something the look carries changes under it, and never removes one.
34. **What the browser supplies is a fact.** A button's own padding or font is recorded
    like a value the stylesheet gives. The fixture's inner buttons got
    `font-family: inherit` for this reason.
35. **Up to three changes to Figma per `sync --apply`:** properties and variants, then
    their look, then what waits on both
    ([0478](decisions/0478-a-text-that-became-a-switch.md)).
36. **The dry run lists every variable it would make**, one line each.
37. **The loop removes the sets its last run drew itself, and leaves the variables.** It
    keeps a list of its own of each set it draws, and removes those and no other (after a
    review, 2026-12-06: its eleventh step took every set on the page into the copy, and
    the next run asked the plugin to remove each). That step reads the four sets by name,
    and before a Paste that could draw the loop goes to the configured page.
38. **A prop named `state` in a contract takes no part in the look.** Rules use that word
    for the state. Since 0200 the tool names a new one `stateProp`.
39. **The last agreed copies got bigger.** They now hold each side's look as rules. They
    are still meant to be committed.
40. **Four repairs the design review suggested were named instead of built.** A set that
    grows sideways has been placed again since 0033 (call 77). The other three have rows
    above: a set from the Stage 1 build read as a drawing, a part found by its place,
    and a part renamed in the contract.

Made while building Stage 3's vocabulary. The owner handed the picks to the agent; each
field is a record, 0002 to 0008. These are the calls inside them that go past what the
owner was shown:

41. **`text-align` was added** though it was not among the seven choices, because a text
    wider than its words looks wrong without it (0005).
42. **`border-width` and `border-radius` were replaced, not kept beside the longhands**
    (0006). The report still says the short name when all four change the same way.
43. **Every shadow is carried, and none as one token** (0007). A token can stand for its
    color or for one of its lengths (0243, 0249).
44. **The order of shadows is turned around for Figma**, which draws the last one on top
    where CSS draws the first. Seen by eye, once.
45. **A variable for an opacity token holds a hundred times the value** (0003).
46. **A component that fills is left hugging in Figma, and any size it has there agrees**
    (0008). The other choices were a mark on the variant, or a width declared in the setup
    file. Since 0050 this holds only where no width is declared and none was last agreed
    (call 152): a frame left at a width the contract has taken out is written back to
    hugging.
47. **A part that fills inside a box that hugs is written as it is** (0008), on what the
    plugin was seen to get from Figma, not on anything Figma documents.
48. **A `button` element is read as putting its text in the middle from top to bottom**
    (0008).
49. **An element with a width or a height of its own is proposed as a box**, with its text
    as a part inside it, so the text has somewhere to sit.
50. **A decoration is read from the nearest element above that sets one** (0005).
51. **The fixture grew** so the loop can show each field: an accent border and square
    corners on the Alert, a fixed size on its dismiss button, capitals and letter spacing
    on the Badge, a dimmed close button, an underline and a second shadow on the Toast, a
    smallest width on the Button.
52. **A plain block of blocks is read as a column, and margins between items as its
    gap** (0009). It adds no field. Margins that are not even are the padding of a box
    around the item (0164), and elements in the line are a row (0031).
53. **An inline SVG is a third kind of part, a drawing** (0010), with its markup in the
    contract. The other choice was to keep it out of the contract and name it. An image's
    picture stayed named until record 0025: carrying it means sending the file's bytes
    to Figma.
54. **A drawing's markup is rewritten by the reader** so that it stands on its own, and a
    fill or stroke that follows the text color is found by changing that color once.
55. **An outline is drawn as a frame of its own** (0011), so its distance from the box is
    exact whatever is behind it. The other ways, a second stroke or a shadow, cannot show
    the gap without knowing the background.
56. **A true/false prop that changes the look is a variant in Figma** (0012), declared on
    the prop and proposed once. The other choices were to guess it on every run, which
    would rebuild a designer's set when a style changed, or to leave such props named.
57. **A pseudo-element is read as a child element** (0013), so the contract, the rules
    and Figma need nothing new for it. One in the line stands in a row with the words.
58. **A corner in percent is carried as pixels** (0014), read from the box as laid out.
    The other choice, a percent in the contract, has nothing in Figma to stand for it.
59. **A part out of the flow is told by four sides, with no field for the position**
    (0015). All four `auto` is in the flow. The other choice, a `position` field beside
    them, would let a contract say "out of the flow" with no place, which neither side
    can draw. The sides count from the box the part is in, where Figma has a frame. What
    code places against a box further up has the sides it comes to there
    ([0174](decisions/0174-placed-against-a-box-further-up.md)); what it places against
    the window is named.
60. **The middle is a word on the near side** (0016): `top: center`, `left: center`. The
    other choice, the pixels the middle comes to, would be right in the drawn variant
    and wrong as soon as the frame is another size; Figma has a constraint that says
    what code means. Only one side says it, so a contract cannot say two things about
    one pair.
61. **Which part lies over which is a value of the box they are in** (0017): `z-order`,
    one list. The other choices were the order of the parts in the contract itself, which
    is proposed once and cannot differ by state or follow a designer; and a number on
    each part, where moving one layer changes the numbers of the others. Code's order is
    worked out from what CSS fixes, never from `z-index` alone.
62. **A frame clips only where code says so, and a spread is drawn from a rectangle of
    its own** (0018). The other choices are in the record: clip for a spread as before;
    draw a hairline spread as a second ring; clip with a mask; put every shadow on a
    layer of its own.
63. **A contract leaves resting values unsaid, and a field that is left out is read
    beside the last agreed copy** (0019; the owner was told and can say no on the pull
    request). The other choices: silence always means "at rest", under which a contract
    would claim the resting value for a field that joined after it was written; or a
    number in the contract that says which vocabulary it was written with, which every
    new field would have to be registered against.
64. **A short object is written on one line** (0019), by one fixed rule: at most 100
    characters, and never a part's `styles`, a rule's `set`, or a list of parts, props
    or rules.
65. **A box that clips is clipped with a mask where it also has an outline** (0020),
    **or a drop shadow and no fill** (0221), and no other box is. The other choice was
    to leave the outline cut off. A mask everywhere would be one way in place of two,
    but it is not what a designer looks for when a frame clips.
66. **Cut-off text is one field, the number of lines** (0021), for the one-line ellipsis
    and for the limit on lines alike. The other choice, a field for `white-space` and
    one for the ellipsis, would carry `nowrap` without an ellipsis too, which Figma has
    no way to show for a text of a set width.
67. **Core plans how a frame clips, and puts it back where a designer changed it**
    (0022). The other choice left the choice in the plugin, where no test reaches it,
    and left an outline cut off until something else changed. The put-back is the one
    write to Figma that is no fact of the contract; it always has a line in the report.
68. **A set is left as a fresh draw would leave it** (0023), after every write to it. The
    other choice was to list it: one contract, two drawings, depending on what a layer
    held before.
69. **A gradient is told by its angle, as CSS tells it** (0024), and the plugin turns it
    into Figma's fill for the frame's size. The other choice, Figma's own numbers in the
    contract, would hold only for one size. Only gradients along a line are carried;
    the others are named.
70. **A picture is its path and the hash of its bytes, compared on the hash alone**
    (0025). The other choices: the path alone, under which a file that changes its bytes
    would not differ and one that moves would; or the hash alone, which nobody can read.
    The bytes go to Figma. They come back only for a new component, as files beside it
    ([0206](decisions/0206-the-picture-comes-along.md)).
71. **A line to a corner keeps its word, and Figma's fill reads as that word only where
    the tool wrote it** (0026), by a note on the frame. The other choices: read every
    fill that runs to a corner as the word, under which `135deg` on a square box would
    differ after every sync; or have code say the word where its angle comes to a
    corner, which breaks where the two sides lay a box out a fraction of a pixel apart.
    A gradient around the middle is carried in its plain form only.
72. **A grid of one row or one column is read as that row or column** (0027), with no
    new field and no new kind of frame. The other choice was Figma's own grid for every
    grid: new fields for tracks, a second gap and spans, and a second kind of frame in
    the plugin, for a designer to meet a grid of one column where a stack would do. A
    grid with more than one row and more than one column is Figma's own grid where its
    items fill the cells in order, with one new field for its columns (0182), and rows
    in a column where its areas are rows (0148, 0280). Any other is named.
73. **A side's own color is a field beside `border-color`, and Figma draws it as bands of
    one gradient stroke** (0028). The other choices: four colors in place of the one,
    which would change every contract; one value holding four colors, where a field
    holds one token at most; layers or inner shadows for the sides, which the look
    reads for other things. Dashes are drawn in the lengths Chrome draws, and only those
    read back as dashes.
74. **`flex-shrink` at `0` or `1` gets no line** (0030), where the other styles that are
    not carried each get one. `0` is what Figma draws, and `1` is on every element, so a
    line would stand on every part. The other choice was a line for every item that
    says `flex: none`, which is most icons.
75. **Words with elements in them are one plain text, and the elements' own styles are
    named** (0031). The other choice was ranges of one Figma text, which would carry the
    styles but cannot follow a text property and have no layer to mark. The room of a
    space between two pieces in a line is asked of the font, not left to a text's end,
    where Figma drops it.
76. **Two items pushed apart are `space-between`, and other margins between them are its
    gap** (0032, [0506](decisions/0506-an-item-pushed-along-its-row.md)). In a frame
    that hugs, Figma puts two such items side by side and does not use the gap, where a
    browser keeps it.
77. **A tool-made set that grew over something is put at the end of the page, and
    nothing else moves** (0033). The other choice was to push its neighbors along, which
    moves things that did not change and cannot be done past a person's own layer.
78. **`--prefer` names one side for every conflict of a run, and only conflicts** (0034).
    The other choices: a side per fact, which needs a way to name facts on the command
    line; or the named side winning everywhere, which would overrule changes nobody
    disputed. `dsc status` does not take it, so a status never shows a conflict as
    settled.
79. **From Figma, a layer gets a part only where it is the same kind of layer in every
    variant that has it** (0035): a frame, a text, a drawing (0082), or an instance of a
    component that has a contract (0167). A variant without the layer does not display
    the part (0078). The count of layers left out is given for each set.
80. **Under Paste, a contract holds every field: what it leaves out is drawn at rest**
    (0036). A contract file leaves out resting values, and in sync the last agreed copy
    says which fields it holds. Paste has no such copy. The other choice was to leave a
    field the contract is silent on as Figma has it, under which a set would keep what a
    placeholder or a designer had put there, and read back as values nobody chose.
81. **Under Paste, the contract counts wherever the set differs, and nothing is taken
    from Figma** (0036). It is `--prefer contract` with nothing agreed before. The other
    choice was to stop at a difference, which would make Paste useless on a set that
    was ever touched.
82. **Paste refuses a picture the file does not have, as it refuses a token** (0036).
    The coordinator decided the token. A contract carries a picture's hash and not its
    bytes, so the same reason holds. The other choice was to draw the rest and name the
    picture, which is a drawing with a hole.
83. **Under Paste, a number variable is pixels, but for a font weight and an opacity**
    (0036). A variable does not say its unit, and the field it is used for does.
84. **Paste selects the set and brings it into view** (0036). The other choice was to
    leave the view alone, and a person would have to look for what was drawn.
85. **The plugin takes its placeholder's gray and corners away before it draws**
    (0036). The other choice was to have core write every resting value on a new
    variant, which is twenty more values in every write and still depends on core
    knowing what the plugin's placeholder looks like.
86. **A set with no note has only its look changed by Paste** (0036). The coordinator
    decided that Paste never adds options because it does not know a set's names. For
    a set nothing was written to, the other choice was to refuse it altogether, also
    where the defaults fit and only a color differs.
87. **Reading leaves no note** (0036). `generate --from figma` and a sync with nothing to
    write do not note the names on a set. The other choice was to have every read with
    a setup file write the note, which makes a read change the file.
88. **Where the bound set is on another page, Paste goes there** (0036). The other
    choice was to draw nothing and name the page, which makes the person go there and
    press again for the same result. Either way no second set is made.
89. **The live loop's press goes over the bridge, to the code behind the buttons**
    (0036). The other choice was to drive the window itself, which needs a way to click
    in it that only a person, or one Mac's accessibility, has.
90. **Paste adds a property or an option only where the contract knows everything the set
    has** (0036). It also refuses where a designer added something of their own and the
    contract adds something else, which is no rename. The other choice was to guess a
    rename from what two properties share, which is a guess.
91. **With more than one set marked for a contract, Paste names them and tells how to go
    on, and takes none** (0036). The coordinator set the outcome. The agent's part is
    the way on: delete all but one, or bind the contract to one with what Copy gives.
    A contract that is bound is drawn on its set whatever copies there are.
92. **A trial proves a change only when nothing else moved** (0037). Everything code
    reads differently after the change must be a value code was asked to change, and be
    exactly what was asked. The other choice was to accept a change that brings code
    closer, which would write half-right edits. What else a change would move is said
    again as it was, in the same place, and tried so (0244). What moves with no cause of
    its own is no fault, such as how an underline is drawn where there was none
    ([0528](decisions/0528-what-goes-by-another-value.md)).
93. **Only a stylesheet that styles the rendered component alone is edited** (0037):
    the component's own file is the only file of the project that imports it, and that
    file exports nothing else but a text, a number or true/false (0091). Where the file
    imports none, the setup file can name it (`code.sheet`, 0255). The stylesheet of a
    component inside it, or one that two components of one file share, styles more than
    was rendered; there nothing is tried and the report says why. Of styles in scripts,
    those in the component's own file count, less what another component of that file is
    made with, and those in a file near it that no other file takes (0173, 0247). And a
    proven swap is written only into the text it was proved on, never on top of another
    write of the same run. The coordinator's terms (2026-12-06), after a review found
    that the first words, "one file of the project imports it", let both through. The
    other choice was to render every component that uses it, which the tool cannot list
    for sure.
94. **At most eight places are tried for one component in one run** (0037). Each trial
    renders the whole component once more. With more places none of them is tried; a
    rule or a class of its own still is
    ([0241](decisions/0241-a-line-for-one-variant.md)).
95. **Places that pass by themselves are tried once more together; if that fails, only
    the first is written** (0037). The other choice was every subset, which is too many
    renders. Rules and classes of their own are tried together too; where that fails,
    each joins those before it that pass, the one that moves the most first
    ([0528](decisions/0528-what-goes-by-another-value.md)).
96. **A run without `--apply` runs the trials too** (0037), so it can say what it would
    swap. They write nothing. `dsc status` and `dsc check` run none.
97. **A key the setup file does not know ends the command with code 2**, as every other
    mistake in the setup file does ("Five commands"): one kind of mistake, one way out.
    The coordinator first said code 1 and confirmed 2 on 2026-12-06.
98. **A new component is written in `dsc sync --apply`, for a contract that names none,
    once the setup file has `code.create`** (0039). The coordinator set that it happens
    in sync and adds no command.
99. **`code.create` needs four keys (`template`, `file`, `box`, `text`), and a `file`
    that lands outside what `code.components` finds is a mistake in the setup file**
    (0039; the second half is the coordinator's term). `styles` (0040) and `tokens`
    ([0483](decisions/0483-what-only-figma-has.md)) may be left out.
100. **The template is not a language**: four places to fill, no loops, no conditions
    (0039). The other choice was sections that repeat for each prop, which lets a system
    say more of its house style and is a language to keep.
101. **The component's name is the contract's name as one word; a name that gives no
    identifier stops it, with no guess at a repair** (0039; the coordinator's term).
102. **Every prop of the contract is written, optional, with the contract's default**
    (0039), so that the component reads back as the contract. A prop with no default is
    required, and so is a slot that shows something at rest.
103. **The disabled state is written as the prop the setup file declares for it; the
    other states are styles** (0039).
104. **One element for each part; a box and a text are the elements the setup file
    names; a part a true/false prop shows is written only when it is true** (0039).
105. **Each enum and true/false prop is on the root as `data-<prop>`, in kebab-case**
    (0039). The other choice was a class for each option, which needs a stylesheet.
106. **No class names and no stylesheet with the component's file** (0039), so that the
    piece stands where the look's piece is dropped.
107. **The file is proved before it is kept, as an edit is: written, checked, and taken
    away again if it does not hold** (0039). The coordinator's terms: made with the flag
    that fails where a file exists; only what the run made is taken away; a file left
    by a run that died is named by the next run. And (2026-12-06, after two reviews):
    a file is kept only with a contract that names it, so where the contract is not
    written after all, the file goes again; a part's name is checked where contracts
    are checked and quoted where it is written, so that no text from a contract or
    from Figma ends an attribute or a string in a file the tool writes.
108. **A part is found by a mark on its element, `data-scope` and `data-part`, not by
    its tag** (0039). The coordinator asked that a selector survive a changed tag and
    never match another component's part; the two attributes are the agent's way.
109. **A drawing is written into a new component as its markup says, with its mark on
    the `svg`** ([0082](decisions/0082-a-drawing-a-designer-made.md)). One whose markup
    has a class or a brace gets no element: it is named, and the contract finds it by
    its mark like any other part, so nothing else is taken for it.
110. **The tool does not know what element a set should be**, and says so once, when it
    writes the file (0039).
111. **What a component the tool has just written shows is where code stands, not what
    code says** (0039). Otherwise the browser's own look of the bare component would
    stand against the contract's, value by value, as conflicts. It is the rule a new
    option already has.
112. **`code.create.styles` names where a new component's stylesheet goes; it is not
    needed, and it must be a CSS Module** (0040). The coordinator's term: its path is
    checked like `file`.
113. **Each part has a class of the stylesheet, on its element, beside its mark** (0040).
114. **A rule's selector is the part's own path from the root, child by child** (0040),
    so that it reaches no other component, also the same component nested inside.
115. **A rule's conditions stand on the root inside `:where()`** (0040), so that the
    later rule wins, as in the contract. Without it a rule with two conditions would
    always outweigh a later one with one.
116. **The stylesheet is one the token swap can edit: a CSS Module that one file
    imports, tokens as `var(--name)`, one declaration on a line** (0040).
117. **The writer writes a field only where the CSS property has the field's own name
    and takes the contract's value as it is** (0040). Taken back by 0041, 0042 and
    [0423](decisions/0423-a-stylesheet-worked-out-one-combination-at-a-time.md): a size,
    a place, the order and a picture are said in the words CSS has for them. A part's
    own styles leave out what is at rest.
118. **Three things go along: a flex box with a direction, every box as the contract's
    resting box, an outline's style with its width** (0040).
119. **Not written: where an out-of-flow part stands, the order of layers, gradients and
    pictures, shadows, a number of lines, a part's hug and fill** (0040). A part's hug
    and fill is written since 0041, the rest since 0042.
120. **A declaration is kept where a render reads back exactly the contract's value in
    at least one of the combinations its rule gives it in; the file is made empty and
    written once proven** (0040,
    [0423](decisions/0423-a-stylesheet-worked-out-one-combination-at-a-time.md)). One
    that gives its value nowhere is not kept: no render shows it. The coordinator's
    terms: every declaration a render proves is written; a value that agreed without the
    stylesheet and differs with it is a `By hand` line, named apart once, and never
    travels to the contract or to Figma. (The first term, no declaration at all where
    one such value shows, held back 216 values of the fixture's alert for 8, and the
    coordinator changed it.)
121. **Where the template does not import the stylesheet the way the class names need,
    both files are taken away again, and the reason says exactly that** (0040).
122. **A part's size in a new stylesheet is said the way the reader reads it** (0041): a
    fill along the direction of the box above as `flex: 1`, with a least size of `0px`
    where the contract has no other
    ([0446](decisions/0446-a-part-that-fills-has-no-least-size.md)), across it as
    `align-self: stretch`, a hug as nothing, and where that does not hold in the render
    as `flex: none` or `max-content`
    ([0423](decisions/0423-a-stylesheet-worked-out-one-combination-at-a-time.md)). The
    coordinator's terms: written as the reader reads it, on both axes, proved by a
    render, in the declarations a person would write.
123. **`flex: 1`, not `flex-grow: 1`; `align-self: stretch`, not `width: 100%`** (0041).
    The reader reads each pair alike, so a render cannot choose. `flex: 1` is what a
    person writes, and it shares the room evenly among parts with the same paddings and
    borders, as Figma was seen to draw layers that fill (0584 is for the others); `100%`
    would take the whole row along the direction.
124. **A `when` rule says the whole size: the length or `auto`, and whether the part
    grows or stretches** (0041), because it may be taking any of it back. Taken back by
    [0423](decisions/0423-a-stylesheet-worked-out-one-combination-at-a-time.md): a rule
    says each property that is another one in its combinations, and none that stays. A
    part's own styles leave out what a bare item has.
125. **Which way the box above runs comes from the contract, in each combination**
    (0041, [0423](decisions/0423-a-stylesheet-worked-out-one-combination-at-a-time.md)).
    A size that is said for a row here and a column there gets a rule for each.
126. **A root that fills in height is not written** (0041). What it would fill is
    outside the component.
127. **A part out of the flow has its size written as a part in the flow, until where it
    stands is written** (0041). Taken back by 0042: where it stands is written, and
    nothing is said of its hug or fill, but for `max-content` where a hug does not hold
    in the render
    ([0423](decisions/0423-a-stylesheet-worked-out-one-combination-at-a-time.md)).
128. **An out-of-flow part is `position: absolute` with its sides; the box above it gets
    `position: relative`; held to the middle is `50%` and one `translate` back for both
    directions** (0042). `translate`, not `transform`: it says only the shift.
129. **Where the top and the left were not held the same way in all of a rule's
    combinations, the side was written with no way back** (0042). Taken back by
    [0423](decisions/0423-a-stylesheet-worked-out-one-combination-at-a-time.md): the way
    back is worked out for each combination.
130. **The order of a box's parts is `order` for where they stand, and a `z-index` only
    where what lies over what does not follow from that** (0042,
    [0423](decisions/0423-a-stylesheet-worked-out-one-combination-at-a-time.md)).
131. **A text cut off after two lines or more is the same four lines for any number**
    (0042). After one line it is `white-space: nowrap` with an ellipsis, which cuts where
    Figma does ([0430](decisions/0430-one-line-ends-in-an-ellipsis.md)). One with a
    line break of its own has the four lines there too
    ([0553](decisions/0553-line-breaks-and-blanks-in-a-text.md)).
132. **Gradients and shadows are the contract's text with each color as CSS has it**
    (0042).
133. **A picture that covers or fits also gets its size, `center` and `no-repeat`, said
    for every background of the box** (0042). The coordinator's term: a picture is
    written only where the contract names its file.
134. **A background with a picture that cannot be written is left whole, gradients too,
    and the report says what a person does, before the write and at it** (0042).
135. **A trial of a new stylesheet that throws takes the new files away again** (0042).
136. **A path in the contract stays while its hash is the contract's; where code shows the
    picture it is code's path; the `By hand` line names the file** (0042). The
    coordinator's term, in place of 0025's "a picture code does not have is written
    with no path".
137. **Parts that fill one box along its direction and were not laid out evenly read
    can't compare there** (0043), where the size of the box is not set. Where it is,
    each has the size it is laid out at
    ([0518](decisions/0518-shares-of-the-room-that-are-not-even.md)). The coordinator's
    term: the reader renders, so it can see that they are not even. Even is within half
    a pixel, among the items in the flow that grow and state no size of their own.
138. **A hello that is wrong closes that socket and ends nothing; the window passes on
    only what the bridge can ask** (0044, the coordinator's terms). No shared secret:
    the design accepts a poser, and that is the owner's to change. The plugin still
    dials `localhost`: Figma's manifest did not take `127.0.0.1` (the plugin stopped
    when it was tried).
139. **A token's name is written as `var(--...)` with a backslash before each sign that
    is no letter, and not at all with a blank, a brace, a quote, a semicolon or a
    backslash in it (0550); a path from a contract is held to the folder after it is
    resolved; every printed line has its control characters replaced by `?`** (0044, the
    coordinator's terms).
140. **The plugin's own code is tested against stand-ins for Figma's nodes**
    (`packages/plugin/test`): plain objects with the fields the code touches, each
    encoding what was seen in Figma for its case. They hold what the plugin reads and
    what a write leaves alone. Only the live loop and a person check Figma itself.
141. **A refit after a write writes only where a gradient's line runs, and only on a
    frame whose size changed** (after a review, 2026-12-06). The coordinator's term: a
    write changes nothing it was not asked to write.
142. **After a write, no layer the write did not name is changed, and on a named layer no
    field it did not name** (the second review round, 2026-12-06). Three passes run over
    the whole set after any write, because a change of words or of a size reaches other
    layers: layers that fill are let hug for a moment, shadows stand where the frame's
    clipping lets Figma draw them, and a border in bands is as deep as its sides. Each
    now leaves what it finds: a text keeps a fixed size on its other axis; shadows move
    only when a frame starts or stops clipping, as the effects they are; a border is
    fitted again only where the tool drew it and its frame has another size, and only
    its paint is written. A write of a color keeps the paints that are turned off. An
    order of layers is refused where two layers carry one mark. It is held by a check,
    not a list of cases: in the plugin's tests, everything of every layer of a set, raw,
    before and after an unrelated write, on a set with one of each thing a designer
    might add. The live loop's step 14 holds the part a contract can say, through
    the plugin's ordinary read: a text with a fixed height that fills, and a hidden
    layer held on two sides. A hidden shadow, an effect style and a border of a person's
    own cannot be made with the operations the plugin has, and no request that writes
    raw fields is added for them (the coordinator's call): they are a check for a person
    in `docs/demo-stage-3.md`.
143. **A distance that comes with a token stands at what the variable is worth in the
    Figma file** (the same round): a side's distance, an outline's width and its
    distance. A bound field does that by itself; a position cannot be bound, so the
    plugin places it and notes the variable. Placed at code's number, the note did not
    count where the file's variable is worth another, and every sync wrote it again.
144. **Two sides that meet in two colors read can't compare in code, unless one is at
    most 1px wide** (0045, the coordinator's rule). The other choices: to carry them and
    call a bar a triangle, or to draw each side as a shape of its own, which is a fourth
    helper layer and an estimated 120 to 180 lines. An arrow made of borders alone is a
    drawing in a new contract ([0513](decisions/0513-an-arrow-made-of-borders.md)).
145. **What the plugin's window says is made in core, and what the contract does not say
    is said by itself** (the fourth review round, 2026-12-06; the coordinator agreed).
    A set is said to be as the contract says only where every value the contract says,
    written out or at rest, was read from it and agrees. A field the contract is silent
    on that has no resting value (how wide a part is) is no difference and no
    agreement: it gets a line of its own. Above three part-and-field pairs a reason is
    said with a count, as in the report.
146. **How a size is read in code** (0046, the coordinator's nine rules). The agent's
    calls in it: a stated length is held against the layout only along a flex box; a
    form control hugs in a plain block and is stretched across a flex box, in a grid and
    where both sides hold it, as Chrome lays it out; a `flex-basis` in pixels is read
    as the length and no longer named as not carried.
147. **The room of white space is as wide as a space is where the white space lies**
    (the same round). Whether there is room is asked of where the parts' words stand in
    the line. How wide it is is asked of a space put into the element that holds the
    white space, so that the same space reads the same number wherever in the line it
    stands: measured between the words themselves it came out as 4.44px in one place
    and 4.45px in another.
148. **A last agreed copy with no contract beside it is replaced** when `generate`
    writes that contract again (the same round). It is the tool's own file. A new
    contract never writes over a file, whatever the case of its name, and the copy of a
    living contract is named after that contract's file, so it is caught with it.
149. **A new component comes from the contract the run leaves** (0048, the coordinator's
    term, in the fifth review round). The agent's calls in it: what the contract takes
    in that first look is noted as passed on from Figma, as in any round; a merge that
    would not be valid makes no component; a component taken away again leaves code
    read as "the contract names no component".
150. **A table of ordinary CSS, and what it made the reader say** (0049, the
    coordinator's order, in the fifth review round). The agent's calls in it: the line
    about a font the machine does not have is said first and does not change how a
    command ends; whose font a room of white space was measured in is taken from the
    row, the box and its items; a property that is handed down is named on the part
    where it starts; `white-space` is named for `nowrap` and `pre`, not for the values
    that wrap; the fonts a page loads are waited for. In the tenth rule of 0046: where
    `fill` is not held against the layout (along a flex box, in a grid, out of the flow,
    with a minimum or a maximum, in a box that scrolls), and `hug` only for the width.
151. **A part that is not displayed is carried as `display: none`** (0047, the
    coordinator's term for carrying it), **and nothing else of it is compared there**
    ([0419](decisions/0419-what-is-hidden-says-nothing.md)). The agent's calls in it:
    the element is asked how it lays out by the `display` it has in the nearest mount
    that shows it (the same state, and the most values alike); an image or a drawing,
    which is laid out at no size where it or what holds it is not displayed, has the
    size it has in that mount, and what else only the layout says of a hidden part (a
    corner in percent) is read there too; a layer that a true/false property shows
    always reads `shown`; a variant's own frame is never hidden.
152. **A component that fills is shown at a declared width, on both sides** (0050; the
    coordinator's terms: the contract holds the width and the setup file gives the first
    value, the fixture declares 320px, a token bound to the width of a root that fills
    is the declared width, `generate --from figma` reading a fixed root as a fixed width
    stays a limit, with no width declared nothing changes but one line, and the rules
    the record lists; after a second review, also the coordinator's: the fact has two
    sides, the contract and Figma, code is mounted at the width and checked outside the
    merge, a root that is not as wide as declared ends the run with code 1, a width left
    where the root does not fill is refused and never deleted for a person, and
    `generate` never writes a width the check would fail). The agent's calls in it: the
    field is `shown-width`, a value of the look on the root, so one option can have its
    own (a full-width form, one variant a designer resized alone); the setup file's
    value is tried only for a contract with no parts yet, and for one whose root begins
    to fill in code (0563); a mount takes its width from the contract's rules for its
    own combination, also for an option the contract does not have yet; a plain number
    in Figma counts as its word only where a width is declared or was agreed (the
    reading of rule 2); the two widths agree within 1/64 px; code is rendered again at
    most three times before a component is said not to settle; a zoomed root's width is
    counted in the pixels of the box it stands in.

From Stage 4, made by the agent under the owner's word of 2026-12-08 ("set a goal, and
then I give you permission to make the recommendations that you see fit"):

- The system of the first reading is Radix Themes, and it lives outside the repo. The
  agent cannot know whether the owner holds it out.
- `code.wrapper`: the setup file names the one component every component is mounted
  inside ([0053](decisions/0053-what-a-component-is-mounted-inside.md)).
- A component gets 30 seconds and 50 milliseconds more for each mount, one that runs
  out is not read alone, and two in a row are the browser's trouble.
- A look with more than 6,000 combinations of options and states is not compared, and
  the component is blocked with the count. The number is what was seen to fit on
  2026-12-08, not a rule of the design.
- How 0054 was built, after the owner's "Yes, build it" (2026-12-09): the word is
  `only`; options can be kept as well as props; the resting option has to be on both
  sides; a rule that names both sides' own is refused; one name that means two things
  is two props; a combination nobody has a word on starts as the one at rest; a
  true/false prop kept in code keeps `"kind": "VARIANT"` as its word for changing the
  look; no new component is written from a contract that keeps something in Figma
  ([0054](decisions/0054-combinations-that-do-not-multiply.md), "What was decided in
  building it").
- A default code does not write is the one option the component looks like with the
  prop left out ([0055](decisions/0055-a-default-that-is-seen.md)). Measured, not
  declared: the agent took that to be within "declared, never guessed", as a state read
  from the look is.
- A contract can say how far it reaches (`"reach": 2`: the combinations with at most two
  props away from rest), and the tool writes that once, for a new contract whose mounts
  are over the limit ([0056](decisions/0056-how-far-a-contract-reaches.md)). What is
  beyond is not in the contract: nothing is filled in. Decided in building it: no set
  is made in Figma that would have combinations beyond the reach; a part a true/false
  prop shows is held one prop nearer to rest; the mounts go around the contract's rest.
  Decided when the kit was paired: the steps are counted in what code has, so an option
  only Figma has is none.
- A part can be kept on one side, with the word a prop is kept with (`"only": "code"` or
  `"only": "figma"` on the part): the other side has no word on it and is not given it
  ([0057](decisions/0057-a-part-kept-on-one-side.md)). The owner was asked about pairing
  parts by name; measured, it was not names, and the agent decided this instead. Built
  the same day.
- The setup file can say which variable stands for which token (`figma.variables`,
  [0058](decisions/0058-a-variable-named-for-its-token.md)), for a kit whose variables
  have no code syntax. Measured first: names are a small part of what differs against
  the first real kit (2% of the values, once built), not most of it, as the agent had
  told the owner. Built the same day.
- A part's layer can be named by its path (`"layer": "checkbox-container/checkbox"`,
  [0059](decisions/0059-a-layer-named-by-its-path.md)). The tool reads and writes the
  layer at the end and makes none there. Built the same day.
- A new contract whose mounts pass the limit only once its true/false props are drawn
  as variants gets its reach in the run that writes it
  ([0056](decisions/0056-how-far-a-contract-reaches.md), point 10). Code is then read
  once more in that run.
- A prop that takes one of a list of words, or a table whose every key takes one of
  them (an option for each screen width), is read as a choice of those words; the
  table is not carried, and that is said
  ([0060](decisions/0060-a-prop-that-takes-a-table.md)).
- A value Figma holds as a variable that code has no token for is compared by what
  the variable is worth on its layer, and is a match where that is what the contract
  says; it is said once a component under "Not carried"
  ([0061](decisions/0061-a-variable-compared-by-its-worth.md)).
- `dsc init` writes a first setup file from where the components are, with the same
  first values for every system, guesses nothing from the project, and says what the
  file leaves to a person
  ([0062](decisions/0062-init-writes-a-first-setup-file.md)).
- A prop the setup file names as an attribute (`code.attributes`) is not carried and
  is given no sample text, and a text prop whose sample text no combination shows is
  said under "Not carried"; the tool names no prop itself
  ([0063](decisions/0063-a-prop-that-is-an-attribute.md)).
- `children` that React's types give is read where the contract has it, and a new
  contract keeps it where a render shows its text
  ([0064](decisions/0064-children-that-react-gives.md)).
- The setup file names the family Figma draws for one it does not have, and the CLI
  alone applies it ([0065](decisions/0065-the-family-figma-draws.md)).
- A paint bound to a color variable counts as bound where it stands at full opacity or
  at the opacity the variable has. No record: it is a fix to how Figma is read.
- The run that draws a new set gives the contract what the drawn layers have where
  it says nothing and code has no word, and decides once more. No record: the report
  already said "sync adds them to the contract"; this is the run doing it.
- A mixed color is read as plain red, green and blue. No record: two rows of the
  table of CSS had it as a named gap.
- What a beta user is given ([0067](decisions/0067-what-a-beta-user-is-given.md)): a
  packed CLI, the plugin as a folder, one page. Nothing is on npm or in the Figma
  Community yet; the package's name and version are the owner's to change.
- A box with nothing in it is read at its laid-out size, never as "hug". No record: a
  fix to how CSS is read, with two rows in the table.
- Content given as a prop ([0068](decisions/0068-content-given-as-a-prop.md)): a prop
  that takes what React can show is a text prop. Found by looking at the drawn sets.
- A prop that only some shapes of a union props type have is read
  ([0069](decisions/0069-a-prop-some-shapes-have.md)), where the shapes agree on its type.
- An element whose classes change with a true/false prop is the same part. No record:
  a fix to how the parts are read, with a row under the limits.
- A big write to Figma gets more time ([0066](decisions/0066-a-big-write-gets-more-time.md)):
  2 seconds a variant on top of the 120. The number is a guess from two draws.
- The rules of a look are unfolded and settled a field at a time, the conditions tried
  are made from the combinations still wrong, and the report gathers its reasons in
  place. The answers are the same; the agent changed how they are
  reached, without a record of its own, because the first real system's Button did not
  finish otherwise.
- The words for a set of combinations ("size=1", "6 of 18 combinations") are read off
  what the combinations share, and no longer found by trying every condition. Where
  none are given the answer is the count, also where a prop is kept on one side.
- The kit of the first reading is a community file, copied into the owner's drafts on
  his word of that evening, and only read.
- A float whose margins take back its whole width is read as out of the layout,
  held to the side it floats to
  ([0134](decisions/0134-a-float-that-takes-no-room.md)). The box it is in is said to
  have a position of its own, which among its own box's parts puts it over those
  with none: the agent took that for the smaller fault.
- The report's first lines say a picture at a size or a place of its own, as they
  say a gradient that does not fill its box (0131, added to on 2026-12-13).
- A picture a background shows once is a part of its own, an SVG as a drawing
  ([0135](decisions/0135-a-picture-shown-once-is-a-part.md)). In `main` since the owner raised the line cap on 2026-12-13.
- A prop can be named an attribute for one component, by its file
  ([0133](decisions/0133-an-attribute-named-for-one-component.md)): the form of the
  entry (`"src/Card.tsx:bg"`) is the agent's choice.
- A part alone in its box that code moves or scales from its place in the flow is
  said where the browser shows it
  ([0138](decisions/0138-a-part-moved-in-its-row.md)). In `main` since the owner raised the line cap on 2026-12-13. It was narrowed
  after its first build, and changes no older folder since.
- A part that code draws as another drawing in some combination has a drawing for
  each, as one more field of its look, `drawing`
  ([0139](decisions/0139-a-drawing-for-each-combination.md)). In `main` since the owner raised the line cap on 2026-12-13. It
  takes the place of 0115's line, and every contract with a drawing shows a line
  once that a sync settles.
- Two drawings that two true/false props bring to one place are told apart, where
  the props are variants, by the drawing each prop shows alone
  ([0140](decisions/0140-two-drawings-at-one-place.md)). In `main` since the owner raised the line cap on 2026-12-13.
- An item of a row with a margin above or under it is read as standing in a box of
  its own, with the margin as its padding, and a set gets a frame for it
  ([0141](decisions/0141-a-margin-across-its-row.md)). A margin under zero, the same
  above and under, makes the box lower than the item. Only for a new contract, or
  one that has a part for such a box. In `main` since the owner raised the line cap on 2026-12-13.
- So is every other item whose margin shows and is not the gap of its box, in a
  row, a column or a block's flow
  ([0164](decisions/0164-every-margin-that-shows.md)): above the first item, across
  a column, and between items that are not spaced evenly. A margin under zero at an
  edge is taken from the padding there.
- A grid whose named areas are one row, each name once, is a row where every item
  stands in one area by its name, in the order of the areas; a column with nothing
  in it is left out where it takes no room
  ([0142](decisions/0142-one-row-of-named-areas.md)). In `main` since the owner raised the line cap on 2026-12-13.
- White space a stylesheet puts at the end of an inline element's words, or before
  them, is room in the line, and content that is nothing but white space in the
  line is no part ([0143](decisions/0143-a-space-a-stylesheet-puts-after-words.md)).
  In `main` since the owner raised the line cap on 2026-12-13.
- A prop that takes one of its words, a list of them, or a table whose keys take a
  word, a list or a table again is a choice of the words
  ([0136](decisions/0136-a-list-of-its-options-and-a-table-in-a-table.md)). The line
  for the table names its keys in the alphabet's order, six at most, also for a
  table of 0060: that changed a line in reports that exist.
- The variable of a token with a dot in its name is named with `_` for the dot
  ([0137](decisions/0137-a-token-with-a-dot-in-its-name.md)): the sign is the
  agent's choice, and its code syntax keeps the dot.
- A state a script marks with an attribute is named in the setup file, `code.states`
  ([0144](decisions/0144-a-state-a-script-marks.md)): the key and its form are the
  agent's choice. A line its dashes leave undrawn is no part of a drawing
  ([0145](decisions/0145-a-line-its-dashes-leave-undrawn.md)); an empty box that fills
  a box that hugs is the size it is laid out at
  ([0146](decisions/0146-an-empty-box-that-makes-its-box-wide.md)); what a stylesheet
  draws alone in its box, with a margin or a shift, is out of the layout at its
  margin ([0147](decisions/0147-drawn-alone-in-its-box.md)); a grid whose named
  areas are rows is a column of those rows
  ([0148](decisions/0148-rows-of-named-areas.md)); the inner shadow of a frame with
  no fill is on a rectangle of its own
  ([0149](decisions/0149-an-inner-shadow-of-a-box-with-no-fill.md)); a folder's
  index is found as `.mjs` and `.mts` too
  ([0150](decisions/0150-a-folder-whose-index-ends-in-mjs.md)); more than ten props
  not carried for one reason are one line
  ([0151](decisions/0151-props-not-carried-for-one-reason.md)). All in `main` since
  the owner raised the line cap on 2026-12-13.
- A variable of another kind than a token's value is not the token's variable, and
  one of the right kind is made beside it
  ([0152](decisions/0152-a-variable-of-another-kind.md)): two variables of one name
  in a file, in two collections, is the agent's choice over refusing the write.
- A shadow whose color is `oklch(…)` is read
  ([0153](decisions/0153-a-shadow-in-oklch.md)); a layer of a background that is
  `none`, or sized at nothing, is left out
  ([0154](decisions/0154-a-background-layer-that-is-none.md)); a size worked out
  from a percent is the pixels the browser gave where a plain percent would be,
  and a `clamp` laid out at its middle value is that value
  ([0155](decisions/0155-a-size-worked-out-from-a-percent.md)).
- The values of tokens are kept in step, light and dark
  ([0161](decisions/0161-a-tokens-new-value.md)), so a variable that is worth
  something else than its token is a difference and ends a run with code 1. That was the
  question 0072 left to the owner.
