# 0559: What can be set on a component in this one

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A designer puts a button in a promo and exposes it, so that whoever uses the promo gives the button its words, or takes another kind of it, in the
promo's own panel. The new component had `<Btn label="Buy" />` and no prop for either. The report said "all in agreement", and nothing of this.

## The decision

1. The plugin says what a designer exposed of an instance (`exposed`): its options, its true/false properties, and a text or a swap where a layer that
   shows goes by it. The tool exposes each instance it draws itself (0167). Such a one carries a note (`dsc-exposed`) and says nothing: whose its words
   are is in the contract already.
2. In a new contract an exposed text is a text prop of this component, named after the two: `btnLabel`, or `btnLabel2` where a property of the set has
   that name, a swap that a slot is called after (0196) too. The instance's words are its default, and the
   part says who is given it: `"texts": { "label": { "prop": "btnLabel" } }`. It is kept in code (`"only": "code"`), as every text is that only a
   component in this one shows: in Figma it is the instance's own property.
3. The rest is named under "Not carried": `"Btn" is exposed, so "Hierarchy" can be set on each Promo, and the component has no prop for it`. Each option
   carried this way would multiply the combinations of the component around it. Which of them are worth that is a person's to say.
4. A contract that exists keeps the words it has (0167). The same line then names the text too, and says how the contract names a prop for it. With one
   written there, sync adds the prop to code, and a "By hand" line says where to use it for as long as the component does not (0477).
5. Words of an instance are compared nowhere. Where someone chose the default of such a prop and the instance says something else, the report says both,
   as it does for fixed words. It no longer says that Figma is not given the prop.

## What it leaves

- Words that a designer changes later in such an instance, and a default that a developer changes later, are named and not carried.
- What stands in a slot is given by whoever uses the component. Nothing is said of what is exposed there, nor of an instance exposed in an exposed one.
- A developer who gives a component a prop for words that the contract has as fixed ones still gets a text property in Figma that no layer shows. The
  report says that the part has other words in code. The contract has to name the prop.
- The tool has not seen a designer's exposed instance in a running Figma yet.
