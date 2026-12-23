# 0441: A part with nothing to place it against

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A part can be out of the layout with none of its four sides stated, in a box that has no position of its own, with no box further up in the
component that has one either. The browser leaves it where it would have stood in the flow. 0103 gives such a part its place only in a box
with a position, because against the page the distance changes with where a mount stands. So all four sides read can't compare:
`it is placed against an element further up, not the one it is in`.

## The decision

The box the part is in is told `position: relative`, and the part is told its `left` and its `top` in that box, measured from inside the
box's border and less the part's own margins (`free` and `loose` in the page of `render.ts`, used in `read`). The margins are then carried as
those of any part out of the layout are (0101).

It is done only where a position on that box would move nothing else: every other thing in it that is `position: absolute`, also what
`::before` or `::after` draws, is placed against something inside the box, or has no side stated either. A box of `display: contents` has no
place to give. The rule holds for `position: absolute` alone. Nothing in core knows it.

- A box that is told a position the browser does not give it still lies under the parts that have one (`seat` in `render.ts`: a level just
  above none).
- The place is measured with the part's own shift taken off, which core adds to it (0100).
- Where the box cuts off what stands out of it, and the browser did not cut off this part, the box is told to cut off nothing.

## What it leaves

- The component's own element, where it is itself out of the layout: where it stands is for whatever uses it.
- What a stylesheet draws with `::before` or `::after` and gives no side.
- A box that lies under one part and over another, with a part in it that lies over both. A layer in Figma cannot do that, and nothing names
  it.
- A part with a side stated and nothing in the component to place it against. It still reads can't compare.
- A part in a box that holds it by a transform or a filter and has no position (0395). Neither 0103 nor this gives it its place.
- The place is told in pixels, as one of 0103 is. A part that stands after words does not move along with longer ones in Figma, and one a
  flex box centers does not stay in the middle: 0442 asks for a box that has a position in the browser.
