# 0485: Classes the build has yet to make

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

Where a component is styled with utility classes, a designer's value goes into code as another class, and the run holds the stylesheet as the project's
build will make it (0173).

- **Two components in one run.** Each component's new rules were counted in the stylesheet as it stands. The second one's went into the text the first
  one's had made longer, in the middle of another rule. The styles read back were broken: a border lost its color in the contract and in Figma, with a
  conflict nobody made, until the project was built and synced again. Where the two are in one file, as a card and its title often are, only the first
  one's classes were written. The report asked for the second one's by hand, and said its class had no rule yet.
- **A class that says several things.** Tailwind's `text-sm` sets the size of the letters and the height of their line. For another height the run wrote
  `text-[24px]` and tried it with a rule it made up from `text-sm`, which had the height in it. The project's build makes a rule for the letters of that
  name, so they became 24px high. `size-4` made wider became `size-[20px]`, higher too. A change of the letters alone never arrived: the new class stood
  beside `text-sm`, which won.
- **A name with a slash.** `text-sm/6` was not known as one of the `text-` classes, nor `w-1/3` as one of the `w-` ones. A change of either was left by hand.

## The decision

1. Places are counted in the text they were proved on. What several components of a run have for one text is kept in one list and goes into that text
   together: the rules that make the stylesheet the run holds, and the classes of two components in one script (`among` in `pass` in `sync.ts`). Where
   the file is another by then, since a prop in it was edited, or where two contracts name one component and ask for the same place, nothing is written
   (0037). What is still asked after that is proved once more on the file as it now is, and written in the same run.
2. The setup's form for a value of one's own (`{name}-[{value}]`) is offered only for a class that says one thing, and the rule it is tried with has the
   new value in all that class says, as the build's will (`classesFor` in `script-places.ts`).
3. A class of the stylesheets that sets the same properties, and this one to the wanted value, is offered before it (`alike` there): a system's next
   text size, `text-base`, needs no form in the setup.
4. Where a class added beside one that says several things does not win, it takes that one's place (`among` in `wordsFor` in `add-classes.ts`). What else
   the old one said moves along in that trial, and is said again as it was (0244): `text-sm` becomes `[font-size:17px] [line-height:20px]`.
5. A class that names a token does not say the plain value the token is worth (`gives`): it reads back as the token, and the trial was lost.
6. A name is known by the word before a slash (`stemOf`), and the number behind it is changed as one after a dash is: `text-sm/6` becomes `text-sm/5`
   for a lower line, and `w-1/3` becomes `w-[100px]`.

## What it leaves

Which of two classes wins is not known before the build has run, so a new one is still tried where it wins least (0242). A person who would write
`text-sm leading-[18px]` gets that only where the stylesheet has a class for the height of a line; else both things are said again.
