# DS Contracts: the contract format

**Draft candidate. Format version 1 (`"contract": 1`). Written 2026-12-13.**

This page describes the contract file independently of the tool in this repository. It
specifies what the file contains, what each field means, how each value is written,
and what a program has to do to read and write the file in a way that other programs
can rely on. The tool in this repository is one implementation. If this page and the
code in `packages/core/src` disagree, the error is in this page. Please open an issue.

This is a draft, and nothing in it is final. The parts most likely to change are
listed under "Open in this draft" at the end.

## 1. What a contract is

A design system component can exist both as a component in code and as a component set
in a design file. A contract is a single JSON file that states, in neutral terms, what
the two have in common:

- the component's props, their options and their defaults;
- the states it can be in;
- the parts it is made of;
- what each part looks like in every combination of options and states;
- where each side keeps its copy, and under what names.

A contract contains only what both sides can express. A click handler or a loop, for
example, is not in it, so a change to one does not change the contract.

This version of the format has two sides. The binding keys name them `code` and
`figma`. A side is read by a **reader** and changed by a **writer**. The contract sits
between the two sides.

### Words used on this page

| Word | Meaning |
|---|---|
| side | One of the places where a component is kept: `code` or `figma`. |
| prop | A named input of the component that both sides can express: a choice of options, true/false, text, or a slot. |
| option | One of the values an enum prop can take. |
| state | One of `hover`, `active`, `focus-visible`, `disabled`. The resting state is called `default`. |
| combination | One option for every enum prop, and `true` or `false` for every true/false prop drawn as a variant. |
| part | A named piece of the component: a box, a text, a drawing or a component. |
| field | One style property of a part, such as `gap` or `color`. |
| the look | Every field of every part in every combination and state. |
| token | A named design value, written `{name}`. |
| at rest | The value a field has when nothing sets it, such as `0px` for a padding. |
| fact | An address and a value: the unit that is compared and merged. |
| last agreed copy | A record, kept beside the contract, of what the sides last agreed on. |

"Must" on this page states a requirement for a conforming program. "May" states a
permission.

## 2. The file

- There is one contract per component, in a file named `<stem>.contract.json`.
- The stem is the component's name in lowercase ASCII letters and digits, with a dash
  between its words: `IconButton` becomes `icon-button`. A name with no ASCII letter
  or digit has no stem, and a component with such a name cannot have a contract.
- On some file systems, two contracts whose file names differ only in case are the
  same file. A writer must refuse to create the second.
- The content is JSON, encoded as UTF-8, and ends with one line break.
- A key that this page does not define, at any level, belongs to the author (a key for
  an owner or a note, for example). A program that reads a contract must accept such a key, and
  one that writes it must keep it.

