# 0448: A filter that only changes colors

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A CSS filter such as `invert(1)` or `brightness(0.8)` changes the color of everything under it. Figma has no such filter on a layer. The
reader named it under "Not carried" and gave the colors as they are before it. It was seen on Bootstrap's close button on a dark alert.

## The decision

Where every filter an element stands under, its own and those of the boxes around it, only changes colors (`brightness`, `contrast`,
`grayscale`, `hue-rotate`, `invert`, `saturate`, `sepia`), the colors that are seen are the ones that are read, and the filter is said as
none. The page paints each color through the filters on one pixel of a canvas and reads it back; how clear the color is stays as it was
(`filtersOn` and `hue` in the page of `render.ts`). A filter `opacity(...)` is the opacity of its element, on top of its own: Carbon draws the
thin border of its notifications so. One filter in the chain that does more (`blur`, `drop-shadow`, `url(...)`) and all colors are given as
before it.

- In styles: the color of the words, the background and its gradients, the borders, the outline, the shadows and an underline.
- In a drawing: the paints written on its shapes, the stops of its gradients and its ground, but not a shape that takes the text color. That
  one follows the color of the words. So are the drawings the page makes itself: the browser's own check box (0276) and a ring (0295).
- In a background: its gradients, also those told as boxes of their own (0409), and a picture that is a drawing, which is put under the
  filters before its markup is read (`pictureOf`).

An element with such a filter holds what is placed in it, and lies among the parts with a position (0395, 0434), so it is told
`position: relative`.

## What it leaves

- A picture that is no drawing keeps its own colors, and so does another component in the element. The filter stays named on an element that
  has either in it or behind it, beside plain colors as they are seen.
- A color under a filter is a plain value, also one the filter leaves as it is. It is no token's any more, so a change of the token in Figma
  does not reach it.
