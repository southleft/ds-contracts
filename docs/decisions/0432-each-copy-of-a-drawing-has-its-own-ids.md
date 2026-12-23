# 0432: Each copy of a drawing has its own ids

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A gradient, a mask or a clip in a drawing is found by its id. A new component's drawing was written with ids made of the component's name and
the part's, which no other component has. But a page can show one component many times, and then each copy has the same ids. A browser takes
the first element with the id. Where that first copy is hidden, what it names draws nothing, and the drawing is wrong in every other copy.

## The decision

A new component asks React for an id of its own, and each id in its drawings starts with it (`jsxOf` and `draftComponent` in
`write-props.ts`):

- `const id = useId();` goes first in the function that takes the props, which is the one the template's `{{params}}` stands in, and its import
  at the top of the file. There it is called in every render, also where the template returns early, and no helper of the template gets it.
  Lines such as `"use no memo"` stay before it. In a file with no import of its own, the import goes under a line such as `"use client"` and
  the comments at the top, but not between a doc comment and the code it is about.
- The variable has another name (`ids`, and so on) where a prop or the template has that one in use, and a template that imports React's
  `useId` is given no second import. Where the template has a `useId` of its own, or from elsewhere, React's is imported as `useReactId`. A
  component the new one uses (0167) goes by another name too, where the template has its name in use.
- An id, and all that refers to it in the drawing, is then an expression, such as `` mask={`url(#${id}-icon-1)`} ``.
- A component whose drawings use no ids gets neither line.

`useId` is in React since version 18. Elsewhere the ids are made of the names as before, and two copies on a page share them. The run that
writes the component names the part under "Needs attention", and a person gives each copy ids of its own. That is so:

- in a project with an older React, or whose React is not found;
- with a template whose component is a class, or an arrow that is only what it returns (`=> (…)`): there is no place for a hook;
- where the new file does not pass the type check with the hook. It is taken away and written once more without it (`createComponent`). So
  it is with types of React from before version 18.

## What it leaves

- A component that exists already is not changed.
