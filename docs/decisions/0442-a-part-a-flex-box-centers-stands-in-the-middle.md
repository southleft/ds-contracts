# 0442: A part a flex box centers stands in the middle

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A part out of the layout with no side stated along a pair, in a flex box or a grid that centers what is in it, stands in the middle of that
box. 0103 gave it the distance the browser put it at, in pixels. That distance holds for the words it was measured with. With longer words
beside it the box is larger, and in Figma the part stayed at the old distance and was no longer in the middle.

## The decision

Such a part is said as held to the middle along that pair: its near side at `50%`, with a margin of minus half its own size, which core reads
as the middle already (0307). It is the line in the loop for 0103 in `read` in the page of `render.ts`. It asks that:

- the box the part is in is the one it is placed against, has a position, and is a flex box or a grid;
- a word that places things there is `center`: the box's `justify-content`, `justify-items` or `align-items`, or the part's own `align-self`
  or `justify-self`;
- the part, its margins counted, stands as far from one side as from the other, within half a pixel;
- the part is not as large as the box (`100%`), which fills it, and nothing moves or turns it from there.

Any other part with no side stated keeps its distance in pixels, as before.

## What it leaves

- What a stylesheet draws with `::before` or `::after` is not asked here.
- The word `center` is not asked for each direction by itself. A part that is centered one way is said to be in the middle the other way too,
  where it stands as far from both sides there.
