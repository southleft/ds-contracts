# 0460: A blurred box, and a blurred background

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A pane of frosted glass is `backdrop-filter: blur(8px)` in CSS and a background blur in Figma. `filter: blur(4px)` is a layer blur. Neither was
carried: code's was named, and a blur a designer gave a layer made its shadows "can't compare", since all of a layer's effects were read as one.

## The decision

Two new fields of a box, `filter` and `backdrop-filter`. Each is `none` or `blur(…)` with a length in pixels. Figma's blur is twice the number CSS
has for the same picture, so the plugin writes twice and reads half. A shadow beside a blur is read as before.

- Any other filter keeps its line under "Not carried". Filters that change colors alone are carried as the colors (0448).
- A blur that a rule changes with its token stays a plain length: Figma can bind the radius, and the value would be twice the token's.

## What it leaves

- A blur on a text or on a drawing is named, not carried.
- A blur that changes along the frame, Figma's progressive one, reads can't compare for the one field it is in. The other field and the
  shadows are read as before. Noise and glass are named with the shadows, which then can't be compared.
