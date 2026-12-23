# 0502: One in the line between blocks

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A button between two paragraphs has a line to itself, and `text-align` says where it stands in it. The box is a column, which was read as placing its items at the start:
a centered button stood at the left in the set.

## The decision

The items of such a column stand where `text-align` puts the line, where the blocks beside it are as wide as the room: those stand the same anywhere. Where one of them is
narrower, one word cannot place both, and the value reads can't compare with that reason.
