# 0477: A layer tied to a property

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A designer turns a fixed word into a text property, or ties an icon to a new true/false one. Sync wrote the prop into the component's type, and that was all: the
contract did not learn which layer shows it, the component did nothing with it, and every later run said "all in agreement". A true/false property ended in a
conflict about its default that the tool had made itself.

## The decision

1. A part follows the property a designer tied its layer to (`tiesOf` in `figma-look.ts`): its words are the prop's, or the prop shows it. Where code moved the same
   part to another prop and Figma has not followed yet, code's word stands. Where the part already goes by another prop of code's, the report says both.
2. A component that takes its props apart in its parameters and leaves one out does nothing with it (`unused`, `read-props.ts`). Such a prop has no default of
   code's, so there is no conflict about one, and what a part says of it is not held against code.
3. For as long as the component does nothing with it, the report has a "By hand" line that says what to write: "show icon only where showDot is given".

## What it leaves

The tool writes no markup into a component that exists, so a person makes those two edits.
