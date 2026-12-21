# 0412: What a component draws elsewhere in the page

**Status:** decided by the agent on 2026-12-21, on the same word as 0411.

## What was wrong

React can put what a component renders into another place of the page (a portal). Dialogs, drawers and menus do so, most of them onto
the page's body. The reader looks in the box it mounted the component in, and found nothing.

## The decision

After the mounts, before a state is forced or anything is measured, the page looks for such elements in React's own tree
(`window.dscHome` in `MOUNT` in `render.ts`), and only under the component itself, so what the setup's wrapper draws does not count.

- Where the component's box is empty, the element is moved into it. From then on it is read as any other, inside the wrapper's
  theme. Of several elements the first that holds something is taken: a backdrop that is an empty element beside its dialog is left.
  An element that an effect brings is waited for, ten frames at most.
- Where the box has something (a button that opens a menu), what stands elsewhere is not read, and the report's first lines say so:
  `it also shows something elsewhere in the page (a menu, a tooltip), and that is not read`. An element a pixel large, kept for a
  screen reader, does not count.

## What it leaves

- A stylesheet that finds the element by where it stood (`body > .dialog`) no longer does.
- A backdrop beside the dialog is not read, and nothing says so.
