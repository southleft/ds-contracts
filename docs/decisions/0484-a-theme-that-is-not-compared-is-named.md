# 0484: A theme that is not compared is named

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

The tool compares tokens in the modes `code.modes` names and in no other (0161). That is meant: which switch stands for which mode is declared and never
guessed. But nothing said what was left out. With a Dark column in Figma, a `.dark` block in the stylesheet and no `code.modes`, both sides could change
their dark values as they liked and every report said "all in agreement". `dsc init` names three keys that are not set, and this was not one of them.

A variable the tool made in a collection that has more columns got a value in the first alone. Figma starts it white in the others, or at 0.

With `code.modes` set, the tokens are read in each mode and the look is not (0161). A component with a dark rule of its own (`.dark .soft { … }`, Tailwind's
`dark:`), or a color worked out from a token (`color-mix(…)`), looks another way in the dark than its set does in Figma's dark mode, and no line said so.

## The decision

1. A mode of a collection that `code.modes` does not name gets a line under "Tokens" where a token the contracts name has another value there than in the
   first mode. It gives the mode, the collection and the tokens, and says to name it.
2. So does a switch in a stylesheet (a class, an attribute, the system's dark setting) that `code.modes` does not name, where it gives such a token, or one
   it is made of, a value that is neither the one at rest nor that of a mode the setup names. It covers the half point 1 cannot see: a theme only code has.
   It is known however the stylesheet writes it: in a list (`:is(.dark, …)`), after `screen and`, in a mixin of the same file, as the dark half of
   `light-dark()`, and as what stands at rest where light is under `prefers-color-scheme: light`.
3. Neither is a difference: nothing says that the two are the same theme, or that a class is a theme at all. The command does not end with code 1 for it.
4. `dsc init` says that `code.modes` is not set and what it is for.
5. A variable the tool makes gets the token's value in every mode its collection has.
6. What each element shows is read once more in each mode the setup names, after the tokens, from the page as it stands. Where a field is not what the
   contract's look comes to there, with its tokens worth what they are worth in that mode, "Not carried" has a line with the part, the mode and the field.
   The first lines of the report say it too, and what to do: take the value from a token that has one for the mode.
7. It is named and not carried: a set changes with a mode only what a variable says, and a contract has no word for more. Neither the code the command ends
   with nor a count of values changes for it. The reading is too short to measure: a component of 2,880 combinations took 45 seconds to generate with no
   mode named, and 40 with two.
8. What the look has from elsewhere (a text in its box's element, a gap made of margins) is not held against it where a token of that value makes the change.

## What it leaves

A theme behind two switches at once (`.acme .dark`), or one that depends on the window's width, cannot be named in `code.modes`, and only Figma's half of
it is said. So it is with a theme in a mixin of another file or one that takes its content where it is used, and under a word of a build tool's own
(Tailwind's `@variant dark`).

Of a component's own look in a mode, some is not seen: a `::before` or `::after` that is there only in it, which has no part to be named on; a hover or a
press that changes something only in it, since the contract has no such state; an element the reader tells in another way than the page does (a mask read as
a drawing); and a gap made of two tokens (a gap and a margin), which is a plain number in the set and stays it in every mode. Where `code.modes` is not set
nothing is read, and the line of point 2 is the one that says so.
