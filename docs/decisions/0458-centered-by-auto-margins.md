# 0458: What auto margins center

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

`margin: 0 auto` centers a box in its parent, and `margin-left: auto` puts one at its end, across a flex box, in a grid cell or in a plain block.
Figma has no such margin. The box stood at the start of its parent in the set.

## The decision

Before anything is measured, the page says such a margin as the word that puts the item there, `align-self` in a flex box and `justify-self` in a
grid, and keeps it only where nothing moves. In a plain block the item gets a box as wide as the block that puts it in the middle or at the end
(`amid` in `held` in `render.ts`).
