# 0451: A margin box in a line of words

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

An item with a margin of its own stands in a box the reader makes (0141). That box was given as a flex box, except for an item alone on its
line (0218). In a flex row or a column that is right. In a line of words the item stands where its `vertical-align` puts it, and a flex box
in its place is no item of that line. It was seen on Evergreen's and Blueprint's icons and labels.

Two smaller faults were in the same box. Where a margin under zero made it shorter than its item, the box stretched the item, also one with
a height of its own. And in a grid the box did not say which columns and rows its item had been placed in.

## The decision

All three are in the page of `render.ts`.

- In a row that is a line, not a flex box or a grid, an item that stands in the line has its box in that line: `inline-flex`, with the
  item's own `vertical-align`, as wide as the item (`lies` in `held`). Such a box is not given the height of the row.
- A box that is shorter than its item stretches it only where the row stretches the item and the item's own height is `auto`. Any other item
  stands at the end away from the margin under zero, or in the middle where both margins are under zero, as 0141 and 0300 have it
  (`inBox`). One that hangs out of its box at its margins (0322) still does.
- The box takes its item's column and row lines (`grid-column-start` and the other three), as it has taken its `order` since 0392.
