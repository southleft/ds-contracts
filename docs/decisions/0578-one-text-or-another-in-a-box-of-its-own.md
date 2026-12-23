# 0578: One text or another in a box of its own

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

`<button>{loading ? loadingText : children}</button>`. An element of words that shows one text prop here and another there has had a part for each since
[0085](0085-a-text-that-shows-one-prop-here-and-another-there.md), and only where it is nothing but words. A button has padding and a background, so it is a box with
its words in it, and the box got the one text it shows at rest. The loading variant showed the label. The report had a line,
`its text in code is not the children prop`, and "0 differ". A field that takes both `value` and `defaultValue` was the same.

## The decision

A box whose own words are one text prop's in some combinations and another's in others has a text for each, also where the box is the component's own element.
Each is not displayed where the box shows the other's words. The prop that switches them is drawn as a variant ([0539](0539-a-text-that-changes-more-than-it-brings.md)).

## What it leaves

- Words of code's own in a prop's place ("Loading…") are 0540's.
- A contract that exists keeps its one text until it is made again.
