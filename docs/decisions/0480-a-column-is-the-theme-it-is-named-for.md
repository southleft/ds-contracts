# 0480: A column is the theme it is named for

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A variable's first mode was taken for the look at rest by its place alone (0161, point 7). Where `code.modes` named that very mode, one column was
compared twice: with code at rest, and with code in that theme. `--prefer code` then wrote the resting values into the column, read them there as a
designer's change of the theme in the same run, and wrote them into the theme's block in code. One theme was gone on both sides, with "all in agreement".
A collection with Dark in front did that, and so did a product that is dark at rest over a collection with Light in front. Columns that changed places
after both sides had agreed wrote the dark values into `:root` with no `--prefer` at all.

A mode was found by its exact name. Renamed in Figma, or spelled in another case in the setup, it was one the collection lacked, and the tool added a
second column with that name to its own collection. What the designer then changed in the first of the two was never read.

## The decision

1. A collection whose first mode is one `code.modes` names is not compared at all, in no mode, and `--prefer` does not change that. A line under
   "Tokens" says which mode stands first and what to do, and the command ends with code 1.
2. The last agreed copy (`contracts/.base/tokens.json`) keeps the name of each collection's first mode, where it has several (`first`). Where another
   mode stands first now and the one that did is still there, nothing of the collection is compared either, until a person puts it back or says with
   `--prefer figma` that the new one is the look at rest. A first mode that was only renamed is still the first. A copy from an older version has no
   names, holds nothing back, and gets them with the next `sync --apply`.
3. A mode is added to the tool's own collection only where that is new: the two sides never agreed on a value in it, and the collection has no mode of
   that name in another case. Else a line says which modes there are, with code 1. Named rightly in `code.modes`, the values are compared from there on.
   `--prefer code` adds the mode after all, for one that was deleted by mistake.
4. The plugin gives the mode a layer shows at rest first, wherever its column stands.
5. A token worth the same in a mode as at rest is not named among those a collection has no such mode for: it is compared at rest.

## What it leaves

A product that is dark at rest needs a collection with the dark mode in front. The first column no setup names could be read as the look at rest, but a
layer with no mode of its own shows its collection's first mode, so its plain values and its pictures would still be the other theme's.
A renamed mode has no agreed values under its new name. A value that changed in the meantime is then a conflict, which `--prefer` settles.
