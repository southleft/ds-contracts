# 0539: A text that changes more than it brings

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A form field with a `label`, a `hint` and an `error`, the most ordinary one there is: the error stands in the place of the hint, and gives the field a red
border. Every text is given while code is read, so the set was the red field with an error, in every variant and on every instance. The hint had a text
property and no layer, and the report told the person to name `hint` in `code.attributes`. [0236](0236-a-text-that-may-be-left-out.md) gives a text a true/false property only where
nothing else shows in its place, and a property in Figma can show a layer and nothing more. A count that is a dot while there is none, and an avatar with
a picture or initials, had the same fault.

A true/false prop that takes an element away (`hideIcon`, `compact`) had it too: a property shows its layer where it is on, and this one has to hide it.

## The decision

1. Whether a text is given is a variant (`Show error`, with False and True) in a new contract, where more changes without the text than its own element: the
   words of another text prop show there, another element stands in its place, or what stays looks different.
2. It rests at False, as code does with no text written for it. The default variant is the plain field with its hint, and the hint has a property of its own,
   which is found once the mounts rest without the error.
3. What shows only without the text is a part of its own. So is what shows with it, tied to the prop where no combination shows it with the prop off. Two
   texts at one step are two parts ([0085](0085-a-text-that-shows-one-prop-here-and-another-there.md)), also for a contract that exists when the second one comes.
4. A true/false prop that takes a shown element away is a variant as well.
5. A contract that exists keeps what it has. The first line of [0108](0108-other-elements-with-no-words.md) stands wherever more changes without the text, words and styles as well as
   elements, and says what to do: make the contract again, or name the text in the setup file where no contract would have a property for it. A text whose
   words show only without another one says that, in place of the advice about attributes.
6. A text that code gets later (0476) comes to a set that is there the same way: the set is made around the component, which stays in it as False.

## What it leaves

- A component that is another element without the text (a link with no address is a button), and one whose other words then stand in other elements, keep the
  line of 0108: no property can say both.
- Two such texts (an error and a success) are two variant properties. The combination with both on is what code shows when it is given both.
- Where the variant would pass the limit of combinations and cut the reach, the text gets none, as 0236 has it, and the line stays.
- A set of a new contract has twice the variants for each such text or prop.
- A contract where a person wrote `"kind": "VARIANT"` for such a text before keeps its default. Both ways round agree with code.
