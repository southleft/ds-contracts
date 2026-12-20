// Makes the site in site/dist from the Markdown in the repository. A link that leads
// nowhere, on the way in or in the pages that come out, ends the build. So does private
// text in the public build, which is every build without SITE_DECISIONS=1.
//
//   SITE_URL         the site's address, once it has one: for the links a share or a search needs
//   SITE_DECISIONS   1 also makes the decision records' pages, the design's working notes and its full lists of limits.
//                    Not for a public address.
//   PLAYGROUND_DIST  the playground's build, where it is not playground/dist

import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build as bundle } from "esbuild";
import { EARLY, icon, mark } from "./header.mjs";
import { between, fixtureStyles } from "./home.mjs";
import { article, page, shared, trailer, walk } from "./layout.mjs";
import { escape, inline, parse, plain, relative, render, sections } from "./markdown.mjs";
import { CUTS, DECISIONS, DESIGN, GROUPS, HELD, LOCAL, NAV, NEXT, PAGES, PARTS, README } from "./pages.mjs";

const SITE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.dirname(SITE);
const DIST = path.join(SITE, "dist");
// Made here and put in place at the end: a build that fails leaves the last good site,
// and two at once (dev is running) do not read each other's half.
const OUT = path.join(SITE, "node_modules", `.dist-${process.pid}`);
const withRecords = process.env.SITE_DECISIONS === "1";

const read = (file) => readFileSync(path.join(ROOT, file), "utf8");
process.on("exit", () => rmSync(OUT, { recursive: true, force: true }));
const fail = (message) => {
  console.error(message);
  process.exit(1);
};

// ---------- Read every file, and say where each of its headings stands ----------

const records = !withRecords
  ? []
  : readdirSync(path.join(ROOT, DECISIONS))
      .filter((name) => name.endsWith(".md"))
      .sort()
      .map((name) => ({ src: `${DECISIONS}/${name}`, url: `decisions/${name.slice(0, -3)}/`, section: "decisions" }));

const source = { root: ROOT, dead: new Set(), problems: [], shown: new Set(["README.md", DESIGN, ...[...PAGES, ...records].map((p) => p.src), ...(withRecords ? [DECISIONS] : [])]) };
const open = (src) => parse(HELD.reduce((text, [file, words, instead, lists]) => (file === src && !(lists && withRecords) ? text.replace(words, instead) : text), read(src)), src, source);

/** Page by address: `title`, the `tokens` it shows, its `section`, and what its kind needs. */
const pages = new Map();
/** For each file: the page it begins on, and the page each heading stands on where that is another. */
const stands = new Map();
const add = (p) => pages.set(p.url, p).get(p.url);

for (const p of [...PAGES, ...records]) {
  const { tokens, title } = open(p.src);
  // The site's name is on every page already.
  const short = title.replaceAll("`", "").replace(/^DS Contracts: (.)/, (_, first) => first.toUpperCase());
  add({ ...p, title: short, tokens });
  stands.set(p.src, { url: p.url, at: new Map() });
}

/** Cuts tokens before each one `begins` says yes to. The first piece is what comes before them. */
function cut(tokens, begins) {
  const pieces = [[]];
  tokens.forEach((token, i) => {
    if (begins(token, i)) pieces.push([]);
    pieces.at(-1).push(token);
  });
  return pieces;
}
const ids = (tokens) => tokens.filter((t) => t.type === "heading_open").map((t) => t.attrGet("id"));

/** Headings so that the page's own title is the one h1, and the next under it h2. */
function leveled(tokens, keepsFirst) {
  const open = tokens.filter((t) => t.type === "heading_open");
  if (!open.length) return tokens;
  const first = keepsFirst ? 2 : 1;
  const by = Number(open[0].tag[1]) - first;
  for (const t of tokens) if (t.type.startsWith("heading_")) t.tag = `h${Math.max(1, Number(t.tag[1]) - by)}`;
  return tokens;
}

// The README: its opening, and its sections by name.
const readme = open("README.md");
const [above, ...parts] = cut(readme.tokens, (t) => t.type === "heading_open" && t.tag === "h2");
/** A picture written as HTML, alone or in a <p> of its own, is for GitHub, which shows it. The parser here reads no HTML, so it is a paragraph of its tags. */
const forGitHub = (t) => t?.type === "inline" && /^(<p\b[^>]*>\s*)?<picture\b[^>]*>[^]*<\/picture>(\s*<\/p>)?$/.test(t.content);
// The opening's is left out: the home page has that scene itself.
const opening = above.filter((t, i) => !forGitHub(above[i + t.nesting]));
const named = new Map(parts.map((tokens) => [plain(tokens[1]), tokens]));
for (const name of Object.keys(README)) if (!named.has(name)) fail(`README.md has no section "${name}". site/pages.mjs says where each of its sections stands.`);
for (const name of named.keys()) if (!(name in README)) fail(`README.md has a new section, "${name}". Say in site/pages.mjs, under README, which page it belongs to.`);
const section = (name) => named.get(name);
stands.set("README.md", { url: "", at: new Map([...named].flatMap(([name, tokens]) => ids(tokens).map((id) => [id, README[name]]))) });

