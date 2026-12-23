// A text that may be left out (0236), over the whole command, against the stand-in for Figma.
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterAll, expect, it } from "vitest";
import { contract, file, run, simFigma, withFigma } from "./run";
import { cleanup, scratch } from "./scratch";

afterAll(cleanup);
const FIELD = `import styles from "./Field.module.css";
export function Field({ label, hint = "" }: { label: string; hint?: string }) {
  return <div className={styles.field}><b className={styles.label}>{label}</b>{hint && <p className={styles.hint}>{hint}</p>}</div>;
}
`;
const FORM = `import { Field } from "../Field/Field";
export function Form({ long = false }: { long?: boolean }) {
  return <section style={{ display: "flex" }}><Field label="Name" hint={long ? "As on your card" : undefined} /></section>;
}
`;
const CSS = ".field { display: flex; flex-direction: column; gap: 4px; font-family: var(--font-family-body); }\n.label { font-size: 14px; font-weight: 400; }\n.hint { margin: 0; font-size: 12px; }\n";

it("draws a text that may be left out with a property that shows it, tells an instance of it, and writes a component that takes the text alone", async () => {
  const dir = scratch({ "src/Field/Field.tsx": FIELD, "src/Field/Field.module.css": CSS, "src/Form/Form.tsx": FORM });
  withFigma(dir);
  const figma = simFigma();
  const go = (args: string) => run(dir, args, figma.link);
  const set = (name: string) => [...figma.sets.values()].find((one) => one.name === name)!;
  expect((await go("generate src/Field/Field.tsx src/Form/Form.tsx")).code).toBe(0);
  const drawn = await go("sync --apply");
  expect([drawn.code, drawn.text.includes("Field: 0 differ"), drawn.text.includes("Form: 0 differ"), drawn.text.includes("no words")]).toEqual([0, true, true, false]);
  expect(contract(dir, "field").props.map((prop) => [prop.name, prop.default, prop.bindings?.code?.prop])).toEqual([["label", "Label", "label"], ["hint", "Hint", "hint"], ["showHint", true, "hint?"]]);
  expect(set("Field").properties.map((prop) => [prop.name, prop.kind, prop.default])).toEqual([["Label", "TEXT", "Label"], ["Hint", "TEXT", "Hint"], ["Show hint", "BOOLEAN", true]]);
  const told = (long: string) => set("Form").variants.find((one) => one.values.Long === long)!.layer!.children[0]!.instance!.properties;
  expect([told("False")["Show hint"], told("True")["Show hint"], (await go("status")).code]).toEqual([false, true, 0]);
  // A new component from the contract takes the hint, and nothing that says whether it is there.
  const at = path.join(dir, "contracts/field.contract.json");
  const { bindings: { code: _, ...bindings }, ...rest } = JSON.parse(readFileSync(at, "utf8"));
  writeFileSync(at, JSON.stringify({ ...rest, bindings }));
  rmSync(path.join(dir, "src/Field"), { recursive: true });
  rmSync(path.join(dir, "contracts/form.contract.json"));
  rmSync(path.join(dir, "src/Form"), { recursive: true });
  const setup = JSON.parse(file(dir, "dsc.config.json"));
  writeFileSync(path.join(dir, "dsc.config.json"), JSON.stringify({ ...setup, code: { ...setup.code, create: { template: "component.template", file: "src/{Name}/{Name}.tsx", box: "div", text: "span", styles: "src/{Name}/{Name}.module.css" } } }));
  const made = await go("sync --apply");
  const text = file(dir, "src/Field/Field.tsx");
  expect([made.code, made.text.includes("Field: 0 differ"), text.includes("hint?: string;"), text.includes("{Boolean(hint) ? ("), /showHint|hint =/.test(text)]).toEqual([0, true, true, true, false]);
}, 120_000);

