# 0428: A state that looks like rest

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

Apart from the disabled state, a state is in code only as styles, so code has it where the look changes under it. A contract can list a state
that looks as rest does, as a set in Figma can have a variant for it that is drawn like the resting one. Code then changes nothing there
either, and the two look the same, but the state read can't compare (`nothing the look carries changes under hover in code`).

## The decision

Where code was rendered, `evaluate` in core asks of each state the contract lists whether the contract itself gives it a look of its own
(`alike` and `quiet` in `evaluate.ts`). It has none where every field of every part has the value it has at rest, in every combination.
A field the contract says nothing of has its resting value there, so a rule that says `"opacity": "1"` for the state is no look of its own.
Code is then taken to have the state, and the two agree.

A press is made with the pointer over the component, and code's press is held against its hover. So a press for which the contract says what
it says for the hover counts in the same way, where the contract has a hover.

## What it leaves

- A state that the contract gives a look of its own, and under which code changes nothing, reads can't compare as before.
- This is asked of the states in the contract, for code's side. How Figma's states are read is not changed.
- It is not asked of a state that Figma, read, does not have. Where a designer deletes the variants of such a state, `--allow-delete` takes it
  out of the contract, and nothing is asked of code: it has no styles for the state that a person could take out.
- It is not asked of a contract with more combinations than are compared. They would have to be laid out for it, which can take all the
  memory there is. The check of a contract that held `shown-width` against every combination passes such a contract by for the same reason.
- A contract with no parts yet says nothing of how a state looks, and nothing is asked of it.
