# 0517: Auto margins out of the layout

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

`inset: 0; margin: auto` with a size is a common way to center a box over another. The two sides were read, the size too, and the margins as none: three facts of which Figma can hold two.

## The decision

With an auto margin on both sides, and two sides that are alike, it stands in the middle. With other sides it stands where the browser put it. With one auto margin it is held to the other side.

One that a transform moves away from the middle stands where that puts it, in pixels. The component's own element has no place in anything, so its margins are named as they are written.
