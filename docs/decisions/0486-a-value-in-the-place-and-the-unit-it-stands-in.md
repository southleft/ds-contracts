# 0486: A value in the place and the unit it stands in

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

The room between two blocks, and the room in a box made for a margin, is read from margins (0164). A letter's size in `rem` is read in pixels. Neither
was known when a designer's value went into code:

- **A gap that margins give stayed by hand.** A swap looks for the old value in a property that shares the field's first word, and `gap` shares none
  with `margin-bottom`. Tailwind's `space-y-2` and `mr-2` were passed over the same way.
- **`rem` and `em` became pixels.** `font-size: 0.875rem` became `font-size: 16px`, and `text-[0.8rem]` became `text-[14px]`. The number was right and the
  component no longer grew with the reader's own letter size. With more than one word (`0.5em 1em`) or a `calc`, a second declaration in pixels was put
  behind the first.

## The decision

1. A gap or a padding is looked for in margins too (`margins` in `provenSwaps` in `sync.ts`), where the other places leave room among the eight that are
   tried. Two margins or more are also tried all together: one gap can be the margins of several items, and none passes alone.
2. A value in pixels is found where it stands in `rem` or `em`, or in a `calc` of one of them and a number, and the new one is said in that unit
   (`wordOf` and `inUnit` in `swap.ts`). A `rem` is 16px, or 10px on a page that makes it so: another one is no place. What an `em` is worth is told by
   the old value, and only the trial says whether that was right.
3. The same in pixels is the second choice, for a small `em` whose worth is known by a length the browser rounded.
4. A line of its own (0241) is in `rem` where the old value stands so in the component's own files, for a property that could set it.
5. A line of the report names what stands in the file: `now uses 0.75rem in place of 1rem`.

## What it leaves

An `em` is kept only where the word itself changes: in a line of its own it would be a guess at whose letters it counts from. The lengths of a shadow are
said in pixels, as its color is said anew too. Margins are tried one by one and all together, in no other grouping; the room of one option
alone is [0531](0531-the-room-of-one-option.md). A margin in a `calc` of pixels
stays by hand. A class that a part's own selector names (`p.mb-2`, where two elements of one tag stand beside each other) can't be tried as another
where the contract does not follow code's elements (0472): the trial no longer finds the part.
