# 0497: Where a decoration stops

**Status:** decided by the agent on 2026-12-21, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

An underline is drawn through everything inside the element that sets it, and 0433 carried it into the words there. It carried it too far: a browser does not draw it into
a box that stands in the line (`inline-block`, `inline-flex`), into a float or into what is out of the layout. A badge in a link was underlined in the set.

## The decision

Such an element ends it, and so does everything in it. This also closes the limit about a decoration over boxes in the line.
