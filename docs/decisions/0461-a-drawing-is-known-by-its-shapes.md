# 0461: A drawing is known by its shapes

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A designer's icon and code's icon can draw the same with different markup, and nothing here reads a path. So 0417 calls a designer's drawing the
contract's where the two change in the same variants. A designer who redraws the icon the same way in every variant was then never heard: the
report said that the sides agree. So was a developer who gave the component another icon, where the set's is a designer's own. And an icon the
tool drew was known by a note of the markup it was made from, which stays when a person changes the shapes.

## The decision

The plugin sends a print of each drawing a designer made: a few letters for what the shapes are and how they are painted, and a few sums of
where every point stands, as shares of the drawing's size (`printOf` in the plugin's `look.ts`, `printFrom` and `samePrint` in core's). It is
the same at any size and in any one color.

- The last agreed copy keeps the print beside the contract's drawing it was agreed to be (`drawn` under `look`). While the print holds, Figma has
  that drawing. When it does not, Figma has another one, in its own markup, and the contract takes it as any other change.
- Where the contract has another drawing than the one agreed on, Figma is behind.
- An icon the tool makes carries its own print. When the shapes are no longer that, the layer is read as a designer's drawing, with its markup,
  and the tool can still make it again.
- A drawing nobody agreed on yet is told as 0417 has it. The first sync records it, and says so in one line.
- One in the place of a drawing the tool made is a change: where the sides agreed on a drawing and the copy has no print of it, it was the tool's. A copy from before
  this record keeps no prints at all, and is told as 0417 has it.
- One drawing that Figma writes another way in each variant, as one with a gradient, is one drawing by its print.

## What it leaves

- An icon drawn by an earlier version carries no print, and cannot be asked until it is drawn again.
- Lines are compared as wide as they are, or as a share of the size: a person who resizes an icon leaves its lines as wide as they were.
