# 0472: The parts follow code's elements

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

The parts of a contract were proposed once, when it was made. After that a part was the element its selector finds, and nothing else. So the most ordinary
edits of a component were lost:

- A class with another name, another tag, or an element put around a part: the part had no element any more. What changed on it later reached nobody, and
  every run said "all in agreement".
- An element that is new: it got no part, no layer, and the prop that shows it became a property in Figma that does nothing.
- An element that was taken out: its layer stayed in the set.
- An element around the whole component, a label above a field: the set was given the new element's look, and lost its background, border and padding.
- An icon that a prop can leave out now: it was hidden in every variant, or the new property did nothing.
- Fixed words that became a prop: the tool's own sample word went into the contract and onto the layer.

## The decision

1. The last agreed copy keeps a mark of code's elements (`look.tree`, `treeOf` in `follow.ts`): their tags, the components that made them and the text props
   they show, in every mount. Classes do not count, since a compiler makes a new name for each change of a style.
2. Where the mark is another one, or a part that had an element finds none, the parts are proposed from the elements as they are now, and each part of the
   contract is found among those (`follow`): first where it was and what it was, then by what it is (its words, its drawing, its component) in its own box,
   then by that anywhere, then by where it was, and last as the one thing of its kind left in its box. A match that is not the only one is none.
3. A part that is found takes the new selector, box, words and prop that shows it. All a person wrote on it stays.
4. An element that is none of the parts, and was not there when the sides last agreed (`look.tree.known`), becomes a part, and is drawn. A copy from before this
   record does not say which elements were there, so with one only what is lost is found again, and nothing is added.
5. A part with no element any more reads `display: none`, and its layer is hidden. Where nothing of the component would be left, or where an element nobody knows
   stands beside it, the report asks a person instead, and names the part and the selector.
6. Figma follows. A layer whose element stands in another box now is taken there with all that is in it (`from` in a write), and one that another prop shows, or
   none, is tied to that one's property, or let go of (`null`). Until Figma has followed, the last agreed copy keeps the names (`moved`, `tied`), so that a run
   without Figma loses nothing.
7. The report says each of these in a line: "label: in code it is span.text now, and was span.label".

## What it leaves

- A part whose element is gone stays in the contract, hidden, and its layer in the set too. A person takes both out.
- An element put around the component's own is the contract's root from then on, and what was the root becomes a part in it. What a person wrote on the root,
  a layer's name or a rule, stays on the root.
- Two elements that are alike and both moved are not told apart. The report names them.
