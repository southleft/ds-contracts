# 0515: What sticks stands where it is laid out

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

`position: sticky` was read as in the flow, in words. Its place was measured as the page had it: a footer that sticks to the bottom of the window is drawn higher up where its mount begins below
the fold, and a header that sticks 16px from the top stands 16px lower in the first mount. So the same component had other rooms in it from one combination to the next, and a box with a padding of
37px that nobody wrote.

## The decision

Before anything is measured or pictured, the page tells what sticks `position: relative` with no sides: it stands where it is laid out, as at the start of a scroll. What is placed in it still is.
