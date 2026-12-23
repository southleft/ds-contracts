# 0556: A component that is a logo

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A component with nothing in it but shapes is one drawing (0195), since 0417 also where they show several colors or a gradient: a kit's Google icon, a
flag, a payment mark. The plugin still asked such a drawing for its one color and stopped, so the set was not read, and one such logo took every other
variant of its set along. Behind that stood a second fault: a set whose every variant is a drawing could not be written as a component, in one color
either. The choice between the drawings was written in braces, as a child takes it, where it was the thing the function returns, and the file was
taken away again.

## The decision

1. A component of several colors or with a gradient is read with Figma's markup as it is and no color, as such a layer inside a frame is.
2. Where a component is only a drawing, the choice between its drawings has no braces, but where the project's template puts the markup inside an
   element of its own.

## What it leaves

A component with a picture or a blend mode in it is no drawing, as in 0417.
