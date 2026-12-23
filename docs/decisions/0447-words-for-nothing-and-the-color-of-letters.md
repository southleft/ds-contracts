# 0447: Words for nothing, and the color of letters

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A browser can say a style in words that hide what is seen.

- A transform that moves nothing, such as `translate(0)` or what an animation leaves at its end, is answered as `matrix(1, 0, 0, 1, 0, 0)`
  and not as `none`. 0302 took the two for one inside a drawing. On any other element it still counted as a transform.
- `-webkit-text-fill-color` paints the letters over `color`. The text was read in its `color`, which is not what shows, and the other
  property was named under "Not carried".

## The decision

`read` in the page of `render.ts` says both plainly, as soon as it has the browser's styles.

1. A transform that is the identity matrix is `none`. What is placed in such an element is placed against it all the same (0395), so an
   element with no position of its own is told `position: relative`, and a part in it with `position: fixed` is told `absolute`.
2. Where the letters have a fill color that shows at all (`alphaOf`), that is the element's `color`. A style that says none has its `color`
   there already, so nothing changes for it.

A clear fill stays as it was: letters that show the background through them (`background-clip: text`) are still named, with the fill color.

Since the color of the letters is said as the color of the words, a fill color is named under "Not carried" only where it is clear. Before, the tool's own drawings of a check box or
a spinner were named with it.

## What it leaves

- Only the browser's flat form of the matrix is known. An identity written in three dimensions that the browser answers as `matrix3d` is not.
- A `fixed` part further in than a child of such an element.
