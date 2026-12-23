# 0462: What another option hides, no prop hides

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

Carbon's progress bar moves while it is active and stands still when it is finished. The moving bar is a `::after` that the finished one does not
have. To find what a true/false prop brings together with another option (0344), the finished bar is also looked at with its helper text off, and
the `::after` was missing there. The tool took that for the helper text's doing: the contract showed the moving bar by the helper text's property,
and a set or a new component without that text had an empty track.

## The decision

What a prop that is on at rest hides when it is off is asked of the component at rest alone (`atRest` in `mergeFlip` in `code-look.ts`). Under
another option, a part that is missing may be missing for that option, and a rule of that option says so already.
