# 0490: A set made around a component

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A component with no options and no states is one component in Figma, with no set around it. Its first option prop, or its first rule for hover, needs a
set. The tool asked the person to make it ("make it a component set in Figma before adding a variant property") and planned nothing at all for the
component until then: every later change of it waited too.

Once the tool made the set itself, a component around this one could lose what it gives it, without a word. A part that is a component had a field for the
props its contract had on the day the part was made, and for none that came later. The Tag got its first option, the Card gave it the other one, and the
run ended with "all in agreement" while the Card in Figma still showed the first. A designer who turned it there was not heard either.

## The decision

1. The plugin makes the set itself, with Figma's own `combineAsVariants`, around the component that is drawn. The component is the variant at the new
   property's default. It keeps its id, so every instance of it stays one, its layers, and the place it stands at, also in a frame of someone's own.
   The other variants are copied from it and drawn, as they are where a set is there already.
2. The notes the tool keeps on a component go to the set. One the tool did not make gives a set the tool did not make: it is never moved or removed.
3. The set's id goes into the contract, and what was agreed with the component is agreed with the set. A contract that still has the component's id finds
   the set by it.
4. An instance is of a set from then on, not of a component. So the components with this one in them are read again in the same run, after any change of
   its properties. Where that second reading fails, the report says so, and what was written is recorded all the same: the next run goes on from there.
   Where only the component around it is asked for, the tool looks up which set the one in it stands in by now, and leaves that one's contract alone.
5. The bridge waits longer for each copy such a write makes, and for the copies that a new property or option makes in a set that is there, which 0066 left
   out.
6. Both sides are asked for every prop the component inside another has today, not only for those the part has a field for. Until the contract says one, the
   part stands at what was last agreed, else at that prop's default, and so did each side before the prop came. So the side that gives something else has
   changed it, and sync carries it. Where nobody does, the contract stays as it is. Where the copies say nothing and both sides say something else than the
   contract, it is a conflict, in every run until a person settles it.
7. The last variant property can go again. Figma keeps no set without one, so the set stays with the one variant at rest, under the names Figma gives such
   a set by itself (0491), and no instance changes. The next option prop or state takes those names. Where a person took the component out of the set by hand
   and the set is gone, the contract goes back to the component: of the variants that were last agreed on, the one that is still there.

## What it leaves

- A set whose last property went is a set with one variant, not a component: Figma's own "Property 1" stands in the panel, and "Not carried" says so.
- A component's description stays on the component, and the set has none.
- A component that fills an auto layout frame, or stands out of its layout, may stand another way once it is a set: Figma gives the set a size of its own.
- The color around a component that got a drawing in the text color after the part was made (0169) is still not compared: only its props and states are.
- In a folder an older version left behind, a prop of the component inside whose default changed since reads as a change of one side.
- That the component keeps its id, that its own properties move to the set, and that the set stays with one variant once its last property goes, is what we
  believe of Figma. The live loop checks all three (step 15).