A shortened example of a contract:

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
    { "name": "children", "type": "text", "default": "Children",
      "bindings": { "figma": { "kind": "TEXT", "property": "Children" }, "code": { "prop": "children" } } }
  ],
  "states": ["hover", "active", "disabled"],
  "anatomy": {
    "root": {
      "styles": { "flex-direction": "row", "gap": "{space-2}", "padding-top": "{space-2}",
                  "background-color": "{color-action-primary-bg}", "width": "hug", "height": "hug" },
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
    { "if": { "variant": "primary", "state": "hover" },
      "set": { "root": { "background-color": "{color-action-primary-bg-hover}" } } }
  ]
}
```

## 3. Top-level fields

| Key | Required | Value |
|---|---|---|
| `contract` | yes | The number `1`: the format version. |
| `id` | yes | A non-empty string that identifies the component among all the contracts of a system. By convention it is `<prefix>.<stem>`. Two contracts of one system must not share an id. |
| `name` | yes | A non-empty string: the component's name. It belongs to neither side: each side keeps its own names under `bindings`. |
| `description` | no | Free text. |
| `bindings` | yes | An object that records where each side keeps the component. See below. It may be empty. |
| `props` | yes | A list of props. It may be empty. |
| `states` | yes | A list of states. Each is one of `hover`, `active`, `focus-visible`, `disabled`, and none is listed twice. It may be empty. |
| `reach` | no | A whole number, 1 or more, that limits the combinations the contract covers. See section 6. |
| `anatomy` | no | An object with one key, `root`, which contains the parts. See section 7. |
| `when` | no | A list of rules, each of which changes the look in some combinations. See section 10. |

### `bindings`

| Key | Value |
|---|---|
| `bindings.code` | `{ "file": …, "export": … }`. The component's file, as a path inside the system's folder, and the name under which the component is exported. Both are required when the key is present. If the key is left out, the contract names no component in code. |
| `bindings.figma.fileKey` | The design file that contains the set. |
| `bindings.figma.nodeId` | The id of the component set in that file. If it is left out, the contract is paired with no set. |
| `bindings.figma.stateProperty` | The name of the set's state property, if it is not the name the system declares. |
| `bindings.figma.stateDefault` | The label of the state property's resting option, if it is not the label the system declares. |
| `bindings.figma.states` | An object that maps a state to its label in the set. It has an entry for each state whose label is not the one the system's naming rule gives. |

A contract is paired with a set by the set's node id and by nothing else. A program
must never pair a contract with a set because the two have the same name. Two
contracts must not name the same node. If two do, a program that writes refuses both.

## 4. Props

Each entry of `props` is an object.

| Key | Required | Value |
|---|---|---|
| `name` | yes | A non-empty string that is unique among the props of the contract. It is the prop's name in the contract, which may differ from its names on each side. |
| `type` | yes | `"boolean"`, `"text"`, `{ "enum": [...] }` with at least one option, or `{ "slot": "ui.icon" }`. Each option is a non-empty string, listed once, with no line break or other control character in it. A slot names another contract by its `id`. |
| `default` | no | For an enum, one of its options. For true/false and for a slot, `true` or `false`. For text, a string: the text the prop is shown with. |
| `only` | no | Keeps the prop, or some of its options, on one side. See below. |
| `visual` | no | `true` or `false`. `false` marks a prop that has no visible effect, such as an `aria-label`. It is a note for a person and changes no comparison. |
| `description` | no | Free text. |
| `bindings.code.prop` | no | The prop's name in code. If it is left out, the name in code is the same as the name in the contract. If it is the name of a text prop followed by `?`, the prop states whether that text is given. See below. |
| `bindings.figma.kind` | no | `VARIANT` for an enum, `TEXT` for text, and `BOOLEAN` or `VARIANT` for true/false and for a slot. `INSTANCE_SWAP` for a slot that is always given: the set has its instance swap and no true/false property for it. |
| `bindings.figma.property` | no | The property's name in the set. If it is left out, the name is the one the system's naming rule gives. |
| `bindings.figma.values` | no | For an enum, or for a true/false prop drawn as a variant (whose options here are `false` and `true`): an object that maps an option to its label in the set. It has an entry for each option whose label is not the one the naming rule gives. No label is used for two options. |
| `bindings.figma.open` | no | For a slot only. `true` draws it as a native Figma slot, which accepts any content, instead of an instance swap. |
| `bindings.figma.swap` | no | For a slot only. The name of the instance swap in the set. If it is left out, the name is the one the naming rule gives for the prop's name with `Swap` after it (`Slot` if `open` is `true`). |

**The option a prop rests at** is its default if that is one of its options, and its
first option otherwise. A true/false prop rests at its default, or at `false` if none
is stated.

**A true/false prop drawn as a variant.** A true/false prop is a true/false property
in the set. With `"bindings": { "figma": { "kind": "VARIANT" } }` it is a variant
property with two options instead. Such a prop is included in the combinations, and a
rule can name it: `"if": { "fullWidth": "true" }`. Use this form for a prop that
changes the look when it is switched.

**A slot** is a prop that takes a component, such as an icon. `{ "slot": "ui.icon" }` names the
contract of the component the slot is shown with. A slot is accepted wherever a true/false prop is
called for: it is true when something is in it and false when nothing is. In the set, a slot is a
true/false property that shows the layer, and an instance swap on that layer. A slot whose
`bindings.figma.kind` is `INSTANCE_SWAP` is always given: the set has the instance swap and no
true/false property, and the slot is always true. A slot with `"open": true` has a native Figma
slot in the set in place of the instance swap. Which component the slot is shown with is a fact of
the contract and of the set, where it is the default of the instance swap. Which component fills
the slot in a given use of the component is not a fact of the contract.

**Whether a text is given.** A true/false prop whose `bindings.code.prop` is the name of a text
prop in code followed by `?` (`hint?`) states whether the component is given that text. It is not
a prop of the component itself. When it is true, code is given the text, and when it is false, the
text is left out. The contract and Figma state whether the text is shown by default and what the
default text is. Neither default is compared with a default in code. The prop's type is
`"boolean"`, and the text prop it names must be in the contract. It is drawn as a variant if more
changes without the text than its own element, such as a hint that shows where there is no error.

```json
{ "name": "hint", "type": "text", "default": "Hint" },
{ "name": "showHint", "type": "boolean", "default": true, "bindings": { "code": { "prop": "hint?" } } }
```

**A prop named `state`** plays no part in the look, because rules use that word for the state. In
a contract the tool writes, a prop that is called `state` in code is called `stateProp`, and its
name in code is recorded in its bindings.

An enum prop may have the option `none` if its prop in code has no option of that name.
If code writes no default for the prop, code is given `none` by leaving the prop out. In a
contract the tool writes, such an option comes first and is the default, for a prop that code
may leave out and that looks like none of its options when it is left out.

### `only`: a prop kept on one side

- `"only": "code"` or `"only": "figma"` states that only that side has the prop. The
  other side is never given the prop and has no name for it.
- `"only": { "code": ["purple", "cyan"], "figma": ["brand"] }` keeps the listed
  options on the side they are listed under. This form is allowed on an enum only.
  Each option it names must be an option of the prop, must be named on one side only,
  and must not be the option the prop rests at, because both sides need that option.

A side that lacks a prop shows the look with the prop at rest. The look is then stated
for each side's own combinations, never for the product of the two. A rule whose `if`
names something kept in code together with something kept in Figma applies in no
combination and makes the contract invalid.

`only` is a statement made by a person. A program must not write it on its own, except
on a text prop that only a component in this one shows (`texts`, section 7).

## 5. States

The list of states is closed: `hover`, `active`, `focus-visible`, `disabled`. The
resting state is not listed. When a rule or an address needs a word for it, it is
written `default`.

In the set, the states are one variant property, whose resting option represents
`default`. In code, `disabled` is a prop, and the other three are what the component
shows under the pointer, while it is pressed, and when it has keyboard focus.

A state is listed if the component looks different in it. A contract may also list a
state in which the component looks as it does at rest, or an `active` state in which it
looks as it does in `hover`. Code then shows nothing new in that state, and that is not
a difference.

## 6. Combinations and reach

A **combination** gives one option to every enum prop and `true` or `false` to every
true/false prop drawn as a variant. The look is stated for each combination in each
state: the resting state and every state the contract lists.

A combination is written as text in this way: each prop as `name=option`, with the
props sorted by name and joined by commas. If the contract has no such prop, the
combination is written `-`.

```
size=sm,variant=primary
```

A `%`, a `,` or an `=` inside a name or an option is written as `%` followed by the
character's two hex digits (`%25`, `%2C`, `%3D`).

**`reach`.** A component with many props can have more combinations than it is practical to
read or draw. `"reach": 2` states that the contract covers the combinations in which
at most two props are away from rest, each in every state. The other combinations are
not in the contract, and a conforming program must not read, compare, draw or fill in
anything in them. If the key is left out, the contract covers every combination.

A prop is away from rest when it is at an option other than the one it rests at. Only
the options that code has are counted: a prop at an option that only Figma has
(`only`) does not count as away from rest.

## 7. Parts

`anatomy.root` is the part for the component itself: its own element in code and its
own layer in a variant, or the layer inside the variant that its `bindings.figma.layer`
names. A part may contain more parts under `parts`, keyed by name,
and each of those may contain further parts.

A part's name consists of letters, digits, `_` and `-`, and no two parts of a contract
have the same name. The root's name is `root`.

| Key | Value |
|---|---|
| `text` | Makes the part a **text**. The value is either `{ "prop": "children" }`, which names a text prop of the contract that fills the part, or a non-empty string, which is the text the part always shows. A text has no parts. |
| `svg` | Makes the part a **drawing**. The value is the markup of one self-contained `svg` element. A drawing has no parts and no `text`. |
| `component` | Makes the part a **component**. The value is the `id` of another contract, and the part is an instance of that contract's component. It has no parts, no `text` and no `svg`. It is not allowed on the root, and the value cannot be this contract's own `id`. |
| `texts` | On a component only. An object that maps the name of a text prop of the other contract to the text that prop is given: either `{ "prop": "actionLabel" }`, which names a text prop of this contract, or the text itself. A text prop that no text part of this contract shows is kept in code (`"only": "code"`): in Figma the instance's own property has the words. |
| `slot` | On a component only. The name of the prop of this contract through which the component is given. That prop's type is a slot that names the same contract as the part. If the key is left out, this contract's component always has the part. |
| (none of `text`, `svg`, `component`) | The part is a **box**. |
| `visible` | `{ "prop": "dismissible" }` names a true/false prop of the contract. The part is shown when that prop is true. `"always": { "type": ["badge"] }` beside it names one enum prop and one or more of its options (or a true/false prop drawn as a variant, with `"true"` or `"false"`). The part is then also shown in those options, whatever the value of the true/false prop. If the prop named by `visible` is itself drawn as a variant and a rule sets the part's `display`, the part is shown where `display` is `shown`, whatever the value of the prop. If the key is left out, the part is always shown. |
| `only` | `"code"` or `"figma"`: only that side has the part and every part under it. The other side is not read for the part, and the part is not written to it. The contract still contains the part's look. Not allowed on the root. It is a statement made by a person, and a program must not write it on its own. |
| `styles` | An object that maps a field to its value: what the part looks like before any rule changes it. |
| `bindings.code.selector` | A selector that finds the part's element under its parent part's element. It is one step to a child. See below. |
| `bindings.figma.layer` | The layer's name under the parent part's layer. If the key is left out, the layer has the part's name. A layer there that has the whole value as its name is the one meant, whatever characters are in the name. Only if there is none, a value with a `/` in it is a path down from the parent part's layer, and names joined by ` \| ` are layers the set shows one at a time for the part: the part is the first of them that is shown, or the first that exists if none is shown. A name followed by `[2]` is the second layer of that name, and so on. `.` means the part is painted on its parent part's layer: only its background, border, radius, outline and shadow are read there. On the root, the value is a path from the variant's own layer. |
| `parts` | More parts. Allowed on a box only. |

**A selector step** is one of:

- a tag, a class, or both, with any number of classes: `span`, `.icon`, `span.icon`;
- any of those with a position among the elements of its tag: `span:nth-of-type(2)`;
- `::before` or `::after`: what a stylesheet inserts before or after the element's
  content;
- `::placeholder`: the text a form field shows while it is empty;
- `::picture`: what the element's background draws at a size or a place of its own (a
  picture or a gradient shown once, for example), as a box under everything in the
  element, and `::picture.dsc-layer-1`, `::picture.dsc-layer-2` and so on where there are
  several;
- a pair of attribute selectors of the form `[data-scope="Name"][data-part="part"]`.

The part's element is the first child that matches the step. If the step has a class
and several children match it, it is the first of them that is displayed. A position is
counted in the combination nearest to rest that has the element. In the other
combinations, elements that belong to other parts are not counted, so an element of the
same tag that a prop adds or removes does not turn the part into another one.

A text with no selector is the text directly inside its parent part's element. A drawing
with no selector is its parent part's element itself. A component with no selector is the
first child that its component made, and a second such part in the same box is the second
of those children.

## 8. The look's fields

Which fields a part carries depends on its kind. A contract that gives a part a field
that its kind does not carry is invalid. Where CSS has a property for a field, the
field has that property's name.

### A box carries

| Field | Value | At rest |
|---|---|---|
| `flex-direction` | `row` or `column` | none |
| `justify-content` | `flex-start`, `center`, `flex-end`, `space-between`, `space-around`, `space-evenly` | none |
| `align-items` | `flex-start`, `center`, `flex-end`, `baseline` | none |
| `gap` | a length, which may be below zero, or a token | `0px` |
| `flex-wrap` | `nowrap` or `wrap`: whether the items of a row wrap onto a new line | `nowrap` |
| `row-gap` | a length or a token: the space between two lines of a row that wraps, or between two rows of a grid | `0px` |
| `grid-template-columns` | `none`, or the columns of a grid, with a space between them, each a number of shares (`1fr`), `auto` or a length. The grid's items fill its cells in order, one row at a time | `none` |
| `z-order` | `auto`, or the names of all the box's parts, each once, with a space between them, in the order they are drawn, bottom first | `auto` |
| `padding-top`, `padding-right`, `padding-bottom`, `padding-left` | a length or a token | `0px` |
| `width`, `height` | `hug`, `fill`, a length or a token. A length is the size of the whole box, including its padding and borders. | none |
| `min-width`, `min-height` | a length or a token | `0px` |
| `max-width`, `max-height` | `none`, a length or a token | `none` |
| `shown-width` | `none`, a length or a token: the width at which a component that fills the available width is shown. Allowed on the root only, and only in combinations in which the root's `width` is `fill`. | `none` |
| `top`, `right`, `bottom`, `left` | `auto`, a length, which may be below zero, or a token. `top` and `left` can also be `center`. | `auto` |
| `background-color` | a color or a token | `transparent` |
| `background-image` | `none` or a list of backgrounds. Each color of a gradient can be a token, but the whole value cannot. | `none` |
| `border-top-width`, `border-right-width`, `border-bottom-width`, `border-left-width` | a length or a token | `0px` |
| `border-color` | a color or a token | `transparent` |
| `border-top-color`, `border-right-color`, `border-bottom-color`, `border-left-color` | `auto` (the border's color), a color or a token | `auto` |
| `border-style` | `solid`, `dashed` or `dotted` | `solid` |
| `border-top-left-radius`, `border-top-right-radius`, `border-bottom-right-radius`, `border-bottom-left-radius` | a length or a token | `0px` |
| `outline-width` | a length or a token | `0px` |
| `outline-color` | a color or a token | `transparent` |
| `outline-offset` | a length, which may be below zero, or a token | `0px` |
| `outline-style` | `solid`, `dashed` or `dotted` | `solid` |
| `overflow` | `visible` or `hidden` | `visible` |
| `box-shadow` | `none` or a list of shadows. A shadow's color can be a token, and so can each of its lengths, but the whole value cannot. | `none` |
| `filter` | `none`, or a blur of the part and everything in it, such as `blur(4px)`. Never a token. | `none` |
| `backdrop-filter` | `none`, or a blur of what lies behind the part, such as `blur(8px)`. Never a token. | `none` |
| `opacity` | a number from 0 to 1, or a token | `1` |
| `rotate` | degrees clockwise from `-180deg` to `180deg`, such as `45deg`. Never a token. | `0deg` |
| `display` | `shown` or `none` | `shown` |

### A text carries

| Field | Value | At rest |
|---|---|---|
| `content` | `auto` for the words the part has in `text`, or other words in double quotes, such as `"New"`: the words the part shows where a rule sets this field. It has an effect only on a part whose `text` is its own words. A part that shows a text prop has that prop's words. Never a token. | `auto` |
| `color` | a color or a token | none |
| `font-family` | the first family name, or a token | none |
| `font-size` | a length or a token | none |
| `font-weight` | a whole number from 1 to 9999, or a token | none |
| `font-style` | `normal` or `italic` | `normal` |
| `font-variation-settings` | `normal`, or the settings of a variable font's axes, such as `"FILL" 1, "opsz" 20`. The weight is never one of them, because `font-weight` states it. Never a token. | `normal` |
| `line-height` | `normal`, a length or a token | none |
| `letter-spacing` | a length, which may be below zero, or a token | `0px` |
| `text-transform` | `none`, `uppercase`, `lowercase`, `capitalize` | `none` |
| `text-decoration-line` | `none`, `underline`, `line-through` | `none` |
| `text-decoration-style` | `solid`, `dotted` or `wavy`: how an underline is drawn | `solid` |
| `text-decoration-color` | `auto` (the text's color), a color or a token: the color of an underline | `auto` |
| `text-decoration-thickness` | `auto`, `from-font`, a length or a token: how thick an underline is | `auto` |
| `text-underline-offset` | `auto`, `from-font`, a length, which may be below zero, or a token: how far an underline is from the letters | `auto` |
| `text-align` | `left`, `center`, `right`, `justify` | none |
| `line-clamp` | `none`, or the number of lines after which the text is cut off with an ellipsis | `none` |
| `text-box` | `normal`, or `cap alphabetic`: the text's box is trimmed to the height of its capital letters | `normal` |
| `width`, `height` | as for a box | none |
| `top`, `right`, `bottom`, `left` | as for a box | `auto` |
| `opacity` | as for a box | `1` |
| `display` | as for a box | `shown` |

### A drawing carries

| Field | Value | At rest |
|---|---|---|
| `color` | a color or a token: the text color at the drawing, taken by the shapes in it that use `currentColor` | none |
| `drawing` | `auto` for the part's own markup, or the markup of another `svg` element: the drawing the part shows in the combinations a rule names | `auto` |
| `width`, `height` | as for a box | none |
| `top`, `right`, `bottom`, `left` | as for a box | `auto` |
| `opacity` | as for a box | `1` |
| `rotate` | as for a box | `0deg` |
| `display` | as for a box | `shown` |

### A component carries

| Field | Value | At rest |
|---|---|---|
| `prop:<name>` | an option of the enum prop with that name in the other contract, or `true` or `false` for a true/false prop. For a slot of the other contract: `false` for nothing, `true` for the component the slot is shown with, or the `id` of another contract, whose component is then in the slot. A rule can change such a field only if the part's own `styles` contain it. A part without the field, as where the other contract got the prop later, stands at that prop's default. | none |
| `state` | `default`, or one of the other contract's states | `default` |
| `color` | `own`, a color or a token. The part has this field only if the other contract has a drawing that takes the text color (`currentColor`) and the part's own `styles` state it. It is the text color around the component. `own` is the color the other contract gives that drawing. | always written |
| `width`, `height` | `own`, `hug`, `fill`, a length or a token. `own` is the size the other contract gives its component. | none |
| `top`, `right`, `bottom`, `left` | as for a box | `auto` |
| `display` | as for a box | `shown` |

The rest of the instance's look is defined by the other contract and is not repeated
in this one.

### What some fields mean

- **`width` and `height`.** `hug` means as large as the part's content. `fill` means
  as large as the space given to the part by the box that contains it.
- **`top`, `right`, `bottom`, `left`.** If all four are `auto`, the part is in the
  layout of the box that contains it. A distance on any side takes the part out of the
  layout and places it that far from the same side of the part that contains it,
  measured from the inside of the border. `center` on `top` or `left` places the part
  in the middle between that side and the opposite one, and the opposite side is then
  `auto`.
- **`border-color`** is the color that most of the sides with a line have. On a tie it
  is the first such color, taking the sides in the order top, right, bottom, left. A
  side with another color has that color in its own field.
- **`display: none`** means the part is not displayed and takes up no space. Where a side
  does not display the part, no other field of it is compared on that side, and nothing
  that is in it.
- **An underline** is described by four fields, `text-decoration-style`,
  `text-decoration-color`, `text-decoration-thickness` and `text-underline-offset`. They
  are part of the look only where `text-decoration-line` is `underline`. For the
  thickness and the offset, `auto` is what a browser draws when the styles state nothing,
  and `from-font` is what the font itself states.
- **The length of a blur** is the one CSS uses. A design tool may count it in another
  way: the number Figma shows for the same blur is twice as large.
- **`rotate`** is a rotation about the middle of the part. The sides and the sizes of
  a rotated part are those it has before the rotation. A part in the layout that is
  rotated by 90 degrees takes up the space it covers after the rotation.
- **`z-order: auto`** means the order in which the contract lists the parts. An order
  states how the parts that are displayed stand over each other. A part that is not
  displayed keeps its place in the order and makes no difference to it.

## 9. How a value is written

Each value has one written form, so that every reader reports the same text for the same
look. A reader must report values in this form. If a person writes a value in another
way that means the same thing, it is read as if it had been written in this form.

| Kind | Written as | Also read as |
|---|---|---|
| A length | pixels, with at most two decimal places: `8px`, `0.5px`, `-4px` | `8.0px` |
| A number | at most two decimal places: `0.5`, `1` | `.5` |
| A color | `#rrggbb` in lower case. With alpha, `#rrggbb/50%`, where the alpha is a whole percent. When the alpha is zero, `transparent` | `#2563EB`, `#abc`, `#2563eb/100%` |
| A token | `{name}`: braces around a name that contains no brace | |
| A word | exactly one of the words listed for the field | |
| The words in `content` | a JSON string with its double quotes: `"New"`. In the contract, which is JSON itself, those quotes are escaped: `"content": "\"New\""` | |
| The axes of a font | for each axis, its four-character name in double quotes, a space and a number. The axes are joined by `, ` and sorted by name: `"FILL" 1, "opsz" 20` | `"opsz" 20, "FILL" 1` |
| A blur | `blur(8px)`, with a length above zero | |

