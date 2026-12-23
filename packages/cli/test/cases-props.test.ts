import { afterAll, expect, it } from "vitest";
import { restCell, rulesOf, spaceOf, valueAt } from "@dsc/core";
import type { Contract, Part } from "@dsc/core";
import { change, contract, run, simFigma, withFigma } from "./run";
import { cleanup, scratch } from "./scratch";

afterAll(cleanup);

/**
 * The table of cases.test.ts for what stands beside each other in a box, and for what a component's props bring, take away and change there. A row is a
 * component of its own: its name, its stylesheet (`.root` is the component's element), what is in that element, or the whole component where it takes props
 * (then it begins with "({"), what its contract must have, every line the report has under its name, and the element's tag where it is no div.
 *
 * What the contract must have is "part.field: value" at rest, "part.parts: names" for what is in a part and in which order, and "part.visible: prop" for the
 * prop whose property shows it. "side=end part.field: value" is the value with that option and everything else at rest, read with the contract's rules.
 * With "!" in front the contract says nothing there. Rows have the number of the decision record they hold. Each failed before that record, unless a comment
 * says that it did not.
 */
type Row = [name: string, css: string, body: string, has: string[], says: string[], tag?: string];
const ROWS: Row[] = [
  // The text color is asked of a drawing that takes it, and not of one whose shapes have colors of their own (0420).
  ["M420", ".root { display: flex; color: #2563eb; }", '<svg width="16" height="16" viewBox="0 0 16 16"><path fill="#dc2626" d="M0 0h16v16H0z" /></svg><svg width="16" height="16" viewBox="0 0 16 16"><path fill="currentColor" d="M0 0h16v16H0z" /></svg>', ["!svg.color", "svg-2.color: #2563eb"], []],
  // Which of the two it is goes by the drawing an option shows (0420).
  ["M420b", ".root { display: inline-flex; color: #2563eb; }", '({ kind = "plain" }: { kind?: "plain" | "alert" }) => <span className={styles.root}><svg width="8" height="8" viewBox="0 0 8 8"><path fill={kind === "alert" ? "#dc2626" : "currentColor"} d="M0 0h8v8H0z" /></svg></span>', ["svg.color: #2563eb", "!kind=alert svg.color"], []],

  // An option that puts an icon before the label, after it or in its place: the label is not taken for the icon (0440).
  ["M440", ".root { display: inline-flex; gap: 4px; }\n.icon { width: 8px; height: 8px; background: #64748b; }\n.label { color: #0f172a; }", '({ icon = "none" }: { icon?: "none" | "start" | "end" }) => <span className={styles.root}>{icon === "start" && <span className={styles.icon} />}<span className={styles.label}>Go</span>{icon === "end" && <span className={styles.icon} />}</span>',
    ["root.parts: span span-2", "span-2.text: Go", "span.display: none", "icon=start span.display: shown", "icon=end span.display: shown", "!icon=start span-2.display", "!icon=end span-2.display", "icon=end root.z-order: span-2 span"], []],
  ["M440b", ".root { display: inline-flex; gap: 4px; }\n.icon { width: 8px; height: 8px; background: #64748b; }\n.label { color: #0f172a; }", '({ kind = "text" }: { kind?: "text" | "icon" | "both" }) => <span className={styles.root}>{kind === "both" && <span className={styles.icon} />}{kind === "icon" ? <span className={styles.icon} /> : <span className={styles.label}>Go</span>}</span>',
    ["root.parts: span span-2", "span-2.text: Go", "span.display: none", "kind=icon span.display: shown", "kind=icon span-2.display: none", "kind=both span.display: shown", "!kind=both span-2.display"], []],
  // Nor where its words are other ones with each option, and so tell nothing (0440).
  ["M440c", ".root { display: inline-flex; gap: 4px; }\n.dot { width: 8px; height: 8px; background: #16a34a; }", '({ status = "draft" }: { status?: "draft" | "new" | "old" }) => <span className={styles.root}>{status === "new" && <span className={styles.dot} />}<span>{status}</span>{status === "old" && <span className={styles.dot} />}</span>',
    ["root.parts: span span-2", "span-2.text: draft", "span.display: none", "status=new span.display: shown", "!status=new span-2.display", 'status=new span-2.content: "new"', "status=old span.display: shown", "!status=old span-2.display", 'status=old span-2.content: "old"', "status=old root.z-order: span-2 span"], []],
  // Nor for a mark that a prop brings, where an option gives the label the mark's classes: what each shows tells them apart, and the mark is found by no class the label has with an option (0440).
  ["M440d", ".root { display: inline-flex; gap: 4px; }\n.base { display: block; }\n.gray { color: #475569; }\n.red { color: #dc2626; }\n.big { font-size: 16px; }", '({ tone = "plain", required }: { tone?: "plain" | "danger"; required?: boolean }) => <span className={styles.root}><span className={`${styles.base} ${tone === "danger" ? `${styles.red} ${styles.big}` : styles.gray}`}>Name</span>{required && <span className={`${styles.base} ${styles.red} ${styles.big}`}>*</span>}</span>',
    ["span.text: Name", "span.color: #475569", "tone=danger span.color: #dc2626", "tone=danger span.font-size: 16px", "!tone=danger span.display", "span-2.text: *", "span-2.visible: required"], []],
  ["M440e", ".root { display: inline-flex; gap: 4px; }\n.md { font-size: 16px; }\n.sm { font-size: 12px; }", '({ size = "md", count }: { size?: "md" | "sm"; count?: boolean }) => <span className={styles.root}><span className={size === "md" ? styles.md : styles.sm}>Name</span>{count && <span className={styles.sm}>3</span>}</span>',
    ["span.text: Name", "size=sm span.font-size: 12px", "!size=sm span.display", "span-2.text: 3", "span-2.visible: count"], []],

  // A button higher than its line of items has the line in its middle: by its own height, as high as its row, or by a least height (0445). One as high as its line has them on their baseline, as before.
  ["M445", ".root { height: 40px; padding: 0 8px; border: 0; }\n.i { display: inline-block; width: 10px; height: 10px; background: #dddddd; }", "<i className={styles.i} /><span>Go</span>", ["root.height: 40px", "root.align-items: center"], [], "button"],
  ["M445b", ".root { display: flex; height: 40px; }\n.b { padding: 0 8px; border: 0; }\n.least { align-self: flex-start; min-height: 30px; }\n.low { align-self: flex-start; }\n.i { display: inline-block; width: 10px; height: 10px; background: #dddddd; }", "<button className={styles.b}><i className={styles.i} /><span>A</span></button><button className={`${styles.b} ${styles.least}`}><i className={styles.i} /><span>B</span></button><button className={`${styles.b} ${styles.low}`}><i className={styles.i} /><span>C</span></button>",
    ["button.height: fill", "button.align-items: center", "button-2.min-height: 30px", "button-2.align-items: center", "button-3.height: hug", "button-3.align-items: baseline"], []],

  // What one option lacks is that option's doing, and not that of a text that may be left out beside it (0462).
  ["M462", '.bar { position: relative; height: 4px; }\n.active::after { content: ""; position: absolute; left: 0; width: 40px; height: 4px; background: #2563eb; }', '({ status = "active", help }: { status?: "active" | "finished"; help?: string }) => <div className={styles.root}><div className={status === "active" ? `${styles.bar} ${styles.active}` : styles.bar} />{help && <span>{help}</span>}</div>',
    ["!after.visible", "status=finished after.display: none", "help.visible: showHelp"], []],

  // An element whose every class is another one with a prop on is the same element, and what the prop changes there makes it a variant (0466).
  ["M466", ".off { width: 16px; height: 16px; background: #cbd5e1; }\n.on { width: 16px; height: 16px; background: #2563eb; }\n.tick { width: 8px; height: 8px; background: #ffffff; }", "({ checked }: { checked?: boolean }) => <div className={styles.root}><div className={checked ? styles.on : styles.off}>{checked && <i className={styles.tick} />}</div></div>",
    ["div.background-color: #cbd5e1", "i.display: none", "checked=true div.background-color: #2563eb", "checked=true i.display: shown"], []],
  // Another class for the same look is no change: the prop only brings its mark (0466). It read so before too.
  ["M466b", ".root { display: flex; gap: 4px; }\n.off { color: #475569; }\n.on { color: #475569; }\n.tick { width: 8px; height: 8px; background: #2563eb; }", "({ checked }: { checked?: boolean }) => <div className={styles.root}><span className={checked ? styles.on : styles.off}>Go</span>{checked && <i className={styles.tick} />}</div>", ["root.parts: span i", "i.visible: checked", "!i.display"], []],

  // Parts stand in the order of their elements in each mount, and the box's own words among them (0473).
  ["M473", ".root { display: flex; gap: 4px; }\n.i { width: 8px; height: 8px; background: #64748b; }", '({ side = "start", label = "Go" }: { side?: "start" | "end"; label?: string }) => <div className={styles.root}>{side === "start" && <i className={styles.i} />}<span>{label}</span>{side === "end" && <i className={styles.i} />}</div>', ["root.parts: i label", "!root.z-order", "side=end root.z-order: label i"], []],
  ["M473b", ".root { display: flex; gap: 4px; }\n.i { width: 8px; height: 8px; background: #64748b; }", '({ side = "start" }: { side?: "start" | "end" }) => <div className={styles.root}>{side === "start" && <i className={styles.i} />}Go{side === "end" && <i className={styles.i} />}</div>', ["root.parts: i root-text", "!root.z-order", "side=end root.z-order: root-text i"], []],
  // Where a prop brings the icon and an option says on which side, the side moves it (0473).
  ["M473c", ".root { display: inline-flex; gap: 4px; }\n.i { width: 8px; height: 8px; background: #64748b; }", '({ icon, side = "start" }: { icon?: boolean; side?: "start" | "end" }) => <span className={styles.root}>{icon && side === "start" && <i className={styles.i} />}<span>Go</span>{icon && side === "end" && <i className={styles.i} />}</span>', ["root.parts: i span", "i.visible: icon", "!root.z-order", "side=end root.z-order: span i"], []],

  // An auto margin between two items puts them at the two ends of their row, also beside another margin or a gap, which is the least room between them (0506).
  ["M506", ".root { display: flex; width: 200px; }\n.a { margin-right: 8px; }\n.b { margin-left: auto; }", "<span className={styles.a}>A</span><i className={styles.b}>B</i>", ["root.parts: span i", "root.justify-content: space-between", "root.gap: 8px"], []],
  ["M506b", ".root { display: flex; gap: 8px; width: 200px; }\n.b { margin-left: auto; }", "<span>A</span><i className={styles.b}>B</i>", ["root.parts: span i", "root.justify-content: space-between", "root.gap: 8px"], []],
  // Among more items a box around the pushed one takes the room that is left, with the item at its end, at its start or in its middle, in a row and in a column (0506).
  ["M506c", ".root { display: flex; gap: 8px; width: 300px; }\n.c { margin-left: auto; }", "<span>A</span><i>B</i><u className={styles.c}>C</u>", ["root.parts: span i margin", "root.gap: 8px", "margin.parts: u", "margin.width: fill", "margin.justify-content: flex-end"], []],
  ["M506d", ".root { display: flex; width: 300px; }\n.a { margin-right: auto; }", "<span className={styles.a}>A</span><i>B</i><u>C</u>", ["root.parts: margin i u", "margin.parts: span", "margin.width: fill", "margin.justify-content: flex-start"], []],
  ["M506e", ".root { display: flex; width: 300px; }\n.b { margin: 0 auto; }", "<span>A</span><i className={styles.b}>B</i><u>C</u>", ["root.parts: span margin u", "margin.parts: i", "margin.width: fill", "margin.justify-content: center"], []],
  ["M506f", ".root { display: flex; flex-direction: column; height: 120px; }\n.c { margin-top: auto; }", "<span>A</span><i>B</i><u className={styles.c}>C</u>", ["root.parts: span i margin", "margin.parts: u", "margin.height: fill", "margin.justify-content: flex-end"], []],
  // Its other margin stands in that box too, beside room that is not even (0506).
  ["M506g", ".root { display: flex; width: 300px; }\n.b { margin-left: 4px; }\n.c { margin-left: auto; margin-right: 6px; }", "<span>A</span><i className={styles.b}>B</i><u className={styles.c}>C</u>", ["root.parts: span margin margin-2", "!root.gap", "margin.width: hug", "margin.padding-left: 4px", "margin-2.width: fill", "margin-2.justify-content: flex-end", "margin-2.padding-right: 6px"], []],
  // A row as wide as its items has no room to take, and the box is as wide as its item (0506).
  ["M506h", ".root { display: inline-flex; gap: 8px; }\n.c { margin-left: auto; }", "<span>A</span><i>B</i><u className={styles.c}>C</u>", ["root.parts: span i margin", "root.gap: 8px", "margin.width: hug"], []],
  // With two items in one mount and three in another the row stands one way in both, and the prop only brings its item (0506).
  ["M506i", ".root { display: flex; width: 300px; }\n.end { margin-left: auto; }", "({ dot }: { dot?: boolean }) => <div className={styles.root}><span>A</span>{dot && <i>New</i>}<u className={styles.end}>End</u></div>", ["root.parts: span i margin", "root.justify-content: flex-start", "i.visible: dot", "margin.width: fill", "margin.justify-content: flex-end"], []],
  // An item that grows leaves an auto margin no room (0506).
  ["M506j", ".root { display: flex; width: 200px; }\n.a { flex: 1; }\n.b { margin-left: auto; }", "<span className={styles.a}>A</span><i className={styles.b}>B</i>", ["root.parts: span i", "root.justify-content: flex-start", "span.width: fill"], []],

  // No box can stand around what a stylesheet draws at an end of a row, the mark between the links of a path: its outer margin is the row's padding there (0507).
  ["M507", '.root { display: flex; gap: 4px; }\n.root::before, .root::after { content: ""; width: 8px; height: 8px; background: #64748b; }\n.root::before { margin-left: 6px; }\n.root::after { margin-right: 3px; }', "<span>A</span>", ["root.parts: before span after", "root.padding-left: 6px", "root.padding-right: 3px"], []],
  ["M507b", '.root { display: inline-block; }\n.root::before { content: "/"; margin: 0 8px; color: #64748b; }', "Home", ["root.parts: before root-text", "root.padding-left: 8px", "root.gap: 8px"], [], "span"],
  // Not where the row has a padding of its own there: that stays, and the margin is named (0507). It read so before too.
  ["M507c", '.root { display: flex; gap: 4px; padding-left: 2px; }\n.root::before { content: ""; width: 8px; height: 8px; margin-left: 6px; background: #64748b; }', "<span>A</span>", ["root.padding-left: 2px"], ["before: margin is not carried (6px)"]],

  // Words in an element with no class are told by the text prop they show, whatever an option or a true/false prop puts before them (0537).
  ["M537", ".root { display: inline-flex; gap: 4px; }\n.dot { width: 8px; height: 8px; background: #16a34a; }", '({ status = "none", label = "Go" }: { status?: "none" | "online"; label?: string }) => <span className={styles.root}>{status === "online" && <span className={styles.dot} />}<span>{label}</span></span>', ["root.parts: span label", "label.text: {label}", "span.display: none", "status=online span.display: shown", "!status=online label.display"], []],
  ["M537b", ".root { display: inline-flex; gap: 4px; }\n.dot { width: 8px; height: 8px; background: #16a34a; }", '({ online, label = "Go" }: { online?: boolean; label?: string }) => <span className={styles.root}>{online && <span className={styles.dot} />}<span>{label}</span></span>', ["root.parts: span label", "label.text: {label}", "span.visible: online"], []],
  // So are two of one class, before the words and after them (0537).
  ["M537c", ".root { display: inline-flex; gap: 4px; }\n.note { color: #475569; }", "({ prefix, suffix }: { prefix?: string; suffix?: string }) => <span className={styles.root}>{prefix && <i className={styles.note}>{prefix}</i>}<span>Go</span>{suffix && <i className={styles.note}>{suffix}</i>}</span>", ["root.parts: prefix span suffix", "prefix.text: {prefix}", "prefix.visible: showPrefix", "suffix.text: {suffix}", "suffix.visible: showSuffix", "!suffix.display"], []],
  // Words that no prop has are told by their rank among the elements that nothing else tells (0537).
  ["M537d", ".root { display: inline-flex; gap: 4px; }\n.dot { width: 8px; height: 8px; background: #16a34a; }", '({ status = "none" }: { status?: "none" | "online" }) => <span className={styles.root}>{status === "online" && <span className={styles.dot} />}<span>One</span><span>Two</span></span>', ["root.parts: span span-2 span-3", "span.display: none", "status=online span.display: shown", "span-2.text: One", "!status=online span-2.display", "span-3.text: Two", "!status=online span-3.display"], []],
  // What the option brings has a part where neither has a class, as the prop's words tell the other (0537).
  ["M537e", ".root { display: inline-flex; gap: 4px; }", '({ status = "none", label = "Go" }: { status?: "none" | "new"; label?: string }) => <span className={styles.root}>{status === "new" && <span>New</span>}<span>{label}</span></span>', ["root.parts: span label", "label.text: {label}", "span.text: New", "span.display: none", "status=new span.display: shown", "!status=new label.display"], []],
  // And a drawing tells the element it stands in, on either side of the words (0537).
  ["M537f", ".root { display: inline-flex; align-items: center; gap: 4px; }\n.root svg { display: block; }", '({ side = "start", label = "Go" }: { side?: "start" | "end"; label?: string }) => { const icon = <span><svg width="8" height="8" viewBox="0 0 8 8"><path d="M0 0h8v8H0z" /></svg></span>; return <span className={styles.root}>{side === "start" && icon}<span>{label}</span>{side === "end" && icon}</span>; }', ["root.parts: span label", "span.parts: svg", "label.text: {label}", "side=end root.z-order: label span", "!side=end svg.display", "!side=end label.display"], []],

  // Words of code's own in place of a prop's, or around them, have the look they have there (0540).
  ["M540", ".root { color: #ffffff; background: #2563eb; }\n.busy { color: #bfdbfe; }", '({ kind = "plain", label = "Go" }: { kind?: "plain" | "busy"; label?: string }) => <div className={kind === "busy" ? `${styles.root} ${styles.busy}` : styles.root}>{kind === "busy" ? "Loading" : label}</div>', ["label.text: {label}", "label.color: #ffffff", "kind=busy label.color: #bfdbfe"], ["label: its text in code is not the label prop"]],
  ["M540b", ".root { color: #ffffff; background: #2563eb; }\n.busy { color: #bfdbfe; }", '({ kind = "plain", label = "Go" }: { kind?: "plain" | "busy"; label?: string }) => <div className={kind === "busy" ? `${styles.root} ${styles.busy}` : styles.root}>{kind === "busy" ? `Loading ${label}` : label}</div>', ["label.text: {label}", "label.color: #ffffff", "kind=busy label.color: #bfdbfe"], ["label: its text in code is not the label prop"]],

  // The margin over an item that is the first without the text before it is the item's own, and no gap that goes with the text: in a column and in a block (0569).
  ["M569", ".root { display: flex; flex-direction: column; gap: 4px; }\n.d { margin-top: 5px; }", "({ title }: { title?: string }) => <div className={styles.root}>{title && <b>{title}</b>}<div className={styles.d}>Text</div></div>", ["root.parts: title margin", "root.gap: 4px", "title.visible: showTitle", "margin.parts: div", "margin.padding-top: 5px"], []],
  ["M569b", ".root { padding: 8px; }\n.d { margin-top: 5px; }", "({ title }: { title?: string }) => <div className={styles.root}>{title && <section>{title}</section>}<div className={styles.d}>Text</div></div>", ["root.parts: title margin", "!root.gap", "title.visible: showTitle", "margin.parts: div", "margin.padding-top: 5px"], []],
  // So is the margin under an item that is the last without the text after it (0576).
  ["M576", ".root { display: flex; flex-direction: column; gap: 4px; }\n.t { margin-bottom: 6px; }", "({ text }: { text?: string }) => <div className={styles.root}><div className={styles.t}>Title</div>{text && <section>{text}</section>}</div>", ["root.parts: margin text", "root.gap: 4px", "margin.parts: div", "margin.padding-bottom: 6px", "text.visible: showText"], []],
  ["M576b", ".root { padding: 8px; }\n.t { margin-bottom: 6px; }", "({ text }: { text?: string }) => <div className={styles.root}><div className={styles.t}>Title</div>{text && <section>{text}</section>}</div>", ["root.parts: margin text", "!root.gap", "margin.parts: div", "margin.padding-bottom: 6px", "text.visible: showText"], []],

  // What shows only with two props on is a part, shown by the one switched last (0574). Two texts are off at rest here, as what they change makes them variants (0539).
  ["M574", ".root { display: flex; }\n.with { gap: 8px; }\n.box { width: 16px; height: 16px; background: #64748b; }\n.red { background: #dc2626; }\n.dot { width: 4px; height: 4px; background: #dc2626; }", "({ open, alert }: { open?: boolean; alert?: boolean }) => <div className={open ? `${styles.root} ${styles.with}` : styles.root}><i className={alert ? `${styles.box} ${styles.red}` : styles.box} />{open && <div><span>More</span>{alert && <u className={styles.dot} />}</div>}</div>",
    ["div.parts: span u", "div.display: none", "open=true div.display: shown", "u.visible: alert", "u.background-color: #dc2626", "u.display: none", "alert=true u.display: shown"], []],
  ["M574b", ".root { display: flex; }\n.with { gap: 8px; }\n.box { width: 16px; height: 16px; background: #64748b; }\n.red { background: #dc2626; }\n.error { color: #dc2626; }", "({ label, error }: { label?: string; error?: string }) => <div className={label ? `${styles.root} ${styles.with}` : styles.root}><i className={error ? `${styles.box} ${styles.red}` : styles.box} />{label && <div><span>{label}</span>{error && <u className={styles.error}>{error}</u>}</div>}</div>",
    ["div.parts: label error", "i.background-color: #64748b", "div.display: none", "showLabel=true div.display: shown", "error.text: {error}", "error.visible: showError", "error.color: #dc2626", "error.display: none", "showError=true error.display: shown"], []],

  // A box that shows one text prop or another has a text for each: a button, and a field with a value or a first value (0578).
  ["M578", ".root { padding: 4px 8px; border: 0; }", '({ loading, wait = "Wait", label = "Go" }: { loading?: boolean; wait?: string; label?: string }) => <button className={styles.root}>{loading ? wait : label}</button>', ["root.parts: label wait", "label.text: {label}", "wait.text: {wait}", "wait.display: none", "loading=true label.display: none", "loading=true wait.display: shown"], []],
  ["M578b", ".root { padding: 4px 8px; border: 0; }", '({ value, defaultValue = "Go" }: { value?: string; defaultValue?: string }) => <input className={styles.root} value={value ?? defaultValue} readOnly />', ["root.parts: defaultValue value", "defaultValue.text: {defaultValue}", "value.text: {value}", "value.display: none", "showValue=true defaultValue.display: none", "showValue=true value.display: shown"], []],
];

