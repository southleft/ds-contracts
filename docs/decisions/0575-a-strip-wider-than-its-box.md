# 0575: A strip wider than its box

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

JetBrains' loading button has a shimmer that slides over it: a `::before` in a box out of the layout, as high as that box and `calc(100% + 64px)` wide. Its
width read can't compare, so it had none, and with it went the shimmer.

## The decision

What a stylesheet draws alone in a box with no padding, and as wide as it plus or less a length in pixels, stands out of the layout, held to both sides: 64px
wider is 64px past the far side. The same for a height. A box that is out of the layout and held to its top and bottom counts as one with a height of its own.