it("tells the boxes it makes for margins by what is in them, and hides a text in a variant whatever its property says", async () => {
  const group = `import styles from "./Group.module.css";
export function Group({ label, hint, quiet = false }: { label?: string; hint?: string; quiet?: boolean }) {
  return <div className={styles.group}>{label && <b className={quiet ? styles.off : styles.label}>{label}</b>}{hint && <b className={styles.hint}>{hint}</b>}<div className={styles.box} /></div>;
}
`;
  const css = ".group { display: flex; flex-direction: column; font-family: var(--font-family-body); }\n.label { margin-bottom: 4px; font-size: 14px; font-weight: 400; }\n.off { display: none; }\n.hint { margin-bottom: 9px; font-size: 12px; font-weight: 400; }\n.box { width: 40px; height: 20px; }\n";
  const dir = scratch({ "src/Group/Group.tsx": group, "src/Group/Group.module.css": css });
  withFigma(dir);
  const figma = simFigma();
  await run(dir, "generate src/Group/Group.tsx", figma.link);
  const drawn = await run(dir, "sync --apply", figma.link);
  const { props, anatomy } = contract(dir, "group");
  expect(props.map((prop) => prop.name)).toEqual(["label", "hint", "quiet", "showLabel", "showHint"]);
  expect(JSON.stringify(anatomy)).toContain('"visible":{"prop":"showHint"}');
  expect(Object.values(anatomy!.root.parts!).map((part) => [part.bindings?.code?.selector?.replace(/[.:].*/, ""), part.visible?.prop, part.styles?.["padding-bottom"]])).toEqual([["margin", "showLabel", "4px"], ["margin", "showHint", "9px"], ["div", undefined, undefined]]);
  expect([drawn.code, drawn.text.includes("Group: 0 differ")]).toEqual([0, true]);
  const label = (quiet: string) => [...figma.sets.values()][0]!.variants.find((one) => one.values.Quiet === quiet)!.layer!.children[0]!;
  expect([label("False"), label("True")].map((layer) => [layer.visibleProperty, layer.values.display])).toEqual([["Show label", "shown"], [undefined, "none"]]);
}, 120_000);

it("hides what a box that a text brings does not always hold: another prop's words, and what an option puts in their place", async () => {
  const note = `import styles from "./Note.module.css";
export function Note({ helper, error = "", invalid = false, busy = "no", children }: { helper?: string; error?: string; invalid?: boolean; busy?: "no" | "yes"; children?: string }) {
  const words = invalid ? error : helper;
  return <div className={styles.note}>{(children || busy === "yes") && <div className={styles.body}>{busy === "yes" ? <i className={styles.bar} /> : children}</div>}{words && <div className={styles.words}>{words}</div>}</div>;
}
`;
  const css = ".note { display: flex; flex-direction: column; font-family: var(--font-family-body); font-size: 14px; }\n.body { display: flex; padding: 8px; }\n.bar { display: block; width: 60px; height: 8px; background: #ddd; }\n.words { margin-top: 4px; font-size: 12px; }\n";
  const dir = scratch({ "src/Note/Note.tsx": note, "src/Note/Note.module.css": css });
  withFigma(dir);
  const figma = simFigma();
  await run(dir, "generate src/Note/Note.tsx", figma.link);
  const drawn = await run(dir, "sync --apply", figma.link);
  expect([drawn.code, drawn.text.includes("Note: 0 differ"), drawn.text.includes("nothing in code matches"), drawn.text.includes("does not show the")]).toEqual([0, true, false, false]);
}, 120_000);

it("says the height of a row whose only item a variant hides, also where a person made the prop a variant (0237)", async () => {
  const entry = `import styles from "./Entry.module.css";
export function Entry({ label = "Label", hideLabel = false }: { label?: string; hideLabel?: boolean }) {
  return <div className={styles.entry}><div className={styles.row}><b className={hideLabel ? styles.off : styles.label}>{label}</b></div><i className={styles.box} /></div>;
}
`;
  const css = ".entry { display: flex; flex-direction: column; font-family: var(--font-family-body); font-size: 14px; }\n.row { display: flex; }\n.label { font-weight: 400; line-height: 20px; }\n.off { display: none; }\n.box { display: block; width: 40px; height: 24px; background: #ddd; }\n";
  const dir = scratch({ "src/Entry/Entry.tsx": entry, "src/Entry/Entry.module.css": css });
  withFigma(dir);
  const figma = simFigma();
  await run(dir, "generate src/Entry/Entry.tsx", figma.link);
  const at = path.join(dir, "contracts/entry.contract.json");
  const made = JSON.parse(readFileSync(at, "utf8"));
  const prop = made.props.find((one: { name: string }) => one.name === "hideLabel");
  prop.bindings = { ...prop.bindings, figma: { kind: "VARIANT" } };
  writeFileSync(at, JSON.stringify(made));
  const drawn = await run(dir, "sync --apply", figma.link);
  const row = (hidden: string) => [...figma.sets.values()][0]!.variants.find((one) => one.values["Hide label"] === hidden)!.layer!.children[0]!.values.height;
  expect([drawn.code, drawn.text.includes("Entry: 0 differ"), row("False"), row("True")]).toEqual([0, true, "hug", 0]);
}, 120_000);

