# 0590: A resting slant, width or grade is no axis

**Status:** decided by the agent on 2026-12-22, from a fault the live loop found.

## What was wrong

Figma reports the axes of a variable font on every text, also where nobody set one: `"slnt" 0` on an upright text of Inter, `"slnt" -10` on an italic one. The contract and
code say `normal`, so every set drawn differed from its component ([0443](0443-the-other-axes-of-a-font.md) reads the axes).

## The decision

A slant of 0, a width of 100 and a grade of 0 are no axis, on either side: they are where those axes rest. Figma gives `"wdth" 100` on every text of a new set in Roboto, seen on 2026-12-22. A slant of -10 on a text in an italic style is that style's own and is not read from Figma. Any other slant is read as it is.
