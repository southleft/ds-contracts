# 0550: A name with a number or a sign in it

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A text layer is called after its words until someone renames it: "8", "20", "2 days ago", "99+". A part got such a name as it came. No class can
begin with a digit, so the new stylesheet had no rule for the part, and the next sync put the number's own font and color on the component
instead. A name of digits alone also moved to the front: a price had "20" before its "$".

A variable called "spacing-xs (4px)", "space/1,5" or "🎨/Brand" is a token with a bracket, a comma or a letter of no plain alphabet in its name.
0427 let a stylesheet name one with a dot, a slash or a percent sign and no other, so each value that is one of these was left `By hand`, in every
run, with a reason that was not true: that no rule could say it for just these combinations. The variables of a kit in wide use are named so.

## The decision

1. A part that would begin with a digit is called `part-` and then the name: `part-20`, `part-2-days-ago`. Its layer keeps the name it has. A
   contract that has a part called `20` keeps it, and its class is written as a stylesheet says one (`.\32 0`).
2. A token's name is written whatever stands in it, with a backslash before each sign that is no letter: `--spacing-xs-\(4px\)`. Letters of
   other alphabets and emoji stand as they are. This is `propertyOf` in `write-styles.ts`, as in 0427. A blank, a brace, a quote, a semicolon and a
   backslash make a name it does not write: the tool reads stylesheets by these signs.
3. Whether a stylesheet has the token already is asked by its plain name, so one that a person wrote with other backslashes counts.
4. A value that is a token with such a name is still left `By hand`, and the reason given is the name, with where to give another:
   `figma.variables` in the setup file (0058). That table can now name a token with a dot in it, which Figma takes in no variable's name (0137):
   `"Spacing/1_5": "space-1.5"`.
5. A layer called "Home | Label" is that layer. Before, the bar was read as 0257 reads it, as the names of two layers shown one at a time, and
   the part made for it was never found: its look could not be compared, and sync offered to draw the variants of a set it had only read. Which
   drawing such a layer is counts too, as of any other: 0257 leaves that out for its lists alone.

## What it leaves

A contract made before this with a part called `20` keeps the place that name got: move the part in the contract, or make it again.

A class of a utility stylesheet for a token with a bracket in its name is not made up (0242). One that the project has is found.
