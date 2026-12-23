// A designer's change lands in code however the component is styled (0173): where a value or a class stands in a script, and what a class can
// become. The last tests run the whole command in a real browser, with the stand-in for Figma: a plain stylesheet, styles in a script, and
// utility classes.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { loadProject } from "../src/react/read-props";
import { blocksFor, blocksOf, stylePlaces } from "../src/react/add-styles";
import { classesOf, gives, ownScripts, placesIn, sayings } from "../src/react/script-places";
import { withSwaps } from "../src/react/swap";
import type { RawValue } from "@dsc/core";
import { change, contract, file, run, simFigma, withFigma } from "./run";
import { cleanup, scratch, scratchTailwind, tailwind } from "./scratch";

afterAll(cleanup);

const SHEET = `@layer utilities {
  .px-4 { padding-inline: calc(var(--spacing) * 4); }
  .p-\\[16px\\] { padding: 16px; }
  .rounded-\\(--radius-md\\) { border-radius: var(--radius-md); }
  .bg-brand { background-color: var(--brand); }
  .bg-accent { background-color: var(--accent); }
  .hover\\:bg-brand { &:hover { @media (hover: hover) { background-color: var(--brand); } } }
  .text-sm { font-size: 14px; line-height: 20px; }
}
/* .ghost { color: red } */ @font-face { src: url("a{b"); }
`;
const classes = classesOf("app.css", SHEET);
const swaps = (script: string, from: string, to: string, fields: string[], form?: string) =>
  placesIn("a.tsx", script, [[0, script.length]], { from, to, fields }, classes, (token) => ({ "--spacing": "4px" })[token], form).map((one) => [one.from, one.to, one.line, (one.rules ?? []).map((rule) => rule.to)]);

