# 0523: A grid with items that span

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A grid with an item over two of its columns, and the rest placed wherever there is room, read as no row and no column.

## The decision

Each item stands in the cells where the browser put it, and the grid is read as one whose items are placed by line numbers (0321).
