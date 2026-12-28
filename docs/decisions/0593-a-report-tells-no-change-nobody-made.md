# 0593: A report says what to do in code, and tells no change nobody made

**Status:** decided by the agent on 2026-12-28, from a first-time user's test on the Radix Button. The owner has not read it.

## What was wrong

"Changed in the contract; in code it is changed by hand" was meant as "you have to change it". It was read as "somebody changed it", right after the tool had written
the file itself. And "changed in the contract" was not always so: a value that code could not be given when it was written stands there too.

## The decision

What is left to a person is an order: "change it in code by hand", "add it to code by hand", "take it out of code by hand". Where code alone is behind the contract on
a value of the look, the line is "Code does not have the contract's value; change it in code by hand." It claims no change. After `sync --apply`, a value that Figma was
to be given and does not have says "this run could not write it to Figma".
