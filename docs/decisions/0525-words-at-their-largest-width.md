# 0525: Words at their largest width

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A text in Figma has no largest width. Words with `max-width: 40ch` that reach it were read as hugging or filling, with a line under "Not carried".

## The decision

Words that reach their largest width are that wide. The rest are as wide as they say, and the largest width is named where it holds them.

The component's own element is left out: words that reach its largest width fill it up to there, and a frame in Figma has a largest width.
