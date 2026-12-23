# 0511: The room a line keeps beside a block

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A line with one box in it keeps room above or under the box, for letters that hang below the line. Where the line is alone that room is a margin box's padding (0218). Beside a block it was in
no value at all: a drawing above a heading stood 4px nearer to it in the set.

## The decision

1. Beside a block, the room is more margin of the box that stands in the line.
2. Words alone in their line, in an element that only holds words and whose line is at least as high as its box's, stand as a block does. Where that line begins is known to half a
   pixel, so it is what the margins there ask for where that is as near.