// The design: one file, cut into pages.
const design = open(DESIGN);
let from = 0;
const starts = CUTS.map((c) => {
  const at = design.tokens.findIndex((t, i) => i >= from && t.type === "inline" && plain(t).startsWith(c.from) && ["heading_open", "paragraph_open"].includes(design.tokens[i - 1].type) && design.tokens[i - 1].level === 0);
  if (at < 0) fail(`${DESIGN} has no heading or paragraph that starts "${c.from}" after the ones before it. site/pages.mjs cuts it there.`);
  from = at + 1;
  return at - 1;
});
const status = design.tokens.slice(3, starts[0]);
stands.set(DESIGN, { url: CUTS[0].url, at: new Map() });
const pieces = CUTS.map((c, i) => {
  const tokens = design.tokens.slice(starts[i], starts[i + 1]);
  for (const id of ids(tokens)) stands.get(DESIGN).at.set(id, c.url);
  leveled(tokens, c.title && !c.over);
  if (c.over) tokens[1].children = parse(c.title, DESIGN, source).tokens[1].children;
  return { ...c, section: "how", tokens, title: c.title ?? plain(tokens[1]).replaceAll("`", ""), titled: !c.title || c.over };
});

const [overview, ...rest] = pieces;
const boxes = opening.filter((t) => t.type === "fence" && t.info === "mermaid");
const [purpose, ...more] = cut(overview.tokens, (t, i) => i > 0 && t.type === "heading_open" && t.tag === "h2");
add({ ...overview, tokens: [...boxes, ...purpose, ...section("What it looks like"), ...section("What it does"), ...more.flat()] });
add({ url: "limits/", title: "What it covers", section: "how", tokens: leveled(section("What it covers")), titled: true });
for (const p of rest) if (withRecords || !LOCAL.includes(p.group)) add(p.url === "how-it-works/stages/" ? { ...p, tokens: [...p.tokens.slice(0, 3), ...status, ...p.tokens.slice(3)] } : p);
pages.get("contributing/").tokens.push(...section("Where things are"));
const ways = section("Three ways to start");
add({ url: "start/", title: "What do you have?", section: "start", tokens: ways });
const tagline = plain(opening[4]);
/** The trailer: the README's picture that links to a video, and the line in italics under it. */
const film = (() => {
  const at = opening.findIndex((t) => t.type === "inline" && t.children.some((c) => c.type === "link_open" && /\.mp4$/.test(c.attrGet("href"))));
  const parts = opening[at]?.children ?? [];
  const src = parts.find((c) => c.type === "link_open")?.attrGet("href");
  const poster = parts.find((c) => c.type === "image")?.attrGet("src");
  const caption = opening.slice(at + 1).find((t) => t.type === "inline" && t.children[0]?.type === "em_open");
  if (at < 0 || !poster || !caption) fail("README.md's opening has no picture that links to the trailer's video, with a line in italics under it");
  return { src, poster, caption: plain(caption) };
})();
add({ url: "", title: `DS Contracts: ${tagline.charAt(0).toLowerCase()}${tagline.slice(1).replace(/\.$/, "")}`, tokens: opening.slice(3) });

/** Where a heading of a file stands on the site, or nothing where its page is not in this build. */
function place(src, hash) {
  if (src === DECISIONS) return { url: "decisions/", hash, title: "Decisions" };
  const { url, at } = stands.get(src);
  const id = decodeURIComponent(hash.slice(1));
  const to = at.get(id) ?? url;
  // The sections a page is made around have no heading of their own there.
  const bare = src === "README.md" && ["Three ways to start", "Install", "License", "Contributing"].includes(readme.headings.find((h) => h.id === id)?.text);
  return pages.has(to) && { url: to, hash: bare ? "" : hash, title: pages.get(to).title };
}
const html = (tokens, url, more) => render(tokens, { from: url, place, ...more });
// A picture written as HTML anywhere else would stand on a page, and in the search, as its tags.
const tagged = (tokens) => tokens?.some((t) => t.type === "inline" && t.children.some((c) => c.type === "text" && c.content.includes("<picture")));
const asTags = tagged([...opening, ...parts.flat()]) ? { src: "README.md" } : [...pages.values()].find((p) => tagged(p.tokens));
if (asTags) source.problems.push(`${asTags.src ?? DESIGN}: a <picture> written as HTML would be shown as its tags, because the site reads no HTML in a file. Only README.md may have one, above its first section, as a whole paragraph (a <p> around it is fine): the home page leaves it out.`);
if (source.problems.length) fail(source.problems.join("\n"));

// ---------- What is the same on every page ----------

const playground = process.env.PLAYGROUND_DIST ?? path.join(ROOT, "playground", "dist");
const playable = existsSync(playground);
if (playable) pages.set("playground/", { url: "playground/", title: "The playground" });
// The starter's gallery (0400): the playground's build draws it, as it runs the tool already, and this page holds it.
const gallery = playable && existsSync(path.join(playground, "gallery.html"));
if (gallery) pages.set("components/", { url: "components/", title: "Components", section: "components", tokens: [] });

// The site's scenes (site/hero): React and the stageshow kit, bundled into one script and one stylesheet.
const scene = await bundle({ entryPoints: [path.join(SITE, "hero", "scenes.tsx")], bundle: true, minify: true, write: false, format: "esm", target: "es2022", outdir: "hero", jsx: "automatic", loader: { ".svg": "dataurl" }, define: { "process.env.NODE_ENV": '"production"' }, logLevel: "warning" });
const sceneFile = (end) => scene.outputFiles.find((f) => f.path.endsWith(end)).text;

