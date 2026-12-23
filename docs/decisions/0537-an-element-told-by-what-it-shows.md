# 0537: An element told by what it shows

**Status:** decided by the agent on 2026-12-22, on the owner's word to fix everything that loses fidelity in both directions.

## What was wrong

A badge has a dot for "online" and "busy", then its words in a plain `span`. The words have no class, so their part is found by its place: the first `span`.
With "online" the first `span` is the dot. 0096 then said that the words are not there, and the set had two of its three variants with no words in them,
"all in agreement". The same happened to a whole body with a list in it, to a button beside another button, and to a card whose icon changes sides. Where a
true/false prop brought the dot, the report said that the prop changes whether the words are displayed, and to make it a variant, which was not so.

## The decision

1. In a box, an element is told by a tag or a class that no part beside it has, by the words of a text prop, or by a drawing it alone shows. Only what none
   of these tells is counted by its place.
2. It is counted among the elements that are left, and against the mount nearest to rest that has the part. Where as many are left as there, the part's
   element is the one at its rank. Else it is the one at its place, unless that is another part's: then it is not there, as 0096 says.
3. A new contract pairs the elements of two mounts in the same way: what one alone shows comes before a class, and a class before a place. What an option
   brings with no class of its own gets a part where every other element of its tag has a class or the words of a text prop.
4. A text whose element is told by its place is a plain text, and gets no box around it for an element that only stands there in another mount.

## What it leaves

- Two elements of one tag with no class, no words of a prop and no drawing, of which one goes: nothing says which one it was. The place decides, as before.
- Two parts a person wrote onto one element stay as they are.
- In a contract made before this, words that read as not displayed until now come back as a change in code, and `dsc sync --apply` shows them in Figma. A box
  around words of its own stays: following code (0472) takes such a box and its words for one thing.
