// The home page's picture of a contract: the fixture's Badge in its own files on one side, its
// Figma set on the other, and the README's contract between them. Each fact a visitor can point
// at is found in all three by its text, so the picture cannot show what the files do not say.

import highlight from "highlight.js/lib/common";
import { mark } from "./header.mjs";

const TONES = ["neutral", "info", "success", "warning", "danger"];

/** What is pointed at, in the order the picture has them: a short name, and the words said for it. */
export const FACTS = [
  ["size", "A prop", "<code>size</code> in code, the Size property in Figma."],
  ["pad", "A value", 'The token <code class="tok">space-3</code> in the stylesheet, the variable <code class="tok">space-3</code> in Figma.'],
  ["fill", "A color", "The token <code>color-neutral-bg</code>, the same on both sides."],
  ["sm", "A variant", "<code>when</code> lists only what the small size changes from the default."],
];
/** The one shown before a script runs, and where the picture comes to rest. */
export const REST = "pad";

const SIGNS = { "&quot;": '"', "&amp;": "&", "&lt;": "<", "&gt;": ">", "&#x27;": "'" };

/** A line of highlighted code with `key` set apart, also where the highlighter has cut it into pieces. Nothing where it is not there. */
function apart(html, key) {
  // The line's text, and where each of its letters stands in the markup.
  const at = [];
  let text = "";
  for (let i = 0; i < html.length; i += 1) {
    if (html[i] === "<") i = html.indexOf(">", i);
    else {
      const end = html[i] === "&" ? html.indexOf(";", i) : i;
      text += html[i] === "&" ? (SIGNS[html.slice(i, end + 1)] ?? "?") : html[i];
      at.push([i, end + 1]);
      i = end;
    }
  }
  const from = text.indexOf(key);
  if (from < 0) return undefined;
  const start = at[from][0];
  let end = at[from + key.length - 1][1];
  // A piece that begins among the words ends with them.
  const pieces = html.slice(start, end);
  const open = (pieces.match(/<span/g) ?? []).length - (pieces.match(/<\/span>/g) ?? []).length;
  if (open < 0) return undefined;
  for (let n = 0; n < open; n += 1) {
    if (!html.startsWith("</span>", end)) return undefined;
    end += "</span>".length;
  }
  return `${html.slice(0, start)}<b>${html.slice(start, end)}</b>${html.slice(end)}`;
}

/**
 * Code as rows. `marks` are [fact, a line of it, the words in that line to set apart, the line the
 * fact ends on]. With `press` the lines of a fact are one button. `near` are [fact, a line that stands
 * with it]: the rule a declaration is in, shown with the fact where the picture has room for one fact alone.
 */
function rows(code, language, marks, { press = false, file, near = [] } = {}) {
  const raw = code.split("\n");
  const lines = highlight.highlight(code, { language }).value.split("\n");
  const at = raw.map(() => []);
  for (const [fact, from, key, to] of marks) {
    const start = raw.findIndex((line) => from.test(line));
    const end = to ? raw.findIndex((line, i) => i >= start && to.test(line)) : start;
    if (start < 0 || end < 0) throw new Error(`site/home.mjs: ${file} has no line like ${from}${to ? ` to ${to}` : ""}, which the home page points at`);
    for (let i = start; i <= end; i += 1) at[i].push(fact);
    if (key) lines[start] = apart(lines[start], key) ?? (() => { throw new Error(`site/home.mjs: the line ${from} of ${file} does not show "${key}"`); })();
  }
  const beside = raw.map(() => []);
  for (const [fact, pattern] of near) {
    const line = raw.findIndex((one) => pattern.test(one));
    if (line < 0) throw new Error(`site/home.mjs: ${file} has no line like ${pattern}, which the home page shows beside a fact`);
    beside[line].push(fact);
  }
  const row = (html, i) => `<span class="row"${at[i].length ? ` data-f="${at[i].join(" ")}"` : ""}${beside[i].length ? ` data-near="${beside[i].join(" ")}"` : ""} style="--in:${/^ */.exec(raw[i])[0].length + 2}ch">${html || " "}</span>`;
  let out = "";
  for (let i = 0; i < raw.length; i += 1) {
    const fact = press && at[i][0];
    if (!fact) out += row(lines[i], i);
    else {
      let end = i;
      while (at[end + 1]?.[0] === fact) end += 1;
      out += `<button type="button" class="fact" data-f="${fact}" aria-pressed="${fact === REST}">${lines.slice(i, end + 1).map((html, n) => row(html, i + n)).join("")}</button>`;
      i = end;
    }
  }
  return `<pre><code class="language-${language}">${out}</code></pre>`;
}

