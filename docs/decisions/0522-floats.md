# 0522: Floats

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A box with a float in it that is not alone in its line had no row and no column (0134 is for one whose margins take back its width). It was drawn with no auto layout.

## The decision

The page tries two ways to say it, and keeps the first in which nothing that shows moves, words and boxes alike: the float out of the layout at its place, or a row with the floats at its two ends
and what is between them filling. Where both move something, it stays as it was.

## What it leaves

Words that run around a float and go on under it are in neither.
