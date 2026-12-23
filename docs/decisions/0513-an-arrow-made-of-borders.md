# 0513: An arrow made of borders

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

An empty box with no room inside its borders shows the triangles they meet in. It is how a tooltip has its arrow. It was read as a box with borders of several colors, which a frame shows as
bands.

## The decision

Such a box is a drawing of those triangles (`data-cut="arrow"`), where its sides are solid, straight and not all of one color. It is read where cuts are read: for a new contract, or one with such
a drawing.
