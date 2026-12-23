// What a developer changes in a component's markup and its props, over the whole command (0472 to 0478): the set that sync leaves has to be the one that
// the new code gives when it is drawn from nothing.
import { rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { FigmaSet, RawLayer } from "@dsc/core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { contract, run, simFigma, withFigma } from "./run";
import { cleanup, scratch } from "./scratch";

afterAll(cleanup);
const CSS = `.tag { display: inline-flex; align-items: center; gap: 8px; padding: 4px 8px; background: #eef2ff; color: #1e1b4b; font-family: var(--font-family-body); font-size: 14px; line-height: 20px; }
.danger { background: #fee2e2; color: #7f1d1d; }
.label { font-weight: 500; }
.icon { flex: none; }
.dot { display: flex; width: 8px; height: 8px; border-radius: 4px; background: #dc2626; }
.hint { font-size: 12px; }
.stack { display: flex; flex-direction: column; gap: 4px; font-family: var(--font-family-body); }
.close { padding: 0; border: 0; background: none; color: inherit; font: inherit; }
.busy { opacity: 0.6; }
`;
const icon = `<svg className={styles.icon} width="16" height="16" viewBox="0 0 16 16"><path d="M3 8l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2" /></svg>`;
const ring = `<svg className={styles.busy} width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="2" /></svg>`;
const label = `<span className={styles.label}>{children}</span>`;
/** What is in the component, the props beside its own two as "name?: type = default", its stylesheet, and what stands around the whole. */
type Source = [body: string, props?: string, css?: (text: string) => string, around?: [string, string]];
interface Row { was: Source; is: Source; said: string[]; /** Names that Figma keeps, by what a fresh set calls them. */ kept?: Record<string, string>; remove?: true; also?: (set: FigmaSet, was: FigmaSet, name: string) => void }
const file = (name: string, [body, props = "", css = (text) => text, [open, close] = ["", ""]]: Source) => {
  const each = props.split(", ").filter(Boolean).map((one) => /^(\w+)(\??): (.*?)(?: = (.*))?$/.exec(one)!);
  return {
    [`src/${name}/${name}.tsx`]: `import styles from "./${name}.module.css";
export function ${name}({ tone = "neutral", children${each.map(([, prop, , , preset]) => `, ${prop}${preset ? ` = ${preset}` : ""}`).join("")} }: { tone?: "neutral" | "danger"; children: string${each.map(([, prop, may, type]) => `; ${prop}${may}: ${type}`).join("")} }) {
  return ${open}<span className={[styles.tag, tone === "danger" ? styles.danger : ""].join(" ")}>${body}</span>${close};
}
`,
    [`src/${name}/${name}.module.css`]: css(CSS),
  };
};
const part = (set: FigmaSet, name: string) => ((find: (layer: RawLayer) => RawLayer | undefined) => set.variants.map((one) => find(one.layer!)))(function find(layer): RawLayer | undefined {
  return layer.name === name ? layer : layer.children.map(find).find(Boolean);
});
const NEW = `<b className={styles.hint}>New</b>`, hint = `{hint && <b className={styles.hint}>{hint}</b>}`;
const ROWS: Record<string, Row> = {
  // A class with another name, another tag, and another value on it, in one edit.
  Renamed: { was: [label], is: [`<strong className={styles.words}>{children}</strong>`, "", (text) => text.replace(".label { font-weight: 500; }", ".words { font-weight: 600; }")], said: ["children: in code it is strong now, and was span"] },
  Wrapped: { was: [label], is: [`<span className={styles.stack}>${label}</span>`], said: ["span: it is new in code (span in root)", "children: in code it is span in span now, and was span in root"], also: (set, was) => expect(part(set, "children").map((one) => one!.values.fontWeight)).toEqual(part(was, "children").map((one) => one!.values.fontWeight)) },
  Unwrapped: { was: [`<span className={styles.stack}>${label}</span>`], is: [label], said: ["children: in code it is span in root now, and was span in span"] },
  Around: { was: [label], is: [label, "caption: string", undefined, [`<label className={styles.stack}><b className={styles.hint}>{caption}</b>`, `</label>`]], said: ["caption: it is new in code"] },
  Added: { was: [label], is: [`<i className={styles.dot} />${label}{showIcon && ${icon}}`, "showIcon?: boolean = false"], said: ["i: it is new in code (i in root)", "svg: it is new in code (svg in root)", "prop showIcon: only in code"] },
  Gone: { was: [`${icon}${label}`], is: [label], said: ["display of svg"], also: (set) => expect(part(set, "svg").map((one) => one!.values.display)).toEqual(["none", "none"]) },
  Swapped: { was: [`${icon}${label}`], is: [`${label}${icon}`], said: ["z-order of root"] },
  Placed: { was: [`${icon}${label}`], is: [`{side === "start" && ${icon}}${label}{side === "end" && ${icon}}`, `side?: "start" | "end" = "start"`], said: ["prop side: only in code"] },
  Optional: { was: [`${icon}${label}`], is: [`{showIcon && ${icon}}${label}`, "showIcon?: boolean = true"], said: ["svg: code shows it by showIcon now", "prop showIcon: only in code"] },
  Always: { was: [`{showIcon && ${icon}}${label}`, "showIcon?: boolean = true"], is: [`${icon}${label}`], said: ["prop showIcon: in the contract and Figma, not in code"], remove: true },
  Spoken: { was: [`${label}${NEW}`], is: [`${label}<b className={styles.hint}>{badge}</b>`, "badge: string"], said: [`b: in code it shows badge now, and in the contract it says "New"`, "prop badge: only in code"] },
  Fixed: { was: [`${label}<b className={styles.hint}>{badge}</b>`, "badge: string"], is: [`${label}${NEW}`], said: [`badge: in code it says "New" now, and in the contract it shows badge`], remove: true },
  Hinted: { was: [label], is: [`${label}${hint}`, "hint?: string"], said: ["prop hint: only in code", "prop showHint: only in code"] },
  Other: { was: [`${label}${hint}{removable && <button className={styles.close}>x</button>}`, "hint?: string, removable?: boolean = false"], is: [`${label}${hint.replaceAll("hint", "note").replaceAll("styles.note", "styles.hint")}{closable && <button className={styles.close}>x</button>}`, "note?: string, closable?: boolean = false"], said: ["prop hint: in code it is note now, and was hint", "prop removable: in code it is closable now, and was removable"], kept: { Hint: "Note", "Show hint": "Show note", Removable: "Closable" }, also: (set, was) => expect(set.properties.map((one) => one.id)).toEqual(was.properties.map((one) => one.id)) },
  Turned: { was: [`${label}${hint}`, "hint?: string"], is: [`${label}{hint && ${NEW}}`, "hint?: boolean = false"], said: ["dsc sync --apply --allow-delete takes the text out, and showHint stands for the prop from then on"], kept: { "Show hint": "Hint" }, remove: true },
  Loading: { was: [`${icon}${label}`], is: [`{loading ? ${ring} : ${icon}}${label}`, "loading?: boolean = false"], said: ["prop loading: only in code", "opacity of svg (loading=true)"] },
};
const rows = Object.entries(ROWS), sources = (which: "was" | "is") => Object.assign({}, ...rows.map(([name, row]) => file(name, row[which]))) as Record<string, string>;
const start = (which: "was" | "is") => {
  const dir = scratch(sources(which)), figma = simFigma();
  for (const name of ["Button", "Badge", "Alert", "Toast"]) rmSync(path.join(dir, "src", name), { recursive: true });
  withFigma(dir);
  return { dir, figma, go: (args: string) => run(dir, args, figma.link), sets: () => new Map([...figma.sets.values()].map((one) => [one.name, structuredClone(one)])) };
};
/** What a layer shows, with no names and nothing that is hidden: what every variant has to be alike in. `kept`: a property by its name in the fresh set. */
const shown = (layer: RawLayer, kept: Record<string, string>): unknown => ({
  type: layer.type, says: layer.textProperty ? undefined : layer.characters, drawn: layer.drawn?.replace(/ (width|height)="\d+"/g, ""), by: [layer.textProperty, layer.visibleProperty].map((one) => (one && kept[one]) ?? one),
  values: Object.fromEntries(Object.entries(layer.values).filter(([key]) => !["order", "display"].includes(key)).sort()),
  in: layer.children.filter((child) => child.values.display !== "none").map((child) => shown(child, kept)),
});
const words = (one: { text: string }) => one.text.replace(/\s+/g, " ");

describe("a component whose markup or props changed", () => {
  const got: { status?: string; first?: { code: number; text: string }; last?: { code: number; text: string }; again?: string; was?: Map<string, FigmaSet>; now?: Map<string, FigmaSet>; fresh?: Map<string, FigmaSet>; dir?: string } = {};
  beforeAll(async () => {
    const [one, two] = [start("was"), start("is")];
    await one.go("generate");
    await one.go("sync --apply");
    got.was = one.sets();
    for (const [name, text] of Object.entries(sources("is"))) writeFileSync(path.join(one.dir, name), text);
    got.status = words(await one.go("status"));
    got.first = await one.go("sync --apply");
    got.last = await one.go("sync --apply --allow-delete");
    const sent = one.figma.applied.length;
    got.again = words(await one.go("sync --apply"));
    expect(one.figma.applied.length).toBe(sent);
    [got.now, got.dir] = [one.sets(), one.dir];
    await two.go("generate");
    await two.go("sync --apply");
    got.fresh = two.sets();
    if (process.env.SAY) writeFileSync(process.env.SAY, [got.status, got.first.text, got.last.text, got.again].join("\n=======\n"));
  }, 300_000);

  it.each(rows)("%s: the report says it, and the set ends as one drawn from the new code", (name, { said, kept = {}, also }) => {
    const [was, now, fresh] = [got.was!.get(name)!, got.now!.get(name)!, got.fresh!.get(name)!];
    for (const line of said) expect(got.status).toContain(line);
    const props = (set: FigmaSet, names: Record<string, string>) => set.properties.map((one) => [names[one.name] ?? one.name, one.kind, names[String(one.default)] ?? one.default, one.options]).sort();
    expect(props(now, kept)).toEqual(props(fresh, {}));
    const looks = (set: FigmaSet, names: Record<string, string>) => Object.fromEntries(set.variants.map((one) => [Object.entries(one.values).sort().join(), shown(one.layer!, names)]));
    expect(looks(now, kept)).toEqual(looks(fresh, {}));
    also?.(now, was, name);
  });
  it("needs a word for what it takes away, and then agrees with nothing left to write", () => {
    const waits = rows.flatMap(([name, row]) => (row.remove ? [name] : []));
    expect([got.first!.code, got.last!.code]).toEqual([1, 0]);
    for (const [name] of rows) expect(new RegExp(`\n  ${name}: 0 differ`).test(got.first!.text), name).toBe(!waits.includes(name));
    for (const [name] of rows) expect(got.again).toContain(`${name}: 0 differ`);
    expect(contract(got.dir!, "other").props.map((prop) => [prop.name, prop.bindings?.code?.prop])).toEqual([["tone", "tone"], ["children", "children"], ["hint", "note"], ["removable", "closable"], ["showHint", "note?"]]);
  });
});