const SIDES = { code: "code", contract: "the contract", figma: "Figma" };

/** `tsx`, `css` and `tokens` are the fixture's files as they are; `contract` is the README's excerpt, as text. */
export function between({ tsx, css, tokens, contract }) {
  const need = (found, what) => found ?? (() => { throw new Error(`site/home.mjs: fixtures/ui has no ${what}, which the home page shows`); })();
  const piece = (source, pattern, what) => need(pattern.exec(source)?.[0], what);
  const worth = (token) => need(new RegExp(`--${token}:\\s*([^;]+);`).exec(tokens)?.[1], `token --${token}`);
  const script = [piece(tsx, /export type BadgeSize[^\n]*/, "BadgeSize type"), "", piece(tsx, /export interface BadgeProps \{[^}]*\}/, "BadgeProps")].join("\n");
  const sheet = [piece(css, /\.sm \{[^}]*\}/, ".sm rule"), "", piece(css, /\.md \{[^}]*\}/, ".md rule"), "", piece(css, /\.neutral \{[^}]*\}/, ".neutral rule")].join("\n");
  const badge = (tone, size) => `<span class="fx-badge fx-${size} fx-${tone}">${tone}</span>`;
  const column = (size) => `<div class="kit-col">${TONES.map((tone) => (tone === "neutral" ? `<span class="pick" data-pick="${size}">${badge(tone, size)}</span>` : badge(tone, size))).join("")}</div>`;
  /** A value of the selected variant: the md one, and the sm one where `sm` is pointed at. */
  const value = (md, sm = md) => (md === sm ? md : `<span class="at-md">${md}</span><span class="at-sm">${sm}</span>`);
  const px = (token) => worth(token).replace("px", "");
  const bound = (token) => `<span class="var">${token}</span> <span class="px">${px(token)}</span>`;
  const side = (name, title, inside) => `<figure class="pane" data-side="${name}">
<figcaption>${mark(name)}${title}</figcaption>
${inside}
</figure>`;
  const file = (name) => `<p class="file">${name}</p>`;
  const rest = FACTS.find(([fact]) => fact === REST);
  // The change a visitor can make here is the one the opening scene plays: the md padding, from space-3 to space-2 and back.
  // What sync prints for it was read from the tool, run on the fixture against the project's stand-in for Figma, from each side.
  const line = css.split("\n").findIndex((one) => /padding: var\(--space-1\) var\(--space-3\)/.test(one)) + 1;
  const told = {
    facts: Object.fromEntries(FACTS.map(([fact, , said]) => [fact, said])),
    prompt: "~/ui $",
    command: "npx dsc sync --apply",
    head: ["Written", "  Badge"],
    wrote: {
      contract: "    wrote contracts/badge.contract.json",
      code: `    src/Badge/Badge.module.css: now uses --space-{to} in place of --space-{from} (line ${line})`,
      figma: `    Figma: draw or change the look of ${TONES.length} variants`,
    },
    end: "1 component: all in agreement",
    worth: { 2: px("space-2"), 3: px("space-3") },
  };
  return `<div class="facts"><div class="tabs" role="group" aria-label="What to highlight in the three panes">${FACTS.map(([fact, name]) => `<button type="button" class="tab" data-f="${fact}" aria-pressed="${fact === REST}">${name}</button>`).join("")}</div>
<p class="said" id="said">${rest[2]}</p></div>
<div class="trio" data-on="${REST}">
${side("code", "React component", `${file("src/Badge/Badge.tsx")}
${rows(script, "typescript", [["size", /export type BadgeSize/, "BadgeSize"], ["size", /^\s*size\?: BadgeSize/, "size"]], { file: "Badge.tsx", near: [["size", /export interface BadgeProps \{/]] })}
${file("src/Badge/Badge.module.css")}
${rows(sheet, "css", [["sm", /^\.sm \{/], ["sm", /padding: 0 var\(--space-2\)/, "0"], ["pad", /padding: var\(--space-1\) var\(--space-3\)/, "--space-3"], ["fill", /background-color: var\(--color-neutral-bg\)/, "--color-neutral-bg"]], { file: "Badge.module.css", near: [["pad", /^\.md \{/], ["fill", /^\.neutral \{/]] })}`)}
${side("contract", "Contract", `${file("contracts/badge.contract.json")}
${rows(contract, "json", [["size", /"name": "size"/, "size", /"code": \{ "prop": "size" \}/], ["pad", /"padding-right": "\{space-3\}"/, "{space-3}"], ["fill", /"background-color": "\{color-neutral-bg\}"/, "{color-neutral-bg}"], ["sm", /"if": \{ "size": "sm" \}/, "0px"]], { press: true, file: "the README's contract", near: [["pad", /"styles": \{/], ["fill", /"styles": \{/], ["sm", /"when": \[/]] })}`)}
${side("figma", "Figma component set", `<div class="canvas"><div class="fx kit"><span class="kit-name">Badge</span>${column("sm")}${column("md")}</div></div>
<dl class="layer">
<div data-f="size sm"><dt>Size</dt><dd><span class="var">${value("md", "sm")}</span></dd></div>
<div data-f="pad"><dt>Horizontal padding</dt><dd>${value(bound("space-3"), bound("space-2"))}</dd></div>
<div data-f="sm"><dt>Vertical padding</dt><dd>${value(bound("space-1"), '<span class="px">0</span>')}</dd></div>
<div data-f="fill"><dt>Fill</dt><dd><i class="swatch" style="background:${worth("color-neutral-bg")}"></i><span class="var">color-neutral-bg</span></dd></div>
</dl>`)}
<div class="cmdline">
<dl class="now" aria-hidden="true">${[["code", "Code", "--space-3"], ["contract", "Contract", "{space-3}"], ["figma", "Figma", "space-3"]].map(([side, name, has]) => `<div data-side="${side}"><dt>${mark(side)}${name}</dt><dd>${has}</dd></div>`).join("")}</dl>
<pre class="out" id="run"><span class="cmd"><i>${told.prompt}</i> npx dsc status</span><span class="ok">${told.end}</span></pre>
<div class="change" hidden><span>Change the padding in</span>${Object.entries(SIDES).map(([name, said]) => `<button type="button" data-from="${name}">${mark(name)}${said}</button>`).join("")}</div>
</div>
</div>
<p class="files" hidden><button type="button" class="go" aria-pressed="false">Show the whole files</button></p>
<script type="application/json" id="facts">${JSON.stringify(told).replaceAll("<", "\\u003c")}</script>`;
}

/** The fixture's own stylesheet for the picture: its class names get a prefix, its tokens a box to live in. */
export const fixtureStyles = (css, tokens) =>
  `/* fixtures/ui: the Badge and the tokens, as they are there */\n.fx {${/:root \{([^}]*)\}/.exec(tokens)[1]}}\n${css.replace(/\.([a-z][a-z-]*)(?=[\s:{])/g, ".fx-$1")}`;
