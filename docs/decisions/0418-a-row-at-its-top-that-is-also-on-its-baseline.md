# 0418: A row at its top that is also on its baseline

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

0360 reads a row on its baseline, where an item aligned so has no words, as a row at its top: Chrome takes that item's baseline from a
drawing in it, and Figma aligns a frame with no text by its bottom edge. Each item's distance from the top is then its margin. That was the
only word code had for such a row. A contract that says `baseline`, as one made from a Figma frame aligned on its baseline does, differed
from code whose styles say `align-items: baseline` too.

## The decision

Code has two words for such a row (0211). It is read as `flex-start`, as 0360 has it, and `baseline` is as true. The contract's word, or the
one agreed last, stands where it is one of the two. Where the contract has no word yet, code says `flex-start`.

The reader's page marks the row where it changes its word (`BASED`, beside 0360's line in `render.ts`), and `codeLook` in `code-look.ts` adds
the second word to `also`. The stylesheet of a new component is not changed by this: it writes `align-items: baseline` where the contract
says so. Which rows 0360 reads this way is not changed either.

## What it leaves

- The two words say how the row is aligned, not where Figma puts an item with no words. Figma still puts its bottom edge on the
  baseline. Where that is another place than the browser's, only the picture check can show it.
- 0360 also reads a row this way where one item alone has `align-self: baseline`, whatever its box says (`based` in `render.ts`). `baseline`
  is code's second word only where every item is on it (`lined`).
