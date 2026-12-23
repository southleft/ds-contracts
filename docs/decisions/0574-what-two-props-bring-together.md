# 0574: What two props bring only together

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A check box shows its error only beside a label. Each true/false prop, and each text, was switched on by itself, so no mount in which one of them alone was on
showed the error, and it had no part. The report named an element with no part, and the set never had the message.

## The decision

A new contract's parts are asked of the mounts with more than one such prop switched too, those with the fewest first, where a mount shows more elements of a kind
than there are parts for. The part goes by the prop whose words it shows, else by the one that is switched last. What is around it is there for that prop as well.

## What it leaves

A part goes by one prop. Where the error is on and the label is off, code shows nothing and a set shows the error, unless the label is drawn as a variant.
