# 0440: An option is held against what stays

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

When a new contract is made, the elements each option shows are matched with the ones found so far (`mergeFlip` in `code-look.ts`). Where
both have as many of a tag, each was matched by its place. What an earlier option had brought was among the ones counted. In Kaizen's Tag
one option brings an icon, and a third has an icon after the label. The counts were the same and the places were not, so the label was
taken for the icon.

## The decision

An option's elements are matched by place only where there are as many of their tag as there are at rest. What another option brought is
not counted, on either side. An option that hides the label and shows an icon has one element where the rest has one. Where another option has
that icon beside the label, it is that icon again, and not the label. Where nothing of that tag is there at rest, all that were found so far are
counted, as before.

What an element shows says first which of the two it is: one another option brought, or one that is there at rest. It is the one that shows the same
words and drawings. Where that does not tell, it is the one it shares a class with that none of the other kind has had in the combinations looked at
so far, and one of the rest where both have such a class. That is asked only where both show something or neither does: an icon that takes the
label's color where it stands alone is no label. Else it is the one it shares the most classes with, and one of the rest where that is even.

The number of shared classes was asked alone at first, and is no answer where classes say a look: a label that turns `text-red-600 font-bold` shared
more of them with a required mark in red and bold than with itself at rest. The contract had the label twice, or hid it, and no line in the report
said so.

A part is told by a class that no other element of its tag beside it has in any combination. Before, only the classes each had where it was first
seen were asked, and the count in a button could be told by a class that its label has in the small size.

What a state or a true/false prop brings is matched the same way. A part names one prop, so what two props bring is a part for each. Where both
show the words of one text prop, each is read: only the words of another prop say that a text is not there (0085).

Where the numbers are not the same, elements are matched as they were: by the same classes, in order, and then by the classes
they share, the two that share the most first. So what an earlier option brought can still be found again, by its classes.

Of two options that change as many props, the one with the most elements is looked at first. So the one that has the icon beside the label comes
before the one that has it alone, whatever order they are written in. Props are taken in the same order.

A box the reader makes around a margin (0141) has the classes of what is in it, with its tag last. It is now the same box only
around the same tag, and that tag does not count as a class the two share. Two boxes around different elements of one tag had matched by it.

## What it leaves

- Where no option shows the two beside each other, an icon in place of a label is one element that looks another way: one part, with the look and
  the words of each.
- What an option brings has no part where neither it nor another element of its tag beside it has a class of its own, and the report names it (0287).
  Two with the same classes are such, and so can two be whose classes each say one thing about the look.
- An element that shows nothing, or other words than at rest, and that has no class of its own can still be taken for another of its tag: a label for
  one another option brought, or an icon that a true/false prop shows alone for the label, where it has more of that one's classes than of its own.
- A contract that exists keeps its parts. One made with the wrong match has to be made again.
