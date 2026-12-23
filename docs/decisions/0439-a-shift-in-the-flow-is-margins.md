# 0439: A shift in the flow is margins

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

An element moved from its place in the flow by `position: relative` with a side, or by a translate, was drawn where it stood before the
move, and only a line under "Not carried" said so. 0138, 0277 and 0289 read some of these: a part alone in its box, a shift across a row
from its start, and the last part of a row. The others were off by the shift.

## The decision

Where none of those readings holds the element, the reader's page tells the shift as margins (the loop after `around` in `render.ts`).

1. It takes the shift off and measures how far the element moves, so a shift in percent or in lines comes out in pixels too.
2. It tries margins in turn: more before the element (after it, for a shift the other way), twice as much for one that is centered, or as
   much more before as less after. In a block's flow it also tries the ones that leave the space the element now has above and under it.
3. The first way that leaves every element and all words in the mount where they were, within a twentieth of a pixel, is kept. Along both
   directions there has to be one. Where there is none, the element's styles are put back and the shift is not carried, as before.

The margins are then read as any others are (0141, 0164). On a contract that exists the page does this only for an element whose class or tag
the contract has a margin box for, and makes no other box (`boxed` in `jobOf` in `sync.ts`, `boxable` in `render.ts`): with a new box in
between, the part would not be found. A box the tool found by a bare `margin` counts for the element in it. In a box with something of
`::before` or `::after` in its flow no margins are tried: where such a thing stands cannot be measured.

Beside a margin under zero there is less room than the box's own gap gives, so the gap is told in pixels there: its token would give more
(`spacing` in `code-look.ts`).

## What it leaves

- Not read this way: a drawing, a float, an element that is also turned or scaled (0459 has some of those), the component's own element,
  and one with an `auto` or a percent margin along the direction it is moved in.
- On a contract that exists and has no box for the element, the shift stays named.
