# For any coding agent

Before you do anything in this repository, read these, in this order:

1. [CLAUDE.md](CLAUDE.md): the owner's rules, the commands and the layout. They
   apply to every agent, not only Claude. It says when to search [docs/internals.md](docs/internals.md), the notes on what will trip you.
2. [docs/design.md](docs/design.md): the design. Read it before changing code.

Then run `pnpm install`, `pnpm build`, `pnpm test`, and, with Figma open on the project's
file and its plugin running, `pnpm loop`. The decisions behind the design are in
[docs/decisions](docs/decisions), one record each.