**A shadow list** is `none`, or one or more shadows joined by `, `. Each shadow is
written `x y blur spread color`: four lengths and then a color, each of which may be a
token (`0px 1px 2px 0px {shadow-color}`), with `inset ` in front of an inner shadow. The
name of a token in a shadow contains no space and no comma. The blur is not below zero.
The first
shadow listed is drawn on top.

```
0px 0px 0px 1px #0f172a/4%, 0px 4px 12px 0px #0f172a/16%
```

**A background list** is `none`, or one or more backgrounds joined by `, `, with the top
one first. They are drawn over `background-color`. Each background is one of the
following:

- A linear gradient: `linear-gradient(160deg, #ffffff/16% 0%, transparent 100%)`. First
  comes the angle in degrees, measured as in CSS and below 360, or the corner the
  gradient runs to (`to top right`, `to bottom right`, `to bottom left`, `to top left`).
  Then come two or more colors, each with its position as a percentage from 0 to 100.
  A color may be a token (`linear-gradient(90deg, {from} 0%, {to} 100%)`) whose name
  contains no space and no comma.
  Anything a stylesheet places outside that range is cut off at the edge, with the color
  the gradient has there.
- A radial gradient around the middle of the box that reaches its corners:
  `radial-gradient(#ffffff/60% 0%, transparent 100%)`. It is written with no shape, size
  or position.
