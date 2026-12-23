# 0496: The line of a one-line field

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A browser makes the line of an `input` as high as its font's own line at least, whatever its `line-height` says, and answers `normal` for the line of its placeholder.
The words of such a field stood too high or too low in the set, by as much as the two lines differ.

## The decision

The line height of a one-line field is its own, or `normal` where its font's line is higher. Its placeholder has the line of the field.
