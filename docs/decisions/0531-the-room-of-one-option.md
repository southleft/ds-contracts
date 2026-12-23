# 0531: The room of one option, where margins give it

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

Since 0486 a gap or a padding that Figma changes everywhere goes into the margin that gives it. Three cases were left:

- **One option alone.** `.icon { margin-right: 8px }`, and the designer wants 12 in the info tone. `gap: 12px` was tried beside the margin and came out as
  20px. The report then told the person to change a gap that code does not have.
- **Room that comes out even.** 4px under a title and 8px under the text are padding in the items' boxes (0141, 0164). Let the first become 8px too, in
  Figma or in code, and the reader said one gap of 8px and no boxes. The value could not be written, and a change made in code took layers out of the set.
- **`mb-1`.** A build leaves out `* 1`: the class says `margin-bottom: var(--spacing)`, so nothing said that the 1 is a number of the scale. The same for
  `p-1` and `gap-1`.

## The decision

1. **The trial tells whose margin it is.** A margin whose change moves what was asked (0486) is what gives this room. Where it moves more than that, a line
   of its own (0241, 0242) is that same declaration with the new length in it, on the part the declaration is for: `.info .icon { margin-right: 12px }`,
   `.info .title { margin: 0 0 8px }`. The room of the others is said again in the same way where it has to be (0529).
2. **Room stays in the boxes the contract has for it.** Where a contract has the room beside an item in the item's box, and no gap around it, the reader
   keeps it there, also where it comes out even (`spaced` on the job). Nothing moves for a contract that agrees now: its room is uneven, or it would have a
   gap.
3. **`-1` is a step of a scale** where the class's rule is one token with no number in its name, and that token is what `-1` says: a padding taken from
   `p-1` to `p-2` and back is `p-1` again.
4. **What stays by hand says where the room comes from:** `src/Note.css gives the gap of root with a margin on line 13.`

A stylesheet that is not the component's alone is now named wherever a change is left and no other place of the component's own could take it. It was left
out where the component's script had any object in it.

## What it leaves

- With utility classes, an icon with one text of classes for every option has no place for the room of one: that stays by hand, with the line above.
- A margin that stands in an object of a script is changed where it stands (0486), and gets no line of its own.