- A picture: `url(src/Alert/pattern.png#<hash>) repeat`. The hash is the SHA-1 of the
  file's bytes, as 40 hex digits. After it comes `cover`, `contain` or `repeat`. If the
  picture fills the box in another way, that word is replaced by the size the picture is
  drawn at and its position, as percentages of the box with the meaning they have in CSS
  (`100% 147.49% at 50% 0%`). The path before the `#` is for a person and for a writer
  that needs the file. A picture is compared only by its hash. A path must not contain a
  `#`, a quote or a backslash.

**A drawing** is compared by what it draws. Two markups are the same drawing if they
differ only in comments, spaces, titles, the order of attributes, ids, attributes for a
screen reader, the way a color or a length is written, whether a paint is stated on a
shape or on an element around it, or the width and height that the `svg` element states.
A shape described by another path is another drawing.

## 10. Rules: where the look changes

A part's `styles` describe what the part looks like before any rule changes it. Each
entry of `when` changes that look in some combinations.

```json
{ "if": { "size": "sm", "state": "hover" }, "set": { "root": { "padding-top": "{space-1}" } } }
```

- `if` is an object. Each key is an enum prop of the contract, whose value is one of its
  options, or a true/false prop drawn as a variant, whose value is `"true"` or
  `"false"`, or `state`, whose value is `default` or one of the contract's states. The
  rule applies in every combination and state that matches all of its entries. A rule
  with an empty `if` applies everywhere.
