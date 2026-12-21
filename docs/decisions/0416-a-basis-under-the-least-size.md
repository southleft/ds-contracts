# 0416: A flex basis under an item's least size

**Status:** decided by the agent on 2026-12-21, on the owner's word to do a round on dialogs, menus and data-driven components.

## What was wrong

Backpack's drawer has a header with `flex: 0 0` and `min-height: 48px`. It is laid out 48px high and read as `0px`, its basis. A frame in
Figma with that least size stands at 48px, so the set differed from its contract after every write.

## The decision

An item along a flex box that stands at its least size reads that size, as one outside a flex box did already (`sizedBy` in core's
`code-look.ts`). It holds for a stated width or height under the least one too: a row of the table of 0046 pinned the stated length
there, which no frame in Figma can stand at.

## Costs

A contract that has the basis there comes with a change in code, which `dsc sync --apply` writes.
