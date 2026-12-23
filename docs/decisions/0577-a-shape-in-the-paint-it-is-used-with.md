# 0577: A shape in the paint it is used with

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

An icon out of Sketch defines its shape once and uses it with a color: `<defs><path id="a"/></defs><use href="#a" fill="#3568d6"/>`. The markup of a drawing says the
paint each shape has in the browser. The path in `defs` has none, so it was written with black, and a shape's own paint wins over that of its `use`: the icon was
black in the set.

## The decision

Before anything is read, a `use` that is painted another way than the shape is where it is defined (its fill, its stroke, how wide that is, its `color`) is replaced by a
group with the shape in it, at the place the `use` gives it. A `symbol` or an `svg` goes in as a nested `svg`, as [0369](0369-a-shape-used-from-elsewhere.md) has it. Any
other `use` stays as it is written, so a drawing that was right keeps its markup.
