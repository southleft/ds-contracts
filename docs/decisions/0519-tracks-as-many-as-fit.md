# 0519: Tracks, as many as fit

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

`repeat(auto-fit, minmax(120px, 1fr))` and `fit-content(200px)` were no tracks the tool read, so such a grid had no direction.

## The decision

As many columns as there is room for are the columns there are at the width the component is shown at: even shares where the browser made them so, else pixels. Empty ones that `auto-fit` folds
away are none. A `fit-content` track is as large as what is in it, or its length where that is less.