const files = {
  "scenes.js": sceneFile(".js"),
  "scenes.css": sceneFile(".css"),
  ...Object.fromEntries(["tokens.css", "header.css", "header.js", "site.js"].map((name) => [name, read(`site/assets/${name}`)])),
  "style.css": `${read("site/assets/style.css")}\n${fixtureStyles(read("fixtures/ui/src/Badge/Badge.module.css"), read("fixtures/ui/src/tokens.css"))}`,
};
const version = Object.fromEntries(Object.entries(files).map(([name, text]) => [name, createHash("sha256").update(text).digest("hex").slice(0, 8)]));
const address = process.env.SITE_URL ? `${process.env.SITE_URL.replace(/\/$/, "")}/` : "";
if (address && !/^https?:\/\/[^/]+\/$/.test(address)) fail(`SITE_URL is "${process.env.SITE_URL}". It is the address of the site's first page, such as https://example.com.`);
const nav = [...NAV.filter((item) => (item.key !== "playground" || playable) && (item.key !== "components" || gallery)), ...(withRecords ? [{ key: "decisions", label: "Decisions", url: "decisions/" }] : [])];
const frame = { nav, version, address, early: EARLY, trailer: film };

const description = (tokens) => {
  const at = tokens.findIndex((t) => t.type === "paragraph_open" && t.level === 0);
  const text = at < 0 ? "" : plain(tokens[at + 1]).replace(/\s+/g, " ");
  return text.length > 170 ? `${text.slice(0, text.lastIndexOf(" ", 167))}...` : text;
};

function write(file, text) {
  mkdirSync(path.dirname(path.join(OUT, file)), { recursive: true });
  writeFileSync(path.join(OUT, file), text);
}
const put = (p, body, more) => write(`${p.url}index.html`, page({ url: p.url, title: p.title, description: description(p.tokens), section: p.section, body, ...more }, frame));
rmSync(OUT, { recursive: true, force: true });

// ---------- Home, and the page that asks what you have ----------

/** The three ways, each with its words, its commands and its own page. */
const three = cut(ways, (t) => t.type === "heading_open" && t.tag === "h3").slice(1).map((tokens) => {
  const to = tokens.flatMap((t) => t.children ?? []).map((t) => t.meta && pages.get(place(t.meta.src, t.meta.hash).url)).find((p) => p?.have);
  if (!to) fail("README.md: a way to start has no link to its start page");
  const [about] = cut(tokens.slice(3), (t) => t.type === "fence");
  return { to, name: tokens[1].content, about, commands: tokens.filter((t) => t.type === "fence") };
});
const keyOf = (have) => (have.length > 1 ? "both" : have[0]);
/**
 * A place for a scene, which the scenes' script fills; the room is held for it meanwhile. On the home page it plays when
 * its way is chosen. On a page that is read while doing the work (`press`) it stands on what it ends with until it is
 * asked to play, and says under it whose Badge it shows: the page's own steps quote another project's output.
 * The script names the place a picture and says what it shows once the scene is in it: an empty box is no picture.
 */
const sceneOf = (have, press) => `<div class="stagebox"><div class="scene" data-way="${keyOf(have)}"${press ? " data-press" : ""} data-ss-fill></div>${press ? '<p class="seen">A short version of the steps below, run on the Badge component in the repository\'s <code>fixtures/ui</code>.</p>' : ""}</div>`;
const scenes = (url) => `<link rel="stylesheet" href="${relative(url, "assets/scenes.css")}?v=${version["scenes.css"]}">
<script type="module" src="${relative(url, "assets/scenes.js")}?v=${version["scenes.js"]}"></script>`;
const way = (url, { to, name, about, commands }) => `<li class="way"><div>${mark(...to.have)}<h2>${inline(name)}</h2>
${html(about, url)}<p><a class="btn primary" href="${relative(url, to.url)}">${escape(to.title)}${icon("arrow-right")}</a></p></div><div class="commands">${html(commands, url)}</div></li>`;
/**
 * The home page's three ways: a list to choose from, and one stage that plays the way chosen. The stage stands in
 * the chosen way's item, which the page's script moves it to; beside the list where there is room.
 */
const pick = () => `<div class="chooser"><ul>${three.map(({ to, name, about }, i) => {
  const key = keyOf(to.have);
  return `<li class="way${i ? "" : " on"}" data-key="${key}">
<h3><button type="button" aria-expanded="${!i}" aria-controls="way-${key}">${mark(...to.have)}<span>${inline(name)}</span></button></h3>
${i ? "" : sceneOf(to.have)}<div class="more" id="way-${key}"><div>${html(about, "")}<p><a class="go" href="${to.url}">${escape(to.title)}${icon("arrow-right")}</a></p></div></div></li>`;
}).join("\n")}</ul></div>`;
const legend = `<p class="legend">${mark()} The squares are code, contract and Figma. A filled square is one you already have.</p>`;

