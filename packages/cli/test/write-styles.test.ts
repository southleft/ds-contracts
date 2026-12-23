// What the stylesheet of a new component says for a contract (0423), as text: each rule's selector with its declarations, without the two lines every box
// starts with. Whether a browser then shows the contract's look is held in sync.test.ts, which renders what is written.
import { rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import type { Contract, Part } from "@dsc/core";
import { el } from "../../core/test/raw";
import { declarationsOf, propertyOf, sheetText } from "../src/react/write-styles";
import { contract, file, run } from "./run";
import { cleanup, scratch } from "./scratch";

afterAll(cleanup);
const card: Contract = {
  contract: 1, id: "ui.trial-card", name: "Trial card", bindings: {}, states: ["hover", "disabled"],
  props: [
    { name: "tone", type: { enum: ["plain", "loud"] }, default: "plain" },
    { name: "title", type: "text", default: "Title" },
    { name: "kind", type: { enum: ["a", "b", "c"] }, default: "a" },
  ],
};
type More = { others?: Map<string, Contract>; firm?: string[]; loud?: string[]; where?: { root: string; sheet: string; lost?: Set<string> } };
/** Each rule of the stylesheet on a line. */
const css = (contract: Contract, { others, firm, loud, where }: More = {}): string[] =>
  [...sheetText("TrialCard", declarationsOf(contract, "disabled", where, others, new Set(firm), new Set(loud))).matchAll(/^(\.root.*) \{\n([^}]*)\}/gm)]
    .map(([, selector, lines]) => [selector!, lines!.trim().split(/\n\s*/).filter((line) => !["box-sizing: border-box;", "border: 0 solid transparent;"].includes(line)).join(" ")])
    .filter(([, lines]) => lines).map(([selector, lines]) => `${selector} { ${lines} }`);
/** The rules of one part, by the last class of the selector, each without it. */
const of = (part: string, contract: Contract, more?: More) => css(contract, more).filter((rule) => new RegExp(`(^| )\\.${part}(:where\\([^>]*\\)|:not\\(:first-child\\))? \\{`).test(rule));
type Styles = Record<string, string>;
const row = (parts: Record<string, Styles>, when: Contract["when"] = [], root: Styles = {}): Contract =>
  ({ ...card, anatomy: { root: { styles: { "flex-direction": "row", ...root }, parts: Object.fromEntries(Object.entries(parts).map(([name, styles]) => [name, { styles }])) } }, when });
const ruled = (when: Contract["when"], more: Partial<Contract> = {}): Contract => ({ ...row({}, when), ...more });