it("gives no property to a text whose absence moves another text to other elements", async () => {
  const alert = `import styles from "./Notice.module.css";
export function Notice({ title = "Title", children }: { title?: string; children?: string }) {
  return <div className={styles.notice}><i className={styles.dot} />{children ? <div className={styles.content}><b className={styles.title}>{title}</b><p className={styles.text}>{children}</p></div> : <b className={styles.title}>{title}</b>}</div>;
}
`;
  const css = ".notice { display: flex; gap: 8px; font-family: var(--font-family-body); font-size: 14px; }\n.dot { display: block; width: 8px; height: 8px; background: #ddd; }\n.content { display: flex; flex-direction: column; gap: 4px; }\n.title { font-weight: 400; }\n.text { margin: 0; }\n";
  const dir = scratch({ "src/Notice/Notice.tsx": alert, "src/Notice/Notice.module.css": css });
  withFigma(dir);
  const made = await run(dir, "generate src/Notice/Notice.tsx", simFigma().link);
  expect([contract(dir, "notice").props.map((prop) => prop.name), made.text.includes("with no words for children")]).toEqual([["title", "children"], true]);
}, 120_000);

it("keeps what only shows without the text: the side an item stands on, and the room that goes with the text (0239)", async () => {
  const head = `import styles from "./Head.module.css";
export function Head({ title, extra, hint, checked = false }: { title?: string; extra?: string; hint?: string; checked?: boolean }) {
  return <div className={styles.head} data-checked={checked}>
    <div className={styles.row}>{title && <b className={styles.title}>{title}</b>}{extra && <i className={styles.extra}>{extra}</i>}</div>
    {hint && <p className={styles.hint}>{hint}</p>}<div className={hint ? styles.after : styles.box} />
  </div>;
}
`;
  const css = ".head { display: flex; flex-direction: column; font-family: var(--font-family-body); font-size: 14px; }\n.row { display: flex; }\n.title { flex: 1; font-weight: 400; }\n.extra { margin-left: auto; font-style: normal; }\n.hint { margin: 0; }\n.box { margin-top: 3px; height: 20px; }\n.after { margin-top: 8px; height: 20px; }\n";
  const dir = scratch({ "src/Head/Head.tsx": head, "src/Head/Head.module.css": css });
  withFigma(dir);
  const made = await run(dir, "generate src/Head/Head.tsx", simFigma().link);
  const parts = Object.values(contract(dir, "head").anatomy!.root.parts!);
  expect([parts[0]!.styles!["justify-content"], parts[1]!.styles!["padding-bottom"], parts[2]!.styles!["padding-top"]]).toEqual(["flex-end", "5px", "3px"]);
  // A prop that changes nothing anyone sees is no variant: it has no mount without the hint to learn the margin from.
  expect(contract(dir, "head").props.find((prop) => prop.name === "checked")!.bindings!.figma!.kind).toBe("BOOLEAN");
  expect(made.text).not.toMatch(/show[A-Z]\w*: it changes/);
}, 120_000);