/** The README's picture of a contract: the words before it, and the contract as it is written there. */
const looks = section("What it looks like");
const example = looks.find((t) => t.type === "fence" && t.info === "json") ?? fail('README.md\'s "What it looks like" has no contract in a json block, which the home page shows');
const paragraphs = cut(opening.slice(6), (t) => t.type === "paragraph_open" && t.level === 0);
const paragraph = (start) => paragraphs.find((tokens) => tokens[1] && plain(tokens[1]).startsWith(start)) ?? fail(`README.md's opening has no paragraph that starts "${start}", which the home page shows`);
const covers = cut(section("What it covers").slice(3), (t) => t.type === "table_open" || t.type === "table_close");
const after = cut(covers[2].slice(1), (t) => t.type === "paragraph_open" && t.level === 0);
/** The rows of the table: what is covered, and what of it is kept in step. */
const kept = cut(covers[1], (t) => t.type === "tr_open").slice(2).map((row) => row.filter((t) => t.type === "inline"));
const coveredBy = (start) => after.find((tokens) => tokens[1] && plain(tokens[1]).startsWith(start)) ?? fail(`README.md's "What it covers" has no paragraph that starts "${start}", which the home page shows`);
const covered = (start) => html(coveredBy(start), "");
/** What is not kept in step, as one more entry of the list: its name, and the README's words for it. */
const stays = (() => {
  const [, name, rest] = /^\*\*(.+?):\*\*\s*([\s\S]*)$/.exec(coveredBy("Stays in code:")[1].content) ?? fail('The paragraph "Stays in code:" of README.md does not start with its name in bold, which the home page shows');
  return [name, rest[0].toUpperCase() + rest.slice(1)];
})();
/** The opening's first sentence is the problem. The rest, what a contract is, comes after the picture. */
const twice = plain(paragraph("If your design system has")[1]);
const lead = /^[^.]*\./.exec(twice)[0];
/** What it changes for a team: the README's four cases, each with the side its change starts from, and the paragraphs around them. */
const team = section("What it changes for your team");
const [said, cases = [], after2 = []] = cut(team.slice(3), (t) => t.type === "bullet_list_open" || t.type === "bullet_list_close");
const items = cut(cases, (t) => t.type === "list_item_open").slice(1).map((tokens) => /^\*\*(.+?)\*\*\s*([\s\S]*)$/.exec(tokens.find((t) => t.type === "inline").content));
const FROM = [["Figma to code", "figma"], ["Code to Figma", "code"], ["In CI", "code", "contract"], ["An audit", "code", "figma"]];
if (items.length !== FROM.length || items.some((m) => !m)) fail(`README.md's "What it changes for your team" has ${items.length} cases, each starting with words in bold. The home page shows ${FROM.length}.`);
const closing = cut(after2.slice(1), (t) => t.type === "paragraph_open" && t.level === 0).filter((tokens) => tokens.length);
const compared = section("How it compares");
if (compared[3]?.type !== "paragraph_open" || compared[6]?.type !== "table_open") fail('README.md\'s "How it compares" is no longer one paragraph and then a table, which the home page shows');
// What each case looks like where it happens, made of the repository's own files and the tool's own words.
const badge = (tone, more = "") => `<span class="fx fx-badge fx-md fx-${tone}${more}">${tone}</span>`;
/** The change the README reports, as a diff of the fixture's stylesheet: the line, its number, and the lines around it. */
const diff = (() => {
  const row = (kind, n, text) => `<span class="${kind}"><i>${n}</i><i>${{ del: "-", add: "+" }[kind]}</i>${escape(text)}</span>`;
  /** A file's lines that hold the md padding, each as it is and as sync leaves it. */
  const hunk = (file, shown, has) => {
    const rows = read(file).split("\n").flatMap((line, at) => (has.test(line) ? [row("del", at + 1, line), row("add", at + 1, line.replace("space-3", "space-2"))] : []));
    if (!rows.length) fail(`${file} has no line like ${has}, which the home page shows as a diff`);
    return `<div><p class="file">${shown}</p><pre>${rows.join("")}</pre></div>`;
  };
  // The two files the case names, in the order sync writes them.
  return hunk("starter/contracts/badge.contract.json", "contracts/badge.contract.json", /^ {8}"padding-(right|left)": "\{space-3\}"/) + hunk("fixtures/ui/src/Badge/Badge.module.css", "src/Badge/Badge.module.css", /padding: var\(--space-1\) var\(--space-3\);/);
})();
/** The README's report of that change: its first difference, and its count. */
const reported = (() => {
  const lines = (looks.find((t) => t.type === "fence" && t.info === "text") ?? fail('README.md\'s "What it looks like" has no report in a text block, which the home page shows')).content.trimEnd().split("\n");
  const facts = lines.indexOf("Facts");
  if (facts < 3) fail('The report in README.md\'s "What it looks like" has no "Facts" after its differences, which the home page shows');
  const shown = [["$ npx dsc status", " dim"], ...lines.slice(0, 3).map((text, i) => [text, i === 0 ? " dim" : ""]), ["    …", " dim"], [lines[facts], " dim"], ...lines.slice(facts + 1).map((text) => [text, ""])];
  // A value in quotes stays in one piece where the line breaks.
  return shown.map(([text, kind], n) => `<span class="line${kind}" style="--in:${/^ */.exec(text)[0].length + 2}ch;--n:${n}">${escape(text).replace(/&quot;[^&]*&quot;[.,;]?/g, (quoted) => `<span class="nb">${quoted}</span>`)}</span>`).join("");
})();
const SHOTS = [
  `<div class="shot diff">${diff}</div>`,
  `<div class="shot canvas"><div class="set"><span class="set-name">Badge</span>${badge("neutral")}${badge("info")}${badge("success")}<span class="new">${badge("danger")}<span class="tag">Tone=Danger</span></span></div></div>`,
  `<div class="shot checks"><p class="pr">Tighter badge padding <span>#214</span></p><ul><li class="bad"><span class="mark">✕</span><b>dsc check</b><span>1 component: 1 with differences (contracts and code only)</span></li><li><span class="mark">✓</span><b>build</b></li><li><span class="mark">✓</span><b>test</b></li></ul></div>`,
  `<div class="shot report"><pre>${reported}</pre></div>`,
];
/** The README's proof, with the ways of styling it names set apart as a list. */
const proof = (() => {
  const text = plain(closing.find((tokens) => tokens[1] && plain(tokens[1]).startsWith("Before this beta"))?.[1] ?? fail('README.md\'s "What it changes for your team" has no paragraph that starts "Before this beta", which the home page shows')).replace(/\s+/g, " ");
  const found = /^(.*?): ([^.]+)\. (.*)$/.exec(text) ?? fail('The paragraph "Before this beta" of README.md does not name the ways of styling after a colon in its first sentence, which the home page lists');
  return { first: `${found[1]}:`, ways: `${found[2]}.`, rest: found[3] };
})();
/**
 * Four of the starter's sets for the home page, each lifted from the gallery as the playground's build drew it, with the
 * tool's own line for it. The number is how large it is shown: a set is a picture here, the Components page has it whole.
 */
