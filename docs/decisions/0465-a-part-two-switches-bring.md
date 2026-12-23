# 0465: A part that two switches bring

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

Base Web's check box shows a tick with `checked` and a dash with `indeterminate`, both in the same place, and both props are drawn as variants. In the
contract that is one part: it was first seen with `checked`, so its `visible` names that prop, and its rules say it is shown with either (0124). Figma's set was
right. The component written from that contract asked `checked` alone, so its indeterminate box was a black square with no dash.

## The decision

`visible` names the prop whose property shows a layer in Figma. Where that prop is drawn as a variant there is no such property, and the contract's
rules say combination by combination where the part is. A new component then asks what the rules ask, and not the prop:
`indeterminate || checked ? … : null` (`askedFor` in `write-props.ts`). This holds for a part that is another component as well.

Where the rules say nothing of whether the part is there, the prop is asked as before. A change with a state is left to the stylesheet.
