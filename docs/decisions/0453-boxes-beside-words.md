# 0453: Boxes beside words

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

The page reads the room between the items of a box in `roomsOf`, and it passed over two ordinary kinds of box.

- A line of boxes beside words that are in elements of their own: an icon and a `span`. The margins of its items got no box. Cloudscape's
  loading button was 4px too wide.
- A box with words of its own beside blocks, such as a title that is a block with loose words after it. It was passed over whole, so the
  margins of its blocks got no box either. Blueprint's callout was 2px too short.

## The decision

Both are in `roomsOf` in the page of `render.ts`.

1. A box with no words of its own and two items or more, which all stand on one line and are boxes in the line or inline elements, at least
   one of them a box, is a row (`strung`). The margins along it are its items' margins. Across it only a box's margins count, because a
   margin above or under an inline element with words moves nothing.
2. A box with words of its own in one piece, whose other items are all blocks, flex boxes, grids or tables, is a column, and the words are
   an item of it (`beside`). Where the words stand is measured from their letters and their line height (`standsAt`), so it is the line they are
   on that counts. Nothing is put around them for it: a stylesheet that counts elements (`:last-child`) would count that too.

## What it leaves

- A line with an `inline-block` or the like that has a margin under zero above or under it is not read as such a row. Nor is one whose only
  box is a drawing with such a margin.
- Words in more than one piece among blocks are read as before.
- The words have no margins and get no box of their own: the room beside them belongs to the items next to them.
