# 0463: A drawing a state paints another color

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

The knob of Bootstrap's switch is an SVG that is gray at rest and blue while the switch has the focus. A new component gets its drawings as markup,
chosen by its props, and no prop says that it has the focus. So the state's drawing was left By hand, and the new component's knob stayed gray.

## The decision

Where a state changes only how the shapes of a drawing are painted, the new stylesheet says it: a rule for the state gives each shape its fill,
its line and their opacity, found by its place under the `svg` element (`repainted` and `paintsOf` in `write-styles.ts`). A style speaks over the
paint a shape has in its markup, so the markup stays one drawing.

- The paint at rest is said as well, and so is each option's, since the state's rule stands over all of them.
- A state that gives the drawing other shapes stays By hand.
