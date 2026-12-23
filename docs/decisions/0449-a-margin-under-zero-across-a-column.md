# 0449: A margin under zero across a column

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

An item of a column with a margin under zero at its left or its right is wider than the room the column gives it, or stands out of it at one
side. 0164 takes such a margin off the column's padding, and does so only where every item has the same one and the padding is as large. In
every other case the item got no box, and its margin was not carried. Across a row the same margin has had a box since 0141 and 0300.

## The decision

The item stands in a margin box that is that much narrower than the item (`held` and `inBox` in the page of `render.ts`).

- With a margin under zero on the right, the item stands at the box's left and reaches past its right. With one on the left, it stands at
  the box's right. A margin over zero on the other side stays the box's padding.
- With the same margin under zero on both sides, the item stands in the middle of the box.
- The item in the box has the width it is laid out at, in pixels.
- The box fills the column where the item does: it has no width of its own, the alignment stretches it, and something else makes the column as
  wide as it is. To find the last, the page hides the item for a moment and measures the column again. Else the box has a width in pixels.

This holds for a flex column and for blocks under each other, in a contract that is new or already has a part for such a box.

## What it leaves

- Two margins under zero that are not the same, and one under zero beside an `auto` one: the item would stand at neither end, and it gets no
  box. The margin is named.
- An item that does not fill, has no width in pixels and shows the words a text prop is given. The width would be that of those words, so no
  box is made. The page is told every mount's words (`texts` on the job), so it also knows them where the contract has words of its own for
  the prop (0099).