describe("where a value stands in a script", () => {
  it("finds the classes of a stylesheet, whatever stands around them", () => {
    expect([...classes.keys()]).toEqual(["px-4", "p-[16px]", "rounded-(--radius-md)", "bg-brand", "bg-accent", "hover:bg-brand", "text-sm"]);
    expect(SHEET.slice(0, classes.get("hover:bg-brand")![0]!.end).endsWith("} } }")).toBe(true);
  });

  it("changes a class for one that sets the wanted value, and says the rule the build has yet to make", () => {
    const form = "{name}-[{value}]";
    // The number of a scale, and then the form for a value of one's own. A value that is on no step of the scale has the second alone.
    expect(swaps('const a = "flex px-4";', "16px", "20px", ["padding-left", "padding-right"], form)).toEqual([
      ["px-4", "px-5", 1, [".px-5{ padding-inline: calc(var(--spacing) * 5); }"]], ["px-4", "px-[20px]", 1, [".px-\\[20px\\]{ padding-inline: 20px; }"]]]);
    expect(swaps('const a = "px-4";', "16px", "19px", ["padding-left"], form).map((one) => one[1])).toEqual(["px-[19px]"]);
    expect(swaps('const a = "px-4";', "16px", "19px", ["padding-left"])).toEqual([]);
    // The value in the class's own name, and a token alone in round brackets.
    expect(swaps('const a = "p-[16px]";', "16px", "20px", ["padding-left"])).toEqual([["p-[16px]", "p-[20px]", 1, [".p-\\[20px\\]{ padding: 20px; }"]]]);
    expect(swaps('const a = "rounded-(--radius-md)";', "var(--radius-md)", "var(--radius-sm)", ["border-top-left-radius"]).map((one) => one[1])).toEqual(["rounded-(--radius-sm)"]);
    expect(swaps('const a = "rounded-(--radius-md)";', "var(--radius-md)", "6px", ["border-top-left-radius"]).map((one) => one[1])).toEqual(["rounded-[6px]"]);
    // A class that is there already needs no rule, and one with a condition keeps it.
    expect(swaps('const a = "bg-brand";', "var(--brand)", "var(--accent)", ["background-color"])).toEqual([["bg-brand", "bg-accent", 1, []]]);
    expect(swaps('const a = "hover:bg-brand";', "var(--brand)", "#ff0000", ["background-color"], form)).toEqual([
      ["hover:bg-brand", "hover:bg-[#ff0000]", 1, [".hover\\:bg-\\[\\#ff0000\\]{ &:hover { @media (hover: hover) { background-color: #ff0000; } } }"]]]);
    // Where the value is there with nothing said, the class goes first (0534).
    expect(swaps('const a = "flex p-[16px]";', "16px", "0px", ["padding-left", "padding-top"]).map(([was, now]) => [was, now])).toEqual([[" p-[16px]", ""], ["p-[16px]", "p-[0px]"]]);
    // A class that sets another field is no place, nor one that is known to give another value or to set the other two sides.
    expect(swaps('const a = "text-sm bg-brand";', "16px", "20px", ["padding-left"], form)).toEqual([]);
    expect(swaps('const a = "px-4 p-[16px]";', "12px", "20px", ["padding-left"], form)).toEqual([]);
    expect(swaps('const a = "px-4";', "16px", "20px", ["padding-top"], form)).toEqual([]);
    // One that gives two sides its one value is a place for either, and what it becomes gives both the new one.
    const both = placesIn("a.tsx", 'const a = "x-8";', [[0, 16]], { from: "8px", to: "19px", fields: ["padding-left"] }, classesOf("b.css", ".x-8 { padding-left: 8px; padding-right: 8px; }"), undefined, form);
    expect(both.map((one) => [one.to, one.rules![0]!.to])).toEqual([["x-[19px]", ".x-\\[19px\\]{ padding-left: 19px; padding-right: 19px; }"]]);
  });

  it("gives no value of one's own to a class that says several things, and finds a system's next text size (0485)", () => {
    const sheet = ".text-sm { font-size: 14px; line-height: 20px; } .text-base { font-size: var(--text-base); line-height: 24px; } .text-lg { font-size: 18px; line-height: 28px; } .size-4 { width: calc(var(--step) * 4); height: calc(var(--step) * 4); } .leading-6 { --lead: calc(var(--step) * 6); line-height: calc(var(--step) * 6); } .text-xs\\/5 { font-size: 12px; line-height: calc(var(--step) * 5); }";
    const become = (name: string, from: string, to: string, field: string) => placesIn("a.tsx", `const a = "${name}";`, [[0, 99]], { from, to, fields: [field] }, classesOf("b.css", sheet), (token) => ({ "--text-base": "16px", "--step": "4px" })[token], "{name}-[{value}]").map((one) => [one.to, ...(one.rules ?? []).map((rule) => rule.to)]);
    // text-[22px] says how large the letters are, whatever the line's height in text-sm. A token and the value it is worth are two.
    expect([become("text-sm", "20px", "22px", "line-height"), become("text-sm", "14px", "16px", "font-size")]).toEqual([[], []]);
    expect([become("text-sm", "14px", "18px", "font-size"), become("text-sm", "14px", "var(--text-base)", "font-size")]).toEqual([[["text-lg"]], [["text-base"]]]);
    // All that the build's class would say is in the rule that is tried.
    expect(become("size-4", "16px", "21px", "width")).toEqual([["size-[21px]", ".size-\\[21px\\]{ width: 21px; height: 21px; }"]]);
    expect(become("leading-6", "24px", "21px", "line-height")).toEqual([["leading-[21px]", ".leading-\\[21px\\]{ --lead: 21px; line-height: 21px; }"]]);
    // One that says the line's height behind a slash has another number there, and is of the system by the word before it.
    expect(become("text-xs/5", "20px", "18px", "line-height")).toEqual([["text-xs/4.5", ".text-xs\\/4\\.5{ font-size: 12px; line-height: calc(var(--step) * 4.5); }"]]);
    expect(sayings(classesOf("b.css", ".text-xs\\/5 { font-size: var(--text-xs); line-height: calc(var(--step) * 5); }"), () => undefined).tells("text-xs/5", "line-height")).toBe(true);
  });

  it("knows the first step of a scale, whose rule leaves the 1 out (0531)", () => {
    const sheet = classesOf("a.css", ".px-1 { padding-inline: var(--spacing); } .p-2 { padding: calc(var(--spacing) * 2); }");
    const become = (name: string, from = "var(--spacing)", to = "12px") => placesIn("a.tsx", `const a = "${name}";`, [[0, 99]], { from, to, fields: ["padding-left"] }, sheet, () => "0.25rem").map((one) => one.to);
    expect([become("px-1"), become("p-2"), become("p-2", "8px", "var(--spacing)")[0]]).toEqual([["px-3"], [], "p-1"]);
    // As a length it is said by that step only where the build keeps the 1.
    const kept = classesOf("a.css", ".p-2 { padding: calc(var(--spacing) * 2); } .m-1 { margin: calc(var(--spacing) * 1); }");
    expect([sheet, kept].map((all) => placesIn("a.tsx", 'const a = "p-2";', [[0, 99]], { from: "8px", to: "4px", fields: ["padding-left"] }, all, () => "0.25rem").map((one) => one.to))).toEqual([[], ["p-1"]]);
  });

  it("knows an endless corner by the name a system has for it (0488)", () => {
    const sheet = (endless: string) => classesOf("a.css", `.rounded-md { border-radius: 6px; } .rounded-full { border-radius: ${endless}; } .rounded-lg { border-radius: 8px; }`);
    const become = (name: string, from: string, to: string, endless = "calc(infinity * 1px)") => placesIn("a.tsx", `const a = "${name}";`, [[0, 99]], { from, to, fields: ["border-top-left-radius"] }, sheet(endless)).map((one) => one.to);
    expect([become("rounded-md", "6px", "9999px"), become("rounded-md", "6px", "9999px", "3.40282e38px"), become("rounded-full", "9999px", "8px")]).toEqual([["rounded-full"], ["rounded-full"], ["rounded-lg"]]);
  });

  it("keeps the unit a class has in its name (0486)", () => {
    const rem = classesOf("a.css", ".text-\\[0\\.8rem\\] { font-size: 0.8rem; }");
    const found = placesIn("a.tsx", 'const a = "text-[0.8rem]";', [[0, 26]], { from: "12.8px", to: "14px", fields: ["font-size"] }, rem);
    expect(found.map((one) => [one.to, one.rules![0]!.to])).toEqual([["text-[0.875rem]", ".text-\\[0\\.875rem\\]{ font-size: 0.875rem; }"]]);
  });

  it("offers only classes that the project's build makes, with the value that was tried (0527), also under zero (0534)", () => {
    const given = "flex-col items-start justify-start text-left uppercase text-[13px] text-gray-900 bg-surface-raised border border-gray-200 px-4 leading-[20px] size-4 -top-1 left-2 rotate-45 h-px";
    const dir = scratchTailwind({ "src/tailwind.css": '@import "tailwindcss/theme.css" layer(theme);\n@import "tailwindcss/utilities.css" layer(utilities);\n@theme static { --color-surface-raised: #ffffff; }\n', "src/Note/Note.tsx": `export const a = "${given}";\n` });
    const built = () => classesOf("a.css", file(dir, ".built/tailwind.css"));
    const [had, worth] = [built(), (token: string) => ({ "--spacing": "0.25rem", "--text-lg": "18px", "--color-gray-200": "#e5e7eb", "--color-gray-900": "#101828", "--color-blue-50": "#eff6ff", "--color-surface-raised": "#ffffff" })[token]];
    const both = "{name}-[{value}] [{property}:{value}]";
    const ROWS: [name: string, field: string, from: string, to: string, form: string, becomes: string | undefined][] = [
      // What says the value is the longest end that the class's own rule says.
      ["border-gray-200", "border-color", "var(--color-gray-200)", "#7a1f5c", both, "border-[#7a1f5c]"],
      ["bg-surface-raised", "background-color", "var(--color-surface-raised)", "#7a1f5c", both, "bg-[#7a1f5c]"],
      // A word, and a token in a name that two properties have, are said by the property's own name.
      ["items-start", "align-items", "flex-start", "flex-end", both, "[align-items:flex-end]"],
      ["justify-start", "justify-content", "flex-start", "space-between", both, "[justify-content:space-between]"],
      ["flex-col", "flex-direction", "column", "row", both, "[flex-direction:row]"],
      ["text-left", "text-align", "left", "center", both, "[text-align:center]"],
      ["uppercase", "text-transform", "uppercase", "capitalize", both, "[text-transform:capitalize]"],
      // With nothing said it is there: the class goes first (0534).
      ["uppercase", "text-transform", "uppercase", "none", both, ""],
      ["items-start", "align-items", "flex-start", "flex-end", "{name}-[{value}]", undefined],
      ["text-[13px]", "font-size", "13px", "var(--text-lg)", both, "[font-size:var(--text-lg)]"],
      ["border-gray-200", "border-color", "var(--color-gray-200)", "var(--color-blue-50)", both, "[border-color:var(--color-blue-50)]"],
      ["border-gray-200", "border-color", "var(--color-gray-200)", "var(--color-blue-50)", "{name}-[{value}]", "border-[var(--color-blue-50)]"],
      // One that another property's class names has a class of that name (0244).
      ["bg-surface-raised", "background-color", "var(--color-surface-raised)", "var(--color-gray-200)", both, "bg-gray-200"],
      ["leading-[20px]", "line-height", "20px", "normal", both, "leading-[normal]"],
      ["size-4", "width", "16px", "21px", both, "size-[21px]"],
      // The dash before a name is the number's sign. Where no class of the property has one, the number is said as it is.
      ["-top-1", "top", "-4px", "-6px", both, "-top-1.5"],
      ["-top-1", "top", "-4px", "8px", both, "top-2"],
      ["-top-1", "top", "-4px", "-5px", both, "top-[-5px]"],
      ["left-2", "left", "8px", "-8px", both, "left-[-8px]"],
      ["rotate-45", "rotate", "45deg", "90deg", both, "rotate-[90deg]"],
      ["h-px", "height", "1px", "2px", both, "h-[2px]"],
      // The build's own `left-1` is the token, not its length (0531).
      ["left-2", "left", "8px", "4px", both, "left-[4px]"],
    ];
    const offers = ROWS.map(([name, field, from, to, form]) => placesIn("a.tsx", `const a = "${given}";`, [[0, 999]], { from, to, fields: [field] }, had, worth, form).filter((one) => one.was === name).map((one) => one.to));
    expect(offers.map(([first]) => first)).toEqual(ROWS.map((row) => row[5]));
    writeFileSync(path.join(dir, "src/Note/Note.tsx"), offers.flat().join(" "));
    execFileSync(process.execPath, [path.join(tailwind, "build.mjs"), dir], { stdio: "pipe" });
    const now = built();
    expect(offers.flatMap((some, n) => some.filter((one) => one && !now.get(one)?.every((rule) => gives(rule, ROWS[n]![1], ROWS[n]![3], worth))))).toEqual([]);
  });

  it("finds a value in a template, in an object and as a number", () => {
    const script = 'const A = styled.div`\n  color: red;\n  padding: 12px ${x} 12px;\n`;\nconst b = { paddingInline: "12px", gap: 12, width: wide ? "12px" : 3 };\nconst c = "12px";\n';
    expect(swaps(script, "12px", "16px", ["padding-left", "padding-right"])).toEqual([["12px", "16px", 3, []], ["12px", "16px", 5, []]]);
    expect(swaps(script, "12px", "16px", ["column-gap", "gap"])).toEqual([["12", "16", 5, []]]);
    expect(swaps(script, "12px", "var(--space-3)", ["gap"])).toEqual([["12", '"var(--space-3)"', 5, []]]);
    expect(swaps(script, "12px", "16px", ["width"])).toEqual([["12px", "16px", 5, []]]);
    // What names a side, or one of the two gaps, is for that one alone (0427).
    expect(swaps('const d = {\n  right: 12,\n  left: 12,\n  columnGap: 12,\n};\n', "12px", "16px", ["left", "row-gap"])).toEqual([["12", "16", 3, []]]);
  });
});

