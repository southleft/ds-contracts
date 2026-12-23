# 0540: Words of code's own in a prop's place

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A button that says "Loading…" in place of its children while it is busy was drawn with a loading variant in the style Figma starts a text in: black, 12px,
Regular, on the button's blue. The browser has the words of the button there, white and 16px. A part was read only where its element showed the prop's own
words, so code had no word on the text there, the contract said nothing, the draw left the new layer as Figma makes one, and the contract then took that for
what the sides agree on ([0019](0019-shorter-contracts.md) has the contract take what a drawn layer has where code can say nothing). The report said "all in agreement". When the developer
showed the children there again, code's color, size and weight came as five conflicts nobody had made.

## The decision

1. An element whose words are no text prop's is the part's own in a combination where the prop's words stand nowhere: its look is read there as anywhere.
   The same goes for the prop's words with others around them. The line `its text in code is not the … prop` stays: Figma shows the prop's words there.
   Another text prop's words, no words, and the prop's words in another element of the same mount keep the reason they had.
2. A text layer the tool draws where neither code nor the contract can say how it looks is drawn as in the nearest combination that has a word: with one
   prop at its default, then with every prop there, then at rest. Nothing of that goes into the contract. It counts as a person's word once Figma has
   something else there than what was drawn.
3. In a set drawn before, a text that stands in Figma's starting style, in the contract too, where code never had a word on it and the nearest combination
   says something else, is nobody's word either. The first word code has on it is written to the contract and to Figma, with no conflict.

## What it leaves

- Figma shows the children in the loading variant, not "Loading…". A text property has one text for a set, and the line in the report says so.
- What was drawn from the nearest combination stays when that combination changes later. The report counts it as can't compare in every run.
- A box nobody can say the look of is drawn as before, with nothing in it.
- A text in a set drawn before stays as it stands where code still has no word on it.
- A contract that has such a text gets `N values only in code` once after an update, and `dsc sync --apply` settles it.
