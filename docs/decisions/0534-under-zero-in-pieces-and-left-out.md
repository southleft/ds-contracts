# 0534: A class under zero, a class of several pieces, and a token the build left out

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

Three kinds of utility class could not be changed. The old one stayed beside the new one and won, so the change was by hand in every run.

- **A dash before the name.** A count at a button's corner has `-top-1 -right-1`. The name was read from the letters at the start, and a dash is none. The
  number of the scale (`* -1`) was read without its sign as well: `top-2` was offered as `top--2` for a place 8px out, a class no build makes.
- **A class put together from pieces.** `shadow-sm`, `focus-visible:ring-2` and `blur-sm` each set a piece of their own and then a list of `var(…)`, their piece and
  those of others. No value in it is the one asked for, so nothing said that the class is about the shadow at all.
- **A token no class uses any more.** Tailwind 4 leaves a theme variable out of the built stylesheet when nothing on the page takes it. A designer changes corners
  from the token to 10, and that is written and built. Bound to the token again, the trial read the token from the stylesheet, found none, and "it comes
  out as 0px".

## The decision

1. **The dash is the value's sign.** `top` is the name of `-top-1`. A step under zero is offered where a class of that scale has the dash: `-top-1.5`, else
   `top-[-5px]`. A step above zero from such a class has none: `top-2`. The first step of a build that leaves out `* 1` is the token and no length (0531), so 4px is
   `top-[4px]` there.
2. **A class goes where all it says besides its own `--x` is one property made of nothing but `var(…)`,** one of them set by the class itself and another one not
   (`pieced` in `script-places.ts`). That is how a utility build says a shadow, a ring or a blur. The new value is then said whole: `[box-shadow:…]`. A
   library's class says its own value, and stays (0244).
3. **A token the page lacks is worth what was last agreed** (`contracts/.base/tokens.json`), in a trial and for the rest of the run. Its value is held
   against Figma's again in the next run, from the stylesheet that was built by then.
4. Where the token is gone for good, a class made with it says nothing. The next run names it, as it names a class the build has no rule for (0527), and
   reads no look from code. Before, `0px` would have gone to the contract and to Figma.
5. **A class also goes first where the value asked for is there with nothing said** (0px, none), as a line does (0530): letters set 0.5px apart and back leave no
   `[letter-spacing:0px]`.

## What it leaves

- A class that only sets a piece (`ring-blue-300`) stays when the ring is said whole beside it. It has no effect then.
- A gradient put together from `bg-linear-to-r from-… to-…` stays by hand, and the report says so.
- What a rule says in other words than its class's name (`w-full`, `rounded-none`) is told by another class of the same property, or stays.
