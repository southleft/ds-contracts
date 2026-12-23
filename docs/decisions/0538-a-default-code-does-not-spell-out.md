# 0538: A default code does not spell out

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

`rounded = DEFAULT_ROUNDED`, `rounded = true as boolean`, `rounded = theme.rounded` and `rounded = size === "lg"`: a true/false prop whose default is written,
and is no plain `true` or `false`. The contract said false, the component was mounted with `rounded={false}` in every variant at rest, and the set came out
of the assets panel with square corners where the component has round ones. An option prop written the same way was read rightly, because its default is seen
in the look (0055). So was a true/false prop with nothing written (0121, 0279).

A wrapper was worse. `withDefaults(Base, { tone: "danger" })` was read by the parameters of `Base`: the contract said "info" where the component rests at
"danger", with no line about it. A designer's new default was then written into `Base`, where the wrapper overrides it, and the report said "all in agreement".

## The decision

1. A true/false prop that may be left out and whose default is no plain `true` or `false` is left out of a mount at rest, as one with nothing written is
   (0121), and the look says what its default is: true where the component without the prop looks as it does with `true` in every combination (0279, 0282),
   false where it does so in none and looks as it does with `false`. Where the look does not tell, the default is under "Can't compare", as before.
2. Only `memo`, `forwardRef` and `Object.assign` hand a component on as it is, so only through a call of these, or of a function whose name ends in "memo" or
   has "forwardRef" in it, are the component's parameters looked for. Any other call can give props of its own: the defaults are then told by the look.
3. A new default from Figma for such a component is a `By hand` line.

## What it leaves

- A text prop's default is not seen in the look. Behind such a wrapper, or in a constant, it is under "Can't compare".
- A default that depends on another prop (`rounded = size === "lg"`) is one thing in one combination and another in the next. The prop's `false` is the look
  with the prop left out, as 0121 has it.
- In a contract made before this, a default that was read wrongly comes as a change in code or as a conflict, and `--prefer code` settles it.
- Behind a wrapper that adds no props (an `observer`), a new prop or default from Figma was written into the inner function until now. It is by hand since.
