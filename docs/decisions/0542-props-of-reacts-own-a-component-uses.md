# 0542: Props of React's own that a component uses

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

`Notice({ tone, title, children, ...rest })` with `extends HTMLAttributes<HTMLDivElement>` shows a title, and `Check` takes `checked` and `required` from React's own types for
its look. None of the three was read, which is meant ([0113](0113-props-a-component-is-given.md)): React's types would give every component some hundred props. But the report said only
`277 props declared outside the project (DOM attributes and the like)` and `all in agreement`. [0262](0262-a-package-s-props-are-named.md) names those a package declares, and left React's own in the
count. The start page said of `code.props` that "the report lists them", which was not so.

## The decision

1. The line names those of React's own that the component uses by name, in its parameters or as `props.title`, six at most:
   `277 props declared outside the project (DOM attributes and the like), among them title, which the component uses by name: name them under code.props to read them`.
2. What every element takes for its own sake is not named: `className`, `style`, `id`, `ref`, `key`, `role`, `tabIndex`, handlers, `aria-*` and `data-*`. `children` has a rule of its own (0064).
3. Neither is one the setup file names under `code.attributes`: a person has said that only code has it.

## What it leaves

- Nothing is read by itself. `type` on a button is named as `title` is, and whether the set should have it is a person's word.
- One a component takes from what is left over (`const { title } = rest`) is in the count alone.
