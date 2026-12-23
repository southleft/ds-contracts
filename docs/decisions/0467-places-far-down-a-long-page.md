# 0467: Places far down a long page

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

The reader puts every combination of a component on one page, one under the other. With some thousand of them the page is hundreds of thousands of pixels
long. A browser tells a script where an element stands in 24 bits, so that far down two elements come up to an eighth of a pixel closer together or further
apart than they are (tried in Chrome on a page 1,200,000px long: 1,692 of 12,000 distances wrong, by up to 0.125px). What an element's own
size is stays exact.

Room between parts, margins and the place of a part are such distances. The same part read `16px` in one combination and `15.98px` in another. In
Carbon's number input that was enough to say that `size`, left out, looks like none of its options: each reading then asked for another plan, and after
three the component was refused with "root reads differently at each width it is mounted at".

## The decision

On a page over 100,000px long, the window is taken to a mount for the time it is measured, and each place is told as it is from the page's top (the first
lines of `LOOK` in `render.ts`). What is placed against the window goes along with it, and is told as it stands. The window is taken back before the page
draws, so no script of a component sees it.

The mounts stand in the page in groups of fifty (2026-12-22). For each change the reading makes, the browser lays the page out again and asks every block
beside the one that changed. With 3,700 mounts side by side that was half the time a component took.

A shorter page is measured as before. A contract that exists may have such a length in a rule of its own (`15.98px`), and it then reads a change in code.
