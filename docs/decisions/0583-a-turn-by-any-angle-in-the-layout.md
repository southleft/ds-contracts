# 0583: A turn by any angle in the layout

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

[0233](0233-a-part-that-is-turned-in-the-layout.md) gives a part that is turned by 90 degrees in a row or a column the margins that make up for the room it then takes,
as Figma does. A designer who turns such a layer by 45 degrees got a contract with the angle, and code without it: the line was left By hand. Random contracts
turned it up, written as code and read back.

## The decision

1. A new stylesheet says the margins for any angle: a part `w` wide and `h` high covers `h cos + w sin` in height and `w cos + h sin` in width, and the margins are half
   of what that is more. In pixels where both sizes are, else as a `calc` of the two.
2. The reader takes an element with those margins as one turned in the layout with none (`spun` in `render.ts`), at any angle.

## What it leaves

- An element of code's that is turned by 45 degrees in a row with no such margins is another case: see [0586](0586-a-shape-turned-in-the-flow.md).
- A part that hugs or fills has no size a stylesheet could count with, and gets no margins.
