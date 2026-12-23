# 0552: Two slots in a box, and which component a slot is shown with

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A kit's button has an icon before its words and one after them. In the new stylesheet each was found by the component the set shows there:
`[data-scope="Plus"]` and `[data-scope="ArrowRight"]`. Given any other icon, the button drew it at that icon's own size and in its own color: a
check mark of 24px in black, in a blue button whose icons are 20px and white. The pictures and the facts agreed, since both show the set's own icons.
A slot alone in its box was right: its rule holds for anything given there (0194).

A designer made another icon the one a slot is shown with. 0168 calls that a fact that is compared. It was not: the layer read as an instance of
another component, and every value of it as can't compare. 0471 put a line under "Needs attention" that no sync could settle.

## The decision

1. Each slot of a box is found by the parts around it that are always there: `.label ~ [data-scope]:not(…)` comes after the words,
   `[data-scope]:not(…):has(~ .label)` before them. A part counts for that where nothing can leave it out of the element: no prop shows it, and it
   is no component. A slot alone in its box keeps the rule it had.
2. Where two slots stand with nothing sure between them, no rule tells the two apart. Each keeps the rule for the component the set shows, and a line
   says so, with what to do: give each of the two an element of its own.
3. Which component a slot is shown with is a fact of the contract and of Figma: `component icon is shown with`. Code has no word on it, since it
   shows what it is given. A designer's change goes to the slot's type and to its part, with the new component's words and options. The contract's
   change goes to Figma as the default of the instance swap.
4. A slot can hold an instance of any component. Its size, its place and its color are read and written whatever stands in it. What its options are is
   read where it is the component the contract names.
5. A component with no contract in the folder can't be compared, by its layer's name. Where another was agreed on before, it is said under "Needs
   attention" as 0471 has it.
6. A folder whose copies were written before this has no news of it. The copy takes the fact with the next write.

## What it leaves

A slot that is Figma's own (0248) has no default Figma could be given: where the contract names another component for it, the report asks for it by hand.

A prop of the component that a slot takes away with its old component is gone from the part's rules: the new one's options start as its set shows them.
