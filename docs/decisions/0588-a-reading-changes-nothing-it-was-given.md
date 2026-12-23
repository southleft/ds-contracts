# 0588: A reading changes nothing it was given

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

Core wrote three notes on the elements the reader hands over: on one that is not displayed, on what lies in such a one, and on a box cut to a drawing where it paints
nothing ([0271](0271-a-box-masked-by-a-drawing.md)). The same reading is decided on more than once in a run, and the second time its elements were no longer what the browser
had shown. The mounts that leave a prop out ([0055](0055-a-default-that-is-seen.md)) had none of those notes, so the component without the prop looked like none of its options.

A system's check box with a size that may be left out got a third size, `none`, from the second time on. In the same run it had no look for it yet, and the contract was written
with 60 values that code did not have.

## The decision

`codeLook` reads elements of its own: a copy of each one it writes a note on, and of what holds it. What it was given stays as it came, so a reading says the same however often
it is decided on. A test holds a reading before and after, and that the second gives what the first gave.
