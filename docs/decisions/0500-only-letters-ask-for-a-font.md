# 0500: Only letters ask for a font

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A component whose first element names a font the page declares, and that has no words in that element, was reported as set in a font this machine does not have. A browser
loads no font that no letter asks for.

## The decision

A font is asked for only where an element draws letters: its own words, a placeholder, or what a field shows.
