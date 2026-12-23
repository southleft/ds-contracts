# 0533: The words a stylesheet has for the contract's

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A gradient given to one tone, a text cut off after two lines, a mark moved from the left side to the right, a column told to fill: each has a plain line in CSS,
and a new component gets it. On a component that exists the writer had none. The report said "no rule, no class and no block of styles in the component's own files can
say it", which was not true, and for the mark that it "comes out as auto", when half of the change was tried without the other half.

## The decision

1. **The same words a new component gets.** A gradient is written as it is. A line limit is the declarations that make one (`display: -webkit-box`,
   `-webkit-line-clamp: 2` and what goes with them; one line is cut off as `text-overflow: ellipsis`). A side Figma lets go of is `auto`. A part held to the
   middle of its box is `50%` in, with a `translate` of half its own size back, and what takes it back goes when it is held to a side again.
2. **A size by the box it is in.** "Fill" along a flex box is `flex: 1`, and across it `align-self: stretch` with no size of its own. Else it is `100%`. "Hug" is
   `fit-content`, where taking the size out (0530) does not do. A part that grows is told `flex: none` with a size of its own.
3. **A size counts the padding and the border in**, as the contract's does. On an element whose styles do not (`content-box`), a new size comes with
   `box-sizing: border-box`. Before, a width of 100px came out as 116.
4. **"Shown"** is the word the part is displayed by in another combination, where taking the other word out does not do.
5. **What code says in two words** (a box beside a taller one "hugs" and "fills") is the one Figma has come to since it was agreed. Before, code kept the
   contract's old word, and a line was written for a value it had already.
6. **Where sync has no words the report says that**: "sync does not write this field in styles that exist", and of a picture "sync writes no picture into styles that exist". Today
   the first are the order of parts, the columns of a grid and which drawing a part shows.

## What it leaves

- A limit of lines on a text that hugs its width is none (0070): the report says that it comes out as none.
- A layer that is only dragged in Figma keeps the side it is held to, so its distance from that side changes, and not the side.
