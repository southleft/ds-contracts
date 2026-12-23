# 0471: Layers added, and components swapped

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A layer a designer adds to a set has no part in the contract. An instance they swap for one of another component is not the component its part names.
Both were named, one under "Not carried" and the other under "Can't compare", and every run still ended in "all in agreement" with code 0. In a check that
runs by itself, nobody heard that code lacks what the designer added.

## The decision

1. A layer with no part that was not there when the contract was first held against the set is said under "Needs attention", with where, and the command
   ends with code 1. It is said until the contract has a part for it. Where code need not have it, that is a part with `"only": "figma"` (0057).
2. Which layers had no part at the start is written in the last agreed copy (`look.extra`). A set that existed before its contract often has many, and those
   are no news: they stay under "Not carried". A copy written before this says nothing of them, so the first `sync --apply` writes down those that are there.
3. An instance that was agreed on, and is one of another component now or plain layers, is said the same way, with both names. In a slot another
   component is a change like any other, and sync takes it, where the folder has a contract for that component (0552).

## What it leaves

No element is written for a new layer: where it stands among code's elements, and what it is, is a person's to say.
