# 0478: A text that became a switch

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A text prop that may be left out (`hint?: string`) becomes a true/false one (`hint?: boolean`), with fixed words in the component. The contract had a prop for
the text and one that says whether it is given, `hint?` (0236), and the second can't stand without the first. So the component was blocked, also with
`--allow-delete`, with a line about an address inside the contract. And wherever fixed words took the place of a prop's, they ended in a conflict with the words
Figma's property had rested at, which nobody wrote.

## The decision

1. The switch goes on as the prop (`became` in `follow.ts`): it takes the prop's name in code and keeps its property in Figma. The text and its property go, which
   needs `--allow-delete`. Without it the report says that in words.
2. A part whose text prop is gone has the words code has now (`follow`, before `loosen` in `facts.ts` gives it the ones the prop rested at, 0469).
3. A layer that said a prop's words, and belongs to a part with words of its own now, still says the ones the prop rested at. They are nobody's, so they are
   written over (`untied` in `figma-look.ts`).
4. A run has a third round where one change waits on two others: here the property goes first, then the switch gets its new default, and then the words are written.
