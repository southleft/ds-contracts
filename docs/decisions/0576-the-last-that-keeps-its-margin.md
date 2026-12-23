# 0576: The one before keeps its margin as the last

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

The mirror of [0569](0569-the-first-that-keeps-its-margin.md). A title with `margin-bottom: 6px` and a text under it: without the text the title still has 6px under it
in the browser, and the set, with the 6px as a gap, was 6px shorter.

## The decision

Where a mount without a text shows the item before it last in its box with room after it, that room is the item's own in every mount: each item has its margins
around itself, and what the item keeps is under it, not over the text.

In a flex box or a grid that is right in every combination. In a block's flow two margins that meet fall together, and two boxes' paddings do not. There it is
right with the text, and without it where nothing comes after.

## What it leaves

A title, a text that may be left out and a line that a true/false prop shows, in a block's flow: no margins, gaps and paddings are right for all four
combinations. With the text off and the line on, the set has the smaller of the two margins between them too many. Until 2026-12-22 the room was left with
the text there, and the set was wrong with the text off whether the line showed or not.
