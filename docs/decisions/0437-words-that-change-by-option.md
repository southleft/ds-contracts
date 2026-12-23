# 0437: Words that change by option

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A text that shows no prop had one set of words for the whole component: the `text` of its part. Where code showed other words for another
option, a line under "Not carried" said `its text in code is "x", not "y"`, and every variant of the set had the same words. Where a
designer had other words in one variant, nothing took them to the contract.

## The decision

A text part with words of its own has a field `content` (`CONTENT` in core's `look.ts`). It is `auto` for the part's own words, or other
words in quotes, as CSS writes them: `"New"`. It can differ by combination, as the field for which drawing a part shows does (0139).

- Code's words are read in each mount (`codeLook`), and Figma's from the layer in each variant (`figmaLook`).
- A state that changes only words is a state of code's, and a true/false prop that does is drawn as variants in a new contract (`differs`
  in `code-look.ts`). An element with no words at rest gets a text part for the ones it has elsewhere, not displayed where it has none.
  It is that part's there too, so no line says that it has no part, unless it takes up room or paints something with no words in it.
- A browser shows a run of blanks as one, and none at the ends of words, and the page tells them so (`joined` in `render.ts`). Words of
  code's that are the part's but for that are the part's own (`unspaced`), and "Not carried" says which blanks those are.
- A write to Figma puts the words on a layer when it is drawn, and on one that is there where they changed (`layerFor` in `planLook`).
- A new component gets the words as a condition on its props (`givenAs` in `write-props.ts`).
- In a component that exists, other words are a `By hand` line that quotes both.

A text that shows a text prop does not have the field: its words are the prop's.

## What it leaves

- Words with a line break in them, and words of one option alone with blanks in a row, differ in a component whose styles fold those. A
  stylesheet the tool writes keeps them (0553).
- A true/false prop that puts words of the component's own in place of a prop's is not made a variant for that. The report says that the
  text in code is not the prop there.
- A row in code keeps its gap beside an element with no words, and the set, where the text is not displayed, does not. No line says so.
- Words that change with a state a component is not told of, such as hover, are left by hand in a new component, with a line that says so.
- A text with a prop's words among its own shows the prop's default in the set there (0347). Where code shows a prop in place of the part's
  own words, the two can't be compared there, and the report names the prop. That is told from the tool's sample words alone: where the
  contract has words for the prop (0099), they are read as the part's own, which they can be.
