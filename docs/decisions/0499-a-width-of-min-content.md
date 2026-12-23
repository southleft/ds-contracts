# 0499: A width of min-content

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

`width: min-content` was read as "hug". A frame that hugs is as wide as its words in one line, and `min-content` breaks them wherever it can.

## The decision

Where the words of such an element break, its width is the one the browser laid out. Where they do not, it hugs as before.
