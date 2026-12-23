# 0505: What the browser draws itself

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A date field, a slider, a file field, a progress bar, a meter, a video and the like are drawn by the browser, and none of it is in the element's styles. The set had an empty
box, and the report did not say why.

## The decision

The report names each such element under "Not carried", in words: "what the browser draws in a slider is not carried". Check boxes and radio buttons are drawn since 0276.