it("takes as a component's own what it alone is made with", () => {
  const dir = scratch({
    "src/Two/Two.styles.ts": 'export const two = "a";\n', "src/Two/shared.ts": 'export const both = "b";\n', "src/Two/Other.tsx": 'import { both } from "./shared";\nexport const Other = () => <i className={both} />;\n',
    "src/Two/Two.tsx": 'import { both } from "./shared";\nimport { two } from "./Two.styles";\nconst mine = "c";\nconst ours = "d";\nexport const variants = { a: mine };\nexport function Two() {\n  return <b className={`${two} ${both} ${ours} ${variants.a}`} />;\n}\nexport function Tail() {\n  return <i className={ours} />;\n}\n',
  });
  const own = ownScripts(loadProject(dir, "tsconfig.json"), ["src/Two/Two.tsx", "src/Two/Two.styles.ts", "src/Two/shared.ts"], "src/Two/Two.tsx", "Two");
  const text = file(dir, "src/Two/Two.tsx");
  expect([...own.keys()]).toEqual(["src/Two/Two.tsx", "src/Two/Two.styles.ts"]);
  expect(own.get("src/Two/Two.tsx")!.map(([a, b]) => text.slice(a, b).split("\n")[0]).sort()).toEqual(["const mine = \"c\";", "export const variants = { a: mine };", "export function Two() {"]);
});

