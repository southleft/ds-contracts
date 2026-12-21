# 0413: Data for a component, and what a part stands inside

**Status:** decided by the agent on 2026-12-21, on the same word as 0411.

## What was wrong

A table needs rows, a menu needs items, a calendar day needs a date. The tool names a prop that takes a list, an object or a function
as not carried and gives it nothing, and `code.samples` took text and pictures alone. So such a component threw as it was mounted. A part of
a larger component (an item of a menu) threw too, since it asks its parent for something. Both were most of what failed in the two libraries of
0411.

## The decision

Two things a person can say in the setup file. The tool still makes up nothing.

- `code.samples` takes a number, `true` or `false`, and `file#export` as well: `"columns": "src/samples.tsx#columns"`. The prop is given
  what that file exports, whatever it is. A key can begin with a component's file and a colon, as in `code.attributes` (0133), and
  speaks over the plain name. A sampled prop is an attribute, as before, and is in no contract.
- `code.parents` names, by a component's file, the component it is mounted inside: `"src/Menu/MenuItem.tsx": "src/samples.tsx#InMenu"`.
  It stands within `code.wrapper`, and what is read is the component alone.

JSON in the setup file was not taken: it has no functions, no dates and no elements, which half of these need. A file of samples is
no script of the component's: sync changes no value in it.

A line that lists the props code requires leaves out the ones that have a sample.

## Costs

A text sample that has the form of a script's path with `#` and a name is now read as one.
