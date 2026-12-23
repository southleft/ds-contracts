# 0445: A button centers its line of items

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A `button` that is no flex box puts what is in it in the middle, from top to bottom. The reader said so for a button that holds only its own
text, and for a line of items where the first of them is not placed on its baseline. A line of items on their baseline read
`align-items: baseline`, also in a button with a height of its own that is larger than the line. Nothing then said that the line stands in
the middle of that height.

## The decision

A `button` whose items stand in one line reads `align-items: center` where it has a height of its own, and the room inside its padding and
border is higher than that line, by more than half a pixel (`taller` beside `high`, in the reading of `align-items` in `code-look.ts`).

- It has a height of its own where its styles state one, where its box stretches it, or where its least height holds it. A button that is
  as high as what is in it has no room to share out, whatever its items are.
- The line is taken as high as it can be, since a button that is the highest in its row is exactly as high as its line. It is as high as the
  highest of its items, and at least the button's line height. Words in the line count with their line height, once for each line they
  break over. Any other item counts with the height it is laid out at and its margins above and under. Where it has no words, as a drawing,
  it stands on the baseline, and half the button's line height counts with it for what words reach under that. A line height nobody states
  counts as one and a half times the letters.

A button no higher than that still reads `baseline`: that says how its items stand to each other.

## What it leaves

- In a higher button the items stand in the middle each for itself. Where they are of different heights, or have words of different sizes,
  the browser keeps them on one baseline and centers the line as a whole. That is not said.
- A button with a height of its own that leaves a few pixels at most, less than the line is taken higher than it is, reads `baseline`.
- The button's own words beside its items count as one line, also where they break over two. The reader does not say over how many they do.
