---
"@dsc/cli": minor
---

A gutter kept for a scroll bar (`scrollbar-gutter`) takes no room in a reading, as the scroll bar it is kept for is not drawn. Before, a machine that always shows scroll bars kept their width for it (15px in Chrome on a Mac): a component that fills its box read as narrower than the box there and could not have a declared width, while it read at its full width on a machine that shows scroll bars only while scrolling. The report names the gutter as not carried, as before. In a contract made where the gutter took room, a width inside that box can come as changed in code, which `dsc sync --apply` writes to the contract. A root that got no `shown-width` then still has none, and now takes one written by hand.
