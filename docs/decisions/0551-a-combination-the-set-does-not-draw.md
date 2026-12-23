# 0551: A combination the set does not draw

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

Most sets do not draw every combination of their options. A field has `State` = Default, Hover, Error and Disabled: Error is a prop in code (0198),
and nobody draws an error with the pointer over it. The contract made from such a set said "nothing here" of each value there, and the new
component was bare in that combination: no padding, no border, no fill, no corners. The report said `144 values of the look (Figma: Figma
has no variant for this combination)` and `all in agreement`. When the designer drew the variant later, every value was a conflict.

An option that a designer adds in one state alone had the same fault in another form. The large size had its own corners at rest, and under the
pointer those of the size the rules had said until then.

## The decision

1. Where Figma has no variant for a combination, code shows nothing there and the contract has said nothing yet, nobody has a word on it. Its
   options say there what they say elsewhere: the large size has the large size's padding, the soft kind the soft kind's colors.
2. A rule reaches such a combination only from the value the others start at. A gray border that turns dark under the pointer says nothing of the
   red one of an error, so an error stays red there. `settle` in `rules.ts` holds that for each address it is told of as `"along"`.
3. The same holds for an option that comes to a contract in this run and is not drawn in every combination (`came` in `decideLook` in
   `evaluate.ts`). The look that another option or a state gives stays there: code has that, nobody drew it otherwise, and any other word would
   ask code in every run to paint what nobody asked for. A red tone drawn on the filled button alone leaves the outline one white, and the disabled one
   gray. In a state that changed nothing there until then, the new option looks as it does at rest: the large size keeps its corners under the pointer.
4. The run that makes the contract says it once, under "Not carried": `the set does not draw 2 of 6 combinations: there the component looks as its
   options do elsewhere`.
5. In the proof of a new stylesheet, a value of a part that the component now hides is no value at all, also where Figma has no variant to say so.
   Before, those were counted as changed by the stylesheet itself.

A variant drawn later that looks as the rules say agrees at once. One that looks otherwise is a conflict for the values that differ, and
`--prefer figma` takes the designer's.

## What it leaves

- Where every option looks alike under the pointer, an option added later and drawn at rest alone does too: the red button turns the dark blue of all the
  others there. A designer draws that state, or a person writes it into the contract.
- Where two options each have a word on one value, and only the combination of both is not drawn, the first of the two in the contract has the say.
- A component written before this keeps what it was given: the contract took the bare values from code, and they are agreed. Draw the missing
  variants, or make the contract and the component again.
- A state a designer adds to a set that has a contract, and draws for some options alone, changes nothing for the others, as before.
