# 0260. A dry run says which prop edits the write cannot make

Date: 2026-12-15. The agent's call, under the owner's word of 2026-12-11 ("you have full access here")
and of 2026-12-15 ("I trust you to keep going until we meet those goals"). The owner has not read it.

## What was wrong

A run of `dsc sync` without `--apply` listed every prop edit to code under "Would write": a default,
an option, a new prop. Only the write asked whether the edit could be made: whether the file has
the props type, the list of options, or the default to change. Where it could not, `--apply` said
"By hand … Not done for you" and wrote nothing.

Seen on 2026-12-15, when Radix Themes' Badge was settled with the kit as the truth
(`--prefer figma`): the dry run said it would write four edits to `badge.tsx` (an option, a prop,
two defaults), and the write made none of them. Radix declares its props in another file
(`badge.props.tsx`). A person who reads a dry run to decide whether to write is told something
that is not so.

## Decision

**The dry run asks each prop edit the same question the write asks (`planned` in `write-props.ts`),
and puts an edit that cannot be made under "By hand", with the write's own words.**

- The question writes nothing. It is the write's own `plan`, which finds the text to change or says
  why there is none.
- What only a write can find is still found only there. That is an edit that would break the type
  check: the dry run says "Would write", and the write puts the file back and says it breaks.

## What it does not do

- It did not write to a props file of another name. Since [0543](0543-an-edit-of-the-props-goes-where-they-are-declared.md)
  the write follows the props to the file that declares them, and what it refuses is no longer listed as settled by a sync.
