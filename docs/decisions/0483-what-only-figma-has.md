# 0483: What only Figma has

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A designer gives a token a dark value of its own where the stylesheet has none, fills in a whole Dark column, or makes a new variable and binds a layer to
it. None of the three reached code. 0161 changes declarations and writes no new one, and 0077 writes a token only along with a new component. The reasons
given were not true either: the light declaration of `{color-text}` "would also change {color-text}", and a value that named the new token "comes out as
transparent", which does not say that code has no such token. Whoever followed the line for a person broke the color.

A token renamed in code leaves its variable behind (0161: the tool renames and deletes none). The code syntax still says the old name, so the run made a
second variable beside it. From then on the first was compared with nothing, what a designer changed on it was lost, and no line said so.

## The decision

1. A value for a mode in which no declaration speaks for the token alone is a new line: after the last custom property that stands under the mode's switch, in
   the file that has the token at rest where that one has such a rule. Where there is none, a rule of its own is written at the end of that file, as
   `code.modes` says the switch: `.dark { … }`, or `@media (prefers-color-scheme: dark) { :root { … } }`. A rule for a tag (`.dark button { … }`) is no
   place for one: nothing else would read it there. The line comes after a comment beside the one before it, with the line ends the file has.
   A mode whose page has no value for the token at all, where light is said for light alone, counts as having the one at rest.
2. Where the light value alone changed, the mode the two sides still agree in keeps its value the same way, in a line with what the declaration said.
3. The stylesheet may give the same theme by another switch too (an attribute, and the system's own setting). Where a page under that switch shows the same
   values the line goes under it as well, so that the two stay one theme. A block that says the look at rest once more (`[data-theme="light"]`) is no such
   switch, also while the mode has the same values as yet. One for the system's dark setting with light's values in it is named, and not changed.
4. All of it is one trial: a render has to give the token its new value, keep every mode that agreed, and leave every other token but those made of this one.
   Else nothing is written and the reason says which.
5. A token that a change of Figma's names and code has not is written before what names it is tried: beside the token at rest whose name begins most like it,
   in a stylesheet of the project's own. It gets what its variable is worth, or `var(…)` where that one takes its value from a variable code has a token for
   (0482), and from then on it is held like any other: what a further mode has for it follows by points 1 to 3, and a mode whose page has none gets it too,
   or what names it would show nothing there. One the page does not take keeps none of the others out. A dry run says all of it and goes on as if it were there.
6. So does a new component's stylesheet where the setup names no file for its tokens (`code.create.tokens`), and the tokens written into that file get their
   dark values too. This goes beyond 0077.
7. Where a token cannot be added, "Tokens" says that Figma has it and code does not, with its value and the reason. Nothing that names it is tried, and the
   line for a person says that the token is to be added first. One that is declared for part of the page alone, as a component does for itself
   (`.chip { --chip-bg: … }`), is not added: a line at the root would be read by nothing. The line for a person says where it is declared, and that it has
   to stand at the page's root, where tokens are read, or its variable to have another name.
8. A token the two sides had agreed on, that no page and no stylesheet of code's has any more, gets a line while its variable is in the file. It gives the
   variable's present name, and says how the two stay one: give it the new token's code syntax before the write. Where a token without a variable has the
   old one's values in every mode, the line names it. It says no more than that it has them: whether it is the same token is for a person to say.
9. The run that takes the token out of the last contract that names it says so once more, and takes it out of `contracts/.base/tokens.json`. None of this
   counts as a difference. It is said only by a run over the whole folder in which every component was read: another run may not have met the page it is on.

## What it leaves

A second dark theme that differs from the setup's in any token is not known to be the same theme. It gets no line, and "Tokens" names it (0484). A line is
not written into a rule that two modes of the setup share, nor in a file whose source is elsewhere (0481). The token a layer had before stays in the
stylesheet: whether anything else uses it is not asked.
