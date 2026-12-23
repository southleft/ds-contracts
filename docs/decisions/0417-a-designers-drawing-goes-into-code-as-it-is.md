# 0417: A designer's drawing goes into code as it is

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

0082 reads a drawing a designer made only where all of it shows one color. A drawing of several colors or with a gradient got no part. Nor
did one the tool had drawn from code, so a contract made from such a set lost it. Figma exports a layer as it shows on the page: turned, at
its own opacity, in a view of whole pixels, and gives no markup for a hidden layer. Where a layer was another icon in each variant, a new
component could not say which one to show.

## The decision

1. The plugin reads every layer whose shapes say the whole of it: solid colors and gradients, with no text, picture or blend mode in it
   (`paintsIn` in the plugin's `look.ts`). One color becomes `currentColor`, as before. Several colors stay as Figma writes them.
2. `framed` says the markup in the layer's own box, upright and at full opacity: turn and opacity are their own fields. A mirror stays in it.
3. A hidden drawing has the markup of one that shows the same outlines, or else is written from its outlines (`traced`).
4. A whole circle is read as a box with round corners, with its markup for a contract that has it as a drawing (`round`, `ofKind`).
5. A drawing the tool made comes back with the markup it was made from. One in a single color takes it as its text color (`drawnIn`).
6. A layer that is another icon in some variants is one drawing that changes. A new component asks its props which to show (`draftComponent`).
7. A designer's drawing that changes in the same combinations as the contract's is the contract's, whatever its text (`evaluate.ts`).
8. A new component's first render is asked: the contract keeps its own markup where code draws the same, else it takes code's (`asDrawn`), and the
   report says so under "Needs attention". A project's own `svg { fill: currentColor }` can fill a line icon so, and no fact would differ.

## What it leaves

- A drawing whose shapes change with a hover, a press or the focus is left By hand. 0463 writes such a change of its colors. Markup with a
  class or a brace in it is left By hand too.
- A drawing hidden in every variant gets no part where a mask, an effect or a gradient keeps its outlines from saying all of it.
- Points 5 and 7 cannot tell that shapes changed: inside a drawing the tool made, in an icon replaced wherever it shows, or in two that
  trade places. Since 0461 a print of the shapes tells it, and point 7 is for a drawing the sides have not agreed on yet.
