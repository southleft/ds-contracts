# 0431: A token is worth what its variable says

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A token that code does not have yet is written into the project's token stylesheet with a new component, at what it is worth in Figma
(0077). That worth was taken from the layer the token was read on. Figma gives a frame's fill the opacity of the color variable it is bound
to, but leaves a text's paint at full opacity. So a color variable that lets some of what is behind it through, first met on a text, was
written into code as the full color.

## The decision

The worth of a color token is what a variable of its name says, one that the set's layers are bound to (`tint` in `evaluate.ts`): two
collections can each have a color of one name. The same goes for a token that is the color of a shadow. It is taken from the first mode whose
red, green and blue are those the layer shows, so that only the opacity can come from it, down to none: a variable that is wholly clear is
`transparent`. Where no mode is that color, the worth is what the layer shows, as before.

A variable that takes its value from another one counts with the color it leads to: the plugin follows it (`worthIn` in its `look.ts`).

## What it leaves

- This is what a token is written at. What the two sides are compared by where code has no token for a variable (0061) is what the layer
  shows: Figma draws words at the opacity of their paint and not at the variable's (0163).
- Where one set is bound to two variables of one name, with the same red, green and blue at two opacities, the first in the file counts.
- A token code has already is not written by this. Its value is held as 0161 says.
