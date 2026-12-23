# 0543: An edit of the props goes where they are declared

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A designer's new option, new property or other default reached code only where the component's own file has a props type with the options written out as a
union, and the default in the parameters. A project that keeps its types in a file beside the component, or its variants in `cva`, in a list, a table or an
enum, got nothing: "its options are not written in this file". The report listed each such change under "dsc sync --apply settles these" all the same, in every
run, and `sync --apply` never did.

An option of a component with a table of its sizes (`const pad: Record<Size, string> = { … }`) was taken back too: the table had no line for it, so the project
no longer passed its type check. And a new property of a component whose props type extends another went into that other one, where the components beside it get it as well.

## The decision

1. What declares a prop is followed to where its options are written, in any file of the project (`listsOf` in `write-props.ts`): a union, a list or a table a type is
   made from (`(typeof SIZES)[number]`, `keyof typeof PAD`), an enum, or the table of variants a prop comes from (`VariantProps<typeof button>`). A new option is said as
   the others are: `Lg = "lg"` beside `Sm = "sm"`. A line of a table has for it what the other lines have for theirs (`md: s.md` gives `lg: s.lg`). Where they are
   not all said one way, it has what the option has that looks most like it in the contract, and the report says which. The styles are tried after that (0487).
2. A table that has a line for every option of the prop, and that the types want one more of, gets it in the same edit, and loses the line of an option that goes.
3. A default is written where the component says it: in its parameters, beside its table of variants (`defaultVariants`), in a class's `defaultProps`, or in its body, where that takes
   the props apart (`const { size = "md" } = props`) or says `props.size ?? "md"` once. One that names a member (`Size.Md`) names another. Where another file calls
   the table of variants too, the default goes into the component's parameters: what the other file gets stays as it is.
4. A new prop goes into the component's own props type: the one its parameter, the call around it or the class names, never one that type extends.
5. What the component of another contract takes its props or its options from is not changed for this one. A new prop goes beside such a type (`Base & { note?: string }`). An
   option or a removal is by hand, and the line names the other component, unless that one wants the same in this run.
6. The type check decides as before: an edit that breaks it is put back whole, tables too. An option that the component does not take after the write is put back as well.
7. A change that the write would refuse is no longer listed as settled by a sync. Its row says what sync does on the other sides and that code is changed by hand, and the
   line under `By hand` has the reason. Where code alone is left, the row stands under "Needs attention".

## What it leaves

- A type the tool does not follow (a mapped or a template type, one from a package) stays by hand: the line shows the type and its file.
- Whether an edit breaks the type check is still found only by the write (0260), so a run without `--apply` can promise one that is then refused.
- A comment after the last option of a union stays at the end of the line, behind the new one.
- A new prop is declared and not used yet: what it does is the developer's to write, as before.
- `Button.defaultProps = { … }` on a function is not looked for. The default is written in the parameters, and where React still fills the old one in, the next run says that
  the component does not go by it.
