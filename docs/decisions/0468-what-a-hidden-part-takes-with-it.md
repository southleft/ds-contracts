# 0468: What a hidden part takes with it

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A change to code's styles is kept only where a render shows that every value asked for moved and nothing else did (0241). Two of a designer's most
ordinary changes could never pass that.

- **A layer hidden in some variants.** The right rule was found (`.sm .dot { display: none }`) and taken away again, because the dot's other fields could
  no longer be read once it was hidden: "it would also change flex-direction of span from row to nothing that can be read".
- **A first hover look.** `.neutral:hover { background-color: … }` was found and taken away again, because code then had a hover state, which it
  had not had. The report said no rule could say it.

Both stayed By hand in every run.

## The decision

In `judged` (core's `evaluate.ts`):

- where a part was asked to go away in a combination and went, or to be shown and is, its other fields come and go with it, and so do those of the
  parts in it. A field that still has a value and has another one counts as before;
- a state in which a value was asked for is one code has once the value is there.

What a part shows once it is back is compared in the next run, as any other value.

[0528](0528-what-goes-by-another-value.md) says both as one rule: a field with no word of its own goes by another, and so does a state, also where it goes away.