const SETS = [["switch", 0.95], ["person", 0.9], ["checkbox", 0.78], ["alert", 0.63]];
const board = (() => {
  if (!gallery) return "";
  const html = readFileSync(path.join(playground, "gallery.html"), "utf8");
  const one = ([id, zoom]) => {
    const from = html.indexOf(`<section class="gl-piece" id="${id}"`);
    if (from < 0) fail(`The gallery has no component "${id}", which the home page shows under "What it covers"`);
    const next = html.indexOf('<section class="gl-piece"', from + 1);
    const piece = html.slice(from, next < 0 ? undefined : next);
    const start = piece.indexOf('<div class="gl-drawn"');
    // The set ends where its own div is closed.
    const tags = /<\/?div\b/g;
    tags.lastIndex = start;
    let end = -1;
    for (let depth = 0, tag; end < 0 && (tag = tags.exec(piece)); ) {
      depth += tag[0] === "<div" ? 1 : -1;
      if (!depth) end = piece.indexOf(">", tag.index) + 1;
    }
    const name = /<h3[^>]*>([^<]+)<\/h3>/.exec(piece)?.[1];
    const facts = /<span class="gl-facts"><b>[^<]*<\/b>(.*?)<\/span>/s.exec(piece)?.[1].replace(/<!-- -->/g, "").trim();
    if (start < 0 || end < 0 || !name || !facts) fail(`The gallery's "${id}" has no drawn set, name or status line where the home page looks for them`);
    return `<li><a href="components/#${id}"><div class="ground" aria-hidden="true">${piece.slice(start, end).replace(/ style="zoom:[^"]*"/, ` style="zoom:${zoom}"`)}</div><p><b>${name}</b><span>${facts}</span></p></a></li>`;
  };
  const css = `playground/gallery.css?v=${createHash("sha256").update(readFileSync(path.join(playground, "gallery.css"))).digest("hex").slice(0, 8)}`;
  return `<div class="board"><link rel="stylesheet" href="${css}">
<ul>${SETS.map(one).join("")}</ul>
<p>These Figma sets were drawn from their contracts by a stand-in for Figma, the simulator that the tool's tests use. <a class="go" href="components/">All twenty components${icon("arrow-right")}</a></p></div>`;
})();
/** README.md's own line for the playground, which closes the page beside the opening's two actions. */
const last = (() => {
  const line = opening.map((t) => (t.type === "inline" ? plain(t) : "")).find((text) => text.includes("Try the playground"));
  const said = /Try the playground: (.+)$/.exec((line ?? "").replace(/\s+/g, " "))?.[1] ?? fail('README.md\'s opening has no line "Try the playground: ...", which the home page closes on');
  return said[0].toUpperCase() + said.slice(1);
})();
const onward = [["guide/", "Install the tool and sync five of your own components."], ["format/", "Every field, rule and value in a contract, described independently of the tool."], ["how-it-works/", "How the tool reads, compares, merges and writes."], ["contributing/", "Run the tests, make a change, or report a component set that looks wrong."]];

