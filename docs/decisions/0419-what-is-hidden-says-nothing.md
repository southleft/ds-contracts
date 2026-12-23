# 0419: What is hidden says nothing

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A part that is not displayed still had a color, a padding and a font on each side, and all of them were compared. A designer changes what
shows and leaves the hidden copies in the other variants as they were, so those read as differences. Only a hidden layer's width and height
were left out (0273). A contract made from Figma also carried what the hidden layers had, and a new stylesheet had to say it.

## The decision

1. A side that does not display a part, or a box it is in, says nothing of it in that combination but that it is not displayed. What is in a
   hidden box does not say even that (`hiddenIn` and `dark` in `decideLook` in `evaluate.ts`). This takes in 0273's rule.
2. Where the contract a run leaves hides a part, no value is asked of its rules there. The rules are folded the shortest way that says
   the rest (`settle`), and may give the hidden part anything.
3. A new stylesheet says `display: none` for such a part and nothing for what is in it (`say` and `off` in `write-styles.ts`). Rules for other
   combinations may reach it there. A part that is another component is left out of the new component's markup (`draftComponent`).
4. In the last agreed copy, a part that a side and the contract both hide has the contract's values, so what the side has when it first shows
   the part counts as its change. Where the contract shows it, the copy keeps what the side has under the hiding, or what was agreed before.
5. A layer that sync shows again in Figma is written whole, with what is in it (`woken` in `figma-look.ts`): what it had while it was hidden is nobody's
   word. Until 2026-12-22 only its `display` was written, and an old color it still had then read as a designer's change.

## What it leaves

- A part the contract shows and a side hides differs in its `display` alone. One the contract hides and a side shows is still compared whole.

## Costs

The last agreed copies are written in another way than before. One that says no more than a copy written the old way would is taken as
recorded (`older` on the evaluation, asked in `sync.ts`), so an update by itself gives no line that something is not recorded.

Since 2026-12-22 the first copy of a new contract says of a part that a side hides what the next run would: its `display` alone. Before, the run after the
first reported the part's other fields as `only in the contract`.
