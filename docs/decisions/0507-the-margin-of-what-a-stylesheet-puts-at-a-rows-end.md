# 0507: The margin of what a stylesheet puts at a row's end

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

No box can stand around a `::before` or an `::after`. A margin at its outer side, at the start or the end of its row, was not carried.

## The decision

Where the row's box has no padding on that side, the margin is that padding.
