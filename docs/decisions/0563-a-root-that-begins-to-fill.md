# 0563: A root that begins to fill

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A component's own element read "hug" when its contract was made, and fills now: a person took `inline-flex` for `flex`, or a new reading saw that it had
filled all along. The declared width ([0050](0050-a-width-for-a-component-that-fills.md)) was given to a new contract alone, so this one had none.
The component was mounted as wide as the page, nothing of it that follows its width could be compared, and the report asked for `shown-width` by hand.

## The decision

The setup file's `code.width` is the first value of `shown-width` for a contract that exists too, in the run where its root begins to fill in code.
What a person writes there after counts, as before.
