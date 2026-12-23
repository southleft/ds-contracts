# 0584: Parts that fill share alike

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

Two layers that fill a row are of one width in Figma, whatever padding each has. In CSS `flex: 1` shares out what is left after each one's padding and borders, so a padded
box beside a text came out wider than the text by its padding. The new stylesheet's line did not come out as the contract says, and neither part filled its row.

## The decision

Where parts that fill along a row or a column have paddings and borders of different sizes there, each starts from the most any of them has: `flex: 1 1 36px`, or
`flex: 1 1 calc(…)` where a token gives it, or the `max()` of several. All then end at one size. Where they are alike it stays `flex: 1`.

## What it leaves

A component that exists gets `flex: 1` tried, as before, where a designer makes a layer fill. Where that does not come out the line is left By hand.
