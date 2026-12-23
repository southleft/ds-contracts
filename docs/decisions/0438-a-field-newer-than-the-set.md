# 0438: A field newer than the set

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

When the tool learns a new field, a set it drew before has nothing written for it: the layer stands at the field's resting value. 0184
settles the case where every side is at rest. Where code had something there, such as a dotted underline (0433), Figma's resting value was
held against it as if a designer had chosen it. The two sides then disagreed on a field neither had agreed on before, and that is a
conflict for a person to settle.

## The decision

For a set the tool made (it has the plugin's mark, and the plugin says so of it: `made`), a resting value in Figma is nobody's word where:

- the last agreed copies hold the part, and neither has the field for it;
- the contract says nothing about the field in any combination; and
- some side has another value than the resting one.

So is one that counts as the resting value in other words, as the font's own underline does (0433). Figma is then taken as not written to
yet, with the reason 0303 made for that (`UNWRITTEN` in core's `protocol.ts`). The contract takes code's value, and sync writes it to the
set. This is asked beside 0184, in `learned` in `evaluate.ts`.

## What it leaves

- A combination where Figma has something other than the resting value keeps it. If code has another value there, it is a conflict.
- A set a designer made is read as it stands, also one that sync has written to: its resting values are its designer's. Where code has
  another value there, that is a conflict for a person to settle.
- In a set the tool made, a designer who set such a field to its resting value on purpose, before the tool knew the field, cannot be told
  from one who did not. Code's value is written there.
- The words of a text (0437) are such a field too: a layer that has the part's own words in every variant takes the ones code shows there.
