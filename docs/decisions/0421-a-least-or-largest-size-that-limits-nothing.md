# 0421: A least or largest size that limits nothing

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

Styles often have a safety limit: `max-width: 100%`, `max-width: calc(100% - 20px)`, `min-width: min-content`. Figma has no word for a limit
that is not a length. Where the reader could not turn one into pixels it read can't compare, also where the part looks the same without it.

## The decision

Before anything is measured, the reader's page takes away each least and largest size that is not a length in pixels, one at a time in
each mount, and looks whether anything in the mount moves by more than a hundredth of a pixel (the loop over `limits` in `render.ts`). Where
nothing does, the limit is read as none (`max-width: none`, `min-width: auto`) and named under "Not carried": `its max-width is
calc(100% - 20px), which limits nothing at the size it is shown at, and is not carried`. After the first that is idle, the next is
tried with that one still taken away, so two that hold a part together are not both called idle. All are put back at the end.

Where something moves, the limit counts. In a box whose own size is set (0107), one that is a plain percent is then read as that percent of
the box's room, in pixels: an item of a row can be wider than its least width and still need it. One that is a calculation with a percent in
it is read as the size the part is laid out at (`read` in `render.ts`). Any other is read as before. Row M421 of the case table holds both.

A text that ends in an ellipsis is still read as limited to one line where its `max-width` is such an idle limit. A text as wide as its words,
with no `max-width` at all, reads no limit, as before (`plain` in `code-look.ts`).

## What it leaves

- A limit in plain pixels is carried as it is, also where it limits nothing: Figma has a word for it.
- What counts is the size the component is shown at. The limit can matter with longer words or in a narrower place, and only the
  line in the report says that there is one.
