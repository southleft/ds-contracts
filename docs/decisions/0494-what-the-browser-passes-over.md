# 0494: What the browser passes over

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

What a closed `details` holds, and what is in a box with `content-visibility: hidden` or hidden until it is found, is not shown. The styles of those elements do not
say so: a closed accordion was drawn open, with no word in the report. And a box with `content-visibility: auto` was read as empty in every mount that lay out of view.

## The decision

1. The reader's page tells what the browser passes over `display: none` before anything is read, and leaves out the words that stand in such a box itself.
2. A box with `content-visibility: auto` is told to be drawn in every mount. It goes on to hold what is in it as it did (`contain`).

The report names such a box by what the styles say, `content-visibility is not carried (auto)`, and not by the `contain` the reader gives it.
