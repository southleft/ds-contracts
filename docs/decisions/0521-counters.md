# 0521: Counters

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

What a stylesheet counts (`counter(step)` in a `::before`: the number of a step) is no text a browser hands over, and was not carried.

## The decision

The page counts as CSS does: a counter lives in the element that resets it, in what is in that and in what comes after it beside it, and what is not displayed counts nothing. The words are the
number as written: in digits, with a zero before them, or in letters. Any other way of writing a number, and a value with a picture in it, stays not carried.
