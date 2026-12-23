# 0444: An item that reaches past its box

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

The first or the last item of a box can have a margin under zero at the box's edge, to stand closer to the edge or past it. 0164 takes such a
margin off the padding the box has there. Where no padding takes it, the margin stayed on the item, and Figma has no margin to give it.
Kaizen's close button is placed so.

## The decision

The item stands in a margin box, as in 0141, that is shorter than the item by as much as it reaches out. The item is held to the box's other
end, so that what is too much runs over the edge: at the end where it is the first, at the start where it is the last. An item that is alone
and reaches out by the same length on both sides is held in the middle (`tuck` in `held`, and `inBox`, in the page of `render.ts`).

It holds along a row, along a column, and for blocks under each other. For blocks the reach is measured, with a scale or a turn of the item
taken off, and counts only as far as a margin under zero makes it: a box can also be lower than what is in it. In a row that runs from the
right the ends are the other way round, and the box takes no `flex-basis` from the item. Boxes of this kind are made for a new contract, or
for one that has a part for such a box.

## What it leaves

- An item that shows the words a text prop is given and has no size of its own in pixels that way. The box has a fixed length, and would not
  follow other words.
- An item that grows along its row: the box and the item in it would both fill.
- An item alone that reaches out by two different lengths.
- An item that already hangs out of its box across the row (0322).
- A token in that margin: the box's length is a plain number.
