# 0592: Whether a drawing cuts off what stands outside it is not compared

**Status:** decided by the agent on 2026-12-28, from a first-time user's test on the Radix Button. The owner has not read it.

## What was wrong

The set's two icons are hidden in Figma, so their markup is made from their outlines, on an `svg` element with `overflow="visible"`. The component was written
with that markup. The reader in the browser keeps only the view box of that element. So the contract had the one icon twice, once as the browser reads it and once as Figma
has it, and called the second another drawing. A component written a moment before, and touched by nobody, had 96 differences for a person to settle, and none was there.

## The decision

Two drawings are the same whatever their outer `svg` element says of `overflow`. What an element inside the drawing says of it still counts. A contract that has the
icon twice agrees as it stands: nothing in it has to be changed.

Not carried by this: a component whose drawing shows something outside its own box is still read without that word.