- `set` is an object that maps a part's name to fields and their values. In a rule, a
  value may also be `null`. That means the combination has no value for that field,
  regardless of what `styles` or an earlier rule sets.
- **Later rules win.** For one field of one part in one combination and state, the value
  comes from the last rule that applies there and sets the field. If no rule does, it is
  the value in the part's `styles`.

A program that has to put a value into the rules must change as little as it can: edit a
value in place if that is enough, and otherwise add one rule with the least specific
`if` that fits. It must not tidy up or combine a person's rules.

## 11. Tokens

A token is written `{name}`. The name is the design value's name in code. In CSS, that
is the custom property's name without its two leading dashes: `--space-2` is written
`{space-2}`. A backslash that a stylesheet needs in front of a character is not part of
the name: `--space-0\.5` is written `{space-0.5}`.

- **In code**, a field's value is a token only if it comes from that token's custom
  property and from nothing else. A value that merely equals a token's value, or is
  computed from one, is a plain value.
- **In the design file**, a variable represents a token. Which token it represents is
  declared: by the variable itself if it names the custom property, or by the system's
  setup, or by the variable's name, with `-` in place of each `/` and each space.
- **Tokens are never guessed.** A program must not turn a plain value into a token
  because the two are equal.

The value of some fields is never a token: `background-image` (only a color in a
gradient can be one), `box-shadow` (only a color or a length in it), `filter`, `backdrop-filter`, `rotate`,
`grid-template-columns`, `z-order`, `line-clamp`, `content`, `font-variation-settings`,
`drawing`, and every field whose value is one of a list of words or options.

