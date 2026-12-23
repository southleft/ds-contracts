# 0544: A switch that moves something

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A button with `iconRight` has its arrow before the words, or after them with the prop on. The set had a true/false property `Icon right` that did nothing, and
the report said `iconRight: switching it changes nothing the look carries`. The same went for a check box whose label can stand before the box, a card with
`reverse`, and a price with its sign before or after it. An option that moves something is read since 0473: the order of a box's parts is told in each combination.
Whether a true/false prop needs combinations of its own is asked by holding what is there with it and without it against each other, one by one, and nobody
asked in which order they stand.

One more fault was in the same question: two drawings with the same tag and classes were taken for each other. A lock that a prop puts before an arrow was held
against the arrow, and the prop was drawn as a variant for it.

## The decision

1. What is there both with a true/false prop and without it has to stand in the same order, the words of the box itself among it (`stays` in `code-look.ts`).
   Where it does not, the prop is drawn as a variant in a new contract, and `z-order` says the order in each of the two.
2. Elements are paired by their drawings and pictures too, before they are paired by their classes.
3. In a contract that has such a prop as a true/false property, the line is `iconRight: it changes z-order of root, which a true/false property cannot carry`,
   with the one that says how to make it a variant. The property stays what it is until a person changes it, as for every other change (0343).

## What it leaves

- Two elements out of the layout that change places are not asked: they stand where their sides put them, and which of them is on top is told only where the prop is
  a variant for another reason.
- A true/false prop whose only work is to bring a drawing beside another of its kind is a property in a new contract now, where it was a variant.
