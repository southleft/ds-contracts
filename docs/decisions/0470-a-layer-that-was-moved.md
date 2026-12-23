# 0470: A layer that was moved

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A designer who puts an icon and a label in a new auto layout frame, or takes a badge out of its header, changes where layers stand. The tool looks for
a part's layer only under its parent's, so those parts had none: in every variant the layers were drawn a second time beside the frame, and in one variant
code was asked to hide what was in plain view.

## The decision

1. A part whose layer is not where the contract has it, and is elsewhere in the variant, has that layer. It is known by the mark the tool puts on every
   layer it makes or writes to (0029). In a set with no marks, one the tool only read, it is known by its name, for a part that had a layer when the
   sides last agreed and where one layer alone has that name.
2. Its values are read and written where it stands. It takes no part in the order of its old frame.
3. That it moved is said under "Needs attention", with where it went and in which variants, until code and the contract have it there too or the layer is
   put back. Where elements stand is a person's to write: the tool writes no markup into a component
   that exists.

## What it leaves

The new frame's own look, its room and its color, is not read. Its layer is named under "Not carried", and the pictures show it.
