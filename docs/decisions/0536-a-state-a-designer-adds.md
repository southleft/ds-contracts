# 0536: A state a designer adds

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A chip looks another way under the pointer, and has no look of its own when it is pressed. A designer adds an Active variant beside Hover and gives it a
fill in each tone. The report called it a conflict, "changed in the contract and code in different ways", in that run and in every one after it. Nobody had
touched code. Two things stood in the way:

- **Where code stood was guessed.** The last agreed copy says nothing of a state that came after it, so what it holds at rest was taken for the state too.
  A press is made with the pointer over the component, and code shows there what it does under the pointer. That read as a change in code.
- **The default tone had no rule to go into.** Only the loud chip has a class. What sync tried was `.quiet:active`, for a class the component does not
  give (0487), and the value in `.chip:hover`, which the pointer alone brings too.

## The decision

1. **Code stands at what it shows** in a state that the last agreed copy has neither as a fact nor in a rule. So it is with a new option. It holds where code has
   no look of its own for the state, and until the end of a run that has written a part of a designer's state to code. A state that a developer
   adds is a change in code, as before, and where both add one with different looks there is a conflict.
2. **The narrowest rule for more than was asked (0529) can be a new one:** `.chip:active { … }`, with as many classes and states as it takes to be for the
   fewest combinations. It goes after the rules that count where the value is asked for, so what a later rule says of another option stands. Where it does not stand,
   it is said again there: `.loud:focus-visible { … }`.
3. **Each trial that brought the value and moved something else is followed up**, the one that moved the least first. Only that one was before. A change in
   `.chip` for a state moves the chip at rest, and no rule can say that again without speaking in the state too. The new rule beside it was not tried on.

## What it leaves

- A variant that is none of the four states (`Pressed`) is an option as any other: a true/false prop, `pressed`. Sync gives code the prop, and its look
  stays by hand until the component does something with it.
- With utility classes such a state goes as [0535](0535-one-class-for-a-property-on-an-element.md) says.