const sources = (name: string, css: string, body: string, tag = "div") => ({
  [`src/${name}/${name}.module.css`]: `.root { font: 14px/20px Inter, sans-serif; }\n${css}\n`,
  [`src/${name}/${name}.tsx`]: `import styles from "./${name}.module.css";\nexport const ${name} = ${body.startsWith("({") ? body : `() => <${tag} className={styles.root}>${body}</${tag}>`};\n`,
});

it("reads what stands beside each other, and what props change there, in a real browser as the table says", async () => {
  const dir = scratch(Object.assign({}, ...ROWS.map(([name, css, body, , , tag]) => sources(name, css, body, tag))));
  const lines = (await run(dir, `generate ${ROWS.map(([name]) => `src/${name}/${name}.tsx`).join(" ")}`, simFigma().link)).text.split("\n");
  const flat = (name: string, part: Part): string[] => [
    ...(part.text === undefined ? [] : [`${name}.text: ${typeof part.text === "string" ? part.text : `{${part.text.prop}}`}`]), ...(part.visible === undefined ? [] : [`${name}.visible: ${part.visible.prop}`]),
    ...(part.parts === undefined ? [] : [`${name}.parts: ${Object.keys(part.parts).join(" ")}`]),
    ...Object.entries(part.styles ?? {}).map(([field, value]) => `${name}.${field}: ${value}`), ...Object.entries(part.parts ?? {}).flatMap(([child, one]) => flat(child, one)),
  ];
  /** What the contract's rules say of a field with these options and everything else at rest. Nothing where the contract draws no such variant. */
  const told = (made: Contract, options: string[][], part: string, field: string): string | undefined => {
    const space = spaceOf(made), rest = restCell(space);
    const drawn = options.every(([prop, option]) => space.props.some(({ name, options }) => name === prop && options.includes(option!)));
    return drawn ? (valueAt(rulesOf(made), { ...rest, values: { ...rest.values, ...Object.fromEntries(options) } }, part, field) ?? undefined) : undefined;
  };
  const seen = ROWS.map(([name, , , has]) => {
    const made = contract(dir, name.toLowerCase()), values = flat("root", made.anatomy!.root);
    const lacks = has.filter((one) => {
      const [, not, options, part, field, value] = /^(!?)((?:\S+=\S+ )*)([\w-]+)\.([\w-]+)(?:: (.*))?$/.exec(one)!;
      if (options === "") return not ? values.some((each) => each.startsWith(`${part}.${field}: `)) : !values.includes(one);
      return told(made, options!.trim().split(" ").map((each) => each.split("=")), part!, field!) !== value;
    });
    // Every line under the component's name in every section but the one that says what was written.
    const said = lines.flatMap((line, i) => (line === `  ${name}` ? lines.slice(i + 1, lines.findIndex((next, j) => j > i && !next.startsWith("    "))) : [])).map((line) => line.trim());
    return [name, lacks, said.filter((line) => !/^(wrote|recorded) /.test(line))];
  });
  expect(seen).toEqual(ROWS.map(([name, , , , says]) => [name, [], says]));
  // Nothing is said of any of them before that, and each contract reads the same once it exists, also where it has a box for a margin (0506, 0569, 0576).
  expect(lines.slice(1, lines.indexOf("Written")).filter(Boolean)).toEqual([]);
  expect((await run(dir, "status", simFigma().link)).text.split("\n").filter((line) => /: [1-9]\d* differ/.test(line))).toEqual([]);
}, 900_000);

