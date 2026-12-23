# 0473: The order of code's elements

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

The parts of a box stood in the order the contract lists them, and the reading of code said "auto" for that, whatever order the elements stand in. A prop that
puts an icon before or after the label had it on the same side in every variant, and two elements that a developer swapped stayed as they were, with "all in
agreement".

## The decision

The order of a box's parts is told from where their elements stand in the box, in each mount (`stacking` in `code-look.ts`). The box's own words have the place
they stand at among the elements. A part that has no element in a mount keeps the place the contract gives it. An order that comes out as the contract lists the
parts is "auto", as before, so nothing changes for a contract whose parts stand as their elements do.

## What it leaves

A contract from before this whose list is in another order than code's elements reads a changed order once, as code's change.
