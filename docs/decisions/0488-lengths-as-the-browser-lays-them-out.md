# 0488: Lengths as the browser lays them out

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

Several readings of a length told another one than the one in force, or none.

- Tailwind 4 writes `rounded-full` as `calc(infinity * 1px)`, for which Chrome answers `1.67772e+07px`. The reader took no number with an exponent, so
  the corner of nearly every pill, avatar and switch of such a project read can't compare, and was drawn square.
- The room around the items of a box is measured from where they stand (0164, 0218). An item's own scale or turn was left out of that, but not that of
  the box or of what it stands in: a button with `:active { transform: scale(0.95) }` or a card with `scale(1.05)` on hover had another padding in that
  state, 12px as 12.6px, in the contract and in Figma.
- A box with an `aspect-ratio` and no other size, the usual picture of a card, read can't compare both ways and was drawn with no size, while the
  same box with `width: 100%` was right (0294).
- An item that fills a column of pixels in a grid (`100px 1fr`) read as large as its words since 0405.
- A gap took its token from what gives room. Where the token was worth 0px nothing did: the gap read as a plain 0px, sync cut the layer loose from its
  variable, and the variable's next value never arrived, with "all in agreement". Beside a margin under zero it was named by a token that is worth more.

## The decision

1. `pxOf` reads a number with an exponent. One of a million pixels or more is endless and is said as 9999px, as an endless corner is by hand: a class
   for it, `rounded-full`, is also found where a designer makes a corner 9999px (`same` in `script-places.ts`).
2. A box, its items and the room between them are measured with every scale and turn on them, and on what they stand in, switched off (`turned`,
   `upright` and `rectOf` in `render.ts`). A shift stays: it is told as margins (0277, 0439).
3. On a contract that exists, an item that has no box gives its margin to the box the next one has, as in a new one. Since 0439 it did not, and a
   heading before two paragraphs read "its items are not spaced evenly" in every run after the first.
4. Where a box with a ratio states neither size, the one its layout alone gives leads and the other follows it in pixels: the width where the box
   fills across, is stretched or grows, else the height. In a flex box a size that is stretched away from the ratio is `fill` (`sizedBy`).
5. An item that fills its track has the track's size (`lane`). Shares of a grid (`1fr`) that the browser did not lay out evenly are named, as those
   of a flex box are (0043): what is in one had kept its track larger, and the set had them even.
6. Where there is no room between the items, the gap has the token of what would give it. Where there is some, a token stands for it only where it is
   worth all of it (`spacing`).

## What it leaves

A box as wide as its words with a ratio is still named. A designer's new height for a box with a ratio, or a new width around one, is by hand where
the other size would move with it: the report says which, as it does for sizes in percent.

The scale of the component's own element stays what it was: not carried, and named.

On a contract made before this, a corner or a size that read can't compare comes as a conflict, settled with `--prefer code`: the set was drawn
without it. A number measured in a scaled state, and an item of a grid that read as large as its words, come as changes in code. A gap of 0px that was
agreed as plain stays so until its token has a value again (`also`).
