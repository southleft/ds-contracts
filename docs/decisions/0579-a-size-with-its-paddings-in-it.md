# 0579: A size with its paddings in it

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

In several cases the reader's page tells the size an element is laid out at in place of the one its styles state: a share of a row
([0518](0518-shares-of-the-room-that-are-not-even.md)), an item that hangs out of its row ([0322](0322-an-item-that-hangs-out-of-its-row.md)), one that reaches past its
box ([0444](0444-an-item-that-reaches-past-its-box.md)), a box drawn at another scale. That number has the paddings and the borders in it. Under
`box-sizing: content-box`, the browser's own way where a system sets no other, core adds them to a stated size. They were counted twice, and the layer came out wider
than the element by its paddings.

## The decision

Where the page tells a size laid out it says `box-sizing: border-box` with it, and the least and the largest sizes the styles state for that element get the paddings and
borders added (`bordered` in `render.ts`). One place does both, and everything in the page that tells such a size goes through it.
