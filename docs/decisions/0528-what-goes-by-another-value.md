# 0528: What goes by another value

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A change to code's styles is kept only where a render shows that every value asked for moved and nothing else did (0241). Some values have no cause of
their own, and move because the one asked for does. The right line was found, tried and taken away again, in every run:

- **An underline.** How it is drawn is a value only where there is one: "it would also change text-decoration-style of title from what it is to solid".
- **A height for a card, an icon hidden beside a text.** The text now fills the height that it, or the icon, made before: "it would also change height
  of div from hug to fill".
- **A look for a state that code had none for, or the last one taken away.** Code has a state where it looks another way there, so the first value
  brings the state and the last takes it. The report said that no rule could say it.

[0468](0468-what-a-hidden-part-takes-with-it.md) had seen two of these and let them through one at a time.

## The decision

In `judged` (core's `evaluate.ts`) three things nobody asked for are no fault of a trial:

1. **A field code has no word on, before or after, with no reason given.** That is how the tool says a field goes by another: those of a part that is not
   displayed or of what is in it, how an underline is drawn where there is none, the text color at a drawing with colors of its own. The value it goes
   by is held itself. A field that can't be read gives a reason, and counts as before.
2. **Whether code has a state.** Every value of its look there is held itself.
3. **"Hug" that becomes "fill", and the other way,** in a combination where something asked for came. The two say which of a box's parts makes its size,
   and that changes with any of them and with the box.
4. **A gap that becomes none, and the other way,** in a combination where a part was to be hidden or shown. A dot whose margin keeps it off the words takes
   that room with it: with one part left, nothing stands beside another. Figma's gap goes with it, and comes back with the dot.

A change that is left because it would move something that is no value of the look (a default the look shows) says what that is. A value that changes nothing
when it is changed alone is called left only where it is left: the color of a border that has no width shows nothing, and changes with the width.

Where several changes pass by themselves and not together, the one that brings the most of what was asked is taken first, and what came by it is not written
a second time: a dot shown again brings its margin, and the gap needs no line.

## What it leaves

- What moves by a length (a part that is 30% wide in a card that gets a thicker border) still stops a change (0244).
- An icon with a margin of its own beside a gap, hidden in every combination, stays by hand: the reading then has no box for that margin, and the report says
  that hiding it "would also change flex-direction of margin".
- How an underline comes out, or a part that is shown again, is compared in the next run, as any other value.
