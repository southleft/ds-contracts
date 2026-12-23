# 0464: An SVG file shown by an image element is a drawing

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A logo or an icon is often a file: `<img src={logo} />`, where `logo` comes from `logo.svg`. Figma takes no SVG as a fill, so the picture read
can't compare and the set had an empty box in its place. An SVG written into the component (0010), and one a stylesheet shows (0135, 0271),
were drawings already.

## The decision

An `img` that shows an SVG file whole is that drawing: its part has the drawing's markup, at the size the element shows it (`fileOf` in the
page of `render.ts`).

- Whole means `object-fit` is `fill` or `contain`, or `scale-down` where the file is larger, and the picture is in the middle.
- A file with no view of its own is given one from its own size. `fill` stretches it, as a browser does.
- The page's text color does not reach a file, so a shape that takes it is black, as in a browser.
- An element with a border, a padding, a background, a shadow or round corners is a box with the drawing in it, as in 0455.
- A file is read in a page apart from the component's own (`filed`): the rules of a file's `<style>` reach no other drawing, and the
  component's rules do not reach the file. This holds for the drawings a stylesheet shows too.

It is asked for a new contract, and for one that already has a drawing the page made (`cuts` on the job). The markup carries
`data-cut="file"`.

## What it leaves

- A file that is cropped or moved by `object-fit` or `object-position`. It reads can't compare, as before.
- A designer's change to the drawing is left By hand: the tool does not write to the file.
