# 0443: The other axes of a font

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A variable font can move along more than its weight: its optical size (`opsz`), its slant (`slnt`), or how full an icon font draws its icons
(`FILL`). A stylesheet says so in `font-variation-settings`, which was only named under "Not carried". Kaizen's icons are Material Symbols, a
font of that kind, so the set could show another form of an icon than code does. A weight said there (`"wght" 550`) was not read either.

## The decision

1. `font-variation-settings` is a field of a text. Its value is `normal`, or the axes in the alphabet's order, such as `"FILL" 1, "opsz" 20`
   (`axesOf` and `axesText` in core's `look.ts`). A contract may have them in another order: `canon` puts them in this one. A list with the
   weight in it, or with anything that is no axis and its number, is refused, with that example.
2. The weight axis, `wght`, is never in it: it is the font weight. Where the styles say one and the font has the axis, `read` in the page of
   `render.ts` gives it as `font-weight`, and `axesText` leaves it out. A font has it where its letters are wider at one end of it, or where
   the page declares it for a range of weights. A font without it ignores the setting, and so does the tool.
3. In Figma the axes go on the font of the text as `variationSettings`, beside the weight of 0265, and are read back from there (`drawText`
   and `readLayer` in the plugin's `look.ts`). A font is written whole, so a write of the family, the weight or the slant has the axes too.
   A text with more than one font reads can't compare here too, with the reason its family has: read as `normal`, one word in another font
   took the axes out of the contract and the code.
4. The plugin sends the axes a family has beside its styles. An axis the family lacks in the Figma file is not written, and it is named:
   `Inter does not move along FILL in this Figma file: name in figma.fonts a family that does` (`font` in `figma-look.ts`). The axes it has
   are still written.
5. A new component's stylesheet says `font-variation-settings` as the contract has it.

## What it leaves

An optical size the browser chooses by itself (`font-optical-sizing: auto`) is not in `font-variation-settings`, and is not read. An axis is
a plain number: no token is carried for one.
