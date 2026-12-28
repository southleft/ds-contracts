# @dsc/cli

## 0.3.0

Version 0.2.0 was not released on GitHub, so this release has its changes too: they are listed under 0.2.0 in the change log. If you use 0.1.0, install the CLI and import the plugin again together. The plugin protocol is now 16, and the two versions do not work with each other.

### Minor Changes

- a75c816: From the first outside-in test, on the Radix Button:
  
  - An icon that is hidden in Figma no longer reads as "another drawing" right after its component was written.
  - What is left to you in code is said as something to do ("change it in code by hand"), and no longer as a change somebody made.
  - The report says how much was covered: how many combinations the contract holds, and which have no variant in Figma.
  - A page name that does not match shows the names the file has. A contract made from Figma says when the state property, a state or the resting option has another name than in the setup file.
  - `dsc` says what it is doing while it works, on the error output.
  - The report says when the plugin running in Figma is another build than your `dsc`.

## 0.2.0

### Minor Changes

- b4bc022: A gutter kept for a scroll bar (`scrollbar-gutter`) takes no room in a reading, as the scroll bar it is kept for is not drawn. Before, a machine that always shows scroll bars kept their width for it (15px in Chrome on a Mac): a component that fills its box read as narrower than the box there and could not have a declared width, while it read at its full width on a machine that shows scroll bars only while scrolling. The report names the gutter as not carried, as before. In a contract made where the gutter took room, a width inside that box can come as changed in code, which `dsc sync --apply` writes to the contract. A root that got no `shown-width` then still has none, and now takes one written by hand.
- 775853c: More of a component comes across unchanged, from code to Figma and back: tokens in gradients, turns, sizes and margins that were lost or made plain before, and many designer changes now reach code. The plugin's messages changed, so update the CLI and the plugin together.
- 2c9fb25: Dialogs, menus, tables and other components that need data or a parent can be read. What a component draws elsewhere in the page (a dialog on the page's body) is read where the component shows nothing in place, and named in the report where it does. `code.samples` in the setup file also takes a number, true or false, or `file#export`, for a prop that takes a list, an object or a function, and a key can name one component (`src/Dialog.tsx:open`). `code.parents` names what a part is mounted inside. A component that shows nothing the way it is mounted is no longer reported as in agreement: `generate` writes no contract for it, and for one that has a contract the report says so and the command ends with code 1. Tables are read as rows of cells, and drawn so. The picture check no longer calls a variant the same where the browser's own picture has no words and Figma's does.

### Patch Changes

- 91f72a7: An empty element that is the whole component is drawn at the size the browser gives it, not as a gray box.
- `dsc --version` says which version is installed, and a missing tsconfig.json is said with what to do about it.

## 0.1.0

The first public beta, released on GitHub as `v0.1.0-beta` on 2026-12-17, before this change log was kept.
