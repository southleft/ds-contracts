# 0469: A layer taken out of every variant

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A layer a designer deletes in one variant reaches the contract and code as `display: none` there (0078). One deleted in every variant did not: the tool
took it for a part that was not drawn yet, drew it again beside whatever the designer had put in its place, and said "all in agreement". Three more
things went wrong around it.

- With a box deleted in one variant, the parts in it were asked for again and again: "there is no layer ...", at the end of every sync.
- With the layer's true/false property deleted too, `--allow-delete` ended in a contract that was not valid, since a part still named the prop.
- The same held for a text whose property a designer deleted.

## The decision

1. A part that had a layer when the sides last agreed, and has none in any variant now, was taken out by a designer. It reads `display: none`, as it does
   where some variants have it (`had` in `figmaLook`, from Figma's last agreed copy). A part that never had a layer is drawn, as before.
2. What is in a part that is not displayed for want of a layer has no layer either, and none is made for it (`gone` and `draw` in `evaluate.ts`).
3. What a part says of a prop that leaves the contract leaves with it (`applyFacts`): a part it showed is shown whatever, and a text it filled says the
   words the prop rested at.

## What it leaves

Nothing is taken out of code: the element stays in the markup and its rule says `display: none`. A person deletes it, with its part in the contract.
