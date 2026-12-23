# 0429: A drawing with rules of its own

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

Two things in how the reader's page writes a drawing's markup (`svgOf` in `render.ts`).

1. A drawing can hold a `<style>` element with rules for its shapes. The classes were taken off the shapes and the rules stayed in the
   markup. In a page, a style element inside a drawing holds for everything on it, so those rules would reach every other drawing.
2. To tell what a stylesheet does to a shape from what its own attributes say, the page puts a copy of the drawing where no stylesheet
   reaches it and holds the two against each other. The copy was displayed also where the drawing itself had `display: none`. A browser
   gives the turn of a shape another form in a drawing that is not displayed, so the two could differ where no style had changed anything.

## The decision

1. The `<style>` elements are left out of the markup, and are not among the shapes that are compared. The paint their rules give a shape is
   written on it, as the paint from any other stylesheet is.
2. Where the drawing itself has `display: none`, the box that holds its copy has it too, and both answer in the same form.
3. The font and the anchor of a text in a drawing, the marks at a line's ends and the color of a flood are written on the shape where styles
   give them. So is the font a text has from the page around the drawing: outside that page the drawing would be drawn in another one. A mask
   that works by what it leaves clear says so (`mask-type:alpha`).
4. In the page, the rules of a drawing's own `<style>` reach only the mounts that have that drawing (`@scope`, in `dscHome`). Two mounts
   whose drawings both have a class `cls-1` were read in the colors of the last one.

## What it leaves

A rule in the drawing that changes a shape beyond its paint is treated as one from any other stylesheet. A place or a size is written on
the shape (0290). With a transform, another path, a clip, a mask or a filter the drawing reads can't compare (`BEYOND`).

## Costs

A contract made before has the rules in its markup, so its drawing reads as changed in code once, though it draws the same.
