# 0446: A part that fills has no least size

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

Two things a new component's stylesheet left to the browser came out other than in Figma.

- A part that fills along its row or column was written `flex: 1`. In CSS such an item is by itself never smaller than what is in it
  (`min-width: auto`), so long content made the part wider than its share and pushed the others along. A layer that fills in Figma does not do that.
- A font family was written as its name alone. On a machine without that font the browser takes its own choice, which has serifs.

## The decision

Both are in `say` in `write-styles.ts`.

1. A part that fills along its row or column also gets `min-width: 0px`, or `min-height: 0px` in a column, where the contract gives it no least size
   or one of `0px`. A larger least size is written as the contract has it. Elsewhere a least size of `0px` is not written, for it is no limit, but
   over a rule of the project's own that gives the part one: it is `auto` there (0454).
2. A family that is written in quotes is followed by a generic one: `"Inter", sans-serif`. It is `monospace` where a word of the name starts
   with `mono` or `courier` (`Monoid`, `Monospace821`, `Courier10`), ends in `mono` (`SFMono`), or is one that fonts with letters of one width
   go by: `code`, `console`, and the names of Menlo, Monaco, Consolas and Inconsolata. "Codec Pro" has no such word, and the few that start
   with `mono` and are no such fonts are left out by name: Monotype, Monoton, Monomaniac, Monomakh and Monoline. One browser's own word for
   the system's font (`-apple-system`, `ui-sans-serif`) is written with no quotes, which would make it a font of that name, and with the other
   browsers' words for it behind it (`behind`). Seen on Ant Design, whose words came out in another font than the component's.

## What it leaves

- A part that fills in a grid, or across its row or column, gets no least size.
- A family that is a token is written as the token alone. What to fall back on is then for the token's own value to say.
- A named font with serifs falls back on one without: the contract does not say which kind a font is. So does one with letters of one width
  whose name does not tell, such as Hack.
