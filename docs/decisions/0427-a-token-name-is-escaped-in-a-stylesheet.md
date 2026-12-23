# 0427: A token name is escaped in a stylesheet

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A token was written into a stylesheet only where its name had letters, digits, `-` and `_` and nothing else. A token named `space-0.5` has a
name CSS can take, with a backslash before the dot (`--space-0\.5`), but the writer took it for no name. A value that was such a token was not
written with a new component, and the token itself was not written into the project's token stylesheet (0077).

## The decision

`propertyOf` in `write-styles.ts` gives the custom property of a token as a stylesheet names it: a dot, a slash or a percent sign has a
backslash before it, and since 0550 every other sign that is no letter. Two places ask it:

- `cssValue`, which writes a value as `var(--space-0\.5)`. It also says what a change in code's own styles is looked for as (0088), so a
  change from or to such a token is tried there now too. `placesOf` in `swap.ts` looks for the old one as for any other token: in whatever
  property it stands, `inset` and `inline-size` among them. A plain value is looked for in such properties since then too: before, only in
  one with the first word of the field's name in its own (0088). One of these that names a side (`right`, `inset-inline-end`), or one of the
  two gaps (`column-gap`), counts for that one alone, as any property in a script does (`sets` in `script-places.ts`): a place that cannot be
  right takes one of the eight trials, and can end the run with a line about it.
- `tokensNew` in `sync.ts`, which writes the tokens code does not have, and looks for the escaped name when it asks whether a stylesheet
  has the token already.

The contract and the code syntax the tool writes in Figma keep the plain name (0137). A report does too, but where it quotes a change in a
stylesheet (`--space-0\.5`).

A code syntax that was written in Figma as a stylesheet has it, `var(--space-0\.5)`, names the same token: `tokenOf` in `figma-look.ts`
takes the backslash out. Before, the variable stood for a token code cannot have. A contract made from Figma that has such a name gets the
plain one with the next sync.

## What it leaves

A name with a blank, a brace, a quote, a semicolon or a backslash in it is still not written (0550). `figma.variables` in the setup file can give
such a variable another name, where its code syntax in Figma names no token (0058).