describe("the stylesheet of a new component", () => {
  it("is worked out a combination at a time: a size is said as the box around the part lays it out there (0204, 0423)", () => {
    const sized: Contract = {
      ...card,
      anatomy: { root: { styles: { "flex-direction": "row", width: "hug" }, parts: {
        body: { styles: { "flex-direction": "column", width: "fill", height: "fill" }, parts: { title: { text: { prop: "title" }, styles: { width: "fill" } }, note: { text: "Note", styles: { width: "hug" } } } },
        close: { styles: { "flex-direction": "row", width: "24px", height: "hug" } },
      } } },
      when: [
        { if: { kind: "b" }, set: { root: { width: "fill", height: "fill" }, body: { width: "hug" }, close: { width: "fill" } } },
        { if: { tone: "loud" }, set: { body: { "flex-direction": "row" }, note: { width: "fill" } } },
      ],
    };
    // A length is itself, a fill grows along a row, also to less than what is in it (0446), and stretches across it, and the root fills as a block and hugs as an inline box. What the root would
    // fill in height is outside it, and is not said.
    expect(css(sized)).toEqual([
      ".root { display: inline-flex; flex-direction: row; }",
      ".root > .body { display: flex; flex-direction: column; flex: 1; min-width: 0px; align-self: stretch; }",
      ".root > .body > .title { white-space: pre-line; align-self: stretch; }",
      ".root > .body > .note { align-self: flex-start; }",
      ".root > .close { display: flex; flex-direction: row; width: 24px; align-self: flex-start; }",
      '.root:where([data-kind="b"]) { display: flex; }',
      '.root:where([data-kind="b"]) > .body { flex: 0 1 auto; min-width: auto; }',
      '.root:where([data-kind="b"]) > .close { width: auto; flex: 1; min-width: 0px; }',
      // The body is a row here, so what filled across it now grows along it.
      '.root:where([data-tone="loud"]) > .body { flex-direction: row; }',
      '.root:where([data-tone="loud"]) > .body > .title { align-self: auto; flex: 1; min-width: 0px; }',
      '.root:where([data-tone="loud"]) > .body > .note { align-self: auto; flex: 1; min-width: 0px; }',
    ]);
    // A size that did not come out in a render is said so that nothing around the part moves it.
    expect(of("close", sized, { firm: ["close width"] })[0]).toBe(".root > .close { display: flex; flex-direction: row; width: 24px; flex: none; align-self: flex-start; }");
    expect(of("note", sized, { firm: ["note width"] })).toEqual([".root > .body > .note { width: max-content; align-self: flex-start; }", '.root:where([data-tone="loud"]) > .body > .note { width: auto; align-self: auto; flex: 1; min-width: 0px; }']);
  });

  it("says what is at rest where a rule of the project's own gives the part a value, a least size too (0454)", () => {
    const parts = row({ bar: { height: "20px" }, rest: { width: "fill" } }, [{ if: { tone: "loud" }, set: { rest: { width: "hug" } } }]);
    expect(of("bar", parts, { loud: ["bar outline-width", "bar min-height", "bar max-width"] })).toEqual([".root > .bar { height: 20px; align-self: flex-start; outline-style: none; outline-width: 0px; min-height: auto; max-width: none; }"]);
    // A part that fills has said its own along the row, and one that no longer does has none (0446).
    expect(of("rest", parts, { loud: ["rest min-width"] })).toEqual([".root > .rest { flex: 1; min-width: 0px; }", '.root:where([data-tone="loud"]) > .rest { flex: 0 1 auto; min-width: auto; }']);
    expect(of("root", ruled([{ if: { tone: "loud" }, set: { root: { "min-height": "40px" } } }]), { loud: ["root min-height"] })).toEqual([".root { display: flex; flex-direction: row; min-height: auto; }", '.root:where([data-tone="loud"]) { min-height: 40px; }']);
    // What the contract gives the field elsewhere stays: a gap under zero is no gap in CSS.
    const near = row({ bar: { height: "20px" }, rest: { height: "20px" } }, [{ if: { tone: "loud" }, set: { root: { gap: "-4px" } } }]);
    expect([of("root", near, { loud: ["root gap"] }), of("rest", near, { loud: ["root gap"] }).at(-1)]).toEqual([[".root { display: flex; flex-direction: row; gap: 0px; }"], '.root:where([data-tone="loud"]) > .rest:not(:first-child) { margin-left: -4px; }']);
  });
  it("tries what is at rest over a rule of the project's own, whoever says so, and names what stays all the same (0454)", async () => {
    const [sheet, made] = ["src/Chip/Chip.module.css", "contracts/chip.contract.json"];
    const chip: Contract = { contract: 1, id: "ui.chip", name: "Chip", bindings: {}, props: [], states: ["focus-visible"], anatomy: { root: { styles: { "flex-direction": "row", height: "20px" } } }, when: [] };
    const dir = scratch({ [made]: JSON.stringify(chip) });
    const setup = JSON.parse(file(dir, "dsc.config.json"));
    writeFileSync(path.join(dir, "dsc.config.json"), JSON.stringify({ ...setup, code: { ...setup.code, create: { template: "component.template", file: "src/{Name}/{Name}.tsx", styles: "src/{Name}/{Name}.module.css", box: "div", text: "span" } } }));
    /** In place of the browser: a rule of the project's gives every element in focus an outline, before what the stylesheet says or, where it is `strong`, over it. */
    const go = (strong: boolean) => run(dir, "sync --apply", undefined, { render: async ({ sheets }, jobs) => new Map(jobs.map((job) => {
      const said = Object.fromEntries([...(sheets?.[job.key]?.[sheet] ?? file(dir, sheet)).matchAll(/^  ([\w-]+): (.*);$/gm)].map(([, prop, value]) => [prop!, value!]));
      const ring = (state: string, on: boolean): Styles => (on && state === "focus-visible" ? { "outline-width": "2px", "outline-style": "solid", "outline-color": "rgb(0, 0, 255)" } : {});
      return [job.key, { sheets: [sheet], look: { tokens: {}, mounts: job.cases.map(({ values, state, width }) => ({ values, state, ...(width && { width }), root: el("div", "root", "", { ...ring(state, !strong), ...said, ...ring(state, strong) }) })) } }];
    })) });
    /** The component taken away again, with the contract and what was agreed left as they are, or not. */
    const away = (agreed: boolean) => { rmSync(path.join(dir, "src/Chip"), { recursive: true }); if (!agreed) rmSync(path.join(dir, "contracts/.base"), { recursive: true }); writeFileSync(path.join(dir, made), JSON.stringify({ ...contract(dir, "chip"), ...(agreed ? {} : { when: [] }), bindings: {} })); };
    const wrote = (text: string) => /Chip\.module\.css: .*; (.*)/.exec(text)?.[1];
    const first = await go(false);
    expect([first.code, wrote(first.text), file(dir, sheet).includes("  outline-width: 0px;\n"), contract(dir, "chip").when]).toEqual([0, "0 left By hand", true, undefined]);
    // The copy the sides agreed on says the same of the outline now, as it does for a contract made from a set.
    away(true);
    const again = await go(false);
    expect([again.code, wrote(again.text), file(dir, sheet).includes("  outline-width: 0px;\n"), contract(dir, "chip").when]).toEqual([0, "0 left By hand", true, undefined]);
    away(false);
    const over = await go(true);
    expect([wrote(over.text), contract(dir, "chip").when]).toEqual(["0 left By hand. The component also shows 2 values that the contract does not ask for, and the contract takes them from code: outline-width of root, outline-color of root", [{ if: { state: "focus-visible" }, set: { root: { "outline-width": "2px", "outline-color": "#0000ff" } } }]]);
  });

  it("holds a length along a box that does not hug: no layer in Figma shrinks", () => {
    expect([of("bar", row({ bar: { width: "24px" } }, [], { width: "hug" })), of("bar", row({ bar: { width: "24px" } }, [], { width: "300px" }))]).toEqual([[".root > .bar { width: 24px; }"], [".root > .bar { width: 24px; flex: none; }"]]);
  });

  it("says nothing of a part where it is not displayed: what it would look like there is no one's business (0419)", () => {
    const parts = { a: { "flex-direction": "row", "background-color": "#ff0000", width: "10px" } };
    expect(of("a", row(parts, [{ if: { tone: "loud" }, set: { a: { display: "none" } } }, { if: { kind: "b" }, set: { a: { "background-color": "#00ff00" } } }]))).toEqual([
      ".root > .a { display: flex; flex-direction: row; width: 10px; flex: none; background-color: #ff0000; }",
      '.root:where([data-tone="loud"]) > .a { display: none; }',
      '.root:where([data-kind="b"]) > .a { background-color: #00ff00; }',
    ]);
  });

  it("gives a part in the layout that is turned on its side the room it then covers, and a square or one out of the layout none (0233)", () => {
    const loud = (styles: Styles, set: Styles) => of("bar", row({ bar: styles }, [{ if: { tone: "loud" }, set: { bar: set } }])).at(-1)!.split("{ ")[1];
    expect(loud({ width: "300px", height: "6px" }, { rotate: "-90deg", height: "{space-2}" })).toBe("height: var(--space-2); rotate: -90deg; margin: calc((300px - var(--space-2)) / 2) calc((var(--space-2) - 300px) / 2); }");
    expect(loud({ width: "9px", height: "6px" }, { rotate: "90deg" })).toBe("rotate: 90deg; margin: 1.5px -1.5px; }");
    expect([loud({ width: "6px", height: "6px" }, { rotate: "90deg" }), loud({ width: "9px", height: "6px" }, { rotate: "180deg" }), loud({ width: "9px", height: "6px", top: "0px" }, { rotate: "90deg" })]).toEqual(["rotate: 90deg; }", "rotate: 180deg; }", "rotate: 90deg; }"]);
  });

  it("clips along the outer edge of a border where a part reaches into it, and inside it where a shadow lies around the box (0217)", () => {
    const clips = (styles: Styles) => /overflow: \w+|clip-path: [\w-]+/.exec(css({ ...card, anatomy: { root: { styles: { width: "80px", overflow: "hidden", "border-left-width": "1px", ...styles }, parts: { bar: { styles: { top: "-1px", left: "-1px" } } } } } })[0]!)![0];
    expect([clips({}), clips({ "box-shadow": "0px 1px 2px 0px #000000" }), clips({ "outline-width": "1px" }), clips({ "border-left-width": "0px" })]).toEqual(["clip-path: border-box", "overflow: hidden", "overflow: hidden", "overflow: hidden"]);
  });

  it("says a state as none of those that speak over it, and the resting state as none of the states the contract has", () => {
    const rest = ruled([{ if: { state: "default" }, set: { root: { gap: "4px" } } }, { if: { state: "default", tone: "loud" }, set: { root: { gap: "8px" } } }, { if: { state: "hover" }, set: { root: { gap: "2px" } } }]);
    // The contract says nothing for the disabled state: it has no gap there, also with a pointer over it.
    expect(css(rest).slice(1)).toEqual(['.root:where(:not(:hover, [data-disabled="true"])) { gap: 4px; }', '.root:where(:not(:hover, [data-disabled="true"])[data-tone="loud"]) { gap: 8px; }', '.root:where(:hover:not([data-disabled="true"])) { gap: 2px; }']);
    // A press is read with hover on. Seen on a kit's Button on 2026-12-12, whose pressed color is its resting one.
    expect(css({ ...rest, states: ["hover", "active"] }).at(-1)).toBe(".root:where(:hover:not(:active)) { gap: 2px; }");
    // A contract with no states has nothing to tell the resting state from.
    expect(css({ ...rest, states: [], when: rest.when!.slice(0, 2) })).toEqual([".root { display: flex; flex-direction: row; }", ".root { gap: 4px; }", '.root:where([data-tone="loud"]) { gap: 8px; }']);
  });

  it("writes every value from the form the contract's check reads it in: a generic family as its keyword, a color no parser drops", () => {
    const said = (field: string, value: string) => css(row({}, [], { [field]: value }))[0]!.replace(/^.*flex-direction: row;| }$/g, "").trim();
    // 4k2-1: in quotes a generic family would be a font of that name. A named font is a string, also one whose name is a generic word in quotes.
    expect([said("font-family", "sans-serif"), said("font-family", "system-ui"), said("font-family", "Inter"), said("font-family", '"sans-serif"')]).toEqual(["font-family: sans-serif;", "font-family: system-ui, sans-serif;", 'font-family: "Inter", sans-serif;', 'font-family: "sans-serif", sans-serif;']);
    // A machine that lacks the font draws the words in one without serifs, or with letters of one width (0446).
    expect(said("font-family", "Fira Code")).toBe('font-family: "Fira Code", monospace;');
    // It is told by the words of the name, not by letters in one of them, and the ones that come with a system are known by theirs.
    const last = (...names: string[]) => names.map((name) => said("font-family", name).replace(/^.*, |;$/g, ""));
    expect(last("SFMono-Regular", "JetBrains Mono", "Courier New", "Menlo", "Monaco", "Consolas", "Lucida Console")).toEqual(Array(7).fill("monospace"));
    // The word may only start with mono, or have a number stuck to it.
    expect(last("mononoki", "Monoid", "Monofur", "Monocraft", "Monofonto", "Monofett", "monolisa", "Monospace821 BT", "Courier10 BT")).toEqual(Array(9).fill("monospace"));
    expect(last("Codec Pro", "Monotype Corsiva", "Libre Barcode 39", "Monoton", "Monomaniac One", "Monomakh", "Monoline Script MT", "Encode Sans")).toEqual(Array(8).fill("sans-serif"));
    expect(said("font-family", "monospace")).toBe("font-family: monospace;");
    // One browser's word for the system's font is no name in quotes, and another browser's stands behind it.
    expect([said("font-family", "-apple-system"), said("font-family", "ui-monospace"), said("font-family", "ui-sans-serif"), said("font-family", "{font-sans}")])
      .toEqual(["font-family: -apple-system, BlinkMacSystemFont, system-ui, sans-serif;", "font-family: ui-monospace, monospace;", "font-family: ui-sans-serif, system-ui, sans-serif;", "font-family: var(--font-sans);"]);
    // 4k2-2: a color with no alpha at all is transparent, however it is written, and that is what an element has with nothing said. Capitals and the like
    // are the form the check reads.
    expect([said("background-color", "#ff0000/0%"), said("background-color", "transparent"), said("background-color", "#FF0000"), said("background-color", "#ff0000/50%")]).toEqual(["", "", "background-color: #ff0000;", "background-color: rgb(255 0 0 / 50%);"]);
  });

  it("keeps the contract's own rules, in their order, where each says one thing for all it has the last word in, and makes its own where one does not (0423)", () => {
    // Loud is said twice, with another rule between. The first of the two has the last word nowhere.
    const twin = ruled([{ if: { tone: "loud" }, set: { root: { gap: "4px" } } }, { if: { kind: "b" }, set: { root: { gap: "8px" } } }, { if: { tone: "loud" }, set: { root: { gap: "12px" } } }]);
    expect(css(twin).slice(1)).toEqual(['.root:where([data-kind="b"]) { gap: 8px; }', '.root:where([data-tone="loud"]) { gap: 12px; }']);
    // How the bar fills takes two props to tell, as the box turns with another one, and no rule of the contract has both.
    const turns = row({ bar: { width: "10px" } }, [{ if: { kind: "b" }, set: { root: { "flex-direction": "column" } } }, { if: { tone: "loud" }, set: { bar: { width: "fill" } } }], {});
    expect(of("bar", { ...turns, props: [card.props[0]!, { name: "kind", type: { enum: ["a", "b"] }, default: "a" }] })).toEqual([
      ".root > .bar { width: 10px; flex: none; }",
      '.root:where([data-tone="loud"]) > .bar { width: auto; }',
      '.root:where([data-kind="b"]) > .bar { flex: 0 1 auto; }',
      '.root:where([data-tone="loud"][data-kind="a"]) > .bar { flex: 1; min-width: 0px; }',
      '.root:where([data-tone="plain"][data-kind="b"]) > .bar { align-self: flex-start; }',
      '.root:where([data-tone="loud"][data-kind="b"]) > .bar { align-self: stretch; }',
    ]);
  });

  it("leaves a rule out only where another says the same for every combination it has come to answer for", () => {
    // The third says what the second does for its one combination, and goes. The second then answers for that one too, and the first says nothing of it.
    const hugs = { set: { root: { width: "hug" } } };
    const lines = css(row({}, [{ if: { kind: "b" }, ...hugs }, { if: { tone: "loud" }, ...hugs }, { if: { kind: "a", tone: "loud" }, set: { root: { "flex-direction": "column" } } }], { width: "fill" }));
    expect(lines.filter((line) => line.includes("inline-flex")).map((line) => line.split(" {")[0])).toEqual(['.root:where([data-kind="b"])', '.root:where([data-tone="loud"])']);
  });

  it("writes an option into a rule as a string nothing in it can end", () => {
    const honest = '12" screen';
    const hostile = 'x"]){} :root{background-image:url(https://attacker.example/p)} .root:where([data-tone^="x';
    const named = ruled([{ if: { kind: honest }, set: { root: { gap: "12px" } } }, { if: { kind: hostile }, set: { root: { gap: "16px" } } }], { props: [{ name: "kind", type: { enum: ["a", honest, hostile] }, default: "a" }] });
    expect(declarationsOf(named, "disabled").filter((one) => one.rule >= 0).map((one) => one.selector)).toEqual(['.root:where([data-kind="12\\" screen"])', `.root:where([data-kind="${hostile.replaceAll('"', '\\"')}"])`]);
  });

  it("places what is out of the layout, and gives its box a position of its own", () => {
    const placed = row({ badge: { top: "center", left: "center", width: "fill", height: "8px" }, close: { top: "{space-2}", right: "-4px" } }, [{ if: { kind: "b" }, set: { badge: { left: "8px" }, close: { right: "auto" } } }]);
    // Held to the middle: half of the box in, and half of its own size back. Two stated sides give a fill, which is not said.
    expect(css(placed)).toEqual([
      ".root { display: flex; flex-direction: row; position: relative; }",
      ".root > .badge { position: absolute; top: 50%; left: 50%; translate: -50% -50%; height: 8px; }",
      ".root > .close { position: absolute; top: var(--space-2); right: -4px; }",
      '.root:where([data-kind="b"]) > .badge { left: 8px; translate: 0 -50%; }',
      '.root:where([data-kind="b"]) > .close { right: auto; }',
    ]);
    // A part whose own part stands out of the layout only in some combinations is held to it in all of them.
    expect(css(row({ dot: { width: "4px" } }, [{ if: { kind: "b" }, set: { dot: { top: "0px" } } }]))).toEqual([
      ".root { display: flex; flex-direction: row; position: relative; }", ".root > .dot { width: 4px; flex: none; }", '.root:where([data-kind="b"]) > .dot { position: absolute; top: 0px; flex: 0 1 auto; }',
    ]);
  });

  it("says where the parts of a box stand with their order, and what lies over what only where that does not follow", () => {
    const pair = { a: { width: "10px" }, b: { width: "10px" } };
    expect(css(row(pair, [{ if: { tone: "loud" }, set: { root: { "z-order": "b a" } } }])).slice(1)).toEqual([".root > .a { width: 10px; flex: none; }", ".root > .b { width: 10px; flex: none; }", '.root:where([data-tone="loud"]) > .a { order: 1; }']);
    // A part out of the layout lies over the others in a browser. Told to lie under one, it needs a number, and so does each beside it.
    const under = row({ back: { top: "0px", left: "0px" }, words: { width: "10px" } });
    expect(css(under).slice(1)).toEqual([".root > .back { position: absolute; top: 0px; left: 0px; z-index: 1; }", ".root > .words { width: 10px; flex: none; z-index: 2; }"]);
    expect(css(row({ words: { width: "10px" }, over: { top: "0px", left: "0px" } })).join(" ")).not.toContain("z-index");
    // A blur lifts a part as a turn does: over what is out of the layout before it, where nothing says otherwise.
    const badge = (styles: Record<string, string>) => css(row({ badge: { top: "0px", left: "0px" }, panel: { width: "10px", ...styles } }, [], { "z-order": "panel badge" })).join(" ");
    expect([badge({}).includes("z-index"), badge({ filter: "blur(8px)" }).includes("z-index: 2")]).toEqual([false, true]);
  });

  it("draws the items of a box with a gap under zero back over each other, but for the first that shows (0095)", () => {
    const drawn = row({ a: { width: "10px" }, b: { width: "10px" }, c: { width: "10px" } }, [{ if: { tone: "loud" }, set: { root: { gap: "4px" } } }, { if: { kind: "b" }, set: { a: { display: "none" } } }], { gap: "-4px" });
    const back = css(drawn).filter((rule) => /gap|margin/.test(rule));
    expect(back).toEqual([
      ".root > .b:not(:first-child) { margin-left: -4px; }",
      ".root > .c:not(:first-child) { margin-left: -4px; }",
      '.root:where([data-tone="loud"]) { gap: 4px; }',
      '.root:where([data-tone="loud"]) > .c:not(:first-child) { margin-left: 0px; }',
      '.root:where([data-tone="loud"]) > .b:not(:first-child) { margin-left: 0px; }',
      '.root:where([data-kind="b"]) > .b:not(:first-child) { margin-left: 0px; }',
    ]);
  });

  it("says a line's style with its width, all four colors of a border where one is another, and a cut-off text's four lines together", () => {
    const hovered = (styles: Styles, set: Styles) => css(ruled([{ if: { state: "hover" }, set: { root: set } }], { anatomy: { root: { styles: { "flex-direction": "row", ...styles } } } })).map((rule) => rule.split("{ ")[1]!.replace("display: flex; flex-direction: row; ", ""));
    expect(hovered({ "outline-width": "0px", "outline-color": "#0000ff" }, { "outline-width": "2px", "outline-style": "dashed" })).toEqual(["outline-color: #0000ff; }", "outline-style: dashed; outline-width: 2px; }"]);
    // A plain one is there for the width alone: where that does not come out of a render, the line is not written either (0489).
    const said = (style: string) => declarationsOf({ ...card, anatomy: { root: { styles: { "outline-width": "2px", "outline-style": style } } } }, "disabled").find((one) => one.lines[0]!.startsWith("outline-style"))!.says.map(([, field]) => field);
    expect([said("solid"), said("dashed")]).toEqual([["outline-width"], ["outline-width", "outline-style"]]);
    expect(hovered({ "border-color": "#ff0000", "border-top-width": "1px" }, { "border-top-color": "#00ff00" })).toEqual(["border-top-color: #ff0000; border-right-color: #ff0000; border-bottom-color: #ff0000; border-left-color: #ff0000; border-top-width: 1px; }", "border-top-color: #00ff00; }"]);
    const cut: Contract = { ...card, anatomy: { root: { parts: { title: { text: { prop: "title" }, styles: { "line-clamp": "2" } } } } }, when: [{ if: { tone: "loud" }, set: { title: { "line-clamp": "none" } } }] };
    expect(css(cut)).toEqual([".root > .title { display: -webkit-box; white-space: pre-line; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }", '.root:where([data-tone="loud"]) > .title { display: inline; -webkit-box-orient: horizontal; -webkit-line-clamp: none; overflow: visible; }']);
  });

  it("keeps the line of a text with no words, as an empty text layer does", () => {
    const words = (value: string): Contract => ({ ...card, props: [{ name: "title", type: "text", default: value }], anatomy: { root: { styles: { "flex-direction": "column" }, parts: { title: { text: { prop: "title" }, styles: { width: "hug" } } } } } });
    expect([of("title", words("")), of("title", words("Title"))]).toEqual([[".root > .title { white-space: pre-line; align-self: flex-start; min-height: 1lh; }"], [".root > .title { white-space: pre-line; align-self: flex-start; }"]]);
  });

  it("keeps the breaks and the blanks in a text's words, as Figma shows them, also where its lines are limited (0553)", () => {
    const said = (text: Part["text"], styles: Styles = {}, when: Contract["when"] = []) => css({ ...card, anatomy: { root: { parts: { title: { text: text!, styles } } } }, when }).map((rule) => rule.replace(/^.*> \.title \{ (.*) \}$/, "$1"));
    expect([said("Two\nlines"), said("Save  20%"), said("  In"), said("Save "), said("Save"), said({ prop: "title" })]).toEqual([["white-space: pre-line;"], ["white-space: pre-wrap;"], ["white-space: pre-wrap;"], [], [], ["white-space: pre-line;"]]);
    expect(said("Save", {}, [{ if: { tone: "loud" }, set: { title: { content: JSON.stringify("Save\nit") } } }])).toEqual(["white-space: pre-line;"]);
    // One line with a break in it ends where the break is, so the box counts it.
    expect([said("Two\nlines", { "line-clamp": "1" }), said("Save", { "line-clamp": "1" })]).toEqual([
      ["display: -webkit-box; white-space: pre-line; -webkit-box-orient: vertical; -webkit-line-clamp: 1; overflow: hidden;"], ["display: block; white-space: nowrap; text-overflow: ellipsis; overflow: hidden;"],
    ]);
  });

  it("writes shadows, gradients and a picture with a file, and names a picture with none", () => {
    const hash = "afd37676bdf9163b8c6d5bc1e885489603941e37";
    const rest: Contract = {
      ...card,
      anatomy: { root: {
        styles: { "flex-direction": "row", "box-shadow": "inset 0px 1px 0px 0px #ffffff/40%, 0px 4px 12px 0px #0f172a/16%", "background-image": `linear-gradient(160deg, #ffffff/16% 0%, transparent 100%), url(src/Alert/pattern.png#${hash}) cover` },
        parts: { body: { styles: { "background-image": `url(#${hash}) repeat` } }, close: { styles: { "background-image": `url(src/gone.png#${hash}) repeat` } } },
      } },
      when: [{ if: { tone: "loud" }, set: { root: { "background-image": "none" } } }, { if: { kind: "c" }, set: { root: { "background-image": `url(src/Alert/pattern.png#${hash}) 100% 147.49% at 50% 0%` } } }],
    };
    const lost = new Set<string>();
    // Shadows and gradients are the contract's text, with each color as CSS has it. A picture is the way to its file from the stylesheet, and a cropped one
    // is said with its size and its place (0214).
    expect(css(rest, { where: { root: scratch(), sheet: "src/TrialCard/TrialCard.module.css", lost } })).toEqual([
      '.root { display: flex; flex-direction: row; background-image: linear-gradient(160deg, rgb(255 255 255 / 16%) 0%, transparent 100%), url("../Alert/pattern.png"); background-size: auto, cover; background-position: 0% 0%, center; background-repeat: repeat, no-repeat; box-shadow: inset 0px 1px 0px 0px rgb(255 255 255 / 40%), 0px 4px 12px 0px rgb(15 23 42 / 16%); }',
      '.root:where([data-tone="loud"]) { background-image: none; background-size: auto; background-position: 0% 0%; background-repeat: repeat; }',
      '.root:where([data-kind="c"]) { background-image: url("../Alert/pattern.png"); background-size: 100% 147.49%; background-position: 50% 0%; background-repeat: no-repeat; }',
    ]);
    // A picture the contract names no file for, or one that is not there, is not written, and the report says what a person does.
    expect([...lost].map((line) => line.split(". A picture is written only")[0])).toEqual([
      "the background of body is left By hand: the contract has its picture's hash and names no file for it",
      "the background of close is left By hand: the contract names src/gone.png for its picture, and no such file is in this folder",
    ]);
  });

  it("puts a backslash before each sign in a token's name that is no letter, and says a digit a part's name begins with by its number (0427, 0550)", () => {
    expect(["space-0.5", "Spacing-xs-(4px)", "space-1,5", "a/b%", "🎨-Brand-é", "a;b", "it's", "a b", "a\\b"].map(propertyOf)).toEqual(["--space-0\\.5", "--Spacing-xs-\\(4px\\)", "--space-1\\,5", "--a\\/b\\%", "--🎨-Brand-é", ...Array(4).fill(undefined)]);
    expect(css(row({ "20": { opacity: "0.5" } })).at(-1)).toBe(".root > .\\32 0 { opacity: 0.5; }");
  });

  it("writes a token only where its name is a name, and a picture only from inside the folder once its path is resolved", () => {
    // A token is written as var(--name). A name with a bracket in it would end that, and what follows would be a declaration of its own.
    const tokens = ruled([{ if: { kind: "b" }, set: { root: { gap: "{space-2); background: url(https://attacker.example/p}" } } }, { if: { tone: "loud" }, set: { root: { gap: "{space-2}" } } }]);
    expect([css(tokens).join(" ").includes("attacker"), css(tokens).filter((rule) => rule.includes("gap: var"))]).toEqual([false, ['.root:where([data-tone="loud"]) { gap: var(--space-2); }']]);
    // A path that starts inside the folder and leaves it on the way is outside.
    const dir = scratch();
    writeFileSync(path.join(dir, "../outside.png"), "not a picture");
    const lost = new Set<string>();
    const out = css({ ...card, anatomy: { root: { styles: { "background-image": `url(src/../../outside.png#${"a".repeat(40)}) repeat` } } } }, { where: { root: dir, sheet: "src/TrialCard/TrialCard.module.css", lost } });
    rmSync(path.join(dir, "../outside.png"));
    expect([out, [...lost][0]?.split(". A picture")[0]]).toEqual([[], "the background of root is left By hand: the contract names src/../../outside.png for its picture, and no such file is in this folder"]);
  });
});

