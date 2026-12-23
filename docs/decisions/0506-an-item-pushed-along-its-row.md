# 0506: An item pushed along its row

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

`margin-left: auto` on one item of a row was read where the row has two items, as `space-between`, and where the margin is at one of the row's ends (0239). In a row of
three, or beside a gap that is not even, the item stood right behind the others.

## The decision

1. Two items with an auto margin between them are `space-between`, also where they have other margins: those are the gap.
2. An auto margin at an end of the row that puts the whole line somewhere is that place: the end, or the middle with one at both ends.
3. Any other one has a box around its item that takes the room, with the item at its end. So has one whose row stands in another way in another mount, for a new contract or
   one that has a part for the box.
4. An item that grows takes the room, and the auto margin has none.
