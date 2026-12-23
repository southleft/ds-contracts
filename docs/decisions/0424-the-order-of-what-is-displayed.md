# 0424: The order of what is displayed

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

The order of a box's parts says which lies over which. A part out of the layout goes right over the last part that lies under it, and parts
that were not there or not displayed were counted among those. So a badge could change its place in the order because of a label that
nobody sees in that combination. 0211 gave code a second word for a part that is not there. It had none for a part that is there and
not displayed, and Figma's order was compared with the hidden layers in it.

## The decision

1. In code, a part that is not there or not displayed moves no part that is out of the layout, and no part is named as lying over it where it
   should lie under it (`there` in `stacking` in `code-look.ts`). It keeps a place in the order all the same.
2. When the sides are compared, each side's order and the contract's are cut to the parts that side has (0251) and displays in that
   combination. Where the two are then the same, the side has the contract's word. Where what is left stands in the parts' own order,
   it is `auto` (the loop after `alias` in `evaluate.ts`). This holds for code and for Figma, where 0251 was for Figma alone.

The order as it was told before 0434 and 0424 is kept as code's second word (`also`), so a contract that has it keeps it. It takes the place
of 0211's second word for a part that is not there.

## What it leaves

- A designer who moves a hidden layer among the others changes nothing in the contract. The new order counts in the combinations where the
  layer is displayed.
- A hidden part that is itself out of the layout is still put in its place by the old rule, and can still be named under "Not carried" among
  the parts that lie the wrong way.
- The second word also stands where 0434 is what made the order another one: a part that became partly clear, and so lies over one that has a
  position, is then not seen as a change.
