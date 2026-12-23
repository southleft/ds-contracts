# 0586: A shape turned in the flow

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A small box with two borders, turned by 45 degrees, is how many stylesheets draw a check mark or the arrow beside "Menu". It stands in a row or in a line of words, and
the browser leaves it the room of the upright box. Figma leaves a turned layer in its layout the room it covers, so [0233](0233-a-part-that-is-turned-in-the-layout.md)
named the turn and the set had the mark upright.

## The decision

1. For a new contract, a shape turned in the flow, alone or with a shift, stands in a box of its own as large as it is upright, with its margins around it. In that
   box it is out of the layout at its place, where a turn is carried ([0100](0100-a-part-that-is-turned.md)). It is the box an item gets for its margin (0141).
2. A shape that turns only with a prop or a state has that box in every mount.
3. Turned by 180 degrees, or by 90 as a square, it stays in the layout, and so does one whose margins make up the difference (0233, 0583).

All of it is in the reader's page (`swung` in `render.ts`).

## What it leaves

- Anything with words in it. A text's turn has no field.
- A shape that grows along its row.
- A contract made before has no such box, and the turn stays named there. Make the contract again for it.