## 12. What is left unsaid

A contract is meant to be read and edited by a person. A field whose value is its
resting value is therefore left out of a part's `styles`. The tables in section 8 list
each field's resting value. A field that has no resting value there is always written.

- **In `styles`**, a field at rest is left out.
- **In a rule**, a field at rest is still written, because a rule that puts a resting
  value in place of another value has to state it.

The meaning of a field that is left out depends on what the sides have agreed on:

- If the last agreed copy holds the field for that part, leaving the field out means
  **"at rest"**.
- If the last agreed copy has never held it, the field has **no value yet**, and the
  sides fill it in. This is the case for a contract written by hand, for a part added by
  hand, and for a field that was added to the format after the contract was written.

So removing a line from `styles` means "nothing there" for anything the sides have
agreed on. The second case exists because a field that is added to the format later must
not make every older contract claim the resting value for something nobody has looked
at.

For this to work, a conforming tool must keep a last agreed copy for each contract, and
that copy must spell out every resting value. That is how "agreed at rest" is
distinguished from "never held". The form of the copy is left to the tool. The tool in
this repository keeps it in `contracts/.base/`, and it belongs in version control with
the contracts.

A contract that spells out resting values is valid. If the last agreed copy holds those
fields, it means the same as one that leaves them out.

## 13. Facts: what is compared

