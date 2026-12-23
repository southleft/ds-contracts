# 0581: A text left out that leaves its element

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A component can put a text into an element whether the text is given or not: `<span>{children}</span>`. Without the text the element is there, empty, and nobody
sees it. What stands beside it keeps its distance from it all the same: a title's margin, a row's gap. A section heading lost the 6px under its title in every
variant without the text: the reader took the empty element for an item of the box, found no words in it, and gave up on the room around it.

## The decision

An element with nothing in it that paints nothing and takes no room is no item of its box, in a mount where another mount has words in the same element.
The reader's page alone knows it (`vacant` and `emptied` in `render.ts`), and reads such a box as one from which the text was taken out. The item beside it gets
a box for its margin, as [0236](0236-a-text-that-may-be-left-out.md) and [0239](0239-what-only-shows-without-the-text.md) have it.

In a row or a column the empty element keeps its gap, its own margins and its width along the row. The item beside it takes all of that.

An element that is empty in every mount is what it was: an item of its box.

One item at the start of its box stands in the same place in a row and in a column. Where switching a true/false prop leaves one, the report no longer says that the prop
"changes flex-direction", which nobody could see and no variant would show.

## What it leaves

The text gets no true/false property of its own for this ([0539](0539-a-text-that-changes-more-than-it-brings.md)): the look changes with the words, and only where it changes
something else is it a variant. A designer who empties the text in Figma sees the same as the component shows.
