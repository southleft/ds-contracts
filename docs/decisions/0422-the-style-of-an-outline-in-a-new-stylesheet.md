# 0422: The style of an outline in a new stylesheet

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

0403 made `outline-style` a field that is read, compared and drawn in Figma. The writer of a new component's stylesheet did not know it.
It wrote `outline-style: solid` beside every outline width, so a dashed focus ring in a contract became a solid one in the new component.

## The decision

A new stylesheet says the contract's own style for the outline: solid, dashed or dotted (`say` in `write-styles.ts`). An outline 0px wide has
the style `none`, and one that gets a width in some combination says its style there. So a contract whose hover has a dashed
outline 2px wide gets `outline-style: dashed; outline-width: 2px;` in its hover rule. A test in `write-styles.test.ts` holds that.

## What it leaves

This is for the stylesheet of a new component. Where a component that exists gets its first outline, the line for its width still brings
`outline-style: solid` with it (`lineFor`). A dashed or dotted style asked for in the same combinations is a line of its own, and takes that
one's place (`placesFor` in `add-lines.ts`).
