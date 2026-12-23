# 0425: Drawings are held by what they draw

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

Two drawings were the same only where their markup was the same text, but for the size on the `svg` element and a view box that says no
more than that size (0327). One drawing can be written in many ways. A `fill` can stand on the `svg` element or on each shape, a color can
be a hex or an `rgb(...)`, and a drawing can carry a title for a screen reader or an attribute a drawing program left behind. Each of these
made one drawing read as another.

## The decision

`sameShapes` in core's `look.ts` holds two drawings against each other as `paintOf` writes them. For that comparison alone:

- Comments, blanks between elements, titles and descriptions, `aria-` and `data-` attributes and a drawing program's own are left out. The
  words of a text are held as they stand.
- A color as a browser prints it, a hex of six digits or three and one of the plain names (`white`) have one form, and an attribute that is
  one length, or a list of them, is its plain numbers.
- What the `svg` element says of a fill or a stroke (widths, dashes, line ends, opacities and fill rules too) is written on the shapes and
  the words in it, and so is what a group, a mask or a drawing in the drawing says, the nearest first. No stroke, a black fill, full opacity
  and whatever else a shape, a gradient's stop or a mask has anyway are left out.
- Ids are numbered in the order they are asked for, one that nothing asks for is left out, and attributes are in the order of their names.

Where the two still differ and the size of the box is known, each view box is widened to the box's shape (`viewIn`) and they are held once
more, since a drawing is shown whole in the middle of either (0393). One told to stand elsewhere in its box or to be stretched to it
(`preserveAspectRatio`), and one with a place in percent, which is of the view, are held as they are written.

In `evaluate.ts`, a side whose drawing draws what the contract's does is given the contract's own words for it, and so are the last agreed
copies. `codeLook` asks the same of code's drawing, and `drawingOf` in `figma-look.ts` of Figma's.

## What it leaves

- Nothing reads a path. The same shape written as another path, or a circle written as a path, is another drawing.
- A shape that is used again (`use`) is held with the paint of what it stands in, as the page writes it, not with the one its `use` hands it.
- A color by a name that is not a plain one (`rebeccapurple`) stays as it is written.