/** The page's two actions, at its top and at its foot. */
const actions = `<p class="actions">${playable ? `<a class="btn primary big" href="playground/#badge/padding">Try it in the playground</a> ` : ""}<a class="btn big${playable ? "" : " primary"}" href="start/">Start with what you have</a></p>`;
put(
  pages.get(""),
  `<div class="home">
<section class="opening">
<h1>${escape(tagline)}</h1>
<p class="lead">${escape(lead)}</p>
${actions}
<link rel="stylesheet" href="assets/scenes.css?v=${version["scenes.css"]}">
<div class="stagebox big"><div class="scene" id="hero-demo" data-ss-fill aria-label="A designer changes the Badge's padding in Figma, and dsc sync writes it into the stylesheet. An engineer changes it back in code, and dsc sync redraws the set in Figma."></div></div>
<script type="module" src="assets/scenes.js?v=${version["scenes.js"]}"></script>
</section>
<section class="between">
<div class="heads"><h2>What a contract is</h2>
<p>${escape(twice.slice(lead.length).trim())}</p></div>
${between({ tsx: read("fixtures/ui/src/Badge/Badge.tsx"), css: read("fixtures/ui/src/Badge/Badge.module.css"), tokens: read("fixtures/ui/src/tokens.css"), contract: example.content.trimEnd() })}
<div class="note">${html(looks.slice(3, 6), "")}</div>
<div class="then">${html(paragraph("Change the code, the contract"), "")}${html(paragraph("The format is a candidate"), "")}</div>
</section>
<section class="team">
<div class="heads"><h2>${escape(plain(team[1]))}</h2>
${html(said, "")}</div>
<ul>${items.map(([, title, rest], i) => `<li><div aria-hidden="true">${SHOTS[i]}</div><p class="from">${mark(...FROM[i].slice(1))} ${FROM[i][0]}</p><h3>${inline(title)}</h3><p>${inline(rest.replace(/\s+/g, " "))}</p></li>`).join("\n")}</ul>
<div class="stays">${html(closing.find((tokens) => tokens[1] && plain(tokens[1]).startsWith("Designers keep working")) ?? fail('README.md\'s "What it changes for your team" has no paragraph that starts "Designers keep working", which the home page shows'), "")}</div>
</section>
<section class="film" id="trailer">
<div class="heads"><h2>Watch the trailer</h2>
<p>${escape(film.caption)}</p></div>
<div class="reel">${trailer(film, film.src.endsWith(PARTS.file) ? PARTS.at : [])}</div>
</section>
<section class="proof">
<div><p class="first">${escape(proof.first)} <span>${escape(proof.ways)}</span></p>
<p>${escape(proof.rest)}</p></div>
</section>
<section class="covers">
<div class="heads"><h2>What it covers</h2>
${html(covers[0], "")}</div>
<div class="shown${board ? "" : " alone"}"><div><h3>${escape(plain(covers[1].filter((t) => t.type === "inline")[1]))}</h3>
<dl class="kept">${kept.map(([name, what]) => `<div><dt>${escape(plain(name))}</dt><dd>${inline(what.content)}</dd></div>`).join("")}<div class="out"><dt>${escape(stays[0])}</dt><dd>${inline(stays[1])}</dd></div></dl></div>
${board}</div>
<div class="yours">${covered("When a change in Figma wins")}<p><a class="go" href="limits/">More on what it covers, and how to get a good result${icon("arrow-right")}</a></p></div>
</section>
<section class="compare">
<div class="heads"><h2>${escape(plain(compared[1]))}</h2>
${html(compared.slice(3, 6), "")}</div>
${html(compared.slice(6), "")}
</section>
<section class="ways">
<div class="heads"><h2>Three ways to start</h2>
<div>${legend}<p class="neither">Have neither? <a class="go" href="start/starter/">Use the starter${icon("arrow-right")}</a></p></div></div>
${pick()}
</section>
<section class="onward">
<h2>Where to go next</h2>
<ul>${onward.map(([url, why]) => `<li><a href="${url}"><b>${escape(pages.get(url).title)}${icon("arrow-right")}</b><span>${why}</span></a></li>`).join("")}</ul>
</section>${playable ? `
<section class="last">
<p>${escape(last)}</p>
${actions}
</section>` : ""}
</div>`,
);

put(
  pages.get("start/"),
  `<div class="home choose">
<h1>What do you have?</h1>
${legend}
<ul class="ways">${three.map((one) => way("start/", one)).join("\n")}</ul>
<p>Have neither? <a href="starter/">Use the starter</a>: the playground's twenty components with their contracts, ready to be drawn into your own Figma file.</p>
<p>Read <a href="../limits/">what it covers</a> before you run the tool on a library you care about.</p>
</div>`,
  { description: "Start from code, from a Figma library, or from both. Each has a page that goes step by step." },
);

// ---------- One page for each file, and for each piece of the design ----------

const how = [...pages.values()].filter((p) => p.section === "how");
const groups = GROUPS.map((name) => ({ name, pages: how.filter((p) => (p.group ?? "") === name) })).filter((g) => g.pages.length);
const inOrder = groups.flatMap((g) => g.pages);
const note = `<p class="note">A four-digit number such as 0057 refers to one of the project's decision records. Those are working notes and are not on this site.</p>\n`;

/** The sections under a page made by hand: its headings, for the list beside it. */
const headingsOf = (tokens) => tokens.flatMap((t, i) => (t.type === "heading_open" ? [{ level: Number(t.tag[1]), id: t.attrGet("id"), text: plain(tokens[i + 1]) }] : []));

for (const p of pages.values()) {
  if (["", "start/", "playground/", "components/"].includes(p.url)) continue;
  const headings = headingsOf(p.tokens);
  const title = p.section === "how" && !p.titled ? `<h1>${escape(p.title)}</h1>\n` : "";
  let words = title + html(p.tokens, p.url, { walk: p.walk });
  if (p.tokens.some((t) => t.meta?.decision)) words += note;
  // A way's own scene stands under the page's opening words, which say where the page takes you: the walk, seen once.
  if (p.walk && p.have?.length) {
    const at = words.indexOf("<h2");
    if (at < 0) fail(`${p.src}: no heading ("## ...") to put the page's scene before`);
    words = `${words.slice(0, at)}${sceneOf(p.have, true)}\n${scenes(p.url)}\n${words.slice(at)}`;
  }
  if (p.walk) {
    const next = NEXT.map(([to, why, name]) => [to, name ?? pages.get(to)?.title, why]).filter(([, name]) => name);
    put(p, walk({ url: p.url, html: words, headings, have: p.have, others: p.have ? PAGES.filter((o) => o.have && o.url !== p.url).map((o) => pages.get(o.url)) : [], next }));
    continue;
  }
  if (p.url === CUTS[0].url) {
    // Links from before the design was cut still find their section.
    const moved = Object.fromEntries([...stands.get(DESIGN).at].filter(([, url]) => url !== p.url && pages.has(url)).map(([id, url]) => [id, relative(p.url, url)]));
    words += `<script type="application/json" id="moved">${JSON.stringify(moved)}</script>\n`;
  }
  const list = p.section === "how" ? inOrder : records.map((r) => pages.get(r.url));
  const at = list.indexOf(p);
  if (p.section === "decisions") words = `<p class="up"><a href="../">All decisions</a></p>\n${words}`;
  put(p, article({ url: p.url, html: words, headings, groups: p.section === "how" ? groups : [], before: list[at - 1], after: at < 0 ? undefined : list[at + 1] }));
}

