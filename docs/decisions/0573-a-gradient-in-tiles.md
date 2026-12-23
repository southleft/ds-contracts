# 0573: A gradient laid in tiles along its own line

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A shimmer over a loading button is often a gradient in a tile, `background-size: 64px`, repeated and moved by an animation. It read can't compare, and the set
had no shimmer. And the clear end of a gradient that was cut ([0181](0181-a-gradient-larger-than-its-box.md)) mixed in black: `rgba(255,255,255,.4)` to
`transparent` came out gray.

## The decision

1. A gradient whose tile is as large as its box across the line it runs on and smaller along it is the same gradient again and again on that line. It is written
   out over the box as one, as a `repeating-linear-gradient` is ([0364](0364-a-gradient-written-out.md)).
2. Beside a clear color a cut end keeps the other color's red, green and blue.

## What it leaves

The stops are shares of the box as it was laid out. Where the box is another size the tiles are wider or narrower, and the report says so for a box whose size
is not its own: `its gradient is laid in tiles of their own size in code, and is one over its box in the contract`.
