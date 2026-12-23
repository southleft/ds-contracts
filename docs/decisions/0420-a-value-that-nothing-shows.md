# 0420: A value that nothing shows

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

Two fields were asked for where nothing on the screen shows them.

- The text color at a drawing whose shapes all have colors of their own. A browser always gives an element a text color. Figma has none for
  such a drawing: "nothing in it takes the text color". The field read can't compare.
- The gap of a box that shares out its room between its items. Figma tells no gap while it does that (0171), so the gap a contract
  has beside `space-between` read can't compare.

## The decision

Neither is asked for there (`idle` in `decideLook` in `evaluate.ts`).

- The color of a drawing with no `currentColor` in its markup is asked of neither side. The drawing asked is the one shown in that
  combination: the contract's, or code's or Figma's where the contract has no word for it.
- The gap is not asked of Figma where Figma gives none for it, and both the contract and Figma share out the room (`justify-content` is one of
  the `space-` words). Where the contract has no `justify-content` yet, Figma's alone is asked. Code is still held to the contract's gap, since
  it is the least room there in a browser.

## What it leaves

- The gap of a box with fewer than two items and no shared-out room is compared as before. 0171 says where it is read.
- The color of a text with no words in it is compared as before.
