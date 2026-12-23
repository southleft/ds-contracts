# 0489: What a browser makes of a value

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

What the styles state and what a browser draws are not always one, and the tool knew only one of the two.

- A line (a border, an outline, the distance of an outline) is cut to whole pixels of the screen, which are half pixels for the reader (0186). The
  1.2px that Figma's Scale tool leaves never agreed with code. A new component got `outline-style: solid` and no width, which a browser draws 3px
  wide, or no border at all. On a component that exists the width was by hand in every sync, also with 1.2px written there. And a token of 1.6px was
  read as a plain 1.5px.
- A browser mixes the colors of a gradient in oklab as soon as one of them is told in a newer form than rgb, as every color of Tailwind 4 is. Figma
  mixes red, green and blue. The contract and the layer had the two colors, "0 differ", and between green and red another color than the browser:
  `#7d7a43` in the middle for `#b89243`. Where all the colors are rgb and the gradient says `in oklab`, as Tailwind's classes do, it was not read at all.
  Two colors of different opacity are mixed another way too, by how opaque each is, where Figma mixes color and opacity each by itself: a known limit
  that no report told (0024).

## The decision

1. The reader's page tells the width a line's styles state beside the one the browser cut it to (`CUT`). It asks for it under a zoom of 1000, where a
   pixel of the screen is too small to cut anything.
2. Code's look stays the line as it is drawn, and the width its styles state is as true (`also`, 0211): a contract that says the one or the other
   agrees. A token is held against what is stated.
3. A trial of a change in code's styles is judged against the contract as the run leaves it, as that of a new stylesheet is (0048). Where code says a
   look in two words, the one a designer asked for then counts, and is no change to write where code says it already. A line that states another width
   and was not asked to has moved, though it is drawn as before.
4. In a new stylesheet a plain line's style goes with its width: where the width does not come out of the render, neither is written.
5. A gradient that a browser mixes another way than Figma has more colors between two of its own, each put where the two mixes are furthest apart, until
   they are no more than 8 of 255 apart (`mixed`): what the picture check takes for nothing (0335). Most pairs of Tailwind's colors need one to five. A
   color no screen has is mixed as its styles state it, and only then cut to the screen, as Chrome does: held against a picture of Chrome's, each is
   within 1.

## What it leaves

A new contract for a line of 1.2px in code says 1px, as it is drawn on nearly every screen.

A gradient told to mix in another space (`in oklch`, `in hsl`, `in srgb` with newer colors) reads can't compare, as before. A designer who gives a
gradient with colors between another color in Figma has those to change as well, and code's gradient stays a change by hand.

A gradient a designer draws from one opacity to another is written to code with its own colors, as before, and a browser mixes them its own way. So a
contract that says a gradient of colors in rgb with its own colors alone agrees, however far apart the two mixes are.

A contract made before this: a width by a token that is no half pixel stays the plain one. A gradient mixed in oklab stays its own colors alone where the
two mixes are at most 20 apart, which the picture check calls the same (0162). Where they are further apart it comes as a change in code, and a sync draws
the colors between. One that says `in oklab` was not read, and comes as a conflict, settled with `--prefer code`.
