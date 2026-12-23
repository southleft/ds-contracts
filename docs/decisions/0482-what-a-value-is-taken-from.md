# 0482: What a value is taken from

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A system often has two tiers: `--color-primary` is `var(--blue-600)`, and in Figma the variable `color/primary` takes its value from `blue/600`. A person
changes one tier and means the other to follow, or points the second tier somewhere else. Four such moves were lost or held up.

- A layer a designer bound to `color/primary` in place of `blue/600` read as unchanged for good. 0252 lets a variable speak for the one it takes its value
  from, since code may name either, and so the new binding said the old token.
- A primitive changed in Figma was not written, "a change of its declaration would also change {color-primary}", though Figma had moved that one along
  with it. A primitive changed in code left a variable of its own for the second tier at the old value, with no line where no contract names it.
- A variable pointed at another one was left to a person, in either direction (0161, point 4).
- A layer whose font weight comes from a text variable ("Semi Bold") read as the plain number, which then replaced the token in the contract and in code.

## The decision

1. The last agreed copy keeps which token each layer's own variable was (`look.tied`). 0252's reading holds only while a layer is bound as it was then. Bound
   to another variable it is a change of Figma's, and goes to code. A copy written before this says nothing of it, and nothing changes until the next `--apply`.
2. A value written into a token's declaration takes along each token whose value is made of that one. The line names them, and their variables are held against
   the new value in the same run: one that Figma moved too agrees, and one that has the old value and is changed on no side since is written.
   A value a developer changed does the same, up to the first tier and down to all that is made of it: each token that was worth something else on the page
   as it was is held against its variable in that run, also one that no contract names. The page as it was is a trial with the old value on the first tier,
   and nothing of it is written. Where two tokens of one first tier had two values then, one of them names it only since, and has the old value alone.
   Each mode counts by itself. One in which the two sides had not the same before is left as it is, and takes nothing from the others.
   What the tool's own write moved in code is no change of the developer's. Where a designer gave both tiers a new value, the second is still Figma's change.
3. A variable that a designer has take its value from another, whose token code has, is written as that: `var(--blue-700)` in place of `var(--blue-600)`,
   where a render then gives the token its new value.
4. The other way, a variable that takes its value from another is written to Figma as one that takes it from the variable of the token code's declaration
   names now. This stands in place of 0161's point 4. A plain value is never put over such a variable.
5. A layer bound to a variable that has just changed is settled as 0396 has it also where its own variable takes the value from that one.
6. A font weight that comes from a text variable can't be compared, and says so: Figma keeps the number, and the variable is a style's name.

## What it leaves

A token no contract names is held only in a run in which something it is made of, or that is made of it, changed. What waits on a person there (a value of
its own that a designer gave it) is said in that run, with code 1, and in no later one.

Variables the tool makes hold plain values: that the declaration names another token is not carried into a new one. A plain value given to a variable whose
declaration in code is `var(…)`, and one given in code to a token whose variable takes its value from another, are left to a person with the reason: which of
the two tiers is meant is theirs to say.
