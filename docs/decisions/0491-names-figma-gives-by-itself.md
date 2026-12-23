# 0491: Names Figma gives by itself

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

"Add variant" in Figma makes a set around a component, with a property called "Property 1" and the options "Default" and "Variant2". The next "+" is
"Variant3". Where a person did that, as the tool itself asked before 0490, sync said that the component was gone: the contract named the component, not
the set around it. Paired again by hand, the set gave code a prop `property1` with the options `default` and `variant2`, and the prop it was made for was
added as a second property beside it. A "Variant3" of the state property became a true/false prop `variant3`.

The first mend of that guessed. One copy beside one prop that waited was enough for it to be taken for that prop, whatever it looked like, so a designer's
wide variant became the red one, and code got its room. A copy moved to the top left of its set was taken for the component itself.

## The decision

1. A component the contract names that stands in a set now is found in it. The contract goes with that set, and what was agreed stays agreed. Where the
   component of another contract is in the same set, both stop and say so, also where only one of them is asked for.
2. "Property 1" is no name, whatever its options are called, and nor is a property whose options are only "Default" and "Variant2". Such a property is no
   prop, and such an option is no option and no state. Code, the contract and a new component get nothing of them. "Needs attention" says what to name, and
   the command ends with code 1. A property with one option has nothing to name: it is under "Not carried".
3. Until then the component is read and written at the option the component itself has, which its id says. Where the copies stand says nothing. Everything
   else of it goes on, but for new properties and options: a variant with no name may be meant for one of them, and would be copied along with most, into a
   variant that nobody draws after that. A line says which ones wait for the name.
4. Such a property is taken for the option prop or the states that wait, in the contract or in code, only where nothing is guessed. It is the only one
   without a name, one prop fits it, code and the contract agree on that prop, and the component itself stands at its default. Every other option has the
   prop's own name for it, or is the one left over and still looks as the component does. Sync then writes the names. Named by a person, it is carried like
   any other.
5. A set that is read first, for `generate --from figma`, gets no contract before it has its names, and a contract with such a set gets no component: the
   component's files are written once, so what is named after that would be left to a person.

## What it leaves

- A copy with no name keeps the look it had while the component changes, since the tool writes nothing to it. Once it is named, that look is the option's.
- A kit nobody can write to, with a "Property 1" in it, has to be duplicated and the property named before `generate` makes a contract of that set.
- A contract that has such a prop already keeps it, and so does a set that was never agreed on where a person named the property: "Type" with "Default" and
  "Variant2" in a kit is a prop, as before.
- These are the names of Figma in English.
