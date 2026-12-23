# 0455: A ring around a drawing

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

Some check boxes are drawings, and show the focus as an outline or a shadow around the drawing itself. Atlassian's and Equinor's do. A drawing
has no field for either, so 0326 only gave the outline a name under "Not carried", and the set had no ring in its focused variants. 0326 said
why it stopped there: a ring on the drawing's own layer in Figma would come back as part of its markup.

## The decision

An `svg` that has an outline or a shadow in some mount is read as a box. The box has the ring, and holds the drawing as a part of its own,
`::picture`, at the box's whole width and height (`rung` and the lines before `seen.push` in `walk`, in the page of `render.ts`). An outline
of `auto`, the browser's own focus ring, does not count, nor does one that is clear or as wide as nothing.

- What one mount needs, the element at the same place gets in every mount, so the parts are the same with the ring and without it. Another
  drawing at that place is told apart by its classes.
- The drawing keeps the color it is drawn in, with that color's token.
- The browser's own check box and radio button, which 0276 reads as drawings, are read this way too.

This is asked for a new contract, and in one that exists only for the drawings that already have such a box (`rings` on the job, `jobOf` in
`sync.ts`).

## What it leaves

- A drawing that is the component's own element stays a drawing. Its outline is named, as in 0326, and so is its shadow.
- A box the reader takes for a drawing, such as one cut to a shape (0230), is not asked.
- A contract made before, with the drawing as a plain part, reads as it did and names both. It gets the ring when it is made again.
