# 0529: A change to the default look alone

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A designer rounds the corners of the quiet chip and leaves the loud one. The stylesheet has `.chip`, for both, and `.loud`. No class says "quiet" and no
state says "at rest", so no rule counted for just these combinations, and the change stayed by hand in every run. Every team has an option with no class
of its own. The same happened to a change at rest alone, and to one in a state of the default option (`.chip:disabled` is for the loud chip too).

A second fault stood beside it. One fill asked for in rest, hover and disabled is one request. Where two of the three had a value to change for another
(0088), the third was still asked for with all three, and no rule was for that.

## The decision

1. **The wider rule takes the new value, and the others say their own again:** `.chip { border-radius: 12px }` with `.loud { border-radius: 8px }`. It is
   what a person writes. Not `.chip:not(.loud)`: that outweighs `.chip:hover` and `.chip:disabled`, and could not be taken back.
2. **How it is found.** After the rules that are for just the combinations asked come two more: the ones that have the say there now (the heaviest
   selector, of two alike the later), and the narrowest that is for all of them and more, a new one where that is narrower ([0536](0536-a-state-a-designer-adds.md)).
   Their trial shows where the value moved and was not to. For those
   combinations what code is to have there is a request of its own, met as any other, and the two are tried together (0244 did so within the
   combinations asked). At most three such requests go with one change.
3. **Only the same value is said again**, in another combination or on a part it is handed down to: a button's color says the color of its words and
   of its icon, and one rule for both comes before one for each. What else moves elsewhere still stops the change (0244).
4. **In styles written in a script** (0247) the block that no option is named around comes last in the same way.
5. **What is left is asked for.** What a changed value has brought already is taken out of the request.
6. Two ways that come to the same places are tried once, and a trial that brought nothing that was asked is no ground for another.

The proof is the one it was: every value asked for came, and nothing else moved.

## What it leaves

- Utility classes. Of two classes for one property on an element, the order of the build decides, so the others can't say their own again beside the
  base's new one. There the base's class moves to the others' texts ([0535](0535-one-class-for-a-property-on-an-element.md)). A default option that has no
  text of classes of its own stays by hand.
- Taken back, the value is changed for the old one in each place. The lines that say it again stay, and say what is so.
