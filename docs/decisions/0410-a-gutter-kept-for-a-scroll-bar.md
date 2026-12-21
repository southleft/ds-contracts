# 0410: A gutter kept for a scroll bar takes no room

**Status:** decided by the agent on 2026-12-20, under the owner's standing word to make the calls.

## What was wrong

The tests failed on GitHub in every run since CI first ran there. In each of the four runs that were read, one row of the table of
ordinary CSS differed, and always the same one: B12, a box with `scrollbar-gutter: stable`. On GitHub's Mac the report had two more
lines for it: `the component is 305px wide in a box that wide, so no width is declared for it`, and the line that says a root with no
width. On the maintainer's Mac the same box is 320px wide and gets its width.

The two machines show scroll bars in two ways. A Mac with a trackpad shows them over the content, while it scrolls. A Mac that
shows them always, as one with a mouse and no trackpad does until it is told otherwise, gives each a strip of its own, 15px wide,
and GitHub's Mac read the row as such a Mac reads it. The reader starts Chrome with `--hide-scrollbars`, so no scroll bar is drawn
and none takes room on either machine. A gutter is not a scroll bar: where scroll bars have a strip, Chrome keeps the strip for
`scrollbar-gutter: stable` all the same. The box's content is then 15px narrower, and core takes the width a component is laid out
at from its content, its padding and its border.

It is the same Chrome: 159 on GitHub's image (`macos-26-arm64`, 20261215) and 159 here. The runner's own setting was not read. Its
number was made here: Chrome started as the reader starts it reads the row at 320px, and started with `-AppleShowScrollBars Always`,
which gives that one process the setting and changes nothing of the machine, it reads 305px. With that setting `stable both-edges`
reads 290px, a gutter beside `scrollbar-width: thin` 309px, a box at `width: 100%` in the gutter's box 305px, an item that hugs 15px
wider, and a page whose `html` has the gutter is 15px narrower for everything on it. `overflow: scroll`, and `auto` with content that
runs over, read 320px on both.

So the tool read by a setting of the machine: the same input, other bytes. And one case was wrong on every machine: a gutter beside a
scroll bar the page styles itself (`::-webkit-scrollbar { width: 8px }`) kept 8px, and the root was "312px wide in a box that wide".

## The decision

A gutter kept for a scroll bar takes no room, as the scroll bar it is kept for is not drawn. Before anything is measured, the
reader's page tells every element whose styles say a gutter `scrollbar-gutter: auto` (one line after the widths in `renderJob` in
`render.ts`, so a reading and the pictures both have it), and keeps what the styles said. `read` hands that back, so the report names
it as before: `scrollbar-gutter is not carried (stable)`. Nothing in core knows it.

Tried first and wrong: telling Chrome to lay out with scroll bars over the content (`scrollbarType` of
`Emulation.setDeviceMetricsOverride`). The gutter is gone, and a text area sized by `cols` is 12px narrower on every machine (165px
for 177px), a width no desktop browser gives. A rule for every element in the page's stylesheet was not taken either: the name would
be lost, and a project's own `!important` speaks over it.

## What it leaves

- A gutter on what a stylesheet puts before or after an element's content, and one that comes only once a script has seen the
  component's size (the page is told before it settles, 0293), are still read as the machine has them.
- The browser's own controls are still drawn by the machine's scroll bars: with scroll bars always shown, a `select` the browser
  draws is 4px wider (87.5px for 83.5px), and a text area sized by `cols` 1px narrower (176px for 177px). No test holds either. Both
  are in the known limits.

## The time limits, in the same runs

A test that passes its time limit is not stopped: it is counted as failed and goes on in the same process, beside its own second try
and the tests after it. A run of vitest 4.1.12 made for it showed that: a test counted out at half a second worked on for three, and
the test after it took twice its time.

Seven tests needed their second try or failed in the four runs. One is the table: run twice in every run, since its first try failed
on B12, at 135 to more than 300 seconds a try on GitHub's three cores, beside everything else. Four passed their limits by their own
weight: two of `look.test.ts` that take 31 and 23 seconds alone on the maintainer's Mac (the limit was 60; once 54 seconds, else more),
one that takes 27 (the limit was 120, passed in two runs), and one of `sync.test.ts` that takes 18 (38 and 56 seconds, and more than 60
in two runs). The other two take 3 seconds here and stand right after the first of those in its file, where it was still at work: they
took 4 to 78.

The limit a test has when it names none is 120 seconds now, twice the slowest pass seen on GitHub under the old one (59.6 seconds).
Seven tests have more, each with its numbers beside it: the table 900 seconds, the three of `look.test.ts` 300, and 240 for the one of
`sync.test.ts`, for one more of `look.test.ts` that took 82 of its 120 seconds in the slowest run, and for one of core. That one had 60
written out, the old default: it takes 7 seconds alone, took 15 to 35 on GitHub, and 87 on the maintainer's Mac in a full run beside
other work. The workflow is as it was, with its one retry.

These limits are sized from runs in which the table ran twice and tests went on past their limits. The first run on GitHub with this
change is their proof.

It passed twice on 2026-12-21, in the private repository and then in the public one: 938 tests at their first try each time, in 29
minutes. The table took 303 and 318 seconds, and the two tests of `look.test.ts` 119 and 132, and 101 and 70. All three were over
their old limits in both runs, with no gutter in their way and no test still at work beside them: on three cores they are that slow
by their own weight. No test passed half the limit it has now.

## Costs

One line in `renderJob`, one in `read`, a row of the table, and a test that starts Chrome with scroll bars always shown (on a Mac;
on another machine row B12 holds it alone). In a contract made where a gutter took room (on a machine that always shows scroll bars, or
beside a scroll bar the page styles), a width inside that box comes as changed in code, and `dsc sync --apply` writes it: a part at 50%
of a 300px box read 142.5px there and reads 150px. A root that got no `shown-width` then still has none. Written by hand it was
refused there (`root is declared 320px wide (shown-width), and the component is 305px wide in a box that wide`), and is taken now.

Held against 82 folders of real systems' components, each read against its contracts with the build before and the build after, on
the maintainer's Mac: the same report in every one.
