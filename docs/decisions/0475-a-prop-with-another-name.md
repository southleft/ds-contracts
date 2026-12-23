# 0475: A prop with another name

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A prop that a developer renames was one prop gone and one new. The old one's removal waited for `--allow-delete`, the new one got a second property in Figma, and
with the removal allowed every instance lost what it said for the prop. Where a part named the old prop, the contract would not have been valid, and the whole
component was blocked.

## The decision

One prop that went and one that came are the same prop where they are of one kind and do the same (`renames` in `follow.ts`): a choice has the same options, a text
stands where the old one's words stood, a true/false prop brings what the old one brought or changes the parts the old one changed. Where the class that would
tell has another name too, they have to be the only two of their kind. The contract keeps the prop's name and takes the new name in code, so the property in Figma
stays, with all that instances say for it. The report says "prop removable: in code it is dismissible now, and was removable". A text that may be left out takes its
switch along (0236).

## What it leaves

Two props of one kind renamed in one edit, where nothing tells them apart, are two gone and two new, as before.
