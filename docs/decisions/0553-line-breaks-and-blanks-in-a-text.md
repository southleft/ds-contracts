# 0553: Line breaks and blanks in a text

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A designer writes a heading on two lines: "Ship faster", return, "with contracts". The new component had the words with their line break, and its
stylesheet said nothing of it. A browser shows a line break in text as a blank, so the heading stood on one line. Tied to a property, that was "all in
agreement". With words of its own it was a `By hand` line that asked for the words the file already had, in every run.

Two blanks in a row, or blanks at the start of a line (a list set by hand), were one blank or none. A break inside a paragraph (shift and return
in Figma, U+2028) is no line break to any browser, whatever its styles say.

## The decision

1. A new component's stylesheet keeps what is in a text's words (`keeps` in `write-styles.ts`): `white-space: pre-line` where they have a line break,
   `pre-wrap` where blanks count, also where only one option has such words. A text that shows a prop has `pre-line` always: in Figma every text
   keeps the breaks it is given, and the prop can be given any words.
2. A limit on the lines leaves that as it is. A text cut off after one line that has a break in it ends where the break is, as in Figma.
3. Figma's break inside a paragraph is a line break in the contract and in code. A blank at the end of a line is left out: nobody sees it. Both are
   done where Figma's words are read (`lined` in core's `look.ts`). A contract that has the words as Figma has them, with that sign or that blank, keeps
   them and agrees. Nothing is written to the set for it: the designer's own break and blank stay where they are.
4. In a component that exists, the line that asks for words with a break by hand says how a browser shows one: a `<br />`, or `white-space: pre-line`
   on the text. Where a text shows a prop whose default has a break and its styles fold it, that is said under "Not carried".

## What it leaves

A line break at the very end of the words is an empty line in Figma and none in a browser. It is said under "Not carried" (0437).

A blank at the end of words that hug or stand in the middle takes room in Figma, and none in code.
