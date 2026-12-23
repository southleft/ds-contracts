# 0554: A line on one side that takes no room

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A selected tab has a line of 2px under it, a table's cell one of 1px. In Figma a border takes no room in an auto layout unless a designer turns
that on (0191), so every tab is 36 high. In code the line was a `border-bottom`, which takes room: the selected tab was 38 high, and the tabs beside it
moved as it was chosen. The report said "all in agreement". 0191 reads such a border as an outline inside the edge, but only one of a
single width and with no dashes, and its line for a border it can't read so was not said for any other either.

## The decision

1. The plugin says of every border inside its frame that takes no room that it does so (`roomless`), whatever its sides, its dashes and its colors.
2. A dashed or dotted one is the outline a solid one is, with its style (0403). What sync writes to it goes into the designer's own border, whose dashes
   keep their length.
3. One whose sides are not alike is an inner shadow for each side that has a line (`inset 0px -2px 0px 0px`), on top of the shadows the frame has. That
   is what CSS has for a line on one side that takes no room, and it lies under what is in the box, as the line in Figma does. Its color can be the
   line's variable (0243).
4. Both hold where 0191's rule does: in a part with no look yet in the contract and none in code, and after that in each combination that has an outline
   or an inner shadow and no border, or in all of them where the part has a border in none (`ringed` in `evaluate.ts`). Each combination is asked by
   itself: a designer who gives one tab's line room makes a border of that one, and the others keep their lines. Whether it has a border is told by what was
   last agreed with Figma, else by the contract, else by code. A border that a developer adds is one that Figma does not have yet, and the line stays
   the line it is.
5. When sync writes such a part's shadows, or gives it a border, the line goes from the frame's border into its shadows. An outline beside it, as an error
   has, is a layer of its own, and the line goes on taking no room. A whole border beside such a layer is a border: there is one outline.
6. Any other stays a border: lines in more colors than one, or a gradient, dashes on some sides alone, and every border where the contract has one. Where
   the box hugs on a side with a line, "Not carried" says that it is larger in code by it.

## What it leaves

The variable of a line's width is carried for a line at the top or at the left. At the bottom and at the right the shadow is the length less than
nothing, which no variable is: "Not carried" says "the variable of its border's width".

Two lines that meet are drawn twice in the corner they share, which shows where their color is see-through.

A contract that was made before keeps its border and gets the line under "Not carried".
