# 0498: Held to both sides and placed between them

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

An element out of the layout with both sides stated and an alignment of its own (`inset: 0; place-self: center`) is as large as what is in it, and stands where the
alignment puts it. It was read as filling its box.

## The decision

It has the size of what is in it, and its place: the middle where it is centered between two sides that are alike, the far side where it stands at the end, and its
distance from the near side else.
