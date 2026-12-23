# 0565: Half of a box around the same middle

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

`top: 50%` counts from the box that holds an element out of the layout, and that can be one further out than the box it stands in. Where the inner box had
no height of its own, the element was given the pixels it stood at, and no longer followed when the words above it broke over two lines.

## The decision

Where the outer box and the one the element stands in have the same middle, in every mount, half of the one is half of the other: the side stays at 50%.
