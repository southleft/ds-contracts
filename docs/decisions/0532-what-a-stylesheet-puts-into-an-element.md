# 0532: What a stylesheet puts into an element is met on that element

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A dot drawn with `::before`, a mark with `::after`, the words of a field's `::placeholder`: each is a part, and a layer in Figma. A designer's change of one
reached code only as one value for another (0088). No line and no rule was ever added for it: "no rule, no class and no block of styles in the component's
own files can say it for just these combinations", also where `.tag::before { … }` stands in the stylesheet. The reader gives such a part no classes, and the
search asked for the part's own.

## The decision

- Such a part is met on the element that has it: with that element's tag, classes and attributes, and with its **end** (`::before`). A selector for it ends
  so, and one that does not is for the element alone. `:before`, the older way to write it, is the same.
- A new rule for it ends so too: `.info .tag::before { background-color: #ff0000; }`, with a state before the end (`.tag:hover::before`).
- A utility class that counts there (`before:bg-red-500`) says how one is written. The new class goes into the text of classes the element has:
  `before:[opacity:0.5]`.

## What it leaves

- A project whose build has no class of its own for `before:` yet has nothing that says how its rule begins, so no new one is tried.
- A picture the reader makes a part of (`::picture`) is a background of its element, and stays by hand.
- In styles written in a script, a line goes into an object that is the `::before`'s own (`"&::before": { … }`). A template has one end, and a line
  there is for the element.
