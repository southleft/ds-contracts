# 0430: One line ends in an ellipsis

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A text the contract cuts off after one line (`line-clamp: 1`) was written into a new component's stylesheet as any other count of lines, with
`-webkit-line-clamp: 1`. That box breaks the text into lines first and cuts at the last word that fits. Figma cuts one line in the middle of a
word, at the last letter that fits, so the same words ended in two places.

## The decision

A text cut off after one line is written as `white-space: nowrap`, `overflow: hidden` and `text-overflow: ellipsis`, on an element that is a
block (the line for `line-clamp` in `declarationsOf` in `write-styles.ts`, and the one that says its `display`). The reader takes those three
together for `line-clamp: 1` already, so what is written reads back as the contract has it.

A text cut off after two lines or more is written with `-webkit-line-clamp`, as before. Where one text is cut off after one line in some
combinations and has more lines or no limit in others, the stylesheet says `white-space: normal` and `text-overflow: clip` for the others.

## What it leaves

A text with a line break in it is limited with `-webkit-line-clamp: 1` all the same: it ends at the break (0553).

Only a new component's stylesheet is written this way. A component that has `-webkit-line-clamp: 1` in its own styles keeps it, and it still
reads as `1`. The facts then agree though the two cut at different places, and only the pictures can show it (0162).
