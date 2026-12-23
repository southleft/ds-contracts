// A designer's change of one variant gets a line of its own in the stylesheet (0241).
import { readdirSync, writeFileSync } from "node:fs";
import { afterAll, describe, expect, it } from "vitest";
import { meets, placesFor, rulesIn } from "../src/react/add-lines";
import { withSwaps } from "../src/react/swap";
import type { Op, RawValue } from "@dsc/core";
import { contract, file, run, simFigma, withFigma } from "./run";
import { cleanup, scratch } from "./scratch";

afterAll(cleanup);

const CSS = `.note { display: flex; gap: 8px; padding: 8px 12px; border: 1px solid #222222; border-radius: 8px; font-family: Inter; font-size: 14px; line-height: 20px }
.note--info { background: #e0f2ff; color: #003355; }
.note--danger { background: #ffe0e0; color: #550000; }
.note--danger:hover { background: #ffcccc; }

.note__title {
  font-weight: 600;
}
@media (min-width: 4000px) { .note--danger { border-radius: 0; } }
`;
const TSX = `import "./Note.css";
export function Note({ tone = "info", size = "md", title, children }: { tone?: "info" | "danger" | "quiet"; size?: "md" | "lg"; title: string; children: string }) {
  return <div className={\`note note--\${tone} note--\${size}\`}><strong className="note__title">{title}</strong><span>{children}</span></div>;
}
`;
const corners = (n: number) => ({ topLeftRadius: n, topRightRadius: n, bottomRightRadius: n, bottomLeftRadius: n });

/** A component with a stylesheet of its own, and its set as the tool drew it. `restyle`: what a designer changes in some variants, or on a layer of them. */
async function drawn(name = "Note", css = CSS, tsx = TSX) {
  const dir = scratch({ [`src/${name}/${name}.css`]: css, [`src/${name}/${name}.tsx`]: tsx });
  withFigma(dir);
  const figma = simFigma();
  await run(dir, `generate src/${name}/${name}.tsx`, figma.link);
  await run(dir, "sync --apply", figma.link);
  const node = contract(dir, name.toLowerCase()).bindings.figma!.nodeId!;
  const restyle = (on: (values: Record<string, string>) => boolean, set: Record<string, RawValue>, path: string[] = []) =>
    figma.designer(node, [{ op: "look", tokens: {}, variants: figma.sets.get(node)!.variants.filter((one) => on(one.values)).map(({ nodeId }) => ({ nodeId, layers: [{ path, set }] })) }]);
  return { dir, restyle, set: () => figma.sets.get(node)!, designer: (op: Op) => figma.designer(node, [op]), css: () => file(dir, `src/${name}/${name}.css`), go: (args: string) => run(dir, args, figma.link) };
}
const rgb = (hex: string) => ({ r: parseInt(hex.slice(1, 3), 16), g: parseInt(hex.slice(3, 5), 16), b: parseInt(hex.slice(5, 7), 16), a: 1 });

describe("a change of some variants", () => {
  it("adds the declaration to the rule that is for exactly them, proved by a render, and says which", async () => {
    const w = await drawn();
    w.restyle((one) => one.Tone === "Danger", corners(2));
    const dry = await w.go("sync");
    expect(dry.text).toContain("src/Note/Note.css: add border-radius: 2px in .note--danger (line 3)");
    expect([dry.text.includes("By hand"), w.css()]).toEqual([false, CSS]);
    const applied = await w.go("sync --apply");
    expect(applied.text).toContain("src/Note/Note.css: now has border-radius: 2px in .note--danger (line 3)");
    expect([applied.code, w.css()]).toEqual([0, CSS.replace("color: #550000; }", "color: #550000; border-radius: 2px; }")]);
    expect((await w.go("sync")).text).toContain("Nothing to write.");
  });

  it("writes one side of a shorthand, a shadow, a part's own line, and a rule of its own where there is none", async () => {
    const w = await drawn();
    // Every combination: the base rule takes them, and its last declaration had no end.
    w.restyle(() => true, { paddingLeft: 20 });
    expect([(await w.go("sync --apply")).code, w.css()]).toEqual([0, CSS.replace("line-height: 20px }", "line-height: 20px; padding-left: 20px; }")]);
    // A title's letters: its own rule, on lines of their own.
    const before = w.css();
    w.restyle(() => true, { letterSpacing: 1 }, ["title"]);
    const title = await w.go("sync --apply");
    expect([title.code, title.text.includes("By hand")]).toEqual([0, false]);
    expect(w.css()).toBe(before.replace("  font-weight: 600;\n", "  font-weight: 600;\n  letter-spacing: 1px;\n"));
    // A tone and a size the stylesheet has no rule for: the classes are on the element, and one rule tells them from the others.
    const now = w.css();
    w.restyle((one) => one.Tone === "Quiet" && one.Size === "Lg", { paddingTop: 16 });
    const own = await w.go("sync --apply");
    expect(own.text).toMatch(/src\/Note\/Note\.css: now has a rule \.note--quiet\.note--lg \{ padding-top: 16px; \} after the rule on line 4/);
    expect([own.code, w.css().length > now.length]).toEqual([0, true]);
    expect(w.css().length).toBeGreaterThan(now.length);
    // A shadow on one tone and a stronger border on the other, in one run: neither is a value the stylesheet has.
    w.restyle((one) => one.Tone === "Info", { shadow: "0px 1px 2px 0px #000000/20%" });
    w.restyle((one) => one.Tone === "Danger", { strokeTopWeight: 2, strokeRightWeight: 2, strokeBottomWeight: 2, strokeLeftWeight: 2 });
    const two = await w.go("sync --apply");
    expect([two.code, two.text.includes("By hand")]).toEqual([0, false]);
    expect(w.css()).toContain(".note--info { background: #e0f2ff; color: #003355; box-shadow: 0px 1px 2px 0px rgb(0 0 0 / 20%); }");
    expect(w.css()).toContain(".note--danger { background: #ffe0e0; color: #550000; border-width: 2px; }");
    expect((await w.go("sync")).text).toContain("Nothing to write.");
    // A border that goes and comes back: its color alone shows nothing while it has no width, and is no place that was left once both are changed.
    const had = JSON.stringify(w.set());
    for (const [width, color] of [[0, "transparent"], [1, "#222222"]] as const) {
      if (width) Object.assign(w.set(), JSON.parse(had));
      else for (const { values, layer } of w.set().variants) if (values.Tone === "Info") Object.assign(layer!.values, { stroke: null, strokeTopWeight: 0, strokeRightWeight: 0, strokeBottomWeight: 0, strokeLeftWeight: 0 });
      const { code, text } = await w.go("sync --apply");
      expect([code, text.includes("still uses"), w.css().split("\n")[1]]).toEqual([0, false, `.note--info { background: #e0f2ff; color: #003355; box-shadow: 0px 1px 2px 0px rgb(0 0 0 / 20%); border-color: ${color}; border-width: ${width}px; }`]);
    }
  }, 120_000);
});

