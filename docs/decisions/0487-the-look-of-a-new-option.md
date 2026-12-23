# 0487: The look of a new option

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A designer adds the option Success to Tone and makes its variants green. Sync added `"success"` to the prop's type, and the green stayed by hand, in
that run and in every later one: "no rule, no class and no block of styles in the component's own files can say it for just these combinations". The
stylesheet had `.neutral` and `.danger`, and the component asks for `styles[tone]`. A new rule (0241) was built from classes an element already has, and a
CSS Module gives an element no class the stylesheet lacks. An option that had no class so far, as a size the base rule is written for, was the same case.

## The decision

1. Where every combination asked has one option of a prop, and the stylesheet has a class for another option of that prop on the same element, a rule is
   tried under the name such a class would have: `.danger` gives `.success`, `.tone-danger` gives `.tone-success`, `.toneDanger` gives `.toneSuccess`
   (`kin` in `made` in `add-lines.ts`). It stands after the last rule of the others. The render decides as for every other line: a component that asks
   for no such class moves nothing, and nothing is written.
2. What an element hands down, as the color of its words, goes on the component's own element where the rules of the other options say it there (`like`).
3. A new rule may also count in a state that is asked for with another value, as a rule that is there may (0244): `.success` beside `.success:hover`.
4. Right after a run has added an option to code, what is left of the change is tried once more, so one sync writes the option and its look.
5. What a run adds at one place stands in the order it was asked for (`withSwaps`).

## What it leaves

A run without `--apply` says the option and not its rule: there is no such option in code yet to try it with. A table in a script that lists a prop's
options (`TONES[tone]`) had no key for the new one, so the option itself broke the project's types and stayed by hand. Since
[0543](0543-an-edit-of-the-props-goes-where-they-are-declared.md) the table gets a line for it.
