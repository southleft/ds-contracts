# 0415: A popup its script put off the page, and the focus it took

**Status:** decided by the agent on 2026-12-21, on the same word as 0414.

## What was wrong

Three faults, found by looking at the sets of Backpack's context menu beside its component.

- A script places a menu by its trigger. Mounted alone, it has none, and stands above the page. The component's own element then read
  as not displayed (0381), and a part mounted inside such a menu (0413) was in no picture.
- The picture check called four of six variants the same whose picture from the browser was empty: it asked whether the browser's words
  are missing in Figma, and never the other way.
- A dialog or a menu takes the focus as it opens. Of many mounts the last has it, with a ring the others do not have.

## The decision

- 0381 does not hold for the component's own element. An element out of the layout that stands wholly off the page, and is the
  component's own or one its parent puts around it, is put back before anything is read or pictured. In a picture one held to the
  page's corner stands in its own box, as a fixed one does (0228).
- A word the browser's picture has no ink for, where Figma's has, counts as far apart.
- The focus is taken off before a state is forced and before a picture.

## Costs

A component that reads its own focus and changes with it is read without it.
