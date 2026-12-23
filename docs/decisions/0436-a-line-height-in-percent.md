# 0436: A line height in percent

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A designer can set a text's line height in Figma as a percentage. The plugin read that as can't compare, with the reason "its line height
is a percentage", so the line height of such a text was not carried to the contract or to code.

## The decision

A line height in percent is the pixels it comes to at the text's font size (`readLayer` in the plugin's `look.ts`). Letter spacing in
percent was already read this way. A browser also hands back the line height as pixels, so both sides say the same kind of value.

A text with more than one font size has no one length to give, and reads can't compare with that as the reason.

Where sync gives a text another font size, or its font size's variable another value, what the text has in percent of that size becomes the
pixels it came to before (`ready` in the plugin's `look.ts`): its line height, its letter spacing, and how thick and how far off its underline
is. Else they would move with the size, and the next read would take that for a designer's change. For a variable this is done once the values
are written, in the sets the tool made or wrote to, the ones 0396 settles: on each layer the tool drew or wrote to whose text has another size
by then. So a percentage stays where nothing was made larger or smaller: with a value for a mode the text is not in, with one Figma refuses, and
with a token that is worth the size the text has. It stays on a designer's own layer too, which is no part of the contract. 0396 and this now
also look at layers bound to a variable that takes its value from the one that changes, and at a component with no variants.

## What it leaves

- The contract has the pixels and not the percentage. A designer who then changes the font size changes the line height in the contract too.
- A write sets pixels. A line height sync writes to such a layer, or holds where it was, is no longer a percentage there.
- On a layer sync has never written to, the percentage is the designer's and goes on counting: where a token's new value changes the font size
  there, the line height moves with it. Where the layer is a part of the contract, sync takes the new one from Figma, into the contract and to
  code.
- In a mode the set does not stand in, a percentage counts on the font size of that mode, and code has the pixels. No read looks there.
