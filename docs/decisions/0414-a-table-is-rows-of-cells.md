# 0414: A table is rows of cells

**Status:** decided by the agent on 2026-12-21, on the owner's word to do a round on dialogs, menus and data-driven components.

## What was wrong

A `<table>` had no direction Figma has a word for, so its rows and cells read can't compare and were drawn with no auto layout. A table made
as a grid whose rows take its columns (`subgrid`, Primer's DataTable) was drawn with its rows side by side. No table had been read in any
of the systems tried before, and the case table held the gap as a row (M28).

## The decision

Before anything is measured, the reader's page tells a table as a column of rows, each row a row of cells, and keeps that only where
nothing in it moves by more than half a pixel (a pixel where borders collapse), as 0342 does for a line of boxes.

- A cell is as wide as it is laid out, in pixels. One alone in its row fills it.
- `border-spacing` is the gap, and the room around the rows.
- Where borders collapse, one that two cells share is drawn once: by the cell above it and the one before it.
- What a cell places in its middle or at its foot (`vertical-align`) is placed so where it is one thing.
- `<col>` and `<colgroup>` draw nothing and are left out.

A cell, a row or a group of rows that is a component of its own is read the same way. It is the loop after 0342's in `render.ts`; core
knows nothing of it.

## What it leaves

- A cell that takes several rows (`rowspan`) fits no row: such a table reads can't compare, as before.
- A background on a `<col>`.
- A cell does not follow the table's width in Figma: it has the width it has at the table's declared width.
- Where an option puts a column before others of the same tag and class, parts are told by their place, so one word can stand for
  another. "Not carried" names it (`its text in code is ...`). Primer's header with row selection has one empty cell so.

## Costs

A contract of a table made before comes with conflicts, settled with `--prefer code`. Its set has no auto layout: remove it and
draw it again.