describe("the look of a new option (0487)", () => {
  it("gets a rule called as those of the prop's other options are, in the run that adds the option", async () => {
    const css = `.chip { display: inline-flex; padding: 4px 8px; font-family: Inter; font-size: 14px; line-height: 20px; }
.toneNeutral { background: #eeeeee; color: #333333; }
.toneDanger { background: #ffe0e0; color: #550000; }
.toneDanger:hover { background: #ffcccc; }
.chip-sm { padding: 2px 4px; }
`;
    const tsx = 'import styles from "./Chip.module.css";\nexport function Chip({ tone = "neutral", size = "md", children }: { tone?: "neutral" | "danger"; size?: "md" | "sm"; children: string }) {\n  return <p className={[styles.chip, styles[`tone${tone[0]!.toUpperCase()}${tone.slice(1)}`], styles[`chip-${size}`]].join(" ")}><b>{children}</b></p>;\n}\n';
    const dir = scratch({ "src/Chip/Chip.module.css": css, "src/Chip/Chip.tsx": tsx });
    withFigma(dir);
    const figma = simFigma();
    await run(dir, "generate src/Chip/Chip.tsx", figma.link);
    await run(dir, "sync --apply", figma.link);
    const node = contract(dir, "chip").bindings.figma!.nodeId!;
    const restyle = (on: (values: Record<string, string>) => boolean, set: Record<string, RawValue>, path: string[] = []) =>
      figma.designer(node, [{ op: "look", tokens: {}, variants: figma.sets.get(node)!.variants.filter((one) => on(one.values)).map(({ nodeId }) => ({ nodeId, layers: [{ path, set }] })) }]);
    figma.designer(node, [{ op: "addOption", property: "Tone", option: "Success", cloneFrom: "Neutral" }]);
    restyle((one) => one.Tone === "Success", { fill: { r: 220, g: 252, b: 231, a: 1 } });
    restyle((one) => one.Tone === "Success", { color: { r: 22, g: 101, b: 52, a: 1 } }, ["children"]);
    restyle((one) => one.Tone === "Success" && one.State === "Hover", { fill: { r: 187, g: 247, b: 208, a: 1 } });
    const { code } = await run(dir, "sync --apply", figma.link);
    // The words' color goes where the others' stands.
    const green = css.replace(".chip-sm", ".toneSuccess { background-color: #dcfce7; color: #166534; }\n.toneSuccess:hover { background-color: #bbf7d0; }\n.chip-sm");
    expect([code, file(dir, "src/Chip/Chip.tsx"), file(dir, "src/Chip/Chip.module.css")]).toEqual([0, tsx.replace('"neutral" | "danger"', '"neutral" | "danger" | "success"'), green]);
    // An option that had no class of its own until now.
    restyle((one) => one.Size === "Md", corners(8));
    expect([(await run(dir, "sync --apply", figma.link)).code, file(dir, "src/Chip/Chip.module.css")]).toEqual([0, `${green}.chip-md { border-radius: 8px; }\n`]);
  }, 120_000);
});

describe("a color token in a shadow (0243)", () => {
  it("is the token in the contract, a variable in Figma, and the token again in what is written to code", async () => {
    const sheet = `:root { --mark: #2563eb; --other: #dc2626; }\n.tip { display: flex; padding: 8px; box-shadow: inset 3px 0 0 var(--mark), 0 1px 2px 0 color-mix(in srgb, var(--mark) 50%, transparent); font-family: Inter; font-size: 14px; line-height: 20px; }\n.tip--strong { color: #111111; background: #eeeeee; }\n`;
    const dir = scratch({ "src/Tip/Tip.css": sheet, "src/Tip/Tip.tsx": 'import "./Tip.css";\nexport function Tip({ tone = "plain", children }: { tone?: "plain" | "strong"; children: string }) {\n  return <p className={`tip tip--${tone}`}>{children}</p>;\n}\n' });
    withFigma(dir);
    const figma = simFigma();
    await run(dir, "generate src/Tip/Tip.tsx", figma.link);
    const first = await run(dir, "sync --apply", figma.link);
    // The second color is mixed from the token, and stays plain.
    expect(file(dir, "contracts/tip.contract.json")).toContain('"box-shadow": "inset 3px 0px 0px 0px {mark}, 0px 1px 2px 0px #2563eb/50%"');
    expect([first.code, first.text.includes("created variable mark = #2563eb"), first.text.includes("a token in a shadow")]).toEqual([0, true, false]);
    const set = figma.sets.get(contract(dir, "tip").bindings.figma!.nodeId!)!;
    // Figma counts from the one at the bottom.
    expect(set.variants.map(({ layer }) => [layer!.values.shadow, Object.keys(layer!.bound).filter((key) => key.startsWith("shadow"))])).toEqual(Array(2).fill(["0px 1px 2px 0px #2563eb/50%, inset 3px 0px 0px 0px #2563eb", ["shadow.1"]]));
    // Code says the plain color where the contract does: both are true of it.
    const path = `${dir}/contracts/tip.contract.json`;
    writeFileSync(path, file(dir, "contracts/tip.contract.json").replace("{mark}", "#2563eb"));
    expect((await run(dir, "status", figma.link)).text).toContain('code has "inset 3px 0px 0px 0px #2563eb, 0px 1px 2px 0px #2563eb/50%", Figma has "inset 3px 0px 0px 0px {mark}');
    writeFileSync(path, file(dir, "contracts/tip.contract.json").replace("0px 0px #2563eb,", "0px 0px {mark},").replace('"background-color": "#eeeeee"', '"background-color": "#eeeeee", "box-shadow": "inset 3px 0px 0px 0px {other}"'));
    const other = await run(dir, "sync --apply", figma.link);
    expect(file(dir, "src/Tip/Tip.css")).toContain(".tip--strong { color: #111111; background: #eeeeee; box-shadow: inset 3px 0px 0px 0px var(--other); }");
    expect([other.code, other.text.includes("By hand")]).toEqual([0, false]);
  });
});

