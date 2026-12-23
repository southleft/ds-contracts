# 0535: One class for a property on an element

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A button in utility classes has `rounded-md text-sm shadow-sm` for every tone and a text of classes for each tone. A designer changes the corners of the loud
one. The class for it can go into loud's text, but the element then has two classes for its corners, and which of them wins is the order the build puts their
rules in, not the order in the text. No trial can prove that (0242), so the change was by hand, unless the project takes the first of two such classes out
as it runs (tailwind-merge). The same for a class with a state in the text for all: `focus-visible:ring-2` wins over anything loud says at rest.

## The decision

1. **The class that stands in the way goes from the text for all, and the texts of the other options have it from then on:** `rounded-md` moves to quiet's text
   and soft's, and loud has `rounded-[10px]`. That is what a person does, and no element has two classes for one property.
2. It is tried right after the way that only adds a class, so a project with tailwind-merge keeps its text for all as it is.
3. Only a class of the page's own words for that property is moved. A library's stays (0244), and so does the change.
4. The others' texts have to be for them alone and leave none of them out. Where an option has no text of its own, or the change is for two props together
   (loud and small), nothing is moved, and the change is by hand with a line that says so.
5. Where the value asked for is there with nothing said (no shadow), the class only moves.
6. Two such changes in one run (loud's corners, and no shadow on soft) are tried together, and a text that gets a class of its own for a property is given
   none that was moved.

The proof is the one it was: every value asked for came, and nothing else moved.

## What it leaves

- Taken back in Figma, the loud text says the old value (`rounded-[var(--radius-md)]`), and the moved classes stay where they are. Nothing is wrong by it.
- A part whose classes are one text for all options (an icon in the button) has no text for one of them. That change stays by hand.
