# 0450: A background inside a clear border

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

`background-clip: padding-box` keeps a background inside the border. Under a solid border nobody sees the difference. Under a border that is
clear, or partly clear, the page shows through the border, while a frame in Figma paints its fill out to its outer edge. The background then
showed under the border too, and the box looked larger than the browser's by its border.

## The decision

Where a border is seen through and the background is clipped to the inside of it, the background is a box of its own there (`::picture`),
under everything in the element. `within` in the page of `render.ts` makes it, for an element and for a `::before` or `::after`.

- The box is out of the layout and held to all four sides at 0. Its corners are the element's, less the border beside them. A corner in
  percent is one of the element with its border.
- It takes the background color and the gradients. It also takes the inner shadows, which begin inside the border in CSS.
- The element is left with its border and its outer shadows, and gets a position to hold the box where it has none.
- It lies under the gradients that are boxes of their own there (0409), as the last of them.
- A spinner's ring is asked first (0295). Its drawing has the ground, as large as the clip leaves it.
- `background-clip: content-box` in an element with no padding is the same clip, and is read the same way.

This stands beside 0324, which does it for a background of one color clipped inside a padding.

## What it leaves

A background with a picture in it is not read this way. Nor are several with a clip each, as in `padding-box, border-box`.

An `img` is not: its picture would be under the box.

## Costs

It is asked for a new contract, and for one that has a part for a picture's box (`clips` on the job). One made before without such a part
reads as it did, with `background-clip` named.
