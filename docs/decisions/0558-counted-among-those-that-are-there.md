# 0558: Counted among those that are there

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

The foot of a dialog has two buttons: Cancel, which a property shows, and Confirm, which takes the rest of the row. The new stylesheet found them as the
first and the second of that component (0208). Without Cancel the first is Confirm: it had Cancel's size, 76px wide where the set has 320px. The report
said "0 differ", and under "Not carried" that the property changes the width. In a menu whose second of three rows a designer had hidden, the last row
lost its size, and four values differed in every run: a new component leaves out what is hidden everywhere, and the stylesheet and the reader counted it.

## The decision

1. In a new stylesheet, each of several of one component is counted among those that are there. That is from the end where nothing after it can go:
   `:nth-last-child(1 of [data-scope="Btn"])`. Where one on either side can go, the rule has one selector for each way the props on the root say which are
   there: `.root:where([data-cancel="false"]) > :nth-child(1 of …), .root:where([data-cancel="true"]) > :nth-child(2 of …)`. Where they overlap, each of
   the selectors has its own `:not(:first-child)`: whichever stands first is moved no further.
2. One that is hidden in every combination is not counted, and gets no rule. The reader does the same: where code has fewer of a component than the
   contract has parts, those the contract displays nowhere have no element, and the others keep theirs. The last agreed copy notes them, as it notes a
   part that was taken out of code (0472). So when a designer shows one later, it is a line for a person to write it into the markup, and none of the
   others is taken for it.
3. A component that an option leaves out of code's markup reads as not displayed there, as any other element does (0084), also in a contract made from
   Figma. It could not be compared before, so one that a designer then showed in that variant went into the contract, and no line asked for it in code.
4. Of several new components, the ones in others get their stylesheets first. A chip was held against a mark in it that had no size yet, and the report
   said that six values were left by hand, which were right.

## What it leaves

- More than 32 ways, and one that a state hides: these keep their place among all of them, and what does not hold in a render is a `By hand` line.
- A stylesheet written before this keeps its rules. The line under "Not carried" stays, and a person gives the rule the new form.
- Where a person takes one of several out of code, nothing says which one it was: they are counted from the first (0193).
