# 0566: The margins of a row on more than one line

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A row that wraps ([0176](0176-a-row-that-wraps.md)) and whose items are spaced by margins was read by the margins of one line: the room above the second line
was lost, an item in the middle or at the end of its line stood at its top, and a margin under zero along the row was not carried.

## The decision

1. Which line an item stands in is told from where the browser put it. On more than one line each item has its margins to itself, in a box of its own.
2. An item in the middle of its line, or at its end, gets the room its line has above and under it, as padding of that box.
3. One with a margin under zero along the row stands in a box that much narrower, as on one line ([0444](0444-an-item-that-reaches-past-its-box.md)).

Its box says no alignment of its own: the paddings are where the item stands. Named as "not carried" beside them, `align-self` was wrong.

## What it leaves

The room of an item in the middle is that of the line it stood in when it was read. In a line that later holds a taller item it stands at another height.
