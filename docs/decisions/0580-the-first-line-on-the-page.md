# 0580: The first line on the page

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

Marks over the letters (`text-emphasis`, small print over a word) need room above their line. Chrome takes that room from the margin of the page where the line is the first
one on it, and pushes the line down everywhere else. The component stands on the reader's page once for each combination, so the first combination was read 3.5px lower than all others:
a contract came out with a hover and a focus state in which nothing changes but that room.

## The decision

An empty strip stands above the first of them. What stands on the page is then never the first thing on it.