describe("a designer's change, over the whole command", () => {
  const changed = async (dir: string, target: string, set: Record<string, number>) => {
    withFigma(dir);
    const figma = simFigma();
    await run(dir, `generate ${target}`, figma.link);
    const first = await run(dir, "sync --apply", figma.link);
    const one = [...figma.sets.values()][0]!;
    figma.designer(one.nodeId, [{ op: "look", tokens: {}, variants: one.variants.map((variant) => ({ nodeId: variant.nodeId, layers: [{ path: [], set }] })) }]);
    const second = await run(dir, "sync --apply", figma.link);
    return { first, second, figma };
  };
  const SIDES = { paddingLeft: 20, paddingRight: 20 };

  it("goes into a plain stylesheet, where no other component has its classes", async () => {
    const files = (extra = "") => ({
      "src/Note/Note.css": ".note { margin: 0; padding: 4px 12px; font-family: Inter; }\n",
      "src/Note/Note.tsx": 'import "./Note.css";\nexport function Note({ children }: { children: string }) {\n  return <p className="note">{children}</p>;\n}\n',
      ...(extra ? { "src/Note/Use.tsx": extra } : {}),
    });
    const dir = scratch(files());
    const { second } = await changed(dir, "src/Note/Note.tsx", SIDES);
    expect([second.code, second.text.includes("src/Note/Note.css: now uses 20px in place of 12px (line 1)"), file(dir, "src/Note/Note.css")]).toEqual([0, true, ".note { margin: 0; padding: 4px 20px; font-family: Inter; }\n"]);
    const shared = scratch(files('export const Use = () => <p className="note wide" />;\n'));
    const other = await changed(shared, "src/Note/Note.tsx", SIDES);
    expect([other.second.code, other.second.text.includes("src/Note/Use.tsx has its class note"), file(shared, "src/Note/Note.css").includes("12px")]).toEqual([1, true, true]);
  });

  it("makes a line as wide as the set has it, though a browser cuts it to whole pixels of its screen, and no other variant's (0489)", async () => {
    const css = ".note { border: 1px solid #ff0000; font-family: Inter; }\n.note-danger { color: #ff0000; }\n.note-quiet { border-width: 1.2px; }\n";
    const dir = scratch({ "src/Note/Note.css": css, "src/Note/Note.tsx": 'import "./Note.css";\nexport function Note({ tone = "info", children }: { tone?: "info" | "danger" | "quiet"; children: string }) {\n  return <p className={`note note-${tone}`}>{children}</p>;\n}\n' });
    const { figma } = await changed(dir, "src/Note/Note.tsx", {});
    const wide = async (tones: string[]) => {
      const [set, one] = [Object.fromEntries(["Top", "Right", "Bottom", "Left"].map((side) => [`stroke${side}Weight`, 1.2])), [...figma.sets.values()][0]!];
      figma.designer(one.nodeId, [{ op: "look", tokens: {}, variants: one.variants.filter(({ values }) => tones.includes(values.Tone!)).map(({ nodeId }) => ({ nodeId, layers: [{ path: [], set }] })) }]);
      return [(await run(dir, "sync --apply", figma.link)).code, file(dir, "src/Note/Note.css"), (await run(dir, "status", figma.link)).code];
    };
    const danger = css.replace("color: #ff0000;", "color: #ff0000; border-width: 1.2px;");
    expect(await wide(["Danger"])).toEqual([0, danger, 0]);
    // The one that says so already gets no line more.
    expect(await wide(["Info", "Quiet"])).toEqual([0, danger.replace("1px", "1.2px"), 0]);
  });

  it("goes into the margins that give a gap, and stays in the unit that stands there (0486)", async () => {
    const css = ".note { padding: 0.5rem 0.75rem; border-radius: 0.25rem; font-family: Inter; }\n.note-danger { background: #ffe0e0; }\n.note-a { margin: 0 0 8px; }\n.note-b { margin: 0 0 0.5rem; }\n.note-c { margin: 0; }\n";
    const dir = scratch({
      "src/Note/Note.css": css,
      "src/Note/Note.tsx": 'import "./Note.css";\nexport function Note({ tone = "info", children }: { tone?: "info" | "danger"; children: string }) {\n  return <div className={`note note-${tone}`}><p className="note-a">{children}</p><p className="note-b">Two</p><p className="note-c">Three</p></div>;\n}\n',
    });
    // The two margins are one gap: neither passes alone.
    const { second, figma } = await changed(dir, "src/Note/Note.tsx", { gap: 12, ...SIDES });
    const wide = css.replace("0.75rem", "1.25rem").replace("0 0 8px", "0 0 12px").replace("0 0 0.5rem", "0 0 0.75rem");
    expect([second.code, file(dir, "src/Note/Note.css")]).toEqual([0, wide]);
    // A line of one variant's own too.
    const one = [...figma.sets.values()][0]!;
    const danger = one.variants.filter(({ values }) => values.Tone === "Danger").map(({ nodeId }) => ({ nodeId, layers: [{ path: [], set: { topLeftRadius: 8, topRightRadius: 8, bottomRightRadius: 8, bottomLeftRadius: 8 } }] }));
    figma.designer(one.nodeId, [{ op: "look", tokens: {}, variants: danger }]);
    expect([(await run(dir, "sync --apply", figma.link)).code, file(dir, "src/Note/Note.css")]).toEqual([0, wide.replace("#ffe0e0;", "#ffe0e0; border-radius: 0.5rem;")]);
  });

  it("goes into styles in a script", async () => {
    const dir = scratch({
      "src/Note/Note.tsx": 'const look = { margin: 0, paddingInline: 12, paddingBlock: "4px", fontFamily: "Inter" };\nexport function Note({ children }: { children: string }) {\n  return <p style={look}>{children}</p>;\n}\n',
    });
    const { second } = await changed(dir, "src/Note/Note.tsx", SIDES);
    expect([second.code, second.text.includes("src/Note/Note.tsx: now uses 20 in place of 12 (line 1)"), file(dir, "src/Note/Note.tsx").split("\n")[0]]).toEqual([0, true, 'const look = { margin: 0, paddingInline: 20, paddingBlock: "4px", fontFamily: "Inter" };']);
  });

  it("goes into the classes of a component, and says that the styles have to be built", async () => {
    const dir = scratchTailwind({
      "src/Note/Note.tsx": 'const look = "inline-flex px-3 py-1 [font-family:Inter]";\nexport function Note({ children }: { children: string }) {\n  return <p className={look}>{children}</p>;\n}\n',
    });
    change(dir, "dsc.config.json", '"width": "320px"', '"width": "320px", "classes": "{name}-[{value}]"');
    const { first, second, figma } = await changed(dir, "src/Note/Note.tsx", SIDES);
    expect([first.code, second.code, second.text.includes("px-5 in place of px-3 (line 1)"), second.text.includes("has no rule yet for px-5. Build your styles before the next run.")]).toEqual([0, 1, true, true]);
    expect(file(dir, "src/Note/Note.tsx").split("\n")[0]).toBe('const look = "inline-flex px-5 py-1 [font-family:Inter]";');
    execFileSync(process.execPath, [path.join(tailwind, "build.mjs"), dir], { stdio: "pipe" });
    const built = await run(dir, "status", figma.link);
    expect([built.code, built.text.includes("all in agreement")]).toEqual([0, true]);
  });

  it("puts the new classes of several components into the page's styles whole, and those of two in one file into it (0485)", async () => {
    const one = (name: string, classes: string) => `export function ${name}({ children = "${name}" }: { children?: string }) {\n  return <p className="${classes} [font-family:Inter]">{children}</p>;\n}\n`;
    const dir = scratchTailwind({ "src/Chip/Chip.tsx": one("Chip", "inline-flex rounded-[4px]"), "src/Panel/Panel.tsx": one("PanelTitle", "inline-flex p-2") + one("Panel", "border border-gray-300") });
    change(dir, "dsc.config.json", '"width": "320px"', '"width": "320px", "classes": "{name}-[{value}]"');
    withFigma(dir);
    const figma = simFigma();
    await run(dir, "generate src/Chip/Chip.tsx src/Panel/Panel.tsx#Panel src/Panel/Panel.tsx#PanelTitle", figma.link);
    await run(dir, "sync --apply", figma.link);
    const restyle = (name: string, set: Record<string, number>) => ((one) => figma.designer(one.nodeId, [{ op: "look", tokens: {}, variants: one.variants.map(({ nodeId }) => ({ nodeId, layers: [{ path: [], set }] })) }]))([...figma.sets.values()].find((one) => one.name === name)!);
    restyle("Chip", { topLeftRadius: 10, topRightRadius: 10, bottomRightRadius: 10, bottomLeftRadius: 10 });
    restyle("Panel", { strokeTopWeight: 2, strokeRightWeight: 2, strokeBottomWeight: 2, strokeLeftWeight: 2 });
    restyle("PanelTitle", { paddingTop: 11, paddingRight: 11, paddingBottom: 11, paddingLeft: 11 });
    const { text } = await run(dir, "sync --apply", figma.link);
    expect([text.includes("Panel: 0 differ"), text.includes("PanelTitle: 0 differ"), text.includes("By hand")]).toEqual([true, true, false]);
    expect([file(dir, "src/Chip/Chip.tsx").includes("rounded-[10px]"), /p-\[11px\][^]*border-\[2px\]/.test(file(dir, "src/Panel/Panel.tsx")), JSON.stringify(contract(dir, "panel").anatomy).includes('"border-color":"{color-gray-300}"')]).toEqual([true, true, true]);
    // A prop of the first is edited in that file before the second one's class goes in.
    execFileSync(process.execPath, [path.join(tailwind, "build.mjs"), dir], { stdio: "pipe" });
    change(dir, "contracts/panel-title.contract.json", '"default": "PanelTitle"', '"default": "Title"');
    restyle("Panel", { strokeTopWeight: 3, strokeRightWeight: 3, strokeBottomWeight: 3, strokeLeftWeight: 3 });
    const last = await run(dir, "sync --apply", figma.link);
    expect([last.text.includes("By hand"), /children = "Title"[^]*border-\[3px\]/.test(file(dir, "src/Panel/Panel.tsx"))]).toEqual([false, true]);
  });

  it("takes out a class that says more than was asked, and says the rest of it again (0485)", async () => {
    const dir = scratchTailwind({ "src/Note/Note.tsx": 'export function Note({ children }: { children: string }) {\n  return <p className="inline-flex text-sm [font-family:Inter]">{children}<i className="size-4 bg-[#123456]" /></p>;\n}\n' });
    change(dir, "dsc.config.json", '"width": "320px"', '"width": "320px", "classes": ["{name}-[{value}]", "[{property}:{value}]"]');
    withFigma(dir);
    const figma = simFigma();
    await run(dir, "generate src/Note/Note.tsx", figma.link);
    await run(dir, "sync --apply", figma.link);
    const [one, layer] = [[...figma.sets.values()][0]!, (name: string, set: Record<string, RawValue>) => ({ path: [name], set })];
    figma.designer(one.nodeId, [{ op: "look", tokens: {}, variants: one.variants.map(({ nodeId }) => ({ nodeId, layers: [layer("children", { fontSize: 17 }), layer("i", { width: 21 })] })) }]);
    const { text } = await run(dir, "sync --apply", figma.link);
    expect([text.includes("By hand"), file(dir, "src/Note/Note.tsx").split("\n")[1]]).toEqual([false, '  return <p className="inline-flex [font-size:17px] [line-height:20px] [font-family:Inter]">{children}<i className="[width:21px] [height:16px] bg-[#123456]" /></p>;']);
    execFileSync(process.execPath, [path.join(tailwind, "build.mjs"), dir], { stdio: "pipe" });
    expect((await run(dir, "status", figma.link)).text).toContain("all in agreement");
  });

  it("gives one variant a class of its own, and replaces the one that says the same (0242)", async () => {
    const dir = scratchTailwind({
      "src/Note/Note.tsx": `const base = "inline-flex px-3 py-1 [font-family:Inter]";
const tones = { info: "bg-[#e0f2ff]", danger: "bg-[#ffe0e0] hover:bg-[#ffcccc]", quiet: "rounded-[8px] bg-[#eeeeee]" };
export function Note({ tone = "info", children }: { tone?: keyof typeof tones; children: string }) {
  return <p className={[base, tones[tone]].join(" ")}>{children}</p>;
}
`,
    });
    change(dir, "dsc.config.json", '"width": "320px"', '"width": "320px", "classes": "{name}-[{value}]"');
    execFileSync(process.execPath, [path.join(tailwind, "build.mjs"), dir], { stdio: "pipe" });
    withFigma(dir);
    const figma = simFigma();
    await run(dir, "generate src/Note/Note.tsx", figma.link);
    await run(dir, "sync --apply", figma.link);
    const node = contract(dir, "note").bindings.figma!.nodeId!;
    const restyle = (on: (values: Record<string, string>) => boolean, set: Record<string, RawValue>) =>
      figma.designer(node, [{ op: "look", tokens: {}, variants: figma.sets.get(node)!.variants.filter((one) => on(one.values)).map(({ nodeId }) => ({ nodeId, layers: [{ path: [], set }] })) }]);
    const corners = (n: number) => ({ topLeftRadius: n, topRightRadius: n, bottomRightRadius: n, bottomLeftRadius: n });
    restyle((one) => one.Tone === "Danger", corners(2));
    const first = await run(dir, "sync --apply", figma.link);
    expect(first.text).toContain('src/Note/Note.tsx: now has rounded-[2px] in "bg-[#ffe0e0] hover:bg-[#ffcccc]" (line 2)');
    expect([first.text.includes("By hand"), file(dir, "src/Note/Note.tsx").includes('danger: "bg-[#ffe0e0] hover:bg-[#ffcccc] rounded-[2px]"')]).toEqual([false, true]);
    // A class no stylesheet has a rule for yet says nothing: that is named, and it is no change made in code (0527).
    const early = await run(dir, "sync", figma.link);
    expect([early.code, early.text.includes("How it looks in code was not read: no stylesheet of the page has a rule for rounded-[2px]"), early.text.includes("Nothing to write.")]).toEqual([1, true, true]);
    // What a designer changes before the build waits in the contract, and reaches code after it.
    restyle((one) => one.Tone === "Quiet", corners(12));
    expect([(await run(dir, "sync --apply", figma.link)).code, file(dir, "contracts/note.contract.json").includes('"border-top-left-radius": "12px"')]).toEqual([1, true]);
    execFileSync(process.execPath, [path.join(tailwind, "build.mjs"), dir], { stdio: "pipe" });
    expect((await run(dir, "sync --apply", figma.link)).text).toContain("now uses rounded-[12px] in place of rounded-[8px] (line 2)");
    execFileSync(process.execPath, [path.join(tailwind, "build.mjs"), dir], { stdio: "pipe" });
    const built = await run(dir, "status", figma.link);
    expect([built.code, built.text.includes("all in agreement")]).toEqual([0, true]);
    // In one state alone, with what stands before a class for it.
    restyle((one) => one.Tone === "Danger" && one.State === "Hover", corners(6));
    const hover = await run(dir, "sync --apply", figma.link);
    expect([hover.text.includes("By hand"), file(dir, "src/Note/Note.tsx").includes("rounded-[2px] hover:rounded-[6px]")]).toEqual([false, true]);
    execFileSync(process.execPath, [path.join(tailwind, "build.mjs"), dir], { stdio: "pipe" });
    expect((await run(dir, "status", figma.link)).text).toContain("all in agreement");
    // Taken back in Figma, one after the other, each goes out again: what is left gives the value.
    for (const [state, n, gone, left] of [["Hover", 2, "hover:rounded-[6px]", " rounded-[2px]"], ["", 0, "rounded-[2px]", ""]] as const) {
      restyle((one) => one.Tone === "Danger" && (!state || one.State === state), corners(n));
      const back = await run(dir, "sync --apply", figma.link);
      expect(back.text).toContain(`src/Note/Note.tsx: no longer has ${gone} (line 2)`);
      expect([back.code, file(dir, "src/Note/Note.tsx").includes(`danger: "bg-[#ffe0e0] hover:bg-[#ffcccc]${left}"`)]).toEqual([0, true]);
    }
  }, 120_000);

  it("gives what a class puts before an element a class of the element's (0532), and takes one away for a part that is shown again and a box that hugs (0530)", async () => {
    const dir = scratchTailwind({ "src/Note/Note.tsx": 'export function Note({ children }: { children: string }) {\n  return <p className="relative inline-flex w-40 p-2 before:absolute before:top-1 before:left-1 before:size-2 before:bg-[#2563eb] [font-family:Inter]">{children}</p>;\n}\n' });
    change(dir, "dsc.config.json", '"width": "320px"', '"width": "320px", "classes": ["{name}-[{value}]", "[{property}:{value}]"]');
    withFigma(dir);
    const figma = simFigma();
    await run(dir, "generate src/Note/Note.tsx", figma.link);
    await run(dir, "sync --apply", figma.link);
    const one = [...figma.sets.values()][0]!;
    const changed = async (set: Record<string, RawValue>, at: string[]) => {
      figma.designer(one.nodeId, [{ op: "look", tokens: {}, variants: one.variants.map(({ nodeId }) => ({ nodeId, layers: [{ path: at, set }] })) }]);
      const { text } = await run(dir, "sync --apply", figma.link);
      execFileSync(process.execPath, [path.join(tailwind, "build.mjs"), dir], { stdio: "pipe" });
      expect([text.includes("By hand"), (await run(dir, "status", figma.link)).text.includes("all in agreement")]).toEqual([false, true]);
      return /className="([^"]*)"/.exec(file(dir, "src/Note/Note.tsx"))![1];
    };
    const mine = "relative inline-flex w-40 p-2 before:absolute before:top-1 before:left-1 before:size-2 before:bg-[#2563eb] [font-family:Inter]";
    expect(await changed({ opacity: 0.5 }, ["before"])).toBe(`${mine} before:[opacity:0.5]`);
    expect(await changed({ display: "none" }, ["before"])).toBe(`${mine} before:[opacity:0.5] before:[display:none]`);
    expect(await changed({ display: "shown" }, ["before"])).toBe(`${mine} before:[opacity:0.5]`);
    expect(await changed({ width: "hug" }, [])).toBe(`${mine.replace("w-40 ", "")} before:[opacity:0.5]`);
  });

  it("changes a place under zero and a ring put together from classes, and brings a token back that the build left out (0534)", async () => {
    const dir = scratchTailwind({
      "src/tailwind.css": '@import "tailwindcss/theme.css" layer(theme);\n@import "tailwindcss/utilities.css" layer(utilities);\n',
      "src/Note/Note.tsx": 'export function Note({ children }: { children: string }) {\n  return <p className="relative inline-flex rounded-md px-3 shadow-sm focus-visible:ring-2 focus-visible:ring-blue-300 [font-family:Inter]">{children}<i className="absolute -top-1 -right-1 size-3 bg-[#dc2626]" /></p>;\n}\n',
    });
    change(dir, "dsc.config.json", '"width": "320px"', '"width": "320px", "classes": ["{name}-[{value}]", "[{property}:{value}]"]');
    withFigma(dir);
    const figma = simFigma();
    await run(dir, "generate src/Note/Note.tsx", figma.link);
    await run(dir, "sync --apply", figma.link);
    const one = [...figma.sets.values()][0]!, kept = JSON.stringify(one), focus = one.variants.filter(({ values }) => values.State === "Focus visible").map(({ nodeId }) => nodeId);
    const classes = async () => {
      const { text } = await run(dir, "sync --apply", figma.link);
      execFileSync(process.execPath, [path.join(tailwind, "build.mjs"), dir], { stdio: "pipe" });
      expect([text.includes("By hand"), (await run(dir, "status", figma.link)).text.includes("all in agreement")]).toEqual([false, true]);
      return [...file(dir, "src/Note/Note.tsx").matchAll(/className="([^"]*)"/g)].map((hit) => hit[1]);
    };
    const layer = (path: string[], set: Record<string, RawValue>) => ({ path, set });
    const [corners, ring] = [{ topLeftRadius: 10, topRightRadius: 10, bottomRightRadius: 10, bottomLeftRadius: 10 }, "0px 1px 2px -1px #000000/10%, 0px 1px 3px 0px #000000/10%, 0px 0px 0px 3px #8ec5ff"];
    figma.designer(one.nodeId, [{ op: "look", tokens: {}, variants: one.variants.map(({ nodeId }) => ({ nodeId, layers: [layer([], corners), ...(focus.includes(nodeId) ? [layer([], { shadow: ring })] : []), layer(["i"], { top: -6, right: -6 })] })) }]);
    const lifted = (width: number, color: string) => `focus-visible:[box-shadow:0px_0px_0px_${width}px_${color},_0px_1px_3px_0px_rgb(0_0_0_/_10%),_0px_1px_2px_-1px_rgb(0_0_0_/_10%)]`;
    expect(await classes()).toEqual([`relative inline-flex rounded-[10px] px-3 shadow-sm ${lifted(3, "#8ec5ff")} focus-visible:ring-blue-300 [font-family:Inter]`, "absolute -top-1.5 -right-1.5 size-3 bg-[#dc2626]"]);
    figma.sets.set(one.nodeId, JSON.parse(kept) as typeof one);
    expect(await classes()).toEqual([`relative inline-flex rounded-[var(--radius-md)] px-3 shadow-sm ${lifted(2, "var(--color-blue-300)")} focus-visible:ring-blue-300 [font-family:Inter]`, "absolute -top-1 -right-1 size-3 bg-[#dc2626]"]);
    // With the token really gone, the class says nothing: no 0px goes to the contract and to Figma for it.
    change(dir, ".built/tailwind.css", "--radius-md:", "--radius-other:");
    const gone = await run(dir, "sync", figma.link);
    expect([gone.code, gone.text.includes("no stylesheet of the page has a rule for rounded-[var(--radius-md)], or a token named there"), gone.text.includes("Nothing to write.")]).toEqual([1, true, true]);
  }, 120_000);

  it("gives one option its own class where the classes for all say the property, and the others the ones that go for it (0535)", async () => {
    const dir = scratchTailwind({
      "src/tailwind.css": '@import "tailwindcss/theme.css" layer(theme);\n@import "tailwindcss/utilities.css" layer(utilities);\n',
      "src/Note/Note.tsx": `const TONES = { plain: "bg-white", loud: "bg-blue-50", soft: "bg-gray-50" };
export function Note({ tone = "plain", children }: { tone?: "plain" | "loud" | "soft"; children: string }) {
  return <p className={\`inline-flex rounded-md px-3 text-sm shadow-sm hover:shadow-md focus-visible:ring-2 focus-visible:ring-blue-300 [font-family:Inter] \${TONES[tone]}\`}>{children}</p>;
}
`,
    });
    change(dir, "dsc.config.json", '"width": "320px"', '"width": "320px", "classes": ["{name}-[{value}]", "[{property}:{value}]"]');
    withFigma(dir);
    const figma = simFigma();
    await run(dir, "generate src/Note/Note.tsx", figma.link);
    await run(dir, "sync --apply", figma.link);
    const one = [...figma.sets.values()][0]!;
    const layer = (path: string[], set: Record<string, RawValue>) => ({ path, set });
    const loud = [layer([], { topLeftRadius: 10, topRightRadius: 10, bottomRightRadius: 10, bottomLeftRadius: 10 }), layer(["children"], { fontSize: 16 })];
    figma.designer(one.nodeId, [{ op: "look", tokens: {}, variants: one.variants.filter(({ values }) => values.Tone !== "Plain").map(({ nodeId, values }) => ({ nodeId, layers: values.Tone === "Loud" ? loud : [layer([], { shadow: "none" })] })) }]);
    const { text } = await run(dir, "sync --apply", figma.link);
    execFileSync(process.execPath, [path.join(tailwind, "build.mjs"), dir], { stdio: "pipe" });
    expect([text.includes("By hand"), (await run(dir, "status", figma.link)).text.includes("all in agreement")]).toEqual([false, true]);
    // text-sm says a line's height too, which is said again. What says it in a state goes as well, and no shadow is there with nothing said.
    expect([...file(dir, "src/Note/Note.tsx").matchAll(/"(bg-[^"]*)"|`([^$]*)/g)].map((hit) => hit[1] ?? hit[2]!.trim()).slice(0, 4)).toEqual([
      "bg-white rounded-md text-sm shadow-sm hover:shadow-md focus-visible:ring-2",
      "bg-blue-50 rounded-[10px] [font-size:16px] [line-height:20px] shadow-sm hover:shadow-md focus-visible:ring-2",
      "bg-gray-50 rounded-md text-sm",
      "inline-flex px-3 focus-visible:ring-blue-300 [font-family:Inter]",
    ]);
  }, 120_000);

  it("uses what stands before a class for an option, a token\'s own name, and a form that names the property (0244)", async () => {
    const dir = scratchTailwind({
      "src/tailwind.css": '@import "tailwindcss/theme.css" layer(theme);\n@import "tailwindcss/utilities.css" layer(utilities);\n@import "./tokens.css";\n@theme inline { --color-brand: var(--brand); --color-line: var(--line); }\n:root { --brand: #2563eb; --line: #cbd5e1; }\n',
      "src/Note/Note.tsx": `export function Note({ size = "md", children }: { size?: "md" | "sm"; children: string }) {
  return <p data-size={size} className="inline-flex border border-line px-3 text-brand data-[size=sm]:px-2 data-[size=sm]:gap-1 [font-family:Inter]">{children}</p>;
}
`,
    });
    change(dir, "dsc.config.json", '"width": "320px"', '"width": "320px", "classes": ["{name}-[{value}]", "[{property}:{value}]"]');
    expect((await run(dir, "generate src/Note/Note.tsx")).code).toBe(0);
    const it = JSON.parse(file(dir, "contracts/note.contract.json")) as { when?: object[] };
    writeFileSync(path.join(dir, "contracts/note.contract.json"), JSON.stringify({ ...it, when: [...(it.when ?? []), { if: { size: "sm" }, set: { root: { "border-color": "{brand}", "box-shadow": "0px 2px 6px 0px #000000/20%" } } }] }));
    const { text } = await run(dir, "sync");
    expect(text).toMatch(/Note\.tsx: add data-\[size=sm\]:border-brand data-\[size=sm\]:\[box-shadow:0px_2px_6px_0px_rgb\(0_0_0_\/_20%\)\] in /);
    expect(text).not.toContain("By hand");
    change(dir, "dsc.config.json", '"[{property}:{value}]"', '"{value}"');
    expect((await run(dir, "status")).text).toContain("code.classes: must hold {name} and {value}");
  });

  it("takes a library's class for no name a value can stand behind, and puts its own over the library's layer (0244)", async () => {
    const dir = scratchTailwind({
      "src/tailwind.css": '@import "tailwindcss/theme.css" layer(theme);\n@import "tailwindcss/utilities.css" layer(utilities);\n@import "./tokens.css";\n@layer utilities { @layer lib { .tag { background-color: #eeeeee; font-size: 14px; line-height: 20px; } .tag-warn { background-color: #ffeecc; } } }\n@source "./Tag";\n',
      "src/Tag/Tag.tsx": `const TONES = { plain: "tag-plain", warn: "tag-warn" };
export function Tag({ tone = "plain", children }: { tone?: "plain" | "warn"; children: string }) {
  return <p className={\`tag \${TONES[tone]} inline-flex px-3 [font-family:Inter]\`}>{children}</p>;
}
`,
    });
    change(dir, "dsc.config.json", '"width": "320px"', '"width": "320px", "classes": ["{name}-[{value}]", "[{property}:{value}]"]');
    expect((await run(dir, "generate src/Tag/Tag.tsx")).code).toBe(0);
    const it = JSON.parse(file(dir, "contracts/tag.contract.json")) as { when?: object[] };
    writeFileSync(path.join(dir, "contracts/tag.contract.json"), JSON.stringify({ ...it, when: [...(it.when ?? []), { if: { tone: "warn" }, set: { root: { "background-color": "#123456" } } }] }));
    const { text } = await run(dir, "sync");
    expect(text).toContain('Tag.tsx: add [background-color:#123456] in "tag-warn"');
    expect(text).not.toContain("By hand");
  });

  it("tells the block of a variant by the words around it, in the forms people write (0247)", () => {
    const cells = ["calm", "loud"].flatMap((tone) => ["default", "hover"].map((state) => [`${tone}/${state}`, { state, values: { tone, wide: String(tone === "loud") }, parts: new Map([["root", { tag: "p", classes: [] }]]) }] as const));
    const added = (text: string, on: string[], value = "6px", end?: string) => {
      const blocks = blocksOf(new Map([["a.ts", [[0, text.length]]]]), new Map([["a.ts", text]]));
      const [first] = blocksFor({ part: "root", set: {}, at: {}, cells: on }, [["border-radius", value]], blocks, new Map(cells.map(([cell, one]) => [cell, { ...one, parts: new Map([["root", { ...one.parts.get("root")!, ...(end ? { end } : {}) }]]) }])));
      return first && withSwaps(text, stylePlaces(first));
    };
    const loud = ["loud/default", "loud/hover"];
    const forms: [string, string[], string | undefined][] = [
      ['const P = styled.p`color: red;${(p) => p.$tone === "loud" && css`color: blue;`}`;', loud, 'const P = styled.p`color: red;${(p) => p.$tone === "loud" && css`color: blue; border-radius: 6px;`}`;'],
      ['const P = styled.p`color: red;${(p) => p.wide ? css`color: blue` : css`color: tan`}`;', loud, 'const P = styled.p`color: red;${(p) => p.wide ? css`color: blue; border-radius: 6px;` : css`color: tan`}`;'],
      ['const P = styled("p")({ color: "red", variants: [{ props: { tone: "loud" }, style: { color: "blue" } }] });', loud, 'const P = styled("p")({ color: "red", variants: [{ props: { tone: "loud" }, style: { color: "blue", borderRadius: "6px" } }] });'],
      ['const loudStyles = style({ color: vars.ink.deep, "&:hover": { color: "tan" } });', ["loud/hover"], 'const loudStyles = style({ color: vars.ink.deep, "&:hover": { color: "tan", borderRadius: "6px" } });'],
      ["switch (tone) { case 'calm': return css({ color: 'red' }); case 'loud': return css({}); }", loud, undefined],
      ["const tones = { calm: { color: 'red' }, loud: {} };", loud, "const tones = { calm: { color: 'red' }, loud: { borderRadius: '6px'} };"],
      ["const tones = { calm: { color: 'red' } };", loud, undefined],
      // The default option has no block of its own: the one for all of them, and the others say their value again (0529).
      ["const base = { color: 'red' }; const tones = { loud: { color: 'blue' } };", ["calm/default", "calm/hover"], "const base = { color: 'red', borderRadius: '6px' }; const tones = { loud: { color: 'blue' } };"],
    ];
    for (const [text, on, now] of forms) expect(added(text, on)).toBe(now);
    // What stands before the element's words has an object of its own, or none (0532).
    const dot = `const base = { color: "red", "&::before": { content: "''", width: 6 } };`;
    expect(["::before", "::after"].map((end) => added(dot, [...cells.keys()].map((n) => cells[n]![0]), "3px", end))).toEqual([dot.replace("width: 6", "width: 6, borderRadius: 3"), undefined]);
    // A token a compiler named is said as the file says the others, and never by that name.
    expect(added('const loud = style({ color: vars.ink.deep });', loud, "var(--ink-pale__1x2y3z4)")).toBe('const loud = style({ color: vars.ink.deep, borderRadius: vars.ink.pale });');
    expect(added('const loud = style({ color: "red" });', loud, "var(--ink-pale__1x2y3z4)")).toBe(undefined);
  });

  it("adds a line to the object or the template that is for the variant, as the file writes its own (0247)", async () => {
    const tsx = `import type { CSSProperties } from "react";
const made = new Map<string, string>();
function css(text: TemplateStringsArray, ...values: unknown[]) {
  const body = String.raw(text, ...values);
  if (!made.has(body)) {
    made.set(body, "x" + made.size);
    document.head.appendChild(document.createElement("style")).textContent = "." + made.get(body) + " {" + body + "}";
  }
  return made.get(body)!;
}
const base: CSSProperties = { display: 'inline-flex', padding: 8, background: '#eeeeee', fontFamily: 'Inter', fontSize: 14, lineHeight: '20px' };
const tones: Record<string, CSSProperties> = {
  loud: {
    background: '#ffcccc',
  },
};
const thick = css\`
  border: 2px solid #222222;
  &:hover { opacity: 0.8; }
\`;
export function Lid({ tone = 'calm', size = 'md', children }: { tone?: 'calm' | 'loud'; size?: 'md' | 'lg'; children: string }) {
  return <p className={size === 'lg' ? thick : undefined} style={{ ...base, ...tones[tone] }}>{children}</p>;
}
`;
    const dir = scratch({ "src/Lid/Lid.tsx": tsx });
    const at = path.join(dir, "contracts/lid.contract.json");
    expect((await run(dir, "generate src/Lid/Lid.tsx")).code).toBe(0);
    await run(dir, "sync --apply");
    const ask = async (rule: object) => {
      const it = JSON.parse(file(dir, "contracts/lid.contract.json")) as { when?: object[] };
      writeFileSync(at, JSON.stringify({ ...it, when: [...(it.when ?? []), rule] }));
      const { text } = await run(dir, "sync --apply");
      return [text.includes("By hand"), text] as const;
    };
    const round = (length: string) => Object.fromEntries(["top-left", "top-right", "bottom-right", "bottom-left"].map((one) => [`border-${one}-radius`, length]));
    const [hand, text] = await ask({ if: { tone: "loud" }, set: { root: round("6px") } });
    const one = tsx.replace("    background: '#ffcccc',\n", "    background: '#ffcccc',\n    borderRadius: '6px',\n");
    expect([hand, file(dir, "src/Lid/Lid.tsx")]).toEqual([false, one]);
    expect(text).toContain("src/Lid/Lid.tsx: now has borderRadius: '6px' in loud (line 13)");
    // The template under the condition that is for the size, after what it has.
    expect((await ask({ if: { size: "lg" }, set: { children: { "letter-spacing": "1px" } } }))[0]).toBe(false);
    const two = one.replace("{ opacity: 0.8; }\n", "{ opacity: 0.8; }\n  letter-spacing: 1px;\n");
    expect(file(dir, "src/Lid/Lid.tsx")).toBe(two);
    // All of them: the object that every one has, in numbers as it has them. What moves along is held, and a line's height keeps its unit.
    expect((await ask({ if: {}, set: { root: { gap: "4px" }, children: { "line-height": "22px" } } }))[0]).toBe(false);
    expect(file(dir, "src/Lid/Lid.tsx")).toBe(two.replace("lineHeight: '20px' }", "lineHeight: '22px', gap: 4 }"));
    // The default tone alone, which has no object of its own (0529).
    const three = file(dir, "src/Lid/Lid.tsx");
    expect((await ask({ if: { tone: "calm" }, set: { root: { "padding-left": "12px" } } }))[0]).toBe(false);
    expect(file(dir, "src/Lid/Lid.tsx")).toBe(three.replace("gap: 4 }", "gap: 4, paddingLeft: 12 }").replace("borderRadius: '6px',\n", "borderRadius: '6px',\n    paddingLeft: '8px',\n"));
    expect((await run(dir, "status")).text).toContain("all in agreement");
  });
});
