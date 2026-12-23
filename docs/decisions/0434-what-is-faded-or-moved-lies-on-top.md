# 0434: What is faded or moved lies on top

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

CSS draws an element that is partly clear, or that has a transform or a filter, together with the elements that have a position, though
it stands in the flow. The tool told what lies over what from `position` and `z-index` alone (`stacking` in `code-look.ts`). So a part out
of the layout that comes earlier in the markup than such an element was put over it in the set, where the browser draws it under.

## The decision

An element with an opacity under 1, a blend mode, `isolation: isolate`, or anything that makes it hold what is placed in it (0395: a
transform, a filter, a perspective, `contain`, or a `will-change` of one of those) takes its place among the parts with a position when
the order of a box's parts is told. The list 0395 made is one function for both now (`moved` in `code-look.ts`).

In a line, only what CSS calls replaced takes a transform, a perspective or containment: a drawing, an image, a video, an audio player, a
canvas, an `iframe`, an `object` or an `embed`. Any other element in a line is not lifted by one of those, and does not hold what is placed
in it for one. A filter does both there too.

The parts in the flow still keep their own order in Figma, since that order is also where they stand. What changes is where a part out
of the layout goes among them.

A contract that has the older order changes with the next sync, and its set with it: the browser draws the two the new way round, and the set had them
wrong. For some days the older order was kept as a second word (0211). A change in code that moved the order was then not seen either (2026-12-22).

## What it leaves

- `clip-path`, a mask and `will-change: opacity` make a layer of their own in CSS too, and are not asked about here.
- What the reader's page tells in another way first lifts nothing: a filter that only changes colors (0448), a shift by a transform that
  is told as a margin (0277, 0289), and a part scaled in the flow (0459).
- An item in a box for its margin (0141) has that box's place in the order. The box is lifted by what lifts its item.
