# 0564: Small words in a larger line

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

Words of 12px in an inline element, alone in a line of 16px text with a line height of 24px, stand in a line 24px high in the browser. The text in Figma
was as high as the words' own line, so what came after stood some pixels higher. And a chip, words in an inline element with a background, is painted as
high as its letters, not as its line.

## The decision

1. Words smaller than the line they stand in are told to stand in that line: the room above and under them is their box's, as it is for a box in a line
   ([0218](0218-the-room-a-line-keeps.md)).
2. Painted words alone in their line in a block are said with `line-height: normal`, as those beside others are
   ([0240](0240-a-tag-as-high-as-its-letters.md)), in every mount once one of them shows the box.

## What it leaves

Such words over more than one line stand at their own line height, where a browser stands each at the height of the larger line.
