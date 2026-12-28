# 0595: A run says what it is at, and which plugin answers

**Status:** decided by the agent on 2026-12-28, from a first-time user's test on the Radix Button. The owner has not read it.

## What was wrong

Reading and drawing a set of 720 variants takes tens of seconds, and `dsc` said nothing until its end. And Figma can go on running the plugin from another folder
than the one that was just imported: nothing said which one answered.

## The decision

- Each step (waiting for the plugin, reading Figma, rendering, writing, comparing pictures) is said as it starts, and again every ten seconds with its time. It goes to the
  error output, so the report itself is what it was, for a script or a file too.
- The build writes a mark into the plugin (its version, and the first letters of a sum of its scripts) and the same mark into the `dsc` built beside it. The plugin's
  window shows it. Where the one that answers has another, or none, the report starts with that, and the run goes on: what cannot work together is still told by `PROTOCOL`.
