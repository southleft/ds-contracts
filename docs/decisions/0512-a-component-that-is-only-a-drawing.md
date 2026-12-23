# 0512: A component's own element that is a drawing

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A spinner whose only element is a ring, or a mark cut with `clip-path`, became a drawing as a whole. The set's own frame cannot be one, and the drawing was lost.

## The decision

The component's own element stays a box, with the size and the place it has, and has the drawing in it as a `::picture`.
