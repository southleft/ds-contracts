# 0435: A text with no words keeps its line

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A text layer in Figma with no words in it is still as high as one line. In code, an element with no words counted as not there for a text
part, also where the part's own words are blank, so nothing of it was read. And its height would have been told as for any box with
nothing in it, in pixels, where Figma's layer hugs.

## The decision

- An element with no words is the part's where the part's own words are blank (the loop over the mounts in `codeLook`).
- Where the browser gives it a height, its size is read as that of a text with words is, not as that of a box with nothing in it: `hug`,
  or `fill` where its box stretches it, or the length its styles state (`hugs` in `asShown` in `code-look.ts`). An empty text layer in
  Figma reads the same way.
- The stylesheet of a new component gives a text whose words are blank `min-height: 1lh`, one line of its own (`blank` in
  `declarationsOf` in `write-styles.ts`). An empty element has no height of its own in a browser. This also holds for a text that shows
  a text prop whose default is blank.

## What it leaves

- An element the browser lays out at no height is not covered by the reading: it reads as before. The reading is for a part with
  words of its own, not for one that shows a prop.
- A text layer with no character at all gets no part when a contract is made from Figma (`proposeFromFigma` in `figma-look.ts`). One that
  gets a part has a blank in it, such as a space. An element with no words has that part's own words (0437), and the report says that the
  blank is not carried.