it("asks no gap of a frame that shares out its room (0420), hears that two elements changed places (0473), and declares a width for a root that begins to fill (0563)", async () => {
  const dir = scratch({
    ...sources("Ends", ".root { display: flex; justify-content: space-between; gap: 8px; width: 200px; }", "<b>A</b><i>B</i>"),
    ...sources("Pair", ".root { display: flex; gap: 4px; }", "<b>A</b><i>B</i>"),
    ...sources("Wide", ".root { display: inline-flex; }", "<b>A</b>"),
  });
  withFigma(dir);
  const figma = simFigma(), go = (args: string) => run(dir, args, figma.link);
  const layer = (name: string) => [...figma.sets.values()].find((set) => set.name === name)!.variants[0]!.layer!;
  /** What the contract says of the root, and what its layer has. */
  const pair = () => [contract(dir, "pair").anatomy!.root.styles!["z-order"], layer("Pair").children.map((one) => one.name).join(" ")];
  const wide = () => [...["width", "shown-width"].map((field) => contract(dir, "wide").anatomy!.root.styles![field]), layer("Wide").values.width];
  /** The end code, and every line there is under a component's name but what was written and what matches. */
  const said = ({ code, text }: { code: number; text: string }) => [code, ...text.split("\n").filter((line) => /^ {4}/.test(line) && !/^ {4}(wrote|recorded|Figma: (create|draw)) /.test(line)).map((line) => line.trim())];
  await go("generate src/Ends/Ends.tsx src/Pair/Pair.tsx src/Wide/Wide.tsx");
  await go("sync --apply");
  const first = [said(await go("status")), pair(), wide()];
  change(dir, "src/Pair/Pair.tsx", "<b>A</b><i>B</i>", "<i>B</i><b>A</b>");
  change(dir, "src/Wide/Wide.module.css", "inline-flex", "flex");
  const then = [said(await go("sync --apply")), pair(), wide()];
  // The width is the one the setup file has for a contract that is new (code.width).
  expect([first, then]).toEqual([[[0], [undefined, "b i"], ["hug", undefined, "hug"]], [[0], ["i b", "i b"], ["fill", "320px", 320]]]);
}, 900_000);
