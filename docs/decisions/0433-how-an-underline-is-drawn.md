# 0433: How an underline is drawn

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A text's underline was carried as a yes or a no (`text-decoration-line`). Its style, its thickness and its offset were named under
"Not carried", and its color was not read at all, with no line to say so. A set therefore had the font's own solid underline in the
color of the text, whatever the stylesheet said, and a designer's dotted or colored underline did not reach code.

## The decision

1. A text has four more fields: `text-decoration-style` (`solid`, `dotted` or `wavy`), `text-decoration-color`,
   `text-decoration-thickness` and `text-underline-offset` (`UNDERLINE` in core's `look.ts`). The plugin reads and writes Figma's own
   settings for them, and the color can be bound to a variable. A length Figma holds in percent is of the font size. The protocol is 16.
2. The last three rest at `auto`. For the color that is the text's own. For the two lengths it is what the browser draws where the
   styles say nothing. The two lengths can also be `from-font`, which is what Figma draws where nothing is set.
3. Chrome's own underline is not the font's, so the plugin draws `auto` in pixels (`underlineOf`, measured in Chrome), for the size the text
   has in Figma: a tenth of it thick, rounded down, and half its thickness under the letters, rounded up, each at least 1px. Figma binds
   neither length to a variable, so one that is a token is drawn at what its variable is worth. The plugin notes on the text what it drew each
   length for (`dsc-pen`). For as long as that still comes to the pixels that stand there, they read as `auto` or as the token. Where the
   text's size or the variable has changed since, they are nobody's change, and sync writes them again (`UNWRITTEN`, 0303).
   Pixels with no such note, and Figma's own `from-font`, count as `auto` where they are what the browser draws and the contract or the last
   agreed copy says `auto`, or code does and the contract is silent. How far off the browser has the line depends on what the thickness was
   taken for: at a font size of 24px, an offset of 2px is `auto` where the thickness is `auto`, and one of 1px is where the thickness is stated
   as 2px (`told` in `evaluate.ts`). A length with no note that is worth what the contract's token is gets that token with the next sync.
4. An underline is written whole: a change to any of these fields, or to the font size, writes all of them (`planLook` in `figma-look.ts`).
   A length whose token is in neither code nor the file has nothing to write, and the report says so. The plugin writes the other length and
   leaves that one as it stands, with its note (`drawText` in its `look.ts`). What Figma can't say is left out as well: where a designer
   underlined one word, or gave one word a thicker, wavy or colored line, a new font size does not draw over it.
   A side is asked about them only where its text has an underline (`unlined` in `evaluate.ts`).
5. The style, color and thickness come from the element that sets the decoration, as the line itself does (`read` in `render.ts`).
6. Of a text Figma underlines in part, none of these fields can be compared, as the line itself can't (`readField` in `figma-look.ts`), and
   none is written.
7. A line through the words has only its line in Figma. Where the styles give it a style, a thickness or a color of its own, the report
   names it under "Not carried", on the part where the line starts (`HANDED` in `code-look.ts`).
8. A state that changes only how the underline is drawn, as a link's hover can, is a state of code's, and a true/false prop that does is
   drawn as variants in a new contract (`LATER` in `code-look.ts`). The same holds for a blur (0460), a font's other axes (0443), a row
   that wraps (0176), a turn (0100), the size and the place of a background and how an image is fitted (0214), a size that comes from
   `flex-basis` or `flex-shrink` (0046), and a place that comes from a transform and the point it turns about (0100). Such a change counts
   only where the part has that field, and where what it says before or after can be carried: a text alone has no turn and no blur, and a
   box with no words has no underline. A turn of a text, or of a component in this one, is named under "Not carried".

## What it leaves

- `double` and `dashed` read can't compare: Figma does not draw them. So does the offset where `text-underline-position` is any word but
  `auto`, except for `from-font` with no offset stated.
- After a designer changes the size of an underlined text, or a variable gets another value, its underline is as it was until the next sync.
- In a set with no note, nothing says which thickness the offset was drawn for. Where the contract's went from `auto` to the same number of
  pixels, or back, while Figma was not read, the offset reads as a designer's change of 1px at the sizes where the browser has another for each
  (21 to 29px, 41 to 49px, 61 to 69px).
