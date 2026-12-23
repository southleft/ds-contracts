# 0572: A corner that is an oval's

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

`border-radius: 50%` on a box that is not square makes an oval. Figma has a corner of one radius only, and the four corners read can't compare, so the set had
square ones.

## The decision

Such a corner is read as round as its shorter side lets it be, which for `50%` gives the ends of a pill. So is one with a length for each way (`8px / 16px`),
and one in percent with pixels added or taken off is counted out (`calc(50% - 1px)`). The report names an oval under "Not carried":
`root: its corners are an oval's in code (50%), and are carried as round ones of 20px`. A new stylesheet says the same radius in pixels.

A corner in percent of a box whose size comes from words in a font this machine lacks read can't compare, since the words are another size there. Where the
box is wider than it is high by a quarter and its words have a line height of their own, its height decides the corner and is the same in any font: it is read.

## What it leaves

A drawn oval would be a shape, with nothing in it: a layer that holds words cannot be one.
