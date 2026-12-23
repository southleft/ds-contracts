# 0457: A box at a place of its own in a line of words

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

An icon in a line of words is moved with `vertical-align: -0.125em`, `bottom`, `text-top` or the like. 0342 reads such a line as a row only where
everything stands in its middle. The others were "not a row or a column": the set had no auto layout there, and the icon a pixel or two off.

## The decision

The page tries the line as a row in more than one way and keeps the first in which nothing moves by a tenth of a pixel (the loop after 0342's in
`render.ts`): centered, then at the top with each box's margins measured from the line, so that each stands where it stood. It asks this of an
element with words of its own in one piece, and of one in the line, too.

## What it leaves

- Words in more than one piece around an icon stay "not a row or a column".
- The place is right for the font the line was read in. In another font Figma's row is another height, and code's line is as well.
