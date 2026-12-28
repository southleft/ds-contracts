# 0594: How much was covered, and what the setup file's names miss

**Status:** decided by the agent on 2026-12-28, from a first-time user's test on the Radix Button. The owner has not read it.

## What was wrong

"0 differ" stood above the lines that say 260 of 1,152 combinations are held. A page name without its blanks and sign gave "no component sets", and a state property
spelled `state` where the setup had `State` gave a contract with no states and no word about it.

## The decision

- The report has a part "Coverage", under the counts, where a contract holds less than every combination or Figma has no variant for some of them. It names the first three.
- Where the file has no page of the name in the setup file, the plugin answers with the names it has. The nearest is shown, else up to 20 of them. No page is taken by
  a name that is only near: names are declared, never guessed.
- A contract made from a set says where the setup file's names for the states miss: no property of that name while another has options such as "hover",
  an option that looks like a state under another label, or no resting option of that name. It is a line at the top, no failure, and nothing is read by it.

`pages` in the plugin's answer may be left out, so `PROTOCOL` stays as it was: an older plugin gives the old line.
