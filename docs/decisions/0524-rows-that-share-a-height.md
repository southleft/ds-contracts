# 0524: Rows that share a height

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

`grid-auto-rows: 1fr` in a grid as high as its content makes every row as high as the highest. The set had each as high as what is in it.

## The decision

Such a grid is one of rows as high as what is in them, and an item that would be lower by itself has the height the browser gave it.
