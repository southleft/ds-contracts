# 0557: A line is a box as thick as it

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A divider in a card, a menu or a list is mostly drawn with Figma's Line tool. Figma has such a line 0 high, with its stroke beside it. It was read as a
drawing (0082) as large as that, so the new component had an `svg` 0 high, of which a browser shows nothing, whatever its view box. The report said
"0 differ" and "all in agreement". An upright line, a straight line of the pen and one with dashes went the same way.

## The decision

1. A line that lies or stands straight is sent as the drawing it was and, beside that, as a box as thick as it, where its stroke shows and in its
   color (`ruled` in the plugin's `look.ts`). With dashes it is a box with such a border along it. A variable on its stroke's width is the box's
   height or width.
2. A new contract has the box, as 0079 has a rectangle's. One that has the line as a drawing goes on reading that, so nothing in it moves.
3. Down a column a line takes no room in Figma, and a box takes as much as it is thick. The report names that under "Not carried".
4. A drawing with no height or no width is named there too: that a browser shows nothing of it, and that Outline stroke in Figma gives it one.

## What it leaves

- The pixel of point 3. A margin of minus the line's width would take it off, and the contract has no word for one.
- A line with an arrow or round ends, one aslant that is 0 high, and one in more pieces than one are drawings, with the line of point 4.
