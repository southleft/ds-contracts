# 0508: Lab and lch colors

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A color that a browser answers as `lab(…)` or `lch(…)` read can't compare.

## The decision

It is turned into red, green and blue: from the light of a white page at noon (D50) to that of a screen (D65), through linear light, as CSS says. What a screen cannot show
is cut to the nearest value it can, as for `oklch`.
