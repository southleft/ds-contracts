# 0514: Past the other side

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

`top: 100%` puts a menu under its button. Where the button is as high as its words, the percent is of nothing that is set, and read can't compare.

## The decision

A side at 100% of the box, or at that and a length, is the other side as far out as the browser laid it: `bottom: -48px`. It holds the element to the side it hangs from, whatever the words are.
Not where a transform moves the element along that side.