describe("color tokens in a gradient (0587)", () => {
  it("are the tokens in the contract, variables in Figma, and what a designer binds in their place is the one word that changes in code", async () => {
    const sheet = `:root { --from: #2563eb; --mid: #dc2626; --to: #111111; }
.tip { display: flex; padding: 8px; background: linear-gradient(90deg, var(--from), var(--mid) 40%, var(--mid) 60%, #eeeeee); font-family: Inter; font-size: 14px; line-height: 20px; }
.tip--strong { color: var(--to); box-shadow: 0 1px 2px 0 var(--from), 0 2px 4px 0 #dddddd; }
`;
    const dir = scratch({ "src/Tip/Tip.css": sheet, "src/Tip/Tip.tsx": 'import "./Tip.css";\nexport function Tip({ tone = "plain", children }: { tone?: "plain" | "strong"; children: string }) {\n  return <p className={`tip tip--${tone}`}>{children}</p>;\n}\n' });
    withFigma(dir);
    const figma = simFigma();
    await run(dir, "generate src/Tip/Tip.tsx", figma.link);
    const first = await run(dir, "sync --apply", figma.link);
    expect(file(dir, "contracts/tip.contract.json")).toContain('"background-image": "linear-gradient(90deg, {from} 0%, {mid} 40%, {mid} 60%, #eeeeee 100%)"');
    expect([first.code, first.text.includes("created variable from = #2563eb"), first.text.includes("Tip: 0 differ")]).toEqual([0, true, true]);
    const set = figma.sets.get(contract(dir, "tip").bindings.figma!.nodeId!)!, id = (name: string) => figma.file.variables.find((one) => one.name === name)!.id;
    expect(set.variants.map(({ layer }) => [layer!.values.gradient, Object.entries(layer!.bound).filter(([key]) => key.startsWith("gradient"))])).toEqual(Array(2).fill(["linear-gradient(90deg, #2563eb 0%, #dc2626 40%, #dc2626 60%, #eeeeee 100%)", [["gradient.0.0", id("from")], ["gradient.0.1", id("mid")], ["gradient.0.2", id("mid")]]]));
    // A designer binds both of the middle ones to another variable: in code one name changes in two places, and nothing else.
    for (const { layer } of set.variants) Object.assign(layer!.bound, { "gradient.0.1": id("to"), "gradient.0.2": id("to") }), (layer!.values.gradient = String(layer!.values.gradient).replaceAll("#dc2626", "#111111"));
    const second = await run(dir, "sync --apply", figma.link);
    expect(file(dir, "src/Tip/Tip.css")).toBe(sheet.replaceAll("var(--mid)", "var(--to)"));
    // The same for one color and one length of a shadow.
    const strong = set.variants.find(({ values }) => values.Tone === "Strong")!.layer!;
    strong.values.shadow = "0px 2px 6px 0px #dddddd, 0px 1px 2px 0px #2563eb";
    const third = await run(dir, "sync --apply", figma.link);
    expect(file(dir, "src/Tip/Tip.css")).toBe(sheet.replaceAll("var(--mid)", "var(--to)").replace("0 2px 4px 0 #dddddd", "0 2px 6px 0 #dddddd"));
    expect([second, third].map(({ code, text }) => [code, text.includes("By hand"), text.includes("Tip: 0 differ")])).toEqual(Array(2).fill([0, false, true]));
  });
});
describe("a shadow that draws nothing (0245)", () => {
  it("is in no new contract, and stays in one that has it, on every side", async () => {
    const css = ".tip { display: flex; padding: 8px; box-shadow: 0 0 #0000, 0 0 #0000, 0 1px 2px 0 #111111; font-family: Inter; font-size: 14px; line-height: 20px; }\n";
    const dir = scratch({ "src/Tip/Tip.css": css, "src/Tip/Tip.tsx": 'import "./Tip.css";\nexport function Tip({ children }: { children: string }) {\n  return <p className="tip">{children}</p>;\n}\n' });
    withFigma(dir);
    const figma = simFigma();
    await run(dir, "generate src/Tip/Tip.tsx", figma.link);
    await run(dir, "sync --apply", figma.link);
    const layer = () => figma.sets.get(contract(dir, "tip").bindings.figma!.nodeId!)!.variants[0]!.layer!;
    expect([file(dir, "contracts/tip.contract.json").includes('"box-shadow": "0px 1px 2px 0px #111111"'), layer().values.shadow]).toEqual([true, "0px 1px 2px 0px #111111"]);
    // As every contract made before this, and the set drawn from it.
    const full = "0px 0px 0px 0px transparent, 0px 0px 0px 0px transparent, 0px 1px 2px 0px #111111";
    for (const at of ["contracts/tip.contract.json", "contracts/.base/tip.json"]) writeFileSync(`${dir}/${at}`, file(dir, at).replaceAll("0px 1px 2px 0px #111111", full));
    layer().values.shadow = full.split(", ").reverse().join(", ");
    const old = await run(dir, "status", figma.link);
    expect([old.code, old.text.includes("all in agreement")]).toEqual([0, true]);
    // And a shadow changed in such a contract is no conflict: neither side has moved from what was agreed.
    writeFileSync(`${dir}/contracts/tip.contract.json`, file(dir, "contracts/tip.contract.json").replaceAll(full, "0px 2px 6px 0px #222222"));
    const moved = await run(dir, "sync --apply", figma.link);
    expect([moved.text.includes("Conflict"), layer().values.shadow]).toEqual([false, "0px 2px 6px 0px #222222"]);
  });
});

