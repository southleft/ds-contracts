# 0492: A copy has its neighbor's drawing

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A new option is a copy of the variant before it, drawn over with every value of its own. Its drawing was no such value: one is made again only where the
layer is known to have another than the contract says (0139), and in a copy that is not drawn yet nothing is known. So a new "Success" with a check of its
own had the cross of "Danger" after the first sync, which ended in "still differs" and code 1. Only the next sync made the check.

## The decision

In a copy that is not drawn yet, the drawing it has is held against the one the contract has for it. Where the shapes are not the same, it is made in the
write that draws the copy, as if the copy had none. This holds for every copy a write makes: a new option, a new state, a first property.

## What it leaves

A drawing the tool did not make, a designer's own shapes, is not made again: "Needs attention" says that its layer is a shape, as before.
