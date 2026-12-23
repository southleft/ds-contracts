# 0527: A class the build makes

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A value of one's own goes into code as a class of a name the project's build is to make (`rounded-[2px]`), and the trial makes that class's rule itself.
So a name no build makes passed the trial. After the build the class said nothing, and the next run took its value for taken out in code: it went from the
contract and from Figma, the designer's change with it. Seen with Tailwind on ordinary components:

- **A name cut too late.** The name was what a property's classes share. Where they name one family of colors that is too much: `border-gray-200` alone
  gave `border-gray-[#7a1f5c]`, and a project's own `bg-surface-raised` gave `bg-surface-[#fef3c7]`.
- **A word behind a name.** `items-start` became `items-[flex-end]`, `flex-row` became `flex-[column]`, `text-left` became `text-[center]`. Tailwind has
  its own names for words. It makes no rule for the first, and for `text-[center]` a color.
- **A token behind a name that two properties have.** `text-[13px]` became `text-[var(--text-lg)]`, which the build takes for a color.
- **Nothing said it.** A class with no rule was read as a change made in code.

## The decision

1. The name of a class is what stands before the longest end that the class's own rule says (`nameOf` in `script-places.ts`): `gray-200` with
   `var(--color-gray-200)`, `4` with `* 4`, `50` with `.5`, `col` with `column`. A dash before the name is the value's sign (0534). A class whose rule bears no
   end of its name out gives none (0244).
2. A class of the form `{name}-[{value}]` is offered only where the value has a number, a `#` or a bracket in it. A token is offered in it only where no
   other property that takes a number or a color has that name. Everything else goes to the form `[{property}:{value}]`: `[align-items:flex-end]`,
   `[font-size:var(--text-lg)]`. That also goes for a class whose own value changes in its brackets.
3. What a class can become and what a new class is called are told in one place, `sayings`.
4. Where the look of a part changed in code, and the part has a class of one of the setup's forms that no stylesheet of the page has a rule for, code's
   look is not read in that run (`unmade` in `sync.ts`). The report names the class and says to build the styles. Nothing goes to the contract or to
   Figma for it. Where a script of the project's makes the stylesheet as it is bundled (`code.plugins`), this is not asked.
5. Where a change stays by hand and the setup has only the form with `{name}`, the report says which form is missing.

A test builds every class offered for fourteen ordinary changes with Tailwind itself, and holds that each has a rule with the value that was tried.

## What it leaves

- With the first form alone, a word stays by hand unless the project has a class for it.
- A change taken back after a build comes back as a class of the setup's forms where the old class went from the stylesheet with it.
- A class of a name the build knows by itself (`rounded-xl`, not built yet) is still read as a change made in code: no form tells it from any other word.
