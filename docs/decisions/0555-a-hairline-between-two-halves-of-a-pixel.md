# 0555: A hairline between two halves of a pixel

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A kit's avatars have a ring of 0.75px. A browser draws a border or an outline in whole pixels of the screen, rounded down, so on the reader's screen,
with two to a pixel (0186), 0.75px reads 0.5px. In a new stylesheet the width was therefore taken out as not proven, and how the ring is drawn was kept:
`outline-style: solid` alone is a ring of 3px. A border of 1.25px was not written at all. Such a ring also changes with the browser's own
focus style, so a focus state was found and a State property sent to the designer's set, which was only read. Written by hand as the report asked, the
width was a conflict in every run: the contract 0.75px, code 0.5px.

## The decision

1. The width a line's styles state is told beside the one the browser cuts it to, and is as true: 0489 decides that. The ring above says 0.75px in code
   too, so a new stylesheet keeps it and a sync writes nothing.
2. In a new stylesheet, how an outline is drawn and its color are kept only where its width is (`styleNew`).

A first form of this record took every width that is drawn the same for one: 0.5px in code was the contract's 0.75px. A designer's 1.2px was then never
written to a stylesheet that said 1px, and no report said so.