if (withRecords) {
  const rows = records.map(({ src, url }) => {
    const p = pages.get(url);
    const [, number, title] = /^(\d{4})[.:]?\s*(.*)$/.exec(p.tokens[1].content) ?? fail(`${src}: its first heading does not start with a number`);
    const date = /^Date:\s*(\d{4}-\d{2}-\d{2})/m.exec(read(src))?.[1] ?? "";
    return `<li><a href="${relative("decisions/", url)}"><span class="number">${number}</span><span class="title">${inline(title)}</span></a>${date ? `<time datetime="${date}">${date}</time>` : ""}</li>`;
  });
  put(
    { url: "decisions/", title: "Decisions", section: "decisions", tokens: [] },
    `<div class="layout"><div class="prose">
<h1>Decisions</h1>
<p>${records.length} numbered records, one for each decision. A record says what was seen, what was decided and what it does not do.</p>
<p class="filter" hidden><label for="filter">Filter by number or words</label> <input type="search" id="filter" autocomplete="off"> <span id="shown" role="status"></span></p>
<ol class="records">
${rows.join("\n")}
</ol>
</div></div>`,
    { description: "Numbered records of each decision." },
  );
}

if (gallery) {
  // By what is in them, as the site's own assets are: a browser that has an older gallery asks again. The script takes its data by the same mark.
  const mark = (name) => `../playground/${name}?v=${createHash("sha256").update(readFileSync(path.join(playground, name))).update(readFileSync(path.join(playground, "gallery.json"))).digest("hex").slice(0, 8)}`;
  put(
    pages.get("components/"),
    `<div class="layout gallery-page"><div>
<h1>Components</h1>
<p class="lead">These are the twenty React components in the starter, each with its contract. The playground uses the same components, and you can clone them and use them. Each one is shown live, variant by variant, next to the Figma set drawn from its contract and the contract itself. To draw them in your own Figma file, <a href="../start/starter/">use the starter</a>.</p>
<link rel="stylesheet" href="${mark("gallery.css")}">
<div id="gallery">${readFileSync(path.join(playground, "gallery.html"), "utf8")}</div>
<script type="module" src="${mark("gallery.js")}"></script>
</div></div>`,
    { description: "The starter's twenty components, live in every variant, beside their Figma sets and their contracts." },
  );
}

write(
  "404.html",
  page(
    {
      url: "",
      title: "No page here",
      description: "This address leads to no page of DS Contracts.",
      absolute: true,
      body: `<div class="layout"><div class="prose lost">
<p class="big-mark">${mark()}</p>
<h1>Page not found</h1>
<p>The page may have moved, or the address may have a typo. Search the documentation with <kbd>/</kbd>, or go to one of these pages:</p>
<ul>${[["", "Home"], ...nav.map((item) => [item.url, item.label]), ["limits/", "What it covers"]].map(([url, name]) => `<li><a href="/${url}">${name}</a></li>`).join("")}</ul>
</div></div>`,
    },
    frame,
  ),
);

// ---------- Search, styles, fonts, playground, and what Cloudflare Pages reads ----------

const main = new Set(["start/", "guide/", "format/", "how-it-works/", "limits/", "contributing/"]);
const searchable = [...pages.values()].filter((p) => p.tokens).flatMap((p) =>
  sections(p.tokens).map((s, i) => ({ u: s.id && !["", "start/"].includes(p.url) ? `${p.url}#${s.id}` : p.url, t: p.title, h: s.heading === p.title ? "" : s.heading, x: s.text, ...(i === 0 && main.has(p.url) && { m: 1 }), ...((p.section === "decisions" || LOCAL.includes(p.group)) && { w: 0.5 }) })),
);
write("assets/search-index.js", `window.dscSearch=${JSON.stringify(searchable).replaceAll("<", "\\u003c")};\n`);
for (const [name, text] of Object.entries(files)) write(`assets/${name}`, text);
const modules = path.join(SITE, "node_modules");
for (const [from, to] of [
  ["inter-ui/Inter (web latin)/Inter-roman.var.woff2", "inter.woff2"],
  ["@fontsource-variable/geist/files/geist-latin-wght-normal.woff2", "geist.woff2"],
  ["@fontsource-variable/geist/files/geist-latin-wght-italic.woff2", "geist-italic.woff2"],
  ["@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2", "geist-mono.woff2"],
]) cpSync(path.join(modules, from), path.join(OUT, "assets", "fonts", to));
if (playable) {
  cpSync(playground, path.join(OUT, "playground"), { recursive: true });
  // The playground's page is the playground's own build. Here it gets what every other page says of itself where it is shared.
  const shell = readFileSync(path.join(OUT, "playground", "index.html"), "utf8");
  const about = /<meta name="description" content="([^"]*)">/.exec(shell)?.[1];
  if (!about || !shell.includes('<link rel="icon"')) fail("The playground's page has no description or no icon link, so the lines a shared page needs cannot be put into it");
  const said = about.replace(/&(quot|lt|gt|amp);/g, (_, name) => ({ quot: '"', lt: "<", gt: ">", amp: "&" })[name]);
  write("playground/index.html", shell.replace('<link rel="icon"', () => `${shared({ url: "playground/", title: "Playground", description: said }, frame)}<link rel="icon"`));
}