it("draws whether a text is given as a variant where it takes the place of another and changes what stays, also in a set that is there (0539)", async () => {
  const entry = (error: string) => `import styles from "./Entry.module.css";
export function Entry({ hint, error }: { hint?: string; error?: string }) {
  return <div className={styles.entry}><i className={error ? styles.bad : styles.box} />${error}{hint && !error && <span className={styles.hint}>{hint}</span>}</div>;
}
`;
  const css = ".entry { display: flex; flex-direction: column; font-family: var(--font-family-body); font-size: 14px; }\n.box { height: 20px; background: #ddd; }\n.bad { height: 20px; background: #dc2626; }\n.hint { color: #64748b; }\n.error { color: #dc2626; }\n";
  const dir = scratch({ "src/Entry/Entry.tsx": entry("").replace(/, error(\?: string)?/g, "").replace("error ? styles.bad : ", "").replace(" && !error", "").replace("; error?: string", ""), "src/Entry/Entry.module.css": css });
  withFigma(dir);
  const figma = simFigma();
  const looks = () => [...figma.sets.values()][0]!.variants.map((one) => [one.values["Show error"], ...one.layer!.children.map((layer) => [layer.name, layer.values.display, layer.visibleProperty])]);
  await run(dir, "generate src/Entry/Entry.tsx", figma.link);
  await run(dir, "sync --apply", figma.link);
  writeFileSync(path.join(dir, "src/Entry/Entry.tsx"), entry("{error && <span className={styles.error}>{error}</span>}"));
  const drawn = await run(dir, "sync --apply", figma.link);
  expect([drawn.code, drawn.text.includes("Entry: 0 differ"), drawn.text.includes("no words")]).toEqual([0, true, false]);
  expect(contract(dir, "entry").props.map((prop) => [prop.name, prop.default, prop.bindings?.figma?.kind])).toEqual([["hint", "Hint", "TEXT"], ["showHint", true, "BOOLEAN"], ["error", "Error", "TEXT"], ["showError", false, "VARIANT"]]);
  expect(looks()).toEqual([["False", ["i", "shown", undefined], ["hint", "shown", "Show hint"], ["error", "none", undefined]], ["True", ["i", "shown", undefined], ["hint", "none", undefined], ["error", "shown", undefined]]]);
  expect((await run(dir, "status", figma.link)).code).toBe(0);
}, 120_000);

it("keeps the room beside a text whose element stays behind with nothing in it (0581)", async () => {
  // Each box changes its color with the text, so whether it is given is a variant. The element is there in every mount: in a column with a gap, in a row with one, and as a block under a margin.
  const part = (name: string, css: string, body: string) => ({
    [`src/${name}/${name}.tsx`]: `import styles from "./${name}.module.css";\nexport function ${name}({ note }: { note?: string }) {\n  return <div className={styles.root}><div className={note ? styles.box + " " + styles.has : styles.box}>${body}</div></div>;\n}\n`,
    [`src/${name}/${name}.module.css`]: `.root { display: flex; font: 14px/18px Arial; }\n.has { background: rgb(170, 204, 255); }\n.i { width: 16px; height: 16px; background: rgb(1, 2, 3); }\n${css}\n`,
  });
  const dir = scratch({
    ...part("Stack", ".box { display: flex; flex-direction: column; gap: 8px; }", "<i className={styles.i} /><span>{note}</span>"),
    ...part("Line", ".box { display: flex; align-items: center; gap: 6px; }", "<i className={styles.i} /><span>{note}</span>"),
    ...part("Block", ".i { display: block; margin-bottom: 5px; }\n.box { padding: 2px; }\n.note { margin: 0; }", "<i className={styles.i} /><p className={styles.note}>{note}</p>"),
    // What it leaves takes room of its own along the row: the item beside it takes that too.
    ...part("Wide", ".box { display: flex; align-items: center; gap: 6px; }\n.note { flex: 0 0 20px; }", "<i className={styles.i} /><span className={styles.note}>{note}</span>"),
  });
  const made = await run(dir, `generate ${["Stack", "Line", "Block", "Wide"].map((name) => `src/${name}/${name}.tsx`).join(" ")}`, simFigma().link);
  expect(made.text).toContain("4 components: all in agreement");
  const room = (name: string) => {
    const { props, anatomy, when } = contract(dir, name.toLowerCase());
    const box = Object.values(anatomy!.root.parts!)[0]!, [margin] = Object.values(box.parts!), given = when!.find((one) => one.if.showNote === "true")!.set;
    return [props.find((prop) => prop.name === "showNote")!.default, Object.keys(box.parts!), Object.entries(margin!.styles!).filter(([field]) => field.startsWith("padding")), given.margin, box.styles!.gap ?? given.div?.gap];
  };
  expect(room("Stack")).toEqual([false, ["margin", "note"], [["padding-bottom", "8px"]], { "padding-bottom": "0px" }, "8px"]);
  expect(room("Line")).toEqual([false, ["margin", "note"], [["padding-right", "6px"]], { "padding-right": "0px" }, "6px"]);
  expect(room("Block")).toEqual([false, ["margin", "note"], [["padding-bottom", "5px"]], { "padding-bottom": "0px" }, "5px"]);
  expect(room("Wide")).toEqual([false, ["margin", "note"], [["padding-right", "26px"]], { "padding-right": "0px" }, "6px"]);
}, 240_000);