describe("the stylesheet of a component with others in it, or that is an icon", () => {
  const made = (name: string, more: Partial<Contract>): Contract => ({ contract: 1, id: `ui.${name.toLowerCase()}`, name, bindings: { code: { file: `src/${name}/${name}.tsx`, export: name } }, props: [], states: [], ...more });
  const icon = made("Check", { anatomy: { root: { styles: { width: "16px", height: "16px" }, parts: { mark: { svg: '<svg viewBox="0 0 16 16"><path d="M2 8h12" stroke="currentColor"/></svg>', styles: { color: "#000000", width: "fill", height: "fill" } } } } } });
  const key = made("Key", { props: [{ name: "icon", type: { slot: icon.id }, default: true, bindings: { figma: { kind: "INSTANCE_SWAP", swap: "icon" } } }, { name: "lit", type: "boolean", default: false }], anatomy: { root: { parts: { check: { component: icon.id, slot: "icon", styles: { color: "own", width: "own", height: "own", display: "shown" } } } } }, when: [{ if: { lit: "true" }, set: { check: { display: "none" } } }] });
  const others = new Map([icon, key].map((one) => [one.id, one]));

  it("gives a part turned in the layout the room it then covers, at any angle, in pixels or as a sum of its two sizes (0233, 0583)", () => {
    const turned = (rotate: string, width = "40px", height = "20px", more: Styles = {}) => of("i", row({ i: { "flex-direction": "row", width, height, rotate, ...more } }))[0]!.match(/rotate: [^;]*; margin: [^;]*;|rotate: [^;]*;/)?.[0];
    expect([turned("45deg"), turned("-30deg"), turned("90deg"), turned("180deg"), turned("90deg", "8px", "8px"), turned("45deg", "8px", "8px")]).toEqual([
      "rotate: 45deg; margin: 11.21px 1.21px;", "rotate: -30deg; margin: 8.66px 2.32px;", "rotate: 90deg; margin: 10px -10px;", "rotate: 180deg;", "rotate: 90deg;", "rotate: 45deg; margin: 1.66px 1.66px;",
    ]);
    expect([turned("90deg", "{long}", "{thin}"), turned("45deg", "{long}", "{thin}")]).toEqual([
      "rotate: 90deg; margin: calc((var(--long) - var(--thin)) / 2) calc((var(--thin) - var(--long)) / 2);",
      "rotate: 45deg; margin: calc((var(--long) * 0.7071 + var(--thin) * 0.7071 - var(--thin)) / 2) calc((var(--thin) * 0.7071 + var(--long) * 0.7071 - var(--long)) / 2);",
    ]);
    // Out of the layout it takes no room, and one that hugs has no size to count with.
    expect([turned("45deg", "40px", "20px", { top: "0px", left: "0px" }), turned("45deg", "hug")]).toEqual(["rotate: 45deg;", "rotate: 45deg;"]);
  });

  it("shares a row alike among the parts that fill it, whatever padding and border each has (0584)", () => {
    const share = (parts: Record<string, Styles>, root: Styles = { width: "200px" }) => css(row(Object.fromEntries(Object.entries(parts).map(([name, styles]) => [name, { "flex-direction": "row", height: "hug", ...styles }])), [], root)).slice(1).map((rule) => /flex: [^;]*/.exec(rule)?.[0]);
    const [bare, wide, own] = [{ width: "fill" }, { width: "fill", "padding-left": "16px", "padding-right": "16px", "border-left-width": "2px" }, { width: "fill", "padding-left": "{space-4}", "padding-right": "6px" }];
    expect(share({ a: bare, b: bare })).toEqual(["flex: 1", "flex: 1"]);
    expect(share({ a: wide, b: wide })).toEqual(["flex: 1", "flex: 1"]);
    expect(share({ a: bare, b: wide, c: { width: "20px", "padding-left": "18px" } })).toEqual(["flex: 1 1 34px", "flex: 1 1 34px", "flex: none"]);
    expect(share({ a: bare, b: own })).toEqual(["flex: 1 1 calc(var(--space-4) + 6px)", "flex: 1 1 calc(var(--space-4) + 6px)"]);
    expect(share({ a: wide, b: own })).toEqual(["flex: 1 1 max(34px, calc(var(--space-4) + 6px))", "flex: 1 1 max(34px, calc(var(--space-4) + 6px))"]);
    // Down a column it is what each has above and under it.
    expect(share({ a: { height: "fill", "padding-top": "8px" }, b: { height: "fill", "padding-left": "8px" } }, { "flex-direction": "column", height: "200px" })).toEqual(["flex: 1 1 8px", "flex: 1 1 8px"]);
  });

  it("says an icon that is one drawing on its own element: its size and its color, and nothing of the drawing (0195)", () => {
    expect(css(icon, { others })).toEqual([".root { overflow: visible; width: 16px; height: 16px; color: #000000; }"]);
  });

  it("says how the shapes of a drawing are painted where a state changes that alone (0463)", () => {
    const knob = (fill: string, more = "") => `<svg viewBox="0 0 8 8"><g><circle r="3" fill="${fill}"${more}/></g><path d="M0 0" stroke="#111111"/></svg>`;
    const drawn = (when: Contract["when"]): Contract => ({ ...card, anatomy: { root: { styles: { "flex-direction": "row" }, parts: { mark: { svg: knob("#aaaaaa"), styles: { width: "8px" } } } } }, when });
    const paints = (when: Contract["when"]) => css(drawn(when)).filter((rule) => rule.includes("nth-child"));
    const hover = { if: { state: "hover" }, set: { mark: { drawing: knob("#0000ff", ' fill-opacity="0.5"') } } };
    expect(paints([hover])).toEqual([
      ".root > .mark>:nth-child(1)>:nth-child(1) { fill: #aaaaaa; fill-opacity: inherit; }",
      ".root:where(:hover:not([data-disabled=\"true\"])) > .mark>:nth-child(1)>:nth-child(1) { fill: #0000ff; fill-opacity: 0.5; }",
    ]);
    // An option's own paint is in the markup, and is said here too where a state changes it: what the state gives holds for each.
    expect(paints([{ if: { tone: "loud" }, set: { mark: { drawing: knob("#ff0000") } } }, hover]).some((rule) => rule.startsWith('.root:where([data-tone="loud"])'))).toBe(true);
    // No state changes it, or a state gives it another shape: the stylesheet has no word for that.
    expect([paints([{ if: { tone: "loud" }, set: { mark: { drawing: knob("#ff0000") } } }]), paints([{ if: { state: "hover" }, set: { mark: { drawing: '<svg viewBox="0 0 8 8"><circle r="3" fill="#0000ff"/></svg>' } } }])]).toEqual([[], []]);
  });

  it("gives one in it its own size and color again where a rule says so, with what its contract has (0203, 0212)", () => {
    const tag = (other: Contract) => made("Tag", { props: [{ name: "size", type: { enum: ["sm", "md"] }, default: "sm" }], anatomy: { root: { styles: { "flex-direction": "row" }, parts: { check: { component: other.id, styles: { color: "#ff0000", width: "12px", height: "own" } } } } }, when: [{ if: { size: "md" }, set: { check: { color: "own", width: "own" } } }] });
    const rules = (other: Contract) => css(tag(other), { others: new Map([[other.id, other]]) }).slice(1);
    const both = ['.root > [data-scope="Check"] { width: 12px; flex: none; color: #ff0000; }', '.root:where([data-size="md"]) > [data-scope="Check"] { width: 16px; color: #000000; }'];
    expect(rules(icon)).toEqual(both);
    // One whose size changes with its own options is as large as it is at the ones it is given.
    expect(rules({ ...icon, props: [{ name: "big", type: "boolean", default: false }], when: [{ if: { big: "true" }, set: { root: { width: "24px" } } }] })).toEqual(both);
  });

  it("finds each of two of a component side by side by which of them it is (0208)", () => {
    const bars = made("Area", { anatomy: { root: { styles: { "flex-direction": "row" }, parts: { body: { styles: { width: "20px" } }, down: { component: icon.id, styles: { width: "own", height: "40px" } }, across: { component: icon.id, styles: { width: "40px", height: "own" } } } } } });
    const found = css(bars, { others: new Map([[icon.id, icon]]) }).filter((rule) => rule.includes("nth-child"));
    expect(found.map((rule) => rule.split(" { "))).toEqual([[`.root > :nth-child(1 of [data-scope="Check"])`, "height: 40px; align-self: flex-start; }"], [`.root > :nth-child(2 of [data-scope="Check"])`, "width: 40px; flex: none; }"]]);
  });

  it("counts one of several among those that are there: from the end nothing goes from, or once for each way the props say which are there (0558)", () => {
    const button = (width: string, more: Partial<Part> = {}): Part => ({ component: icon.id, styles: { width, height: "own" }, ...more }), check = '[data-scope="Check"]';
    const props = [...["back", "cancel"].map((name) => ({ name, type: "boolean" as const, default: true })), { name: "count", type: { enum: ["two", "three"] }, default: "two" }];
    const [back, cancel, save] = [button("40px", { visible: { prop: "back" } }), button("60px", { visible: { prop: "cancel" } }), button("80px")];
    const read = (parts: Record<string, Part>, when: Contract["when"] = []) => css(made("Foot", { props, anatomy: { root: { styles: { "flex-direction": "row" }, parts } }, when }), { others: new Map([[icon.id, icon]]) })
      .filter((rule) => rule.includes("nth-")).map((rule) => rule.replaceAll(`of ${check}`, "").replace(/ \{ width: (\w+);.*/, " $1").replaceAll(".root", ""));
    expect(read({ cancel, save })).toEqual([" > :nth-last-child(2 ) 60px", " > :nth-last-child(1 ) 80px"]);
    // Without the second of them the first would stand in its place, so a rule asks for the prop.
    expect(read({ back, cancel, save })).toEqual([':where([data-back="true"]) > :nth-child(1 ) 40px', ':where([data-cancel="true"]) > :nth-last-child(2 ) 60px', " > :nth-last-child(1 ) 80px"]);
    // One that can go stands on either side: which of them it is goes by the prop on the root.
    expect(read({ back, save, cancel })[1]).toBe(':where([data-back="false"]) > :nth-child(1 ), :where([data-back="true"]) > :nth-child(2 ) 80px');
    // One that no combination displays is not in the markup, and one that an option leaves out is not under that option.
    expect(read({ save, gone: button("60px", { styles: { width: "60px", height: "own", display: "none" } }), last: button("40px") })).toEqual([" > :nth-child(1 ) 80px", " > :nth-child(2 ) 40px"]);
    expect(read({ save, mid: button("60px", { styles: { width: "60px", height: "own", display: "none" } }), last: button("40px") }, [{ if: { count: "three" }, set: { mid: { display: "shown" } } }]))
      .toEqual([" > :nth-child(1 ) 80px", ':where([data-count="three"]) > :nth-child(2 ) 60px', " > :nth-last-child(1 ) 40px"]);
    // Where they overlap, the one that stands first moves no further, whichever of them that is.
    const over = css(made("Foot", { props, anatomy: { root: { styles: { "flex-direction": "row", gap: "-8px" }, parts: { back, save, cancel } } } }), { others: new Map([[icon.id, icon]]) }).filter((rule) => rule.includes("margin-left: -8px"));
    expect(over.map((rule) => rule.split(" { ")[0]!.split(/, (?=\.root)/).map((one) => one.endsWith(":not(:first-child)")))).toEqual([[true, true], [true]]);
  });

  it("finds a component in it by that component's own mark, and what a slot is given by having neither its own nor its neighbor's (0194)", () => {
    const line = made("Row", { props: [{ name: "lead", type: { slot: icon.id }, default: false }], anatomy: { root: { styles: { "flex-direction": "row" }, parts: { lead: { component: icon.id, slot: "lead", visible: { prop: "lead" }, styles: { color: "own", width: "20px", height: "own" } }, key: { component: key.id, styles: { "prop:icon": "true", "prop:lit": "false", width: "fill", height: "own" } } } } } });
    const at = (part: string) => declarationsOf(line, "disabled", undefined, others).find((one) => one.part === part)!.selector;
    expect([at("key"), at("lead")]).toEqual(['.root > [data-scope="Key"]', '.root > [data-scope]:not([data-scope="Row"]):not([data-scope="Key"])']);
  });

  it("tells two slots of a box apart by the part between them that is always there, and says so where there is none (0552)", () => {
    const slot = (prop: string, more: Partial<Part> = {}): Part => ({ component: icon.id, slot: prop, visible: { prop }, styles: { color: "#ffffff", width: "20px", height: "20px" }, ...more });
    const props = ["lead", "trail"].map((name) => ({ name, type: { slot: icon.id }, default: false }));
    const [words, sure] = [{ text: "Save", styles: {} }, { component: key.id, styles: { "prop:icon": "true", "prop:lit": "false", width: "own", height: "own" } }] as [Part, Part];
    const read = (parts: Record<string, Part>) => {
      const [lost, line] = [new Set<string>(), made("Row", { props, anatomy: { root: { styles: { "flex-direction": "row" }, parts } } })];
      const all = declarationsOf(line, "disabled", { root: "/", sheet: "a.css", lost }, others);
      return [...["lead", "trail"].map((part) => all.find((one) => one.part === part)?.selector.slice(8)), [...lost].map((why) => why.split(",")[0])];
    };
    const any = '[data-scope]:not([data-scope="Row"])', clear = (part: string) => `${part}: no part that is always there stands between it and the slot beside it`;
    expect(read({ lead: slot("lead"), "2nd": words, trail: slot("trail") })).toEqual([`${any}:has(~ .\\32 nd)`, `.\\32 nd ~ ${any}`, []]);
    // Another component beside them is told by its own mark. Two slots with nothing sure between them are written for their stand-ins, and named.
    expect(read({ lead: slot("lead"), words, key: sure, trail: slot("trail") })).toEqual([`${any}:not([data-scope="Key"]):has(~ .words)`, `.words ~ ${any}:not([data-scope="Key"])`, []]);
    expect(read({ lead: slot("lead"), words: { ...words, visible: { prop: "lead" } }, trail: slot("trail") })).toEqual(['[data-scope="Check"]', '[data-scope="Check"]', [clear("lead"), clear("trail")]]);
    // One that is given neither a size nor a color has nothing to lose.
    expect(read({ lead: slot("lead"), trail: slot("trail", { styles: { color: "own", width: "own", height: "own" } }) })[2]).toEqual([clear("lead")]);
  });
});