// No address matches two rules that say the same thing: Cloudflare would join their values.
const forever = "  Cache-Control: public, max-age=31536000, immutable";
write(
  "_headers",
  `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
${Object.keys(files).map((name) => `/assets/${name}\n${forever}`).join("\n")}
/assets/fonts/*
${forever}
/assets/search-index.js
  Cache-Control: public, max-age=300
`,
);

// ---------- Every link of every page leads somewhere ----------

const problems = [];
const list = (dir, skip = []) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return skip.includes(entry.name) ? [] : entry.isDirectory() ? list(full, skip) : [full];
  });
const made = list(OUT, ["playground"]).filter((file) => file.endsWith(".html"));
const idsIn = new Map(made.map((file) => [file, [...readFileSync(file, "utf8").matchAll(/\sid="([^"]*)"/g)].map((m) => m[1])]));
for (const file of made) {
  const name = path.relative(OUT, file);
  const own = idsIn.get(file);
  if (new Set(own).size < own.length) problems.push(`${name}: the id "${own.find((id, i) => own.indexOf(id) < i)}" is there twice`);
  for (const [, value] of readFileSync(file, "utf8").matchAll(/\s(?:href|src|poster)="([^"]*)"/g)) {
    if (/^[a-z][a-z0-9+.-]*:/i.test(value)) continue;
    const [way, hash] = value.replaceAll("&amp;", "&").split("#");
    const bare = decodeURI(way.replace(/\?.*$/, ""));
    let target = !bare ? file : bare.startsWith("/") ? path.join(OUT, bare) : path.resolve(path.dirname(file), bare);
    if (existsSync(target) && statSync(target).isDirectory()) target = path.join(target, "index.html");
    if (!existsSync(target)) problems.push(`${name}: "${value}" leads to no file`);
    else if (hash && idsIn.has(target) && !idsIn.get(target).includes(decodeURIComponent(hash).replaceAll('"', "&quot;"))) problems.push(`${name}: "${value}" leads to no heading`);
  }
}

// ---------- Nothing private in the public build ----------

if (!withRecords) {
  const key = /\/design\/([A-Za-z0-9]+)/.exec(JSON.parse(read("fixtures/ui/dsc.config.json")).figma?.file ?? "")?.[1];
  if (!key) problems.push("fixtures/ui/dsc.config.json names no Figma file, so the build cannot look for its key");
  const titles = readdirSync(path.join(ROOT, DECISIONS)).filter((name) => /^\d{4}-.*\.md$/.test(name)).map((name) => name.slice(0, -3));
  // A list can come back on a page of its own, or by its words on another: the start of each piece is looked for.
  const left = pieces.filter((p) => LOCAL.includes(p.group));
  const begins = left.flatMap((p) => sections(p.tokens).map((s) => s.text.slice(0, 80)).filter((text) => text.length === 80));
  for (const s of searchable) if (/Named gaps|Known limits|Not checked anywhere yet/.test(`${s.t} ${s.h} ${s.x}`) || begins.some((text) => s.x.includes(text))) problems.push(`${s.u}: holds words of the working notes or of a list of limits, or names one. The public build may not.`);
  for (const file of list(OUT)) {
    const name = path.relative(OUT, file);
    if (name.startsWith("decisions") || /^(limits\/(?!index\.html)|how-it-works\/(settled|stages|calls))/.test(name) || left.some((p) => name.startsWith(p.url))) problems.push(`${name}: a page of working notes or of a list of limits is in the public build`);
    const text = readFileSync(file, "latin1");
    for (const [what, found] of [
      ["a folder of somebody's machine (/Users/)", text.includes("/Users/")],
      ["a folder of the owner's (~/ds-contracts)", text.includes("~/ds-contracts")],
      ["the key of the project's Figma file", key && text.includes(key)],
      ["the name of a decision record's file", titles.some((title) => text.includes(title))],
    ]) if (found) problems.push(`${name}: holds ${what}. The public build may not.`);
  }
}
if (problems.length) fail(problems.join("\n"));
rmSync(DIST, { recursive: true, force: true, maxRetries: 5 });
renameSync(OUT, DIST);

// ---------- What was made ----------

const lines = list(SITE, ["node_modules", "dist", ".board", ".DS_Store", "kit"]).reduce((sum, file) => sum + readFileSync(file, "utf8").replace(/\n$/, "").split("\n").length, 0);
console.log(`site/dist: ${made.length} pages, every link checked. ${withRecords ? "With the decision records: not for a public address" : "Public: no decision record, no working notes, no list of limits, no private text"}`);
if (source.dead.size) console.log(`Shown as plain text, since they lead nowhere in docs/ (site/pages.mjs lists them):\n  ${[...source.dead].join("\n  ")}`);
console.log(playable ? "Playground: copied to site/dist/playground" : "Playground: no playground/dist, so no Playground entry");
console.log(`Address: ${address || "none (SITE_URL is not set), so no canonical links"}`);
console.log(`site: ${lines} lines of source`);
