# 0476: New props in a contract that exists

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

Two readings were made for a new contract only. A text that may be left out had no property that says whether it is given (0236), so a new hint always showed. And a
true/false prop that changes how what is there looks (0124, 0336) became a true/false property, which can only show and hide a layer: it did nothing in Figma.

## The decision

1. A text prop that is new to a contract that exists is asked for its switch as in a new contract (`leavable`, in `sync.ts`).
2. A true/false prop that is new to such a contract, and changes the look, is drawn as a variant, where the set can have every combination that leaves: with no
   `reach` and at most 6,000 of them. Else it is a true/false property, and the report says that switching it changes nothing.

A new true/false prop that is drawn as a variant goes to a set that is there as a variant property, not as a true/false one: how Figma holds it is asked with
the look, before the set is written.
