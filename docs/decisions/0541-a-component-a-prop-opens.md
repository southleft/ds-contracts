# 0541: A component that a prop opens

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A dialog, a drawer or a tooltip with `if (!open) return null` shows nothing at rest. [0411](0411-a-component-that-shows-nothing.md) refuses a component only where no mount has an element, and the one mount
with `open` switched on has one. So the contract was made of the empty mounts: a root with nothing in it. The set was a row of empty frames with an `Open`
property that changed nothing, and the report ended in `all in agreement`, also after a developer changed the dialog's padding and color.

## The decision

1. The question of 0411 is asked of the mounts with nothing switched, and of those switched by a prop the contract draws as a variant. Where none has an
   element, the component is treated as one that shows nothing: `generate` writes no contract, and `status`, `sync` and `check` end with code 1.
2. The line names the true/false prop that brings the component, and the key that has it read that way:
   `It shows with open on: give it that under "code" in the setup file, "samples": { "src/Modal/Modal.tsx:open": true }`.
3. A contract that was made of the empty mounts says nothing about the look, and its set is a row of frames with no auto layout. The line then also says
   to delete it, its copy in `contracts/.base` and the set, and to run `dsc generate` again. Read on as it was, it ended in conflicts nobody had made.

## What it leaves

- The tool does not turn the prop on by itself. With two such props, which one is meant is a person's word.
- A component read with `open` given has no `open` in its contract: the prop is an attribute then ([0092](0092-a-value-an-attribute-is-mounted-with.md)).
- A contract where a person drew `open` as a variant (`"kind": "VARIANT"`) is read as before: not displayed where it is off.
- One where the mounts with nothing switched threw and only a switched prop brings the component is said as one that could not be rendered.
