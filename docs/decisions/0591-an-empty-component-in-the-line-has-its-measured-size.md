# 0591: An empty component in the line has its measured size

**Status:** decided by the agent on 2026-12-22, from a set drawn of a real system. The owner has not read it.

## What was wrong

A component whose own element is in the line and holds nothing (Bootstrap's Placeholder with an animation and no width) says no size in its styles, so both
sides read "hug". A frame in Figma that hugs nothing keeps the size it was made at: the set showed a dark box of 160 by 48 where the browser shows nothing.

## The decision

The reader's page gives such an element the width and height it is measured at, so it reads as any other box with nothing in it (0097). A replaced element (an
image, a field, a drawing) keeps its own way, and so does one with a `::before` or `::after`.

A measured size of such a box is never less than its least size: a browser lays 9.6px out as 9.59375px, and Figma, which holds the
least size, then had 9.6px against 9.59px.
