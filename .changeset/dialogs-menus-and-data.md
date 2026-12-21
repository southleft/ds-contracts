---
"@dsc/cli": minor
---

Dialogs, menus, tables and other components that need data or a parent can be read. What a component draws elsewhere in the page (a dialog on the page's body) is read where the component shows nothing in place, and named in the report where it does. `code.samples` in the setup file also takes a number, true or false, or `file#export`, for a prop that takes a list, an object or a function, and a key can name one component (`src/Dialog.tsx:open`). `code.parents` names what a part is mounted inside. A component that shows nothing the way it is mounted is no longer reported as in agreement: `generate` writes no contract for it, and for one that has a contract the report says so and the command ends with code 1. Tables are read as rows of cells, and drawn so. The picture check no longer calls a variant the same where the browser's own picture has no words and Figma's does.
