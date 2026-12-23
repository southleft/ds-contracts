# 0501: A fieldset and its legend

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A browser lays the content of a `fieldset` out apart from its `legend`, which stands above it in the line of the border. Everything in one read can't compare, and a
fieldset with a border had it around the legend.

## The decision

1. The fieldset is told as a column of its legend and what follows, in the flow as any other box, and the padding above its content is the legend's margin. That is kept only
   where nothing in it moves by half a pixel.
2. Its border and its ground begin at the middle of the legend. They are a box of their own there, a `::before` out of the layout, for a new contract or one that has the part.

## What it leaves

The border leaves out the room behind the legend, and the set's does not. The report says so (`dsc-notch`), where the legend has no ground of its own that covers it.
