# 0567: What hangs out of its column

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A dot moved 6px to the left of its column by a translate, or words pulled out of it by a margin under zero, stood inside it in the set: no margin of a layer
can say it, and a box shorter than words would cut other words another way.

## The decision

Such an item stands out of the layout, at its shift, in a box that keeps its place in the flow and is as large as it. The box is as wide as the room where the
item is as wide as the words it is given.

## What it leaves

An item that gives its column its width is left as it was: out of the layout it would take that width along. Its shift is named under "Not carried".

Words cut to their capitals ([0338](0338-a-text-cropped-by-empty-blocks.md)) reach above their box by design and are left where they are: Sanity's notice came back 10px taller
with a box made for them. Held by that rewrite alone; no small page of the test table shows it.
