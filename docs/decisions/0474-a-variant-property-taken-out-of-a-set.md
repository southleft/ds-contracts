# 0474: A variant property taken out of a set

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A designer who deletes the property "Size" from a set keeps one of the two sizes. The report said that the deletion waits for `--allow-delete`, and the same run
took the one size that was left for both: it wrote the large size's values into code for the small one.

## The decision

The last agreed copy keeps, for each variant, the option it had of a property the set has lost, for as long as the prop is agreed on (`nextBase` in `base.ts`).
A combination is held against a variant only where that is the option it asks for (`variantOf` in `figma-look.ts`). So the size that is left is compared and
written as itself, and of the other one Figma says nothing until somebody decides about the property.
