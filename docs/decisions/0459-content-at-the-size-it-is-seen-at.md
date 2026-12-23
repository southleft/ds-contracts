# 0459: Content drawn at another scale

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

The label of a text field that floats above its value is the same label at `scale(0.75)`. Figma has no scale: a layer has a size. The set had the
label at its whole size, over the value.

## The decision

An element with words or boxes in it that is drawn at one scale both ways is said with every length in it multiplied: its font size, its line
height, its padding, its borders and the room around it (the loop before `flat` in the page of `render.ts`). It is kept only where everything
stands within half a pixel of where it was seen.

- Its font size is then no token's, since the token's value is not what is seen.
- It keeps its place among the parts that lie over the others, as the scale gave it one.
- The component's own element is left out: a button that shrinks as it is pressed is a change of the whole variant.

## What it leaves

- An inline block scaled in a line of words, and an element that also has a `::before` or `::after`, are still named, not carried.
