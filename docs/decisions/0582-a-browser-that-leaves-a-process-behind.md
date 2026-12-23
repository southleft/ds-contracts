# 0582: A browser that leaves a process behind

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A run had written all it had to write and did not end. Chrome had closed as it was told to, but a process it had begun to start was stuck in macOS's `fork`,
with no time on it at all. It had the two pipes that `dsc` speaks to the browser over, as every process a program starts has at first, and `dsc` waited for them to close.
Seen once in some thousand browsers, with many started at the same time.

## The decision

Once the browser has closed, `dsc` closes its own ends of the pipes. What the browser leaves behind can then hold on to them as long as it likes.

## What it leaves

The stuck process itself stays until it is ended by hand or the machine restarts. It takes no time and next to no memory.
