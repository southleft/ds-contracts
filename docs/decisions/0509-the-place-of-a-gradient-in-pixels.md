# 0509: The place of a gradient in pixels

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A gradient larger than its box shows a piece of itself, and where that piece starts was read in percent only (0181). Stated in pixels, the gradient read can't compare.

## The decision

A place in pixels is the share those are of the room the gradient has. None is the start.
