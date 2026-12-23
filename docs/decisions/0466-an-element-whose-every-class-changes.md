# 0466: An element whose every class changes with a switch

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

0343 draws a true/false prop as a variant where it changes an element that stays, and tells which elements stay by their classes. A library that
compiles each style to a class of its own (Base Web's Styletron, Atlassian's Compiled) gives an element other classes for each value, so nothing told that it stayed:
Base Web's `checked` came out as a property that shows the tick, and turned on in the set it showed a white tick in a white box.

## The decision

Children that nothing else pairs are paired by their place among those of their tag, where both mounts have as many of that tag (`stays` in `restyling` in
`code-look.ts`). The parts of a new contract are paired that way already (`mergeFlip`).

It is asked for a new contract only, as before.
