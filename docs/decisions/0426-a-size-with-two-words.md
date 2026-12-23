# 0426: A size with two words

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A drawing or an image is told at the size it is laid out at, in pixels. Where its styles say `width: 100%`, it also fills its box, and that
word was lost: a contract that says `fill` differed from code that says the same thing. A part told to grow had the same trouble where it
read as something else than `fill`, for example in a box that hugs and has no room to give it.

## The decision

Code gives both words. The first stays what it was, and the second goes into `also` (0211), so it counts only where the contract says it or
it was agreed before.

1. The reader's page notes on an `svg` or an `img` which of its two sizes its styles compute to `100%`, before it puts the pixels there
   (`FILLED`, `dsc-filled`, in `read` in `render.ts`). `codeLook` in `code-look.ts` then reads the size once more with `100%` in its place,
   and the four sides that place the part as well. Where that reading is another word, it is the second one. A drawing that a least or a
   largest size holds (`width: 100%; max-width: 24px`) has the pixels alone: it does not fill, and a drawing has no field that could say up
   to where. An image is a box, which has the fields, so it keeps both words.
2. A part in the layout of a flex box with a `flex-grow` above 0 has `fill` as its second word for the size along the box, where the first
   is another word (`grown`, in the same place), but for a text or a drawing that a least or a largest size holds. So has a part that 0094
   reads as hugging though it fills, and the height of a text whose width is read so. A text in its box's own element has no size of its own
   and is not asked: it hugs in a box that grows.
3. A least or a largest size that holds a drawing told to fill or to grow is named under "Not carried" (`gapsOf`). So is one that holds a
   text, which has no such field either, but where the text states a length of its own: that is its size then. A least height of one line
   holds no text (`heldBy`): its words are as high, and the tool writes one itself for a text whose default is blank (0435).

A contract that exists does not move by this: code's first word is the one it had.

## What it leaves

The note is made for `svg` and `img` elements alone, and only for a size that is `100%`. Any other element is read by its styles, as before.
A text that a least or a largest size holds still reads `hug`, or `fill` where its box stretches it, so its layer is narrower or wider than
the text in code. The line under "Not carried" is what says so. Where no line height is stated, a least height of up to one and a half times the font size
counts as one line. A least width that a text's words come to by themselves is named too, though it holds nothing.
