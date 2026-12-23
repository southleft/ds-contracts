# 0569: The next one keeps its margin as the first

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A label, and under it a field with `margin-top: 4px`. With both there the 4px are the column's gap. Without the label the field still has its 4px in the
browser, and the set had it at the top: Figma's gap goes with the layer that is hidden.

## The decision

Where a mount without a text shows the item after it first in its box with room before it, the room is no gap in any mount. Each item has its margin around
itself, as where the room is not even ([0164](0164-every-margin-that-shows.md)). Asked for a new contract, and of one that has such boxes.

## What it leaves

A contract that exists keeps its gap until it is made again, and the line `margin is not carried` stays.