Both sides and the contract are each read into the same form, a flat list of facts. A
fact is an address and a value. Comparing and merging work on these lists and on nothing
else.

| Address | Value | Who has it |
|---|---|---|
| `props/<prop>/type` | `enum`, `boolean` or `text` | contract, code, Figma |
| `props/<prop>/options/<option>` | `true` | contract, code, Figma |
| `props/<prop>/default` | the default | contract, code, Figma |
| `props/<prop>/slot` | for a slot: the `id` of the contract it is shown with | contract, Figma |
| `props/<prop>/code/prop` | the prop's name in code | contract, code |
| `props/<prop>/figma/label` | the property's name in the set | contract, Figma |
| `props/<prop>/figma/kind` | for a true/false prop: `BOOLEAN` or `VARIANT` | contract, Figma |
| `props/<prop>/figma/values/<option>` | the option's label in the set | contract, Figma |
| `states/<state>` | `true` | contract, code, Figma |
| `states/figma/label`, `states/figma/default`, `states/figma/values/<state>` | the set's names for the state property, its resting option and each state | contract, Figma |
| `look/<combination>/<state>/<part>/<field>` | a token or a plain value | contract, code, Figma |

A `/` inside a name in an address is written `%2F`, and a `%` is written `%25`.

```
look/size=sm,variant=primary/hover/root/background-color     {color-action-primary-bg-hover}
```

A prop or an option that is kept on one side (`only`) is a fact of the contract and of
that side only. A part that is kept on one side produces no facts for the other side.

If a side does not display a part in a combination, the only fact that side has about it
there is its `display`, and it has none about the parts in it. Where the contract does
not display a part and a side does, the side's other values there are still compared with
the contract's.

Each fact that a side takes part in has one of three results:

- **match**: the side and the contract have the same value.
- **differs**: they have different values.
- **can't compare**: the fact cannot be read from the side as a single plain value. The
  reason is reported.

Besides the facts, a reader reports as **not carried** anything it saw that the format
does not carry. A reader must never drop something it saw without reporting it.
"No differences" therefore does not mean that the sides look the same, because what is not
carried and what could not be compared are not in that count.

## 14. What a conforming program must do

### Any reader, writer or merge

1. **Deterministic.** The same input produces the same output, byte for byte. No step
   may depend on an AI model, on chance, on the time, or on the order in which a system
   lists files.
2. **Declared, never guessed.** What a program needs to know about a design system (its
   naming rule, the name of its state property, which variable represents which token,
   the prop that disables a component) is declared in the contract or in the system's
   setup. A program must not have built-in knowledge of any particular design system or
   component, and must not pair or tokenize on the basis of similarity. It may take a
   prop or a part that has another name on one side to be the one that was there before,
   but only if no other could be meant, and it must report that it did so.
3. **Nothing is skipped without being reported.** Anything a side has that the format
   does not carry is reported as not carried. Anything that cannot be read as a single
   plain value is reported as can't compare, with the reason.

### A reader

4. Reports every fact in the written form of section 9.
5. Reads a side as it is, across the combinations that the contract covers (section 6)
   and that the side has (`only`), and reads nothing beyond them.
6. Reports a value as a token only under the rules of section 11.

### A writer of a side

7. Changes nothing but what it was asked to change.
8. Reads back what it wrote. A value counts as written only once the same value has been
   read back from the side.
9. Writes nothing to a side for a part or a prop that the contract keeps on the other
   side.

### A merge

10. **A contract is never regenerated.** Changes are merged into it one fact at a time.
    Everything a person wrote that the program does not know about is kept.
11. Decides each fact by comparing it with the last agreed copy, with the contract counted
    as a third side beside code and Figma:
    - if one side has changed the fact since then, that side has the new value and the
      others follow;
    - if two sides have changed it in the same way, the third follows;
    - if two sides have changed it differently, there is a conflict. The conflict is
      reported, and nothing is written for that fact until the sides agree or a person
      names the side that wins.
12. Removes no prop, option, state, part or layer from any side unless a person tells it
    to. Taking away a value that is no longer part of the look, such as a declaration in
    a stylesheet, is a change like any other.
13. Updates a fact in the last agreed copy only when every side that can read the fact
    reads back the same value.
14. Treats a first pairing as one in which nothing has been agreed: what one side lacks
    is added, nothing is deleted, and values that differ are conflicts.
15. Writes `only`, and changes `reach`, only when a person tells it to. There are two
    exceptions. A program may write `only` on a text prop that only a component in this
    one shows (section 4). It may write `reach` once, in a new contract that has more
    combinations than the program can read, and the value it writes is the largest reach
    it can read.

### A writer of the contract file

16. Refuses a contract that is not valid (section 15), and does not write an invalid
    one.
17. Writes the file in the form of section 16, so that reading a file it wrote and
    writing it again produces the same bytes.
18. Never writes a new contract over a file that already exists.

## 15. When a contract is invalid

A program that reads a contract must refuse it, and report every problem together with
its location, if any of the following is true:

- It is not a JSON object, `contract` is not `1`, or `id` or `name` is not a non-empty
  string.
