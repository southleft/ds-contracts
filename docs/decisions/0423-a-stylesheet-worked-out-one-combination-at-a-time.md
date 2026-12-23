# 0423: A stylesheet worked out one combination at a time

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

The writer of a new component's stylesheet went through the contract's rules and turned each value into CSS by itself. Many values cannot be
said that way. A part that fills its box's width is `flex: 1` in a row and `align-self: stretch` in a column, and another rule can turn the
box. 0204 split such a size by the prop that turns it. A declaration that was wrong in one combination was taken out whole.

## The decision

`declarationsOf`, now in a file of its own (`packages/cli/src/react/write-styles.ts`), works in steps.

1. For every combination it works out what each part looks like, and which CSS properties say that there (`say`). The order of a box's parts
   is `order` for where they stand, with a `z-index` only where what lies over what does not follow.
2. Each property is put under the contract's own rules where every rule has one value of it in all the combinations it has the last word in.
   The stylesheet then reads as the contract does. Any other is folded into rules of its own, by the same `settle` that folds a contract.

A line that says what an element has anyway is not written: no `background-image: none`, no `box-shadow: none`, and no color for a side of a border where every
side has the border's own.

`styleNew` in `sync.ts` proves it with a render, as before. Two things are new there.

- Sizes that did not come out are said more firmly in one more trial: `flex: none` for a length or a hug along a row or a column, `max-content`
  for a hug across it or out of the layout. They are kept or dropped together, and kept only where fewer values are then wrong.
- A declaration is kept where it gives the contract's value in at least one of its combinations. The others are "By hand" lines. The proof
  ends after seven rounds at most, and what stands then is written (`MOST_ROUNDS`). Only the values it is there for in those combinations count: `flex: 1`, there for a
  width that did not come out, was kept because the height of the same part, which `flex` says in another combination, was right anyway (2026-12-22).

## Costs

One more trial where a size did not hold. A new stylesheet can have rules that are not in the contract, as where a size depends on two
props and no rule of the contract names both.