describe("what a change brings with it (0244)", () => {
  const PLAIN = `.pill { display: inline-flex; padding: 4px 8px; font-family: Inter; font-size: 18px; line-height: 1; }
.pill--loud { background: #eeeeee; }
.pill:disabled { opacity: 0.5; }
.box { display: flex; width: 200px; padding: 0 8px; font-family: Inter; font-size: 14px; line-height: 20px; }
.box--open { background: #eeeeee; }
.switch { display: inline-flex; gap: 8px; font-family: Inter; font-size: 14px; line-height: 20px; }
.switch__track { width: 36px; height: 20px; padding: 0; border: 0; background: #dddddd; }
.switch__track[aria-checked="true"] { background: #2563eb; }
.row { display: flex; padding: 8px; font-family: Inter; font-size: 14px; line-height: 20px; }
.row[data-selected] { background: #eeeeee; }
.face { display: flex; width: 36px; height: 36px; align-items: center; justify-content: center; font-family: Inter; font-size: 14px; line-height: 20px; }
.face--big { width: 48px; }
.face__bar { width: 30%; height: 4px; background: #111111; }
`;
  const COMPONENTS = {
    Pill: `export function Pill({ tone = "calm", disabled = false, children }: { tone?: "calm" | "loud"; disabled?: boolean; children: string }) {\n  return <button className={\`pill pill--\${tone}\`} disabled={disabled}>{children}</button>;\n}\n`,
    Box: `export function Box({ fold = "shut", children }: { fold?: "shut" | "open"; children: string }) {\n  return <div className={\`box box--\${fold}\`}><span>{children}</span></div>;\n}\n`,
    Switch: `export function Switch({ checked = false, label }: { checked?: boolean; label: string }) {\n  return <label className="switch"><button type="button" role="switch" aria-checked={checked} className="switch__track" /><span>{label}</span></label>;\n}\n`,
    Row: `export function Row({ picked = false, children }: { picked?: boolean; children: string }) {\n  return <div className="row" data-selected={picked || undefined}><span>{children}</span></div>;\n}\n`,
    Face: `export function Face({ size = "small" }: { size?: "small" | "big" }) {\n  return <div className={\`face face--\${size}\`}><i className="face__bar" /></div>;\n}\n`,
  };
  /** The stylesheet after one rule was added to the contract and synced, and the report. */
  async function asked(name: keyof typeof COMPONENTS, rule: object) {
    const own = PLAIN.split("\n").filter((line) => line.startsWith(`.${name.toLowerCase()}`)).join("\n") + "\n";
    const dir = scratch({ [`src/${name}/${name}.css`]: own, [`src/${name}/${name}.tsx`]: `import "./${name}.css";\n${COMPONENTS[name]}` });
    const id = name.toLowerCase();
    expect((await run(dir, `generate src/${name}/${name}.tsx`)).code).toBe(0);
    await run(dir, "sync --apply");
    const it = JSON.parse(file(dir, `contracts/${id}.contract.json`)) as { when?: object[] };
    writeFileSync(`${dir}/contracts/${id}.contract.json`, JSON.stringify({ ...it, when: [...(it.when ?? []), rule] }, null, 2));
    const { text } = await run(dir, "sync --apply");
    return { text, css: file(dir, `src/${name}/${name}.css`), own };
  }

  it("says a value that would move with it as it was", async () => {
    const pill = await asked("Pill", { if: { tone: "loud" }, set: { children: { "font-size": "17px" } } });
    expect([pill.text.includes("By hand"), pill.css]).toEqual([false, pill.own.replace("background: #eeeeee;", "background: #eeeeee; font-size: 17px; line-height: 18px;")]);
    const box = await asked("Box", { if: { fold: "open" }, set: { root: { "padding-left": "18px", "padding-right": "18px" } } });
    expect([box.text.includes("By hand"), box.css]).toEqual([false, box.own.replace("background: #eeeeee;", "background: #eeeeee; padding-right: 18px; padding-left: 18px; width: 216px; box-sizing: border-box;")]);
  });

  it("says it again where another rule speaks over it", async () => {
    const { text, css, own } = await asked("Pill", { if: { tone: "loud" }, set: { root: { opacity: "0.6" } } });
    expect([text.includes("By hand"), css]).toEqual([false, `${own.replace("background: #eeeeee;", "background: #eeeeee; opacity: 0.6;").trimEnd()}\n.pill--loud:disabled { opacity: 0.6; }\n`]);
  });

  it("tells an option by the attribute an element has, or one in it has", async () => {
    const row = await asked("Row", { if: { picked: "true" }, set: { root: { opacity: "0.6" } } });
    expect([row.text.includes("By hand"), row.css]).toEqual([false, row.own.replace("background: #eeeeee;", "background: #eeeeee; opacity: 0.6;")]);
    const own = await asked("Switch", { if: { checked: "true" }, set: { root: { gap: "11px" } } });
    expect([own.text.includes("By hand"), own.css]).toEqual([false, own.own.replace("\n.switch__track {", '\n.switch:has([aria-checked="true"]) { gap: 11px; }\n.switch__track {')]);
  });

  it("says why a change stays by hand", async () => {
    // The bar is a share of the room in the border.
    const { text, css, own } = await asked("Face", { if: { size: "big" }, set: { root: { "border-top-width": "3px", "border-right-width": "3px", "border-bottom-width": "3px", "border-left-width": "3px", "border-color": "#123456" } } });
    expect([text.includes("By hand"), css]).toEqual([true, own]);
    expect(text).toMatch(/border-color, border-width of root was tried in the component's own files and not written: it would also change width of \S+ from 14\.4px to \S+px\./);
  });
});

describe("what goes by what was asked for (0528)", () => {
  const css = `.card { display: flex; gap: 12px; width: 280px; box-sizing: border-box; padding: 16px; background-color: #ffffff; font-family: Inter; font-size: 14px; line-height: 20px; }
.card--strong { background-color: #eef4ff; }
.card--strong:hover { background-color: #dbe6ff; }
.card__icon { width: 20px; height: 20px; }
.card__body { flex: 1; }
.card__title { margin: 0; font-size: 16px; }
`;
  const tsx = `import "./Card.css";
export function Card({ tone = "plain", title, children }: { tone?: "plain" | "strong"; title: string; children: string }) {
  return <div className={\`card card--\${tone}\`}><svg className="card__icon" viewBox="0 0 16 16" fill="none" stroke="currentColor"><path d="M3 8h10" /></svg><div className="card__body"><h3 className="card__title">{title}</h3><span>{children}</span></div></div>;
}
`;
  it("does not stand in the way of a hidden layer, an underline, a height, a state's first look or its last", async () => {
    const w = await drawn("Card", css, tsx);
    const comes = async (now: string) => {
      const { code, text } = await w.go("sync --apply");
      expect([code, text.includes("By hand"), w.css()]).toEqual([0, false, now]);
      expect((await w.go("status")).text).toContain("all in agreement");
    };
    // The body is the only one left to make the card's height, and then it fills the height the card is given.
    w.restyle((one) => one.Tone === "Strong", { display: "none" }, ["svg"]);
    const hidden = css.replace(".card__body", ".card--strong .card__icon { display: none; }\n.card__body");
    await comes(hidden);
    w.restyle(() => true, { textDecoration: "underline" }, ["div", "title"]);
    w.restyle(() => true, { height: 120 });
    const tall = hidden.replace("font-size: 16px; }", "font-size: 16px; text-decoration-line: underline; }").replace("line-height: 20px; }", "line-height: 20px; height: 120px; }");
    await comes(tall);
    // The only thing hover changed.
    w.restyle((one) => one.State === "Hover" && one.Tone === "Strong", { fill: rgb("#eef4ff") });
    const calm = tall.replace("#dbe6ff", "#eef4ff");
    await comes(calm);
    w.designer({ op: "addOption", property: "State", option: "Focus visible", cloneFrom: "Default" });
    w.restyle((one) => one.State === "Focus visible", { fill: rgb("#fef3c7") });
    await comes(calm.replace(".card--strong:hover", ".card:focus-visible { background-color: #fef3c7; }\n.card--strong:hover"));
  }, 120_000);
});

describe("a change to the default look alone (0529)", () => {
  // Only the loud tone has a class of its own.
  const css = `.chip { display: inline-flex; gap: 8px; padding: 6px 12px; border: 1px solid #d0d5dd; border-radius: 8px; background-color: #ffffff; color: #344054; font-family: Inter; font-size: 14px; line-height: 20px; }
.chip:hover { background-color: #f2f4f7; }
.chip:disabled { background-color: #eaecf0; color: #98a2b3; }
.loud { border-color: #2563eb; background-color: #2563eb; color: #ffffff; }
.loud:hover { background-color: #1d4ed8; }
.icon { width: 16px; height: 16px; }
`;
  const tsx = `import "./Chip.css";
export function Chip({ tone = "quiet", disabled = false, children }: { tone?: "quiet" | "loud"; disabled?: boolean; children: string }) {
  return <button className={\`chip \${tone === "loud" ? "loud" : ""}\`} disabled={disabled}><svg className="icon" viewBox="0 0 16 16" fill="none" stroke="currentColor"><path d="M3 8h10" /></svg><span>{children}</span></button>;
}
`;
  it("goes to the wider rule, and the others say their own value again", async () => {
    const w = await drawn("Chip", css, tsx);
    const quiet = (state?: string) => (one: Record<string, string>) => one.Tone === "Quiet" && (state === undefined || one.State === state);
    let now = css;
    const comes = async (...swaps: [string, string][]) => {
      now = swaps.reduce((all, [from, to]) => all.replace(from, to), now);
      const { code, text } = await w.go("sync --apply");
      expect([code, text.includes("By hand"), w.css()]).toEqual([0, false, now]);
      expect((await w.go("status")).text).toContain("all in agreement");
    };
    w.restyle(quiet(), corners(12));
    await comes(["border-radius: 8px", "border-radius: 12px"], ["color: #ffffff; }\n.loud:hover", "color: #ffffff; border-radius: 8px; }\n.loud:hover"]);
    // At rest alone, of a tone that has a class.
    w.restyle((one) => one.Tone === "Loud" && one.State === "Default", { stroke: rgb("#7c3aed") });
    await comes(["border-color: #2563eb", "border-color: #7c3aed"], ["#1d4ed8; }", "#1d4ed8; border-color: #2563eb; }\n.loud:disabled { border-color: #2563eb; }"]);
    // Disabled no longer looks another way in the default tone, its icon and its words with it: what a button hands down is said once.
    w.restyle(quiet("Disabled"), { fill: rgb("#ffffff") });
    for (const path of [["svg"], ["children"]]) w.restyle(quiet("Disabled"), { color: rgb("#344054") }, path);
    await comes(["background-color: #eaecf0; color: #98a2b3;", "background-color: #ffffff; color: #344054;"], [".loud:disabled { border-color: #2563eb; }", ".loud:disabled { border-color: #2563eb; background-color: #eaecf0; color: #98a2b3; }"]);
    // One fill in every state: two of three have a value to change, and what is left is asked for by itself.
    w.restyle(quiet(), { fill: rgb("#eeeeee") });
    await comes(["background-color: #ffffff; color: #344054; font", "background-color: #eeeeee; color: #344054; font"], ["#f2f4f7", "#eeeeee"], ["background-color: #ffffff; color: #344054; }", "background-color: #eeeeee; color: #344054; }"]);
    // A state no rule is for yet (0536): the default tone's goes before what the other's class says, which holds there too, and is said again only where it does not.
    w.designer({ op: "addOption", property: "State", option: "Active", cloneFrom: "Hover" });
    w.restyle(quiet("Active"), { fill: rgb("#d0d5dd") });
    await comes([".loud { ", ".chip:active { background-color: #d0d5dd; }\n.loud { "]);
    w.designer({ op: "addOption", property: "State", option: "Focus visible", cloneFrom: "Default" });
    w.restyle(quiet("Focus visible"), { fill: rgb("#fef3c7") });
    await comes([".loud { ", ".chip:focus-visible { background-color: #fef3c7; }\n.loud { "], ["color: #98a2b3; }\n.icon", "color: #98a2b3; }\n.loud:focus-visible { background-color: #2563eb; }\n.icon"]);
  }, 120_000);
});

describe("room that margins give (0531)", () => {
  const css = `.note { display: flex; align-items: flex-start; padding: 12px; background-color: #f2f4f7; color: #1f2937; font-family: Inter; }
.warm { background-color: #fff7ed; }
.mark { width: 20px; height: 20px; margin-right: 8px; }
.head { margin: 0 0 4px; font-size: 14px; line-height: 20px; }
.body { margin: 0; font-size: 14px; line-height: 20px; }
.foot { margin: 8px 0 0; font-size: 12px; line-height: 16px; }
`;
  const tsx = `import "./Note.css";
export function Note({ tone = "plain", title, children }: { tone?: "plain" | "warm"; title: string; children: string }) {
  return <div className={\`note \${tone === "warm" ? "warm" : ""}\`}><svg className="mark" viewBox="0 0 20 20"><circle cx="10" cy="10" r="7" fill="currentColor" /></svg><div><p className="head">{title}</p><p className="body">{children}</p><p className="foot">New</p></div></div>;
}
`;
  it("is changed in the margin, of one option too, and stays in its box where it comes out even", async () => {
    const w = await drawn("Note", css, tsx);
    let now = css;
    const comes = async (from: string, to: string) => {
      now = now.replace(from, to);
      const { code, text } = await w.go("sync --apply");
      expect([code, text.includes("By hand"), w.css()]).toEqual([0, false, now]);
      expect((await w.go("status")).text).toContain("all in agreement");
    };
    const warm = (one: Record<string, string>) => one.Tone === "Warm";
    w.restyle(warm, { gap: 12 });
    await comes("margin-right: 8px; }", "margin-right: 8px; }\n.warm .mark { margin-right: 12px; }");
    // The room before the text is the title's margin. It is now what the last line has, and no gap.
    w.restyle(() => true, { paddingTop: 8 }, ["div", "margin"]);
    await comes("margin: 0 0 4px;", "margin: 0 0 8px;");
    w.restyle(warm, { paddingTop: 2 }, ["div", "margin"]);
    await comes("line-height: 20px; }\n.body", "line-height: 20px; }\n.warm .head { margin: 0 0 2px; }\n.body");
  });
});

describe("what a stylesheet puts into an element (0532)", () => {
  const css = `.field { display: flex; gap: 8px; font-family: Inter; font-size: 14px; line-height: 20px; }
.warm { background-color: #fff7ed; }
.tag { display: flex; align-items: center; }
.tag:before { content: ""; width: 6px; height: 6px; margin-right: 8px; background-color: #2563eb; }
.input { font: inherit; border: 1px solid #888888; }
`;
  const tsx = `import "./Field.css";
export function Field({ tone = "plain", label }: { tone?: "plain" | "warm"; label: string }) {
  return <label className={\`field \${tone === "warm" ? "warm" : ""}\`}><b className="tag">{label}</b><input className="input" placeholder="Search" /></label>;
}
`;
  it("is found by the element that has it, for all options and for one", async () => {
    const w = await drawn("Field", css, tsx);
    const warm = (one: Record<string, string>) => one.Tone === "Warm";
    w.restyle(() => true, { opacity: 0.5 }, ["label", "before"]);
    w.restyle(warm, { fill: rgb("#ff0000") }, ["label", "before"]);
    w.restyle(warm, { color: rgb("#00aa00") }, ["input", "placeholder"]);
    const first = await w.go("sync --apply");
    expect([first.code, w.css()]).toEqual([0, css.replace("#2563eb; }\n", "#2563eb; opacity: 0.5; }\n.warm .tag::before { background-color: #ff0000; }\n").replace("#888888; }\n", "#888888; }\n.warm .input::placeholder { color: #00aa00; }\n")]);
    expect((await w.go("status")).text).toContain("all in agreement");
    // Hidden in one, where the room beside it goes too (0528), and shown there again: the line goes.
    for (const [display, line] of [["none", " display: none;"], ["shown", ""]]) {
      w.restyle(warm, { display: display! }, ["label", "before"]);
      expect([(await w.go("sync --apply")).code, w.css().includes(`.warm .tag::before { background-color: #ff0000;${line} }`)]).toEqual([0, true]);
      expect((await w.go("status")).text).toContain("all in agreement");
    }
  });
});

describe("a word a stylesheet has another one for (0533), and a line that can go (0530)", () => {
  // The row is higher than all in it: beside a taller one, a box that fills and one that hugs are the same to a reader.
  const css = `.row { position: relative; display: flex; align-items: flex-start; gap: 8px; width: 320px; height: 60px; padding: 8px; box-sizing: border-box; font-family: Inter; font-size: 14px; line-height: 20px; }
.loud { background-color: #eff6ff; }
.mark { position: absolute; top: 0; left: 0; width: 4px; height: 12px; background-color: #2563eb; }
.text { margin: 0; }
.tag { padding: 4px 8px; background-color: #dbeafe; }
`;
  const tsx = `import "./Row.css";
export function Row({ tone = "plain", title }: { tone?: "plain" | "loud"; title: string }) {
  return <div className={\`row \${tone === "loud" ? "loud" : ""}\`}><i className="mark" /><p className="text">{title}</p><b className="tag">New</b></div>;
}
`;
  it("is written for a gradient, a line limit, a side, a size, fill and hidden, and is gone again when it is taken back", async () => {
    const w = await drawn("Row", css, tsx);
    const line = (from: string, more: string) => css.replace(`${from} }`, `${from} ${more} }`);
    const [every, kept] = [() => true, JSON.stringify(w.set())];
    // A side is changed for the other one, and stands in the contract's words when it is taken back.
    const [mark, right, left] = ["left: 0; width: 4px; height: 12px; background-color: #2563eb;", "left: auto; width: 4px; height: 12px; background-color: #2563eb; right: 0px;", "left: 0px; width: 4px; height: 12px; background-color: #2563eb; right: auto;"];
    // The middle, in the default tone alone: the other tone says its side again, with no shift (0529).
    const middle = (text: string, top: string, shift: string) => text.replace(`top: 0; ${mark}`, `top: ${top}; ${left} translate: ${shift}; }\n.loud .mark { top: 0px; translate: none;`);
    const cases: [(one: Record<string, string>) => boolean, string, Record<string, RawValue>, string, string?][] = [
      [(one) => one.Tone === "Loud", "", { gradient: "linear-gradient(180deg, #ffffff 0%, #f2f4f7 100%)" }, line("#eff6ff;", "background-image: linear-gradient(180deg, #ffffff 0%, #f2f4f7 100%);")],
      [every, "title", { width: "fill" }, line("margin: 0;", "flex: 1;")],
      [every, "title", { width: "fill", maxLines: 2 }, line("margin: 0;", "display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; flex: 1;")],
      [every, "b", { height: "fill" }, line("#dbeafe;", "align-self: stretch; height: auto;")],
      [every, "title", { display: "none" }, line("margin: 0;", "display: none;")],
      [every, "i", { left: "auto", right: 0 }, css.replace(mark, right), css.replace(mark, left)],
      [(one) => one.Tone === "Plain", "i", { top: "center" }, middle(css, "50%", "0 -50%"), middle(css, "0px", "none")],
    ];
    for (const [on, at, set, there, after] of cases) {
      w.restyle(on, set, at ? [at] : []);
      const { code } = await w.go("sync --apply");
      expect([code, w.css()]).toEqual([0, there]);
      expect((await w.go("status")).text).toContain("all in agreement");
      Object.assign(w.set(), JSON.parse(kept));
      expect([(await w.go("sync --apply")).code, w.css()]).toEqual([0, after ?? css]);
    }
    // One with a padding that its size does not count in: the contract's does.
    w.restyle(every, { width: 100 }, ["b"]);
    expect([(await w.go("sync --apply")).code, w.css()]).toEqual([0, middle(line("#dbeafe;", "width: 100px; box-sizing: border-box;"), "0px", "none")]);
    // What a stylesheet has no word for yet is said so, and is not called something no rule can say.
    w.restyle(every, { gradient: "url(#0123456789012345678901234567890123456789) cover" }, ["i"]);
    expect((await w.go("sync")).text).toContain("background-image of i was not written: sync writes no picture into styles that exist. Change it by hand.");
  });
});

describe("a stylesheet a build step of the project's own makes into CSS (0246)", () => {
  it("is changed in its own words, a name's value and a line of one variant, and nothing of a trial is left beside it", async () => {
    const scss = `@use "../shared";
$ink: #222222; // the "ink
.chip {
  display: inline-flex;
  padding: 4px 8px;
  color: $ink;
  background: #eeeeee;
  font-family: Inter;
  font-size: 14px;
  line-height: 20px;
  &--loud {
    background: #ffcccc;
  }
}
`;
    // What Sass does with it, as far as this file needs: names, comments, nested names, and a shared file found by its way from this one.
    const step = `import { readFileSync } from "node:fs";
import path from "node:path";
const run = (args) => {
  const text = readFileSync(args.path, "utf8");
  readFileSync(path.join(path.dirname(args.path), "../_shared.scss"));
  const css = text.replace(/\\/\\/.*/g, "").replace(/@use.*/, "").replace(/\\$ink: (.*);/, "").replaceAll("$ink", "#222222").replace(/  &--loud (\\{[^}]*\\})\\n\\}/, "}\\n.chip--loud $1");
  return { contents: css, loader: "local-css" };
};
export default [{ name: "mini", setup: (build) => build.onLoad({ filter: /\\.scss$/ }, run) }];
`;
    const dir = scratch({
      "src/_shared.scss": "", "steps.mjs": step, "src/Chip/Chip.module.scss": scss, "src/scss.d.ts": 'declare module "*.scss" { const names: Record<string, string>; export default names; }\n',
      "src/Chip/Chip.tsx": 'import s from "./Chip.module.scss";\nexport function Chip({ tone = "calm", children }: { tone?: "calm" | "loud"; children: string }) {\n  return <b className={`${s.chip} ${s[`chip--${tone}`] ?? ""}`}>{children}</b>;\n}\n',
    });
    const setup = JSON.parse(file(dir, "dsc.config.json")) as { code: object };
    writeFileSync(`${dir}/dsc.config.json`, JSON.stringify({ ...setup, code: { ...setup.code, plugins: "steps.mjs" } }));
    expect((await run(dir, "generate src/Chip/Chip.tsx")).code).toBe(0);
    await run(dir, "sync --apply");
    const at = `${dir}/contracts/chip.contract.json`;
    const it = JSON.parse(file(dir, "contracts/chip.contract.json")) as { when?: object[] };
    writeFileSync(at, JSON.stringify({ ...it, when: [...(it.when ?? []), { if: { tone: "loud" }, set: { root: { "border-top-left-radius": "6px", "border-top-right-radius": "6px", "border-bottom-right-radius": "6px", "border-bottom-left-radius": "6px" } } }] }).replaceAll("#222222", "#7a1f5c"));
    const { text } = await run(dir, "sync --apply");
    expect([text.includes("By hand"), readdirSync(`${dir}/src/Chip`)]).toEqual([false, ["Chip.module.scss", "Chip.tsx"]]);
    expect(file(dir, "src/Chip/Chip.module.scss")).toBe(scss.replace("color: $ink;", "color: #7a1f5c;").replace("background: #ffcccc;", "background: #ffcccc;\n    border-radius: 6px;"));
    expect((await run(dir, "status")).text).toContain("all in agreement");
  });
});

describe("a length token in a shadow (0249)", () => {
  it("is the token in the contract and a variable in Figma, but an inner shadow's spread in a box with a border", async () => {
    const sheet = `:root { --mark: #2563eb; --ring: 3px; --lift: 2px; }\n.tip { display: flex; padding: 8px; box-shadow: 0 var(--lift) 0 var(--ring) var(--mark), inset 0 0 0 var(--ring) #dc2626; font-family: Inter; font-size: 14px; line-height: 20px; }\n`;
    const dir = scratch({ "src/Tip/Tip.css": sheet, "src/Tip/Tip.tsx": 'import "./Tip.css";\nexport function Tip({ children }: { children: string }) {\n  return <p className="tip">{children}</p>;\n}\n' });
    withFigma(dir);
    const figma = simFigma();
    await run(dir, "generate src/Tip/Tip.tsx", figma.link);
    const first = await run(dir, "sync --apply", figma.link);
    expect(file(dir, "contracts/tip.contract.json")).toContain('"box-shadow": "0px {lift} 0px {ring} {mark}, inset 0px 0px 0px {ring} #dc2626"');
    expect([first.code, first.text.includes("created variable ring = 3px"), first.text.includes("a token in a shadow is not carried")]).toEqual([0, true, false]);
    const set = figma.sets.get(contract(dir, "tip").bindings.figma!.nodeId!)!;
    // Figma counts from the one at the bottom.
    expect(set.variants.map(({ layer }) => [layer!.values.shadow, Object.keys(layer!.bound).filter((key) => key.startsWith("shadow")).sort()])).toEqual([["inset 0px 0px 0px 3px #dc2626, 0px 2px 0px 3px #2563eb", ["shadow.0.spread", "shadow.1", "shadow.1.spread", "shadow.1.y"]]]);
    expect((await run(dir, "status", figma.link)).text).toContain("all in agreement");
    // With a border, the inner one's spread is its plain value.
    writeFileSync(`${dir}/src/Tip/Tip.css`, sheet.replace("padding: 8px;", "padding: 8px; border: 1px solid #000000;"));
    expect((await run(dir, "status", figma.link)).text).toContain("its shadow takes ring in code, and a token in a shadow is not carried");
  });
});

describe("the rules of a stylesheet", () => {
  it("finds where a line goes, with nested rules and layers, and none in a query", () => {
    const text = "@layer a { .x { color: red; &:hover { color: blue } } }\n@media (width > 1px) { .y { color: red } }\n/* .z { } */ .w{}\n";
    expect(rulesIn("a.css", text).map((rule) => [rule.selector, rule.line, rule.inner, rule.lines.map((one) => one.value)])).toEqual([[".x", 1, false, ["red"]], [":is(.x):hover", 1, true, ["blue"]], [".w", 3, false, []]]);
    const [x, hover, w] = rulesIn("a.css", text);
    const places = [...placesFor([{ rule: x!, lines: [["gap", "1px"]] }]), ...placesFor([{ rule: hover!, lines: [["color", "green"], ["gap", "2px"]] }]), ...placesFor([{ rule: w!, lines: [["gap", "3px"]] }])];
    expect(withSwaps(text, places)).toBe("@layer a { .x { color: red; gap: 1px; &:hover { color: green; gap: 2px; } } }\n@media (width > 1px) { .y { color: red } }\n/* .z { } */ .w{ gap: 3px;}\n");
  });

  it("takes a line out with the room before it, and a rule with nothing else in it whole (0530)", () => {
    const text = `.a {\n  color: red; /* why */\n  gap: 1px;\n  height: 2px\n}\n/* b */\n.b { height: 3px; }\n\n.c { gap: 4px; height: 5px !important; /* c */ }\n`;
    const out = placesFor(rulesIn("a.css", text).map((rule) => ({ rule, lines: [["height", ""]] })));
    expect(withSwaps(text, out)).toBe(`.a {\n  color: red; /* why */\n  gap: 1px;\n}\n/* b */\n\n.c { gap: 4px; /* c */ }\n`);
    expect(out.map((one) => one.was)).toEqual(["height: 2px in .a", "the rule .b { height: 3px; }", "height: 5px !important in .c"]);
  });

  it("reads nested rules, names and comments as Sass and Less mean them (0246)", () => {
    const text = `$brand: #2563eb; // a "quote, and a {
.card, .tile {
  color: $brand; // why
  @include soft;
  &--big { gap: 2px; &:hover { gap: 3px; } }
  .mark & { gap: 4px; }
  .m-#{$n} { gap: 5px; }
  @media (width > 1px) { gap: 6px; }
}
`;
    const rules = rulesIn("a.scss", text);
    expect(rules.map((rule) => rule.selector)).toEqual([".card, .tile", ".card--big, .tile--big", ":is(.card--big, .tile--big):hover", ".mark :is(.card, .tile)", ":is(.card, .tile) .m-#{$n}"]);
    const now = withSwaps(text, placesFor([{ rule: rules[0]!, lines: [["color", "var(--ink)"], ["gap", "1px"]] }]));
    expect(now).toBe(text.replace("color: $brand", "color: var(--ink)").replace("@include soft;\n", "@include soft;\n  gap: 1px;\n"));
  });

  it("tells which combinations a selector is for, and says where it cannot", () => {
    const it = { tag: "b", classes: ["t"] }, root = { tag: "div", classes: ["r", "big"] };
    const at = (selector: string, state = "default") => meets(selector, it, { state, values: { Tone: "danger", Open: "true" }, all: [it, root] });
    expect([".t", ".big .t", ".small > .t", ".r:hover .t", "div, b", ".t:not(.r)", ":is(.r, .t)", '[data-tone="danger"] .t', "[data-open] .t", '[data-tone="info"] .t', ".t::before"].map((one) => at(one))).toEqual([true, true, false, false, true, true, true, true, true, false, false]);
    // What a stylesheet puts into it is met on it, by a selector that ends so and by no other (0532).
    expect([".t::before", ":is(.t, .r)::before", ".big .t::before", ".t", ".t::after", "*", ".r::before"].map((selector) => meets(selector, { ...it, end: "::before" }, { state: "default", values: {}, all: [it, root] }))).toEqual([true, true, true, false, false, false, false]);
    expect(rulesIn("a.css", ".t:before { top: 0 } .r { &:after { top: 0 } }").map((rule) => rule.selector)).toEqual([".t::before", ".r", ":is(.r)::after"]);
    // A state the component marks itself, as the setup says (0144).
    expect(["hover", "default"].map((state) => meets(".t[data-hovered]", it, { state, marks: { hover: "[data-hovered]" }, values: {}, all: [it, root] }))).toEqual([true, false]);
    expect([at(".r:hover .t", "hover"), at(".r:hover .t", "active"), at(".t:first-child"), at("[role=menu] .t")]).toEqual([true, true, undefined, undefined]);
  });
});
