# 0587: A token in a gradient

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions. Widens [0024](0024-gradients.md), which says
"never a token", as [0243](0243-a-color-token-in-a-shadow.md) did for shadows.

## What was wrong

`background: linear-gradient(90deg, var(--from), var(--to))` was plain colors in the contract, in the set and in a new component, and no line of the report said so. Where the token
changed, or the page was dark, the set kept the old colors. A designer's variable on a color of a gradient was lost the other way.

## The decision

1. **Each color of a gradient can be a token**: `linear-gradient(90deg, {from} 0%, {to} 100%)`. Its place is a percent and never a token, and so is its angle.
2. **Code** says the token where the color in that place is that token's and nothing else. The page is read twice, the second time with a value of its own for every token, so a color
   that only looks like a token's is none. A color cut off at the edge of the box ([0224](0224-a-gradient-that-starts-outside.md)) is the token's where both colors around the edge are, and a gradient
   written out over its box ([0364](0364-a-gradient-written-out.md), [0573](0573-a-gradient-in-tiles.md)) has it in every stripe.
3. **A color that is mixed from a token** (`color-mix`, a transparency of its own), one between two others that a browser mixes another way than Figma
   ([0489](0489-what-a-browser-makes-of-a-value.md)), and one that is clear stay plain. Where a token's color is in the gradient and none of its colors is the token's alone, "Not carried" names it.
4. **In Figma** the color of that stop is bound to the token's variable, and read back as it. A color in a fill that is itself half clear is none of the variable's.
5. **A contract that exists keeps its plain colors** where that is what the tokens are worth: code says both ([0211](0211-two-words-for-one-look.md)). Put the token into the contract by
   hand, or make the contract again, and sync binds it.
6. **A designer's change of one color is one word in code.** Two values that are lists of shadows or gradients, and differ in colors and lengths alone, are changed piece by piece, each
   where the stylesheet has it. The pieces that stand in one declaration are tried together too.

## What it leaves

A token whose value is a whole gradient is carried as its colors, with the tokens that are in it. The colors that stand between two of a gradient's own (0489) are plain, so
in another mode they stay as they were made: the report says how many values a mode shows otherwise ([0484](0484-a-theme-that-is-not-compared-is-named.md)).
