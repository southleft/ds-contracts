# 0454: A rule that reaches a new component

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A project can have a rule for every element, such as `:focus { outline: ... }`. It also reaches a component the tool has just written from a
contract. The contract leaves out what is at rest (0019), so the new stylesheet said nothing about that outline, and the render showed one the
contract does not have. The value was then taken into the contract, and the report said "0 differ". It was seen on Blueprint's check box,
switch and button in focus.

## The decision

The render of the new stylesheet is asked for such values: fields at rest in the contract that code shows otherwise. The contract leaves them
unsaid, or its last agreed copy says they are at rest, as for a contract made from a set. Where a value comes from is not asked. The stylesheet
is then made again with the resting value written out for each of those parts and fields, beside what the contract gives them in other
combinations, a least size of `0px` as `auto`, and rendered once more. That one is kept only where it leaves less wrong, counting these values
and the ones that do not match the contract together (`facts` and `wrong` in `styleNew` in `sync.ts`, `loud` in `declarationsOf` in
`write-styles.ts`). It comes after the try of 0423, which says a size once more where it did not hold, and goes on from what that try left.

A value that stays all the same is left `By hand` where the last agreed copy says the field is at rest. Where the contract leaves it unsaid, the
contract takes it, as it takes any value only code has, and the line about the stylesheet counts and names it: `0 left By hand. The component
also shows 2 values that the contract does not ask for, and the contract takes them from code: outline-width of root, outline-color of root`.

## What it leaves

- A rule of the project's that is stronger, such as one with `!important`, still wins.
- A field with no value at rest, such as a width, a font or the color of words, is not asked.
- The try is made for all such values at once. Where some of them come right and others go wrong, only the count decides.
- It is for a component the tool writes. In one that exists, what the project's rules give it is its look.

## Costs

One more render of a new component, and only where code showed such a value.
