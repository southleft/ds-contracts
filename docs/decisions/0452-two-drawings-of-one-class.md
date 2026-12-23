# 0452: Two drawings of one class

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

Fluent's check box has two true/false props that each bring a drawing of their own: one for checked, one for mixed. Both drawings have the
same class, so the two parts of the contract had the same selector, and each part was found on whichever drawing code showed. Checked and
mixed showed the wrong mark.

0140 tells two drawings apart that are found by the same place in their box (`:nth-of-type`). Two found by the same class were not asked.

## The decision

Two parts that are drawings, in the same box and with the same selector, are told apart as 0140 tells the others (`twins` in `codeLook` in
`code-look.ts`).

- The shapes a part shows are taken from the mounts where its own prop is switched from its default and the other part's prop is not.
- In any mount, an element that shows one of those shapes, and none of the other part's, is that part's. The other part is not there in
  that mount. It reads `display: none` as in 0084 where its prop is drawn as a variant. One that a property shows is not read there.

## What it leaves

- An element that shows a drawing neither prop shows alone is still left to both parts, as in 0140.
- Two props that bring drawings with the same shapes cannot be told apart by them.
- It is for drawings only. Two boxes with one class are not told apart by this.