- `bindings` is not an object, or `bindings.code` is present without both `file` and
  `export`.
- `states` is not a list, names something that is not one of the four states, or names a
  state twice.
- `reach` is present and is not a whole number of 1 or more.
- A prop has no name, a name that is used twice, a type that is not one of the four
  types, an enum with no option, with an empty option, with an option listed twice or
  with a control character in an option, a default that does not fit its type, an `only`
  that violates section 4, or a binding that violates the table in section 4.
- `anatomy` is present and has no `root`.
- A part's name is not a valid name or is used twice; its `component`, `slot`, `texts`,
  `text`, `svg`, `visible` or `only` violates section 7; it has parts and is not a box;
  or its selector is not a single step.
- A part is given a field that its kind does not carry, or a field's value does not fit
  the field (sections 8 and 9).
- A `z-order` other than `auto` does not name every part of its box exactly once.
- `shown-width` is set on a part other than the root, or in a combination in which the
  root's `width` is not `fill`.
- A rule has no `if` or no `set`; its `if` names something that is not an enum prop, a
  true/false prop drawn as a variant, or `state`, or names an option or a state the
  contract does not have; its `set` names a part the contract does not have; or the rule
  applies in no combination (section 4).

## 16. The written form of the file

- JSON with two spaces of indentation and one line break at the end.
- An object or a list is written on one line when everything in it is on one line and
  the line, counting its indentation and its key but not a comma after it, is at most
  100 characters long. On one line, an object is written
  `{ "key": value, "key": value }` and a list `[value, value]`. An empty one is `{}` or
  `[]`.
- The contract itself and the values of `anatomy`, `parts`, `styles`, `props`, `when`
  and `set` always have a separate line for each entry. A change to one field, part,
  prop or rule then changes only the lines of that entry.
- Keys are written in a fixed order, and keys that this page does not define come after
  them, sorted:
  - the contract: `contract`, `id`, `name`, `description`, `bindings`, `props`,
    `states`, `reach`, `anatomy`, `when`;
  - any `bindings`: `figma`, then `code`. In the contract's own, `figma` has `fileKey`,
    `nodeId`, `stateProperty`, `stateDefault`, `states`, and `code` has `file`, `export`;
  - a prop: `name`, `type`, `default`, `only`, `visual`, `description`, `bindings`. In its
    `bindings.figma`: `kind`, `property`, `values`, `swap`, `open`. In `values`, the
    options in the order in which the prop lists them, and for a true/false prop `false`,
    then `true`;
  - a part: `only`, `component`, `slot`, `texts`, `text`, `svg`, `visible`, `styles`,
    `bindings`, `parts`. In `visible`: `prop`, then `always`;
  - a rule: `if`, then `set`. In `if`, the props in the order in which the contract
    lists them, then `state`. In `set`, the parts in the order of the anatomy.
  - `styles`, and each part in a `set`: the fields in the order in which section 8 lists
    them for the part's kind.
- `states` is written in the order `hover`, `active`, `focus-visible`, `disabled`.
- A field at rest is left out of `styles` (section 12).

## 17. Open in this draft

These are known gaps or unsettled points in the format.

- **Two sides.** The binding keys are `code` and `figma`, and the words for the kinds of
  property (`VARIANT`, `BOOLEAN`, `TEXT`) come from one design tool. The format has no
  place yet for a third side or for another design tool.
- **The states are a closed list of four.** There is no word for a state such as
  `selected`, `checked` or `read-only`, and no way to keep a state on one side.
- **A prop that is left out.** For an enum prop, the option `none` (section 4) represents the
  prop left out only if code has no option of that name and writes no default for the prop.
  Otherwise a contract cannot express that a component looks different without a prop than it
  does with any of that prop's options.
- **Other properties.** A prop that takes a number, a list or an object is not carried.
  A slot is shown with one component, and there is no way to state which other
  components may go in it.
- **Layout.** There are no fields for a grid item that spans cells, or for a part that
  is moved or scaled in place. (An implementation may read some of these as a row, a
  column, a padding, a position or a size that the format does have.)
- **A part that two props show together.** `visible` names one true/false prop. A part
  that shows only when two of them are true can be stated only if one of the two is drawn
  as a variant.
- **Words in pieces.** A text has one look, and all the words directly inside an element
  are one text. If one word of a sentence is a part of its own, such as a bold word, its
  place among the other words cannot be stated.
- **Corners.** A corner has one radius, so an ellipse cannot be stated as one.
- **Effects.** Shadows and blurs are the only effects, and only a box has them. There is
  no field for another filter, a blend mode, a mask or a clip path.
- **Tokens with modes.** A contract refers to tokens by name and contains no value for
  any of them, in any mode. A system's setup declares which modes there are. (The
  implementation here compares each token's value in each mode.) There is no way to state
  a value that a component has only in one mode.
- **Motion.** Transitions and animations are not carried.
- **Leaving a resting value unsaid** (section 12) is how the implementation here works
  today. It is not yet settled as part of the format.
- **The last agreed copy** has no specified form, though section 12 depends on it.
- **Size limits.** The implementation here compares at most 6,000 combinations of
  options and states for one component. That limit belongs to the tool, and the format
  sets none.
