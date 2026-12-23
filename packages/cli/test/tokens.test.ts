// The values of tokens (0161), over the whole command, against the stand-in for Figma: a value changed in code, in Figma, in both, and in a dark look.
import { execFileSync } from "node:child_process";
import { chmodSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { CodeTokens, FigmaVariable } from "@dsc/core";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { loadConfig, shut } from "../src/config";
import { holdTokens, type Holding } from "../src/tokens";
import { follow } from "../../core/test/sim";
import { change, contract, file, run, simFigma, withFigma } from "./run";
import { cleanup, scratch } from "./scratch";

afterAll(cleanup);
const CSS = "src/tokens.css";
const hex = (text: string) => ({ r: parseInt(text.slice(1, 3), 16) / 255, g: parseInt(text.slice(3, 5), 16) / 255, b: parseInt(text.slice(5, 7), 16) / 255, a: 1 });
/** A variable of the tool's own collection: what it is at rest, then in Dark. */
const variable = (name: string, ...values: string[]): FigmaVariable => ({ id: `own:${name}`, name, type: "COLOR", collection: "Tokens", modes: values.map((value, n) => ({ name: ["Mode 1", "Dark"][n]!, value: hex(value) })) });
/** What a page has for some colors, as the browser gives them. */
const page = (colors: Record<string, string>): CodeTokens => ({ default: Object.fromEntries(Object.entries(colors).map(([token, text]) => [token, { type: "color", marker: "", resolved: `rgb(${[1, 3, 5].map((n) => parseInt(text.slice(n, n + 2), 16)).join(", ")})` }])) });
/** holdTokens with no browser: a stylesheet's text, and what the one page there is has for each token. */
const hold = (dir: string, text: string, soft: string, over: Partial<Holding> = {}) => {
  writeFileSync(path.join(dir, CSS), text);
  return holdTokens({ config: loadConfig(dir), used: new Map([["soft", new Set(["background-color"])]]), code: page({ soft }), file: { variables: [variable("soft", soft)], fonts: {} }, sets: [], made: new Set(), given: new Set(), lacking: {}, still: [], mode: "status", whole: false, retry: async () => undefined, ...over });
};

describe("a token's value (0161)", () => {
  const dir = scratch();
  withFigma(dir);
  const figma = simFigma();
  const go = (args: string) => run(dir, args, figma.link);
  const at = (name: string, mode = 0) => figma.file.variables.find((one) => one.name === name)!.modes![mode]!;
  const base = () => JSON.parse(file(dir, "contracts/.base/tokens.json")).tokens as Record<string, Record<string, string>>;

  it("is recorded by the run that makes the variables", async () => {
    await go("generate src/Badge/Badge.tsx src/Button/Button.tsx");
    expect((await go("sync --apply")).code).toBe(0);
    expect([base()["color-info-bg"], base()["space-1"]]).toEqual([{ default: "#eff6ff" }, { default: "4px" }]);
    const status = await go("status");
    expect([status.code, status.text.includes("Tokens")]).toEqual([0, false]);
  });

  it("changed in code goes to the variable, and changed in Figma to the stylesheet, in the unit it has there", async () => {
    change(dir, CSS, "--color-info-bg: #eff6ff", "--color-info-bg: #e0f2fe");
    change(dir, CSS, "--space-1: 4px", "--space-1: 0.25rem");
    expect((await go("status")).text).toContain("{color-info-bg}: code has #e0f2fe, Figma has #eff6ff. Changed in code.");
    at("space-1").value = 6;
    const dry = await go("sync");
    expect([dry.code, dry.text.includes('would write Figma: give the variable "color-info-bg" #e0f2fe in place of #eff6ff'), dry.text.includes("would write src/tokens.css: give --space-1 0.375rem in place of 0.25rem"), dry.text.includes("; 2 token values differ") || dry.text.includes("2 token values differ")]).toEqual([1, true, true, true]);
    expect([at("color-info-bg").value, file(dir, CSS).includes("0.375rem")]).toEqual([hex("#eff6ff"), false]);
    const applied = await go("sync --apply");
    expect([applied.code, at("color-info-bg").value, file(dir, CSS).includes("--space-1: 0.375rem;"), base()["space-1"], base()["color-info-bg"]]).toEqual([0, hex("#e0f2fe"), true, { default: "6px" }, { default: "#e0f2fe" }]);
    expect((await go("status")).code).toBe(0);
  });

  it("changed in both waits for --prefer, and nothing is written before", async () => {
    change(dir, CSS, "--color-info-bg: #e0f2fe", "--color-info-bg: #111111");
    at("color-info-bg").value = hex("#222222");
    const waits = await go("sync --apply");
    expect([waits.code, waits.text.includes("{color-info-bg}: code has #111111, Figma has #222222. Conflict: both changed (last agreed: #e0f2fe)."), file(dir, CSS).includes("#111111")]).toEqual([1, true, true]);
    expect([(await go("sync --apply --prefer figma")).code, file(dir, CSS).includes("--color-info-bg: #222222;")]).toEqual([0, true]);
  });

  it("made of another one's is left to a person where Figma has a plain value, and what is made of it comes along (0482)", async () => {
    change(dir, CSS, "--color-info-fg: #1e40af", "--deep: #1e40af;\n  --dark: #172554;\n  --color-info-fg: var(--deep);\n  --aside: var(--color-info-border)");
    const make = (name: string, value: string) => figma.file.variables.push({ id: `kit:${name}`, name, type: "COLOR", collection: "Base", modes: [{ name: "Value", value: hex(value) }] });
    // One that no contract names is worth in Figma what it is in code.
    make("aside", "#bfdbfe");
    at("color-info-fg").value = hex("#333333");
    at("color-info-border").value = hex("#444444");
    const text = (await go("sync --apply")).text;
    expect(text).toContain("{color-info-fg}: code has #1e40af, Figma has #333333. Changed in Figma. By hand, in code: its value is made of other ones (var(--deep), src/tokens.css line ");
    expect(text).toMatch(/--color-info-border #444444 in place of #bfdbfe \(line \d+\), and with it what is made of it: \{aside\}\n +Figma: the variable "aside" is now #444444/);
    // A designer has the two tiers too, and has it take its value from another one: so does code. Then a developer names another, and then the first tier changes.
    [make("deep", "#1e40af"), make("dark", "#172554")];
    const points = (to: string) => void (at("color-info-fg").alias = to, follow(figma.file));
    points("kit:dark");
    expect([(await go("sync --apply")).code, file(dir, CSS).includes("--color-info-fg: var(--dark);")]).toEqual([0, true]);
    change(dir, CSS, "--color-info-fg: var(--dark)", "--color-info-fg: var(--deep)");
    expect((await go("sync")).text).toContain('would write Figma: let the variable "color-info-fg" take its value from "deep", as code\'s does, in place of "dark"');
    expect([(await go("sync --apply")).code, at("color-info-fg")]).toEqual([0, { name: "Mode 1", value: hex("#1e40af"), alias: "kit:deep" }]);
    [at("deep").value, at("color-info-border").value] = [hex("#1d4ed8"), hex("#bfdbfe")];
    follow(figma.file);
    expect([(await go("sync --apply")).code, file(dir, CSS).includes("--deep: #1d4ed8;"), at("aside").value]).toEqual([0, true, hex("#bfdbfe")]);
    change(dir, CSS, "--deep: #1d4ed8", "--deep: #1e40af");
    expect([(await go("sync")).text.includes("By hand"), (await go("sync --apply")).code, at("color-info-fg").value]).toEqual([false, 0, hex("#1e40af")]);
  });

  it("has a value of its own in each mode the setup names, which is added to the tool's collection", async () => {
    const setup = JSON.parse(file(dir, "dsc.config.json"));
    // A theme the setup does not name is said, and nothing is done about it. One that says a value again is none, and what a token is made of counts (0484).
    writeFileSync(path.join(dir, CSS), `${file(dir, CSS)}\n.same {\n  --color-info-bg: ${file(dir, CSS).match(/--color-info-bg: (#\w+)/)![1]!.toUpperCase()};\n}\n.dark {\n  --color-info-bg: #0c1a33;\n  --deep: #0c1a33;\n}\n`);
    const unsaid = await go("status");
    expect([unsaid.code, unsaid.text]).toEqual([0, expect.stringContaining("  2 tokens (color-info-bg, color-info-fg) are not compared under .dark, where code has another value and which code.modes does not name.")]);
    writeFileSync(path.join(dir, CSS), file(dir, CSS).replace(/\.same \{[^}]*\}\n/, "").replace("  --deep: #0c1a33;\n}", "}"));
    writeFileSync(path.join(dir, "dsc.config.json"), JSON.stringify({ ...setup, code: { ...setup.code, modes: { Dark: ".dark" } } }));
    expect((await go("status")).text).toContain("{color-info-bg} in Dark: code has #0c1a33, Figma has no mode named Dark.");
    expect((await go("sync --apply")).code).toBe(0);
    expect([at("color-info-bg", 1), at("space-2", 1), base()["color-info-bg"]]).toEqual([{ name: "Dark", value: hex("#0c1a33") }, { name: "Dark", value: 8 }, { default: "#222222", Dark: "#0c1a33" }]);
    // A designer changes the dark value: it goes to the declaration that is dark, and the light one stays.
    at("color-info-bg", 1).value = hex("#0a0a0a");
    const applied = await go("sync --apply");
    expect([applied.code, file(dir, CSS).includes("--color-info-bg: #0a0a0a;"), file(dir, CSS).includes("--color-info-bg: #222222;")]).toEqual([0, true, true]);
    // One the stylesheet has no dark value for gets a line there, and one whose light value alone changed keeps its dark one in a line (0482, 0483).
    [at("space-2", 1).value, at("space-3").value] = [99, 13];
    expect([(await go("sync --apply")).code, file(dir, CSS).split("\n.dark {")[1]]).toEqual([0, "\n  --color-info-bg: #0a0a0a;\n  --space-2: 99px;\n  --space-3: 12px;\n}\n"]);
    expect([file(dir, CSS).includes("  --space-2: 8px;"), file(dir, CSS).includes("  --space-3: 13px;"), (await go("status")).code]).toEqual([true, true, 0]);
  });

  it("said once more goes along where that is this theme by another switch, and is named where no page shows it (0481)", async () => {
    writeFileSync(path.join(dir, CSS), `${file(dir, CSS)}\n@media (prefers-color-scheme: dark) {\n  :root:not([data-theme="light"]) {\n    --color-info-bg: #0a0a0a;\n    --space-2: 99px;\n    --space-3: 12px;\n  }\n}\n@media print {\n  :root {\n    --color-info-bg: #222222;\n  }\n}\n`);
    [at("color-info-bg").value, at("color-info-bg", 1).value] = [hex("#232323"), hex("#0b0b0b")];
    const line = file(dir, CSS).slice(0, file(dir, CSS).indexOf("@media print")).split("\n").length + 4;
    // A line that is new goes under each switch of the theme.
    at("space-1", 1).value = 12;
    const applied = await go("sync --apply");
    expect([applied.code, file(dir, CSS).match(/--color-info-bg: #\w+/g)]).toEqual([1, ["#232323", "#0b0b0b", "#0b0b0b", "#222222"].map((one) => `--color-info-bg: ${one}`)]);
    expect(file(dir, CSS).match(/--space-1: 0.75rem;/g)).toHaveLength(2);
    expect(applied.text).toContain(`{color-info-bg} is declared once more (#222222, src/tokens.css line ${line}), and not changed there: no page the tool reads shows that in this theme.`);
    expect((await go("status")).code).toBe(0);
  });

  /** A designer makes a variable of their own, takes its value from another one where `alias` says so, and binds the Badge of one tone to it. */
  const paint = (name: string, light: string, dark: string, tone: string, alias?: string) => {
    figma.file.variables.push({ id: `kit:${name}`, name, type: "COLOR", collection: "Tokens", modes: [["Mode 1", light], ["Dark", dark]].map(([mode, value]) => ({ name: mode!, value: hex(value!), ...(alias ? { alias } : {}) })) });
    const { r, g, b } = hex(light);
    for (const { values, layer } of figma.sets.get(contract(dir, "badge").bindings.figma!.nodeId!)!.variants) if (values.Tone === tone) [layer!.values.fill, layer!.bound.fill] = [{ r: r * 255, g: g * 255, b: b * 255, a: 1 }, `kit:${name}`];
  };
  it("that code has not is written beside the others, with what it is in each mode, before what names it is (0483)", async () => {
    paint("color/info/soft", "#fdf2f8", "#500724", "Info");
    paint("color/danger/ink", "#1e40af", "#1e40af", "Danger", "kit:deep");
    const [sheet, before] = ["src/Badge/Badge.module.css", file(dir, CSS)];
    const dry = await go("sync");
    expect(dry.text).toMatch(/would write src\/tokens\.css: add --color-info-soft #fdf2f8, a token code does not have \(line \d+\)/);
    expect([dry.text.includes(`${sheet}: use --color-info-soft in place of --color-info-bg`), file(dir, CSS)]).toEqual([true, before]);
    const applied = await go("sync --apply");
    expect([applied.code, file(dir, CSS).match(/\n +--color-info-border: #bfdbfe;\n +--color-info-soft: #fdf2f8;/)?.length, file(dir, CSS).match(/--color-info-soft: #500724;/g)?.length, file(dir, CSS).includes("--color-danger-ink: var(--deep);"), file(dir, sheet).includes("var(--color-info-soft)"), file(dir, sheet).includes("var(--color-danger-ink)")]).toEqual([0, 1, 2, true, true, true]);
    expect([(await go("status")).code, base()["color-info-soft"]]).toEqual([0, { default: "#fdf2f8", Dark: "#500724" }]);
  });

  it("goes with its token: where code has that one by another name, the report says what keeps the two one, and that the old variable stays (0483)", async () => {
    const rename = (from: string, to: string) => { for (const one of [CSS, "src/Badge/Badge.module.css"]) writeFileSync(path.join(dir, one), file(dir, one).replaceAll(from, to)); };
    rename("--color-info-soft", "--color-info-tint");
    expect((await go("sync")).text).toContain('{color-info-soft}: code has no token of this name any more, and its variable "color/info/soft" stays in Figma. Where code has it by another name now ({color-info-tint} has its value), give that variable the code syntax var(--color-info-tint) in Figma before');
    const [count, its] = [figma.file.variables.length, figma.file.variables.find((one) => one.name === "color/info/soft")!];
    its.syntax = "var(--color-info-tint)";
    expect([(await go("sync --apply")).code, figma.file.variables.length]).toEqual([0, count]);
    // Not told so, Figma gets a second one. The old one is named once, and is held against nothing from then on.
    rename("--color-info-tint", "--color-info-wash");
    const applied = await go("sync --apply");
    expect([applied.text.includes('its variable "color/info/soft" stays in Figma. From now on it is held against nothing.'), figma.file.variables.length, "color-info-tint" in base(), "color-info-wash" in base()]).toEqual([true, count + 1, false, true]);
    expect((await go("status")).text).not.toContain("any more");
  });

  it("is not all a dark look can be: a rule of the component's own and a color worked out from a token are named (0484)", async () => {
    const [sheet, before] = ["src/Badge/Badge.module.css", file(dir, "src/Badge/Badge.module.css")];
    expect((await go("status")).text).not.toContain("in Dark code shows");
    writeFileSync(path.join(dir, sheet), `${before}\n:global(.dark) .success { background-color: #052e16; border-width: 2px; }\n.warning { background-color: color-mix(in srgb, var(--color-info-bg) 50%, white); }\n`);
    const { text } = await go("status");
    expect(text).toContain('Badge: in Dark code shows it another way than the set ("Not carried" says where), by a rule of its own');
    expect(text.match(/\w+: in Dark code shows another .*/g)).toEqual(["root: in Dark code shows another background-color than the set, which is not carried (4 of 10 combinations)", "root: in Dark code shows another border-width than the set, which is not carried (tone=success)"]);
    writeFileSync(path.join(dir, sheet), before);
  });

  it("is left to a person where the stylesheet has its source elsewhere (0481)", async () => {
    const ROOT = ":root { --a: 1px; }\n";
    const home = scratch({ "node_modules/.pnpm/kit/node_modules/kit/t.css": ROOT, "packages/own/t.css": ROOT, "dist/t.css": ROOT, ".gitignore": "dist\nnode_modules\n" });
    for (const [to, name] of [[".pnpm/kit/node_modules/kit", "kit"], ["../packages/own", "own"]] as const) symlinkSync(to, path.join(home, "node_modules", name));
    execFileSync("git", ["init", "-q", home]);
    const setup = JSON.parse(file(home, "dsc.config.json"));
    writeFileSync(path.join(home, "dsc.config.json"), JSON.stringify({ ...setup, code: { ...setup.code, styles: ["node_modules/kit/t.css", "node_modules/own/t.css", "dist/t.css", CSS] } }));
    const config = loadConfig(home);
    expect(config.code.styles.map((name) => shut(config, name, file(home, name)))).toEqual(["is a package's file", undefined, "is made by a build", undefined]);
    writeFileSync(path.join(dir, CSS), `/**\n * Do not edit directly, this file was auto-generated.\n */\n${file(dir, CSS)}`);
    at("color-info-wash").value = hex("#242424");
    const waits = await go("sync --apply");
    expect([waits.code, waits.text.includes("By hand, in code: src/tokens.css says it is generated, so its source is to be changed."), file(dir, CSS).includes("#242424")]).toEqual([1, true, false]);
    // So is a token code has not, and nothing that names it is tried (0483).
    paint("color/info/deep", "#701a75", "#701a75", "Info");
    const lacks = (await go("sync --apply")).text;
    expect(lacks).toContain("{color-info-deep}: Figma has it (#701a75) and code does not. Add it to your tokens by hand: src/tokens.css says it is generated, so its source is to be changed.");
    expect(lacks).toContain("change background-color of root from {color-info-wash} to {color-info-deep} (tone=info). Code has no token {color-info-deep} (#701a75 in Figma): add it first");
    expect(lacks).not.toContain("was tried in");
  });
});

describe("a stylesheet whose source is elsewhere (0481)", () => {
  const dir = scratch();
  const says = (text: string) => shut(loadConfig(dir), CSS, text);
  const each = (texts: string[], want: string | undefined) => expect(texts.map((one) => [one, says(one)])).toEqual(texts.map((one) => [one, want]));
  it("is told by the comments it starts with, where they say so of the file", () => {
    each(["/* This file is generated by `npm run tokens`. Edit tokens.json instead. */", "/** Generated by Style Dictionary */", "/* This file was generated from tokens/color.json */", "/* GENERATED FILE - changes will be overwritten */", "/* Generated on Mon, 01 Dec 2025 */",
      "/**\n * Do not edit directly\n * Generated on Mon, 01 Dec 2025 10:00:00 GMT\n */", "// @generated", "/* AUTOGENERATED */", "/* Design tokens. Generated by the build. */", "/*\n * This file is\n * generated by our build.\n */", "@charset \"UTF-8\";\n/*! MIT */\n/* Auto-generated by theo */", "/* These variables are generated from Figma */", "/*! MIT\n * Design tokens generated by Style Dictionary */",
      "@import url(\"https://a.b/c?d;e\");\n@font-face {\n  font-family: Inter;\n}\n/* Do not edit, this file is generated. */\n:root { --a: 1px; }"], "says it is generated");
    each(["/* This file should not be edited by hand. */", "/* DO NOT EDIT */", "/* Do not edit this file directly */", "/* don't modify this stylesheet: ask the design team */", "/* Any changes made here will be lost. */"], "says it is not to be edited");
    each(["/* The icon colors do not change on hover. */", "/* Do not change the order: the reset has to come first. */", ":root {\n  /* Don't change without telling the app team */\n  --a: 1px;\n}", "/* do not modify: matches the legacy header */", ".a {}\n/* This file is generated */", "/* Icons do not change color in dark mode */",
      "/* Uses auto-generated ids, see useId */", "// don't edit the map keys, they are used in JS", "/* Generated content for the icon stands in ::before */", "/* Source of truth: the JS tokens are generated by a script from this file. */", "/* Colors for the avatars\n * generated by the server from a name */",
      "@import \"@generated/fonts.css\";\n@font-face { /* Generated by a font tool */ font-family: Inter; }\n:root { --a: 1px; }"], undefined);
  });

  it("is known by git for each file, whatever stands behind a link before it, and git is asked once for one behind a link", async () => {
    const home = scratch({ "dist/t.css": ":root { --a: 1px; }\n", "dist/u.css": ":root { --a: 1px; }\n", "src/own.css": ":root { --a: 1px; }\n", ".gitignore": "dist\n" });
    const away = path.join(home, "away");
    [mkdirSync(away), writeFileSync(path.join(away, "t.css"), `:root {\n${Array.from({ length: 40 }, (_, n) => `  --a-${n}: 1px;\n`).join("")}}\n`)];
    symlinkSync("../away", path.join(home, "src/shared"));
    execFileSync("git", ["init", "-q", home]);
    const setup = JSON.parse(file(home, "dsc.config.json"));
    const withStyles = (...styles: string[]) => (writeFileSync(path.join(home, "dsc.config.json"), JSON.stringify({ ...setup, code: { ...setup.code, styles } })), loadConfig(home));
    const orders = [["src/shared/t.css", "dist/t.css", "dist/u.css"], ["dist/t.css", "src/shared/t.css", "dist/u.css"], ["src/own.css", "dist/t.css", "dist/u.css", "src/shared/t.css"]];
    expect(orders.map((styles) => withStyles(...styles).code.built)).toEqual(Array(3).fill(["dist/t.css", "dist/u.css"]));
    // A git that writes down that it was asked, before the one there is.
    const [bin, log, config] = [path.join(home, "bin"), path.join(home, "asked.txt"), withStyles("src/shared/t.css")];
    [mkdirSync(bin), writeFileSync(log, ""), writeFileSync(path.join(bin, "git"), `#!/bin/sh\necho x >> "${log}"\nPATH="${process.env.PATH}" exec git "$@"\n`), chmodSync(path.join(bin, "git"), 0o755)];
    vi.stubEnv("PATH", `${bin}:${process.env.PATH}`);
    const got = await holdTokens({ config, used: new Map(), code: { default: {} }, file: { variables: [], fonts: {} }, sets: [], made: new Set(), given: new Set(), lacking: { "a-x": ["width", "2px"], "a-y": ["width", "2px"] }, still: [], mode: "sync", whole: false, retry: async () => undefined });
    vi.unstubAllEnvs();
    expect([got.held.length, readFileSync(log, "utf8")]).toEqual([2, "x\n"]);
  });
});

describe("where a stylesheet says a token (0483, 0484)", () => {
  const dir = scratch();
  it("names a theme the setup does not name, however the stylesheet writes it", async () => {
    const [rest, dark] = [":root { --soft: #eff6ff; }\n", "{ --soft: #1e293b; }"];
    const under = async (text: string) => (await hold(dir, text, "#eff6ff")).left.map((line) => / under (.*?), where code/.exec(line)?.[1]);
    expect([
      await under(`${rest}:is(.dark, [data-theme="dark"]) ${dark}`), await under(`${rest}@media screen and (prefers-color-scheme: dark) { :root ${dark} }`),
      await under(`@mixin night ${dark}\n${rest}.dark { @include night; }\n@media (prefers-color-scheme: dark) { :root { @include night; } }`),
      // The reader's browser is set to light, so what stands at rest is the dark one here. The last two say light twice, and in other words than the page.
      await under(":root { --soft: light-dark(#eff6ff, #1e293b); }"), await under(`:root ${dark}\n@media (prefers-color-scheme: light) { ${rest} }`), await under(`${rest}:root:not(.dark) { --soft: #EFF6FF; }`),
      await under(`${rest}[data-theme="light"] ${rest.slice(6)}`.replaceAll("#eff6ff", "hsl(214 100% 97%)")),
    ]).toEqual([[".dark, [data-theme=dark]"], ["(prefers-color-scheme:dark)"], [".dark, (prefers-color-scheme:dark)"], ["the dark half of light-dark()"], ["(prefers-color-scheme:dark)"], [], []]);
  });

  it("puts a token code has not beside one at the page's root, after its comment and with the file's line ends, and each by itself", async () => {
    const lines = (...more: string[]) => [":root {", "  --soft: #eff6ff; /* blue 50 */", ...more, "}", "button {", "  --button-bg: #123456;", "}", ""].join("\r\n");
    const tried: string[] = [];
    const got = await hold(dir, lines(), "#eff6ff", {
      mode: "sync", lacking: { "button-soft": ["background-color", "#dbeafe"], "soft-odd": ["background-color", "#ffffff"] },
      retry: async (_token, texts) => (tried.push(texts[CSS]!), page({ soft: "#eff6ff", "button-soft": "#dbeafe" })),
    });
    expect([tried.length, got.added[CSS]]).toEqual([2, lines("  --button-soft: #dbeafe;")]);
    expect(got.held).toEqual(["{soft-odd}: Figma has it (#ffffff) and code does not. Add it to your tokens by hand: the page did not take a line for it in src/tokens.css."]);
    // The ";" in an address with no quotes around it ends no declaration.
    const mark = ":root { --soft: #eff6ff; --soft-mark: url(data:image/gif;base64,R0lGODlhAQABAAAAACw=) }\n";
    const beside = await hold(dir, mark, "#eff6ff", { mode: "sync", lacking: { "soft-mark-ink": ["color", "#dbeafe"] }, retry: async () => page({ soft: "#eff6ff", "soft-mark-ink": "#dbeafe" }) });
    expect(beside.added[CSS]).toBe(mark.replace("=) }", "=); --soft-mark-ink: #dbeafe; }"));
  });
});

describe("a new value, over one stylesheet after another (0481 to 0483)", () => {
  const [SHEET, DARK] = ["src/Dot/Dot.module.css", { Dark: ".dark" }];
  const dir = scratch({
    "src/Dot/Dot.tsx": 'import styles from "./Dot.module.css";\nexport type DotProps = { tone?: "solid" | "soft" };\nexport const Dot = ({ tone = "solid" }: DotProps) => <span className={[styles.dot, styles[tone]].join(" ")} />;\n',
    [SHEET]: ".dot { display: inline-block; width: 24px; height: 24px; }\n.solid { background: var(--accent); }\n.soft { background: var(--soft); }\n",
    [CSS]: ":root { --accent: #2563eb; --soft: #eff6ff; }\n",
  });
  withFigma(dir);
  const [figma, setup] = [simFigma(), JSON.parse(file(dir, "dsc.config.json"))];
  const base = () => JSON.parse(file(dir, "contracts/.base/tokens.json")).tokens as Record<string, Record<string, string>>;
  const at = (name: string, mode = 0) => figma.file.variables.find((one) => one.name === name)!.modes![mode]!;
  const worth = (name: string) => figma.file.variables.find((one) => one.name === name)!.modes!.map(({ value }) => `#${(["r", "g", "b"] as const).map((key) => Math.round((value as ReturnType<typeof hex>)[key] * 255).toString(16).padStart(2, "0")).join("")}`);
  /** Both sides at the same values, as an earlier run left them. Those of `more` have a variable, and no contract names them. */
  const agreed = (text: string, modes: Record<string, string>, both: Record<string, string[]>, more: Record<string, string[]> = {}) => {
    writeFileSync(path.join(dir, CSS), text);
    writeFileSync(path.join(dir, "dsc.config.json"), JSON.stringify({ ...setup, code: { ...setup.code, modes } }));
    const ids = Object.fromEntries(figma.file.variables.map((one) => [one.name, one.id]));
    figma.file.variables = Object.entries({ ...both, ...more }).map(([name, values]) => ({ ...variable(name, ...values), id: ids[name] ?? `own:${name}` }));
    writeFileSync(path.join(dir, "contracts/.base/tokens.json"), JSON.stringify({ base: 1, tokens: Object.fromEntries(Object.entries(both).map(([name, [light, dark]]) => [name, { default: light, ...(dark ? { Dark: dark } : {}) }])) }));
  };
  const sync = async (args = "") => ((got) => [got.code, got.text, file(dir, CSS)] as const)(await run(dir, `sync --apply${args}`, figma.link));
  beforeAll(async () => {
    await run(dir, "generate src/Dot/Dot.tsx", figma.link);
    await run(dir, "sync --apply", figma.link);
    // Two runs with renders: under the other files' load this has passed the ten seconds a hook gets by itself (0410).
  }, 120_000);

  const LIGHT = "{\n  --accent: #2563eb;\n  --soft: #eff6ff;\n}\n";
  it("for the dark alone gets a line under the mode's switch, and none in a block that says light once more", async () => {
    agreed(`:root ${LIGHT}[data-theme="light"] ${LIGHT}`, { Dark: "[data-theme=dark]" }, { accent: ["#2563eb", "#2563eb"], soft: ["#eff6ff", "#eff6ff"] });
    at("soft", 1).value = hex("#1e293b");
    expect((await sync()).filter((_, n) => n !== 1)).toEqual([0, `:root ${LIGHT}[data-theme="light"] ${LIGHT}\n[data-theme=dark] {\n  --soft: #1e293b;\n}\n`]);
  });

  it("for the dark alone is read where the stylesheet says light for light alone, so that the dark page has none", async () => {
    const alone = `[data-theme="light"], :root:not([data-theme="dark"]) ${LIGHT}[data-theme="dark"] {\n  --accent: #60a5fa;\n}\n`;
    agreed(alone, { Dark: "[data-theme=dark]" }, { accent: ["#2563eb", "#60a5fa"], soft: ["#eff6ff", "#eff6ff"] });
    at("soft", 1).value = hex("#1e293b");
    expect((await sync()).filter((_, n) => n !== 1)).toEqual([0, alone.replace("#60a5fa;\n", "#60a5fa;\n  --soft: #1e293b;\n")]);
  });

  it("for the dark alone goes under each of the theme's switches, however they are written, and in no rule for a tag", async () => {
    const three = `:root ${LIGHT}:is(.dark, [data-theme="dark"]) {\n  --accent: #60a5fa;\n}\n.dark button {\n  --ring: #ffffff;\n}\n@media only screen and (prefers-color-scheme: dark) {\n  :root:not([data-theme="light"]) {\n    --accent: #60a5fa;\n  }\n}\n`;
    agreed(three, DARK, { accent: ["#2563eb", "#60a5fa"], soft: ["#eff6ff", "#eff6ff"] });
    at("soft", 1).value = hex("#1e293b");
    expect((await sync()).filter((_, n) => n !== 1)).toEqual([0, three.replace(/(\n +)--accent: #60a5fa;/g, "$&$1--soft: #1e293b;")]);
  });

  it("names each block that has the old value in other words", async () => {
    agreed(":root {\n  --pale: #eff6ff;\n  --accent: #2563eb;\n  --soft: #eff6ff;\n}\n@media print {\n  :root { --soft: rgb(239 246 255); }\n}\n@media (prefers-contrast: more) {\n  :root { --soft: var(--pale); }\n}\n@media (forced-colors: active) {\n  :root { --soft: white; }\n}\n", {}, { accent: ["#2563eb"], soft: ["#eff6ff"] });
    at("soft").value = hex("#dbeafe");
    const [code, text] = await sync();
    expect([code, /\{soft\} is declared once more \((.*?)\), and not changed there/.exec(text)?.[1]]).toEqual([1, "rgb(239 246 255), src/tokens.css line 7; var(--pale), src/tokens.css line 10"]);
  });

  const tiers = ":root {\n  --blue: #2563eb;\n  --accent: var(--blue);\n  --link: var(--accent);\n  --other: var(--blue);\n  --soft: #eff6ff;\n}\n.dark { --accent: #60a5fa; }\n";
  const both = { accent: ["#2563eb", "#60a5fa"], soft: ["#eff6ff", "#eff6ff"] };
  it("of a primitive a developer changed goes to each variable that was the same before, in each mode by itself, also where no contract names it", async () => {
    agreed(tiers, DARK, both, { blue: ["#2563eb", "#2563eb"], link: ["#2563eb", "#60a5fa"], other: ["#abcdef", "#2563eb"] });
    change(dir, CSS, "--blue: #2563eb", "--blue: #7c3aed");
    expect([(await sync())[0], ...["blue", "accent", "link", "other"].map(worth)]).toEqual([0, ["#7c3aed", "#7c3aed"], ["#7c3aed", "#60a5fa"], ["#7c3aed", "#60a5fa"], ["#abcdef", "#7c3aed"]]);
  });

  it("takes along what is made of it in each mode by itself, and says what of that a designer gave a value of its own", async () => {
    // In Dark the two never had the same.
    agreed(tiers.replace("var(--blue);\n  --link", "#2563eb;\n  --link"), DARK, both, { link: ["#2563eb", "#2563eb"] });
    at("accent").value = hex("#1d4ed8");
    expect([(await sync())[0], worth("link")]).toEqual([0, ["#1d4ed8", "#2563eb"]]);
    [at("accent").value, at("link").value] = [hex("#16a34a"), hex("#db2777")];
    const [code, text] = await sync();
    expect([code, worth("link")[0], text]).toEqual([1, "#db2777", expect.stringContaining("{link}: code has #16a34a, Figma has #db2777. Changed in Figma. By hand, in code: its value is made of other ones (var(--accent), src/tokens.css line 4).")]);
    change(dir, CSS, "--accent: #16a34a", "--accent: #7c3aed");
    expect((await sync())[1]).toContain("{link}: code has #7c3aed, Figma has #db2777. Both changed (last agreed: #16a34a), and no contract of this run names it, so nothing is written: give the two one value by hand.");
  });

  it("is no change of the developer's where the tool wrote it, whatever --prefer says", async () => {
    agreed(":root {\n  --accent: #2563eb;\n  --soft: var(--accent);\n}\n", {}, { accent: ["#2563eb"], soft: ["#2563eb"] });
    [at("accent").value, at("soft").value] = [hex("#7c3aed"), hex("#db2777")];
    for (const prefer of ["", " --prefer figma", " --prefer code"]) {
      const [code, text] = await sync(prefer);
      expect([code, worth("soft"), base().soft, text]).toEqual([1, ["#db2777"], { default: "#7c3aed" }, expect.stringContaining("{soft}: code has #7c3aed, Figma has #db2777. Changed in Figma. By hand, in code: its value is made of other ones (var(--accent), src/tokens.css line 3).")]);
    }
  });

  /** A designer binds the soft one to a variable of their own. */
  const bind = (name: string, ...values: string[]) => {
    const { r, g, b } = hex(values[0]!);
    figma.file.variables.push(variable(name, ...values));
    for (const { values: of, layer } of [...figma.sets.values()][0]!.variants) if (of.Tone === "Soft") [layer!.values.fill, layer!.bound.fill] = [{ r: r * 255, g: g * 255, b: b * 255, a: 1 }, `own:${name}`];
  };
  it("comes with a token code has not in every mode, also where the stylesheet says light for light alone", async () => {
    agreed(":root:not(.dark) {\n  --accent: #2563eb;\n  --soft: #eff6ff;\n}\n.dark {\n  --accent: #60a5fa;\n  --soft: #1e293b;\n}\n", DARK, { accent: ["#2563eb", "#60a5fa"], soft: ["#eff6ff", "#1e293b"] });
    bind("soft/strong", "#dbeafe", "#334155");
    const [code, , text] = await sync();
    expect([code, text.match(/--soft.*/g), base()["soft-strong"]]).toEqual([0, ["--soft: #eff6ff;", "--soft-strong: #dbeafe;", "--soft: #1e293b;", "--soft-strong: #334155;"], { default: "#dbeafe", Dark: "#334155" }]);
  });

  it("is not written at the root for a token the component declares for itself: a person is told where", async () => {
    writeFileSync(path.join(dir, SHEET), file(dir, SHEET).replace(/\.soft \{ background: var\((--[\w-]+)\)/, ".soft { --dot-bg: var($1); background: var(--dot-bg)"));
    bind("dot/bg", "#fde68a", "#fde68a");
    const before = file(dir, CSS);
    const [code, text, now] = await sync();
    expect([code, now, text]).toEqual([1, before, expect.stringContaining(`{dot-bg} is no token of the page: it is declared for part of it alone (${SHEET} line 3). Declare it at the page's root in place of that line (#fde68a in Figma), or give its variable another name in Figma`)]);
  });
});
