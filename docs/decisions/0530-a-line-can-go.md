# 0530: A line, a rule or a class can go

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

Sync could change a value and add a line, and never take one away. A dot hidden in Figma got `display: none` in its rule. Shown again, there was no line to
write: "shown" is what a part is with nothing said. The change was by hand, and code kept the line the tool itself had written. The same for a fixed width
that is set back to "hug", and for a limit of lines or a gradient that is taken off. With utility classes a class could go only where another one of the
file says the same property (0242).

## The decision

1. **What a part comes to with nothing said is tried by saying nothing.** That is "shown", "hug" and "fill", and every value that is at rest (no gradient, no
   limit). The declaration that says otherwise is taken out of the rules that count for these combinations, and a render decides as for any other change.
   Where that does not give it, a line that says it is tried next.
2. **A rule with nothing else in it goes whole**, and with it the room it stood in. A comment in a rule keeps it.
3. **With classes** it is the class that says it, in the text of classes the element has: `w-20`, `[display:none]`, `before:[display:none]`. A library's class
   stays (0244), but for one that hides the element and does no more.
4. The report says what went: `src/Card.css: no longer has display: none in .icon (line 40)`.
5. **The fewest lines that do it are taken.** A box can come to "hug" or "fill" by itself with what else was asked (0528). So a change to one of these is
   tried without a line for it as well.
6. A build's empty token (`content: var(--tw-content)`) is no value a class says, so a class before a colon says the one property beside it.

## What it leaves

- What the tool wrote beside a size (`box-sizing: border-box`) stays when the size goes: it may be the author's, and it does nothing without one.
- A value changed in place is changed back in place: a width of one option that is the default's again keeps its line.
- An element the component's script leaves out has no line that hides it. The report says so.
