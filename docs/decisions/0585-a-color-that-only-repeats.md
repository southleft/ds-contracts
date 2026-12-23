# 0585: A color that only repeats another

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A side of a border has a color of its own only where it is not the border's, and an underline only where it is not the text's: both read `auto` otherwise. A contract may say the
color all the same, by hand, or by a rule that gives the border the color one side already has. Then code and Figma read `auto`, and the report asked for a
change nobody can make. A new stylesheet left the side's color out, and that side was not drawn at all.

## The decision

Where a side or an underline follows, the color it follows is a second word for it (0211), in code and in Figma (`follows` in `code-look.ts` and `figma-look.ts`).

## What it leaves

`border-color` is the color most sides with a line have. A contract that names another one, and gives most sides their own, is read the first way round, and the report
names the difference.
