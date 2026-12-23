# 0568: Where a picture shown once is held

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A picture or a gradient that a background shows once ([0135](0135-a-picture-shown-once-is-a-part.md), [0409](0409-a-gradient-at-a-size-of-its-own.md)) is a layer of its own, and it was held by the pixels
it was laid out at. A line under a link, `background-size: 100% 1px` at the bottom, stayed as long as the sample words and stood under the first line of
two. An arrow at `right 8px center` in a select stayed where the sample word ended.

## The decision

Along a side whose length the element does not state in pixels:

- a picture told to be all of the room is held to both sides;
- one whose place is told from the far side (`right`, `100%`, `calc(100% - 8px)`) is held to that side;
- any other keeps the pixels it was laid out at.
