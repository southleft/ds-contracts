# 0456: An auto margin beside other margins

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A close button at the end of a row is often pushed there with `margin: -2px -4px -2px auto`. Margins that are not even become a box around the
item (0141), and `auto` is no length, so nothing of the four was carried: the button stood 2px too low and 4px too far in.

## The decision

An `auto` margin along the direction of a flex box stays the item's own, and the others are carried as they would be without it (`grows` and `px`
in `held` in the page of `render.ts`). The box around the item gets the `auto`, since the box is what stands in the row.

## What it leaves

- `auto` across the row, or in a box that is no flex box, is 0458's.
