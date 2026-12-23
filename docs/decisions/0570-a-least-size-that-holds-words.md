# 0570: A least size that holds an element larger than its words

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A counter with `min-width: 20px; text-align: center` around one digit was a text, and a text in Figma has no least size: the pill was as narrow as the digit.

## The decision

A least width or height in pixels that holds an element larger than its words makes it a box with its words in it, as a stated size does. One that holds
nothing at any mount leaves it a text.
