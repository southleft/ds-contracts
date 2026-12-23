# 0411: A component that shows nothing is not in agreement

**Status:** decided by the agent on 2026-12-21, on the owner's word to do a round on dialogs, menus and data-driven components.

## What was wrong

A dialog, a menu or a drawer that is closed, or drawn elsewhere in the page, rendered nothing in the box it was mounted in. The tool
wrote a contract for it with its props and no look, and the report ended in `all in agreement`. Read over two whole libraries (Primer
and Backpack) on 2026-12-21, sixteen components came out so, nine of them with that line. Such a contract was also stuck: a contract is
never made again, so it would have had no look once the component did show something. The gap was in the known limits, and no report
said it.

## The decision

A component of which no mount has an element is treated as one that does not render (0075). `generate` writes no contract for it and
says why. `status`, `sync` and `check` say `How it looks in code was not read: it shows nothing the way it is mounted` under `Needs
attention` for one that has a contract, and end with code 1. Where some of its mounts threw and the others are empty, the reason is
what was thrown. The line names the two keys that can help: `code.samples` and `code.parents` (0413).

Since [0541](0541-a-component-a-prop-opens.md) the mounts that count are those with nothing switched, and the line names the true/false prop that brings the component.

It is one condition in `readLooks` in `sync.ts`.

## Costs

A component that shows nothing by design (a provider, a live region) gets no contract. It had one with nothing in it.
