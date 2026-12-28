# @dsc/core

## 0.3.0

### Minor Changes

- a75c816: Two drawings are compared without what their outer `svg` element says of `overflow`, so an icon hidden in Figma no longer reads as another drawing. A set whose state property, states or resting option have other names than in the setup file is told apart.

## 0.2.0

### Minor Changes

- 775853c: More of a component comes across unchanged, from code to Figma and back: tokens in gradients, turns, sizes and margins that were lost or made plain before, and many designer changes now reach code. The plugin's messages changed, so update the CLI and the plugin together.

## 0.1.0

The first public beta, released on GitHub as `v0.1.0-beta` on 2026-12-17, before this change log was kept. Core is bundled into the CLI and the plugin, and is no package of its own yet.
