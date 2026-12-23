# Start from the starter

You have no design system yet, or you want to see the tool run from start to finish on components it already handles before
you run it on yours. The `starter/` folder in the
[DS Contracts repository](https://github.com/southleft/ds-contracts) is a design system that you can clone and use: twenty
React components, from a button to a settings page, with their stylesheets, their tokens and their contracts (the JSON
files that describe each component's props, states, parts and look). They are the components from the playground on
the docs site, with the same code and the same look. This page shows you how to draw them in your own Figma file and
carry one change from one side (code or Figma) to the other.

Other ways to start: with [code](start-from-code.md), with [only a Figma library](start-from-figma.md), or with
[both code and a Figma library](start-from-both.md).

## What is in it

| Level | Component | What it is | Variants in Figma |
|---|---|---|---|
| Atoms | Avatar | A person's two initials, with a dot that shows when they are online | 15 |
|  | Badge | A word or two that shows what state something is in | 10 |
|  | Button | One action, in three variants and three sizes, at full width or not, with its states | 90 |
|  | Checkbox | A yes-or-no choice, with its label beside it | 6 |
|  | Switch | Turns one thing on or off immediately | 8 |
|  | Tag | One of several choices a person can select | 6 |
| Molecules | Alert | A message that stays until it is dismissed | 4 |
|  | MenuItem | One line of a menu, with its shortcut | 6 |
|  | Person | An avatar, a name and a line about the person | 5 |
|  | SettingRow | A description of a setting, and the switch that turns it on | 6 |
|  | Stat | One number, and how it has changed since last time | 3 |
|  | TextField | A label, a text input, and a hint or an error message | 8 |
|  | Toast | A short message with one action to take and a close button | 3 |
| Organisms | Comment | What somebody wrote, who they are, and what to do with it | 2 |
|  | NavBar | The top of every page: the brand name, three links and who is signed in | 3 |
|  | PlanCard | One plan, what it costs, and the button to choose it | 2 |
|  | SignInForm | Two fields, a checkbox and one button | 6 |
| Patterns | BillingPage | A workspace page with the bill, two stats and two plans | 2 |
|  | SettingsPage | A settings page with fields, switches and a save button | 6 |
|  | TeamPage | The people in a workspace, and what each may do | 1 |

Some components are built from ones higher in the table: a Comment contains a Person, which contains an
Avatar. In Figma, each component inside another is an instance of its own component set, so a change to the Avatar
reaches every page that shows one.

Each component has its own folder under `starter/src`, which contains the component (`Button.tsx`) and its CSS Module
(`Button.module.css`). The tokens are in `starter/src/tokens.css`, and the font is Inter. Button, Badge, Alert and
Toast are byte-for-byte copies of the components the tool is tested on (`fixtures/ui`), so they use more of what the
tool carries than a product needs: a sheen, a dashed border, gradients, a background image. The contracts are in
`starter/contracts`, and the last agreed copy of each one (a record of what the sides last agreed on) is in
`starter/contracts/.base`. The Components page on the docs site shows each component live, in every variant, next to
its set and its contract.

## What you need

- Node 20.19 or newer, and pnpm.
- Chrome, Chromium or Edge. The tool renders the components in one of them, in headless mode.
- The Figma desktop app, and a new, empty Figma file of your own. The tool writes to that file and no other.

## 1. Clone and build

```bash
git clone https://github.com/southleft/ds-contracts.git
cd ds-contracts
pnpm install
pnpm build
```

`pnpm build` builds the CLI and the Figma plugin. The starter is part of the repository's workspace, so
`pnpm install` has already given it React and the `dsc` command.

## 2. Check it

```bash
cd starter
pnpm dsc status
```

The report starts with:

```
Figma was not read: figma.file in dsc.config.json is empty. Contracts are compared with code only.

Facts
  Alert: 0 differ, … match, 1 can't compare
```

It ends with `20 components: all in agreement (contracts and code only)`. Each contract matches its code. The report
gives the number of values that match for each component. The values that can't be compared are the defaults of text
props that code requires, such as a button's label. Code has no default for those.

## 3. Add your Figma file

In Figma, create a new design file. Copy its link (Share > Copy link) and paste it into `starter/dsc.config.json`:

```json
"figma": {
  "file": "https://www.figma.com/design/AbC123/My-design-system",
```

Then import the plugin: choose Plugins > Development > Import plugin from manifest and pick
`packages/plugin/manifest.json` in the repository. Run it with Plugins > Development > DS Contracts, and leave its
window open. The window shows "Waiting for dsc". The CLI and the plugin talk to each other on your own machine, on
port 9410.

## 4. Draw the sets

Bring the Figma window to the front, because Figma draws slowly while its window is behind another one.

```bash
pnpm dsc sync            # says what it would draw
pnpm dsc sync --apply    # draws it
```

The first command prints, for each component, a line such as
`Figma: create the component set "Button": 90 variants, 1 more property`, and lists the variables it would create from
`tokens.css`. The second command draws the twenty sets on the page "Starter", each one after the components it
contains, so that each page and form is built from instances of the sets drawn before it. Each color, size and spacing
value that comes from a token is bound to its variable. The second command
also records in each contract where its set is. A set with ninety variants takes Figma a minute or two. Then run:

```bash
pnpm dsc status
```

It reports `20 components: all in agreement`, and it compares pictures of each set with pictures of its component.

## 5. Change one side

Change a badge's padding in code. In `src/Badge/Badge.module.css`, under `.md`, change the padding to:

```css
padding: var(--space-1) var(--space-2);
```

Then run:

```bash
pnpm dsc sync Badge
```

The report shows what changed and what sync will write:

```
Differs (dsc sync --apply settles these)
  Badge
    padding-right of root (size=md): the contract has "{space-3}", code has "{space-2}", Figma has "{space-3}". Changed in code; sync writes "{space-2}" to the contract and Figma.
    padding-left of root (size=md): the contract has "{space-3}", code has "{space-2}", Figma has "{space-3}". Changed in code; sync writes "{space-2}" to the contract and Figma.
```

`pnpm dsc sync --apply Badge` writes the change to the contract and redraws the five medium badges. If you change
something in Figma instead (for example, a badge's fill to a different variable), the same two commands write the
change to the stylesheet.

## 6. Make it yours

- Change `tokens.css`: the next sync writes a token's new value to its variable.
- Remove what you don't need: for each component, delete its folder in `src`, its line in `src/index.ts`, its contract
  and the contract's copy in `contracts/.base`, and its set in Figma. Remove a page before the components it is built
  from.
- Add a component: write `src/Name/Name.tsx` and `src/Name/Name.module.css`, then run
  `pnpm dsc generate src/Name/Name.tsx` and `pnpm dsc sync --apply Name`.
- Use it outside the repository: copy `starter/` to a separate folder and run `pnpm pack:beta` in the repository. In the copy,
  delete the `@dsc/cli` line from `package.json` and run `npm install -D /path/to/ds-contracts/beta/dsc-cli-0.1.0.tgz`
  instead. Then run `npx dsc` wherever this page says `pnpm dsc`.
