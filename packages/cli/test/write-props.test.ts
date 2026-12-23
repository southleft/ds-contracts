import { readFileSync } from "node:fs";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import type { CodeEdit, Contract } from "@dsc/core";
import { loadProject, readComponent } from "../src/react/read-props";
import { applyEdits, createComponent, draftComponent } from "../src/react/write-props";
import { cleanup, fixture, scratch } from "./scratch";

afterAll(cleanup);
const BUTTON = "src/Button/Button.tsx";
const BADGE = "src/Badge/Badge.tsx";

function edit(file: string, exportName: string, edits: CodeEdit[], dir = scratch(), contract?: Contract, others: { file: string; export: string }[] = []) {
  const text = () => readFileSync(path.join(dir, file), "utf8");
  const before = text();
  const result = applyEdits(loadProject(dir, "tsconfig.json"), file, exportName, ["disabled"], edits, [], contract, () => others);
  return { ...result, before, after: text(), dir };
}

describe("applyEdits", () => {
  it("adds an option where the options are written", () => {
    const r = edit(BUTTON, "Button", [{ kind: "addOption", prop: "size", option: "xl" }]);
    expect(r.after).toContain('size?: "sm" | "md" | "lg" | "xl";');
    expect(r.done).toEqual([`${BUTTON}: added "xl" to size`]);
    expect(r.todo).toEqual([]);
    expect(readComponent(r.project, BUTTON).props[1]!.options).toEqual(["sm", "md", "lg", "xl"]);
  });

  it("follows a type alias to add the option there", () => {
    const r = edit(BADGE, "Badge", [{ kind: "addOption", prop: "tone", option: "brand" }]);
    expect(r.after).toContain('export type BadgeTone = "neutral" | "info" | "success" | "warning" | "danger" | "brand";');
  });

  it("undoes an edit that breaks the type check, and names both places", () => {
    const text = readFileSync(path.join(fixture, BADGE), "utf8").replace("export function", 'const all: BadgeSize extends "sm" | "md" ? true : false = true;\nexport function');
    const r = edit(BADGE, "Badge", [{ kind: "addOption", prop: "size", option: "lg" }], scratch({ [BADGE]: text }));
    expect(r.after).toBe(r.before);
    expect(r.done).toEqual([]);
    expect(r.todo).toHaveLength(1);
    expect(r.todo[0]).toMatch(/^src\/Badge\/Badge\.tsx:5: add "lg" to size\. Not done for you: it breaks src\/Badge\/Badge\.tsx:15: Type 'true' is not assignable to type 'false'/);
  });

  it("removes an option, first, middle or last", () => {
    const r = edit("src/Alert/Alert.tsx", "Alert", [
      { kind: "removeOption", prop: "tone", option: "success" },
      { kind: "removeOption", prop: "tone", option: "danger" },
    ]);
    expect(r.after).toContain('tone?: "info" | "warning";');
    expect(r.done).toHaveLength(2);
    const first = edit(BADGE, "Badge", [{ kind: "removeOption", prop: "tone", option: "info" }]);
    expect(first.after).toContain('BadgeTone = "neutral" | "success"');
  });

  it("changes a default, and writes one where there was none", () => {
    const r = edit(BUTTON, "Button", [
      { kind: "setDefault", prop: "size", value: "lg" },
      { kind: "setDefault", prop: "fullWidth", value: true },
      { kind: "setDefault", prop: "aria-label", value: "Close" },
    ]);
    expect(r.after).toContain('  size = "lg",\n');
    expect(r.after).toContain("  fullWidth = true,\n");
    expect(r.after).toContain('  "aria-label": ariaLabel = "Close",\n');
    expect(r.done[0]).toBe(`${BUTTON}: set the default of size to "lg"`);
  });

  it("adds props to the props type, and takes one out again without a trace", () => {
    const added = edit(BUTTON, "Button", [
      { kind: "addProp", prop: "loading", type: "boolean", options: [] },
      { kind: "addProp", prop: "aria-describedby", type: "text", options: [] },
      { kind: "addProp", prop: "tone", type: "enum", options: ["calm", "loud"] },
    ]);
    expect(added.after).toContain(
      '  onClick?: MouseEventHandler<HTMLButtonElement>;\n  loading?: boolean;\n  "aria-describedby"?: string;\n  tone?: "calm" | "loud";\n};',
    );
    expect(added.done[0]).toBe(`${BUTTON}: added prop loading (true/false) to the props type. The component does not use it yet.`);
    const removed = edit(BUTTON, "Button", [
      { kind: "removeProp", prop: "tone" },
      { kind: "removeProp", prop: "aria-describedby" },
      { kind: "removeProp", prop: "loading" },
    ], added.dir);
    expect(removed.after).toBe(added.before);
  });

  it("leaves a prop in place when the component still uses it", () => {
    const r = edit(BUTTON, "Button", [{ kind: "removeProp", prop: "disabled" }]);
    expect(r.after).toBe(r.before);
    expect(r.todo[0]).toMatch(/^src\/Button\/Button\.tsx:8: remove prop disabled\. Not done for you: it breaks src\/Button\/Button\.tsx:19: /);
  });

  it("writes in the file's own style: its quotes, its line ends, and past a comment that ends a line", () => {
    const STYLED = "src/edge/Styled.tsx";
    const lines = ["interface StyledProps {", "  size?: 'sm' | 'md'; // how big", "}", "export function Styled({ size = 'md' }: StyledProps) {", "  return <i data-size={size} />;", "}", ""];
    const edits: CodeEdit[] = [
      { kind: "addOption", prop: "size", option: "lg" },
      { kind: "setDefault", prop: "size", value: "lg" },
      { kind: "addProp", prop: "tone", type: "enum", options: ["calm", "it's loud"] },
    ];
    const r = edit(STYLED, "Styled", edits, scratch({ [STYLED]: lines.join("\r\n") }));
    expect(r.todo).toEqual([]);
    lines.splice(1, 1, "  size?: 'sm' | 'md' | 'lg'; // how big", "  tone?: 'calm' | 'it\\'s loud';");
    lines[4] = "export function Styled({ size = 'lg' }: StyledProps) {";
    expect(r.after).toBe(lines.join("\r\n"));
  });

  it("takes a prop out with its own comments, and leaves the comment of the line above", () => {
    const NOTED = "src/edge/Noted.tsx";
    const text = (middle: string) => `interface NotedProps {\n  size?: "sm" | "md"; // how big\n${middle}}\nexport function Noted({ size = "md" }: NotedProps) {\n  return <i data-size={size} />;\n}\n`;
    const r = edit(NOTED, "Noted", [{ kind: "removeProp", prop: "tone" }], scratch({ [NOTED]: text('  /** How loud. */\n  tone?: "calm" | "loud"; // not used yet\n') }));
    expect(r.todo).toEqual([]);
    expect(r.after).toBe(text(""));
  });

  it("sets a default in the file that has it, also where another file hands the component on (0543)", () => {
    const REEXPORT = "src/edge/Reexport.ts";
    const r = edit(REEXPORT, "Badge", [{ kind: "setDefault", prop: "size", value: "sm" }], scratch({ [REEXPORT]: 'export { Badge } from "../Badge/Badge";\n' }));
    expect([r.after, r.done, r.todo]).toEqual([r.before, [`${BADGE}: set the default of size to "sm"`], []]);
  });

  /** One component a row (0543): its file, what `lg` as a new option of size and its default make of it, and what the lines say beside "added". */
  const FORMS: Record<string, [string, string, string?]> = {
    "a list": ["const SIZES = ['sm', 'md'] as const;\nexport function F(props: { size?: (typeof SIZES)[number] }) {\n  const { size = 'md' } = props;\n  return <i data-size={size} />;\n}\n", "const SIZES = ['sm', 'md', 'lg'] as const;\nexport function F(props: { size?: (typeof SIZES)[number] }) {\n  const { size = 'lg' } = props;\n  return <i data-size={size} />;\n}\n"],
    "a table's names": ['const PAD = { sm: 4, md: 8 };\nexport function F({ size = "md" }: { size?: keyof typeof PAD }) {\n  return <i style={{ padding: PAD[size] }} />;\n}\n', 'const PAD = { sm: 4, md: 8, lg: 8 };\nexport function F({ size = "lg" }: { size?: keyof typeof PAD }) {\n  return <i style={{ padding: PAD[size] }} />;\n}\n', ', with what "md" has there'],
    "a table's values": ['const SIZES = { SM: "sm", MD: "md" } as const;\nexport function F({ size = SIZES.MD }: { size?: (typeof SIZES)[keyof typeof SIZES] }) {\n  return <i data-size={size} />;\n}\n', 'const SIZES = { SM: "sm", MD: "md", LG: "lg" } as const;\nexport function F({ size = SIZES.LG }: { size?: (typeof SIZES)[keyof typeof SIZES] }) {\n  return <i data-size={size} />;\n}\n'],
    "an enum": ['enum Size {\n  Sm = "sm", // small\n  Md = "md", // middle\n}\nexport function F(props: { size?: Size }) {\n  return <i data-size={props.size ?? Size.Md} />;\n}\n', 'enum Size {\n  Sm = "sm", // small\n  Md = "md", // middle\n  Lg = "lg",\n}\nexport function F(props: { size?: Size }) {\n  return <i data-size={props.size ?? Size.Lg} />;\n}\n'],
    "a table of variants": [
      'declare function cva<V>(config: { variants: V; defaultVariants?: { [K in keyof V]?: keyof V[K] } }): (props: { [K in keyof V]?: keyof V[K] }) => string;\nconst look = cva({\n  variants: { size: { sm: "p-1", md: "p-2" } },\n  defaultVariants: { size: "md" },\n});\nexport function F({ size }: Parameters<typeof look>[0]) {\n  return <i className={look({ size })} />;\n}\n',
      'declare function cva<V>(config: { variants: V; defaultVariants?: { [K in keyof V]?: keyof V[K] } }): (props: { [K in keyof V]?: keyof V[K] }) => string;\nconst look = cva({\n  variants: { size: { sm: "p-1", md: "p-2", lg: "p-2" } },\n  defaultVariants: { size: "lg" },\n});\nexport function F({ size }: Parameters<typeof look>[0]) {\n  return <i className={look({ size })} />;\n}\n', ', with what "md" has there'],
    "a class": ['import { Component } from "react";\nexport class F extends Component<{ size: "sm" | "md" }> {\n  static defaultProps = { size: "md" };\n  render() {\n    return <i data-size={this.props.size} />;\n  }\n}\n', 'import { Component } from "react";\nexport class F extends Component<{ size: "sm" | "md" | "lg" }> {\n  static defaultProps = { size: "lg" };\n  render() {\n    return <i data-size={this.props.size} />;\n  }\n}\n'],
  };
  it("adds an option and sets a default in the form each has (0543)", () => {
    const F = "src/edge/F.tsx";
    for (const [form, [text, then, more = ""]] of Object.entries(FORMS)) {
      const r = edit(F, "F", [{ kind: "addOption", prop: "size", option: "lg" }, { kind: "setDefault", prop: "size", value: "lg" }], scratch({ [F]: text }));
      expect([form, r.after, r.done, r.todo]).toEqual([form, then, [`${F}: added "lg" to size${more}`, `${F}: set the default of size to "lg"`], []]);
    }
  });

  it("goes to the file of types, gives each table with a line for every option one more, named or filled as the nearest option's is, and takes it out again (0543)", () => {
    const [F, TYPES] = ["src/edge/F.tsx", "src/edge/F.types.ts"];
    const types = 'export type Size =\n  | "sm"\n  | "md";\nexport type FProps = { size?: Size };\n';
    const text = 'import type { FProps, Size } from "./F.types";\nconst look: Record<Size, string> = {\n  sm: "f-sm",\n  md: "f-md",\n};\nconst pad = { sm: 4, md: 8 };\nexport function F({ size = "md" }: FProps) {\n  return <i className={look[size]} style={{ padding: pad[size] }} />;\n}\n';
    const dir = scratch({ [F]: text, [TYPES]: types }), now = () => [F, TYPES].map((one) => readFileSync(path.join(dir, one), "utf8"));
    const contract: Contract = { contract: 1, id: "ui.f", name: "F", bindings: {}, states: [], props: [{ name: "size", type: { enum: ["sm", "md", "lg"] } }], anatomy: { root: {} }, rules: [{ if: { size: "sm" }, set: { root: { gap: "2px" } } }, { if: { size: "lg" }, set: { root: { gap: "2px" } } }] } as never;
    const added = edit(F, "F", [{ kind: "addOption", prop: "size", option: "lg" }], dir, contract);
    expect([added.done, added.todo]).toEqual([[`${TYPES}: added "lg" to size`, `${F}: added "lg" on line 5 too`, `${F}: added "lg" on line 7 too, with what "sm" has there`], []]);
    expect(now()).toEqual([text.replace('md: "f-md",\n', 'md: "f-md",\n  lg: "f-lg",\n').replace("md: 8 }", "md: 8, lg: 4 }"), types.replace('"md";', '"md"\n  | "lg";')]);
    edit(F, "F", [{ kind: "removeOption", prop: "size", option: "lg" }], dir);
    expect(now()).toEqual([text.replace("md: 8 }", "md: 8, lg: 4 }"), types]);
  });

  it("changes nothing another contract's component is made of, and says which it is: a new prop goes beside such a type (0543)", () => {
    const [F, G] = ["src/edge/F.tsx", "src/edge/G.tsx"];
    const text = 'import type { Base } from "./base";\nexport const F = ({ size = "md" }: Base) => <i data-size={size} />;\n';
    const dir = scratch({ "src/edge/base.ts": 'export type Size = "sm" | "md";\nexport interface Base {\n  size?: Size;\n}\n', [G]: 'import type { Size } from "./base";\nexport const G = ({ size }: { size?: Size }) => <i data-size={size} />;\n', [F]: text, "src/edge/H.tsx": 'import type { Base } from "./base";\nexport const H = ({ size }: Base) => <i data-size={size} />;\n' });
    const edits: CodeEdit[] = [{ kind: "addOption", prop: "size", option: "lg" }, { kind: "removeProp", prop: "size" }, { kind: "addProp", prop: "note", type: "text", options: [] }];
    const r = edit(F, "F", edits, dir, undefined, [{ file: G, export: "G" }, { file: "src/edge/H.tsx", export: "H" }]);
    expect(r.todo).toEqual([`${F}: add "lg" to size. Not done for you: it is written in src/edge/base.ts, for G (${G}) as well.`, `${F}: remove prop size. Not done for you: it is written in src/edge/base.ts, for H (src/edge/H.tsx) as well.`]);
    expect(r.after).toBe(text.replace("}: Base)", "}: Base & { note?: string })"));
    // Where the other one wants the option too, it is written once, for both.
    expect(edit(F, "F", edits.slice(0, 1), dir).done).toEqual(['src/edge/base.ts: added "lg" to size']);
    expect(edit(G, "G", edits.slice(0, 1), dir)).toMatchObject({ done: [`${G}: added "lg" to size`], todo: [] });
  });

  it("adds a prop to the component's own props type, not to one that type is made from (0543)", () => {
    const F = "src/edge/F.tsx", own = (props: string) => `import type { FC, PropsWithChildren } from "react";\ninterface Base {\n  label?: string;\n}\n${props}`;
    for (const [text, then] of [
      ['interface FProps extends Base {\n  size?: "sm" | "md";\n}\nexport function F({ size }: FProps) {\n  return <i data-size={size} />;\n}\n', 'interface FProps extends Base {\n  size?: "sm" | "md";\n  note?: string;\n}\nexport function F({ size }: FProps) {\n  return <i data-size={size} />;\n}\n'],
      ["export const F: FC<PropsWithChildren<Base & { wide?: boolean }>> = ({ label }) => <i>{label}</i>;\n", "export const F: FC<PropsWithChildren<Base & { wide?: boolean; note?: string }>> = ({ label }) => <i>{label}</i>;\n"],
    ] as const) expect(edit(F, "F", [{ kind: "addProp", prop: "note", type: "text", options: [] }], scratch({ [F]: own(text) })).after).toBe(own(then));
  });

  it("passes on what only a person can do, and says why", () => {
    const DIRECT = "src/edge/Direct.tsx";
    const dir = scratch({
      [DIRECT]: `export function Direct(props: { open?: boolean; size?: "sm" | "md" }) {
  return <i data-open={props.open} data-size={props.size} />;
}
`,
    });
    const r = edit(DIRECT, "Direct", [
      { kind: "manual", text: 'rename prop "size" to "scale"' },
      { kind: "setDefault", prop: "open", value: true },
      { kind: "addProp", prop: "wide", type: "boolean", options: [] },
    ], dir);
    expect(r.todo).toEqual([
      `${DIRECT}: rename prop "size" to "scale"`,
      `${DIRECT}: set the default of open to true. Not done for you: the component does not say it in its parameters, or once in its body.`,
    ]);
    expect(r.after).toContain('props: { open?: boolean; size?: "sm" | "md"; wide?: boolean }');
  });
});

describe("the text of a new component", () => {
  const how = { template: "t", file: "src/{Name}.tsx", box: "div", text: "span" };
  const template = "export type {{Name}}Props = {\n  {{props}}\n};\n\nexport function {{Name}}({\n  {{params}}\n}: {{Name}}Props) {\n  return (\n    {{markup}}\n  );\n}\n";
  const card: Contract = {
    contract: 1, id: "ui.trial-card", name: "Trial card", bindings: {}, states: ["hover", "disabled"],
    props: [
      { name: "tone", type: { enum: ["plain", "loud"] }, default: "plain" },
      { name: "fullWidth", type: "boolean", default: false },
      { name: "aria-label", type: "text", default: "" },
      { name: "title", type: "text", default: "Title" },
      { name: "closable", type: "boolean", default: true },
      { name: "kind", type: { enum: ["a", "b"] } },
    ],
    anatomy: { root: { parts: {
      icon: { svg: '<svg viewBox="0 0 8 8" aria-hidden="true"><path d="M0 0h8" stroke-width="2" stroke-linecap="round" xlink:href="#a"/></svg>' },
      body: { parts: { title: { text: { prop: "title" } }, note: { text: 'Say "hi" {now}' } } },
      close: { visible: { prop: "closable" }, parts: { "close-text": { text: "×" } } },
    } } },
  };

  it("fills the template's four places: the name, the props, the parameters and the elements", () => {
    const draft = draftComponent(template, card, how, "disabled");
    if (typeof draft === "string") throw new Error(draft);
    expect(draft.text).toBe([
      "export type TrialCardProps = {",
      '  tone?: "plain" | "loud";',
      "  fullWidth?: boolean;",
      '  "aria-label"?: string;',
      "  title?: string;",
      "  closable?: boolean;",
      // A prop with no default in the contract has none in code, and is not optional.
      '  kind: "a" | "b";',
      // The disabled state is the prop the setup file declares for it.
      "  disabled?: boolean;",
      "};",
      "",
      "export function TrialCard({",
      '  tone = "plain",',
      "  fullWidth = false,",
      // A name that is no identifier is taken under another one.
      '  "aria-label": ariaLabel = "",',
      '  title = "Title",',
      "  closable = true,",
      "  kind,",
      "  disabled = false,",
      "}: TrialCardProps) {",
      "  return (",
      // Each enum and true/false prop is on the root, its name in kebab-case. A text prop is not.
      '    <div data-scope="TrialCard" data-part="root" data-tone={tone} data-full-width={fullWidth} data-closable={closable} data-kind={kind} data-disabled={disabled}>',
      // A drawing is its markup, with its mark, and JSX's names for its attributes (0082).
      '      <svg data-scope="TrialCard" data-part="icon" viewBox="0 0 8 8" aria-hidden="true"><path d="M0 0h8" strokeWidth="2" strokeLinecap="round" xlinkHref="#a"/></svg>',
      '      <div data-scope="TrialCard" data-part="body">',
      '        <span data-scope="TrialCard" data-part="title">{title}</span>',
      // A text's own words are written as a string, so braces and quotes in them stay words.
      '        <span data-scope="TrialCard" data-part="note">{"Say \\"hi\\" {now}"}</span>',
      "      </div>",
      // A part that a true/false prop shows is there only when the prop is true.
      "      {closable ? (",
      '        <div data-scope="TrialCard" data-part="close">',
      '          <span data-scope="TrialCard" data-part="close-text">{"×"}</span>',
      "        </div>",
      "      ) : null}",
      "    </div>",
      "  );",
      "}",
      "",
    ].join("\n"));
    expect([draft.name, [...draft.selectors]]).toEqual(["TrialCard", [["icon", '[data-scope="TrialCard"][data-part="icon"]'], ["body", '[data-scope="TrialCard"][data-part="body"]'], ["title", '[data-scope="TrialCard"][data-part="title"]'], ["note", '[data-scope="TrialCard"][data-part="note"]'], ["close", '[data-scope="TrialCard"][data-part="close"]'], ["close-text", '[data-scope="TrialCard"][data-part="close-text"]']]]);
    expect(draft.left).toEqual([]);
    // A part that a prop shows, and one option always: either brings it (0216).
    const always = draftComponent(template, { ...card, anatomy: { root: { parts: { close: { ...card.anatomy!.root.parts!.close!, visible: { prop: "closable", always: { tone: ["loud"] } } } } } } }, how, "disabled");
    expect(typeof always === "string" ? always : always.text).toContain('{(closable || tone === "loud") ? (');
    // A true/false prop that is drawn as variants is asked as it is (0232).
    const inset = (option: string) => draftComponent(template, { ...card, props: [...card.props, { name: "inset", type: "boolean", default: false, bindings: { figma: { property: "Inset", kind: "VARIANT" } } }], anatomy: { root: { parts: { close: { ...card.anatomy!.root.parts!.close!, visible: { prop: "closable", always: { inset: [option] } } } } } } }, how, "disabled");
    const drafted = [inset("true"), inset("false")].map((one) => (typeof one === "string" ? one : one.text));
    expect(drafted[0]).toContain("{(closable || inset) ? (");
    expect(drafted[1]).toContain("{(closable || !inset) ? (");
    // A drawing whose markup has a class of its own gets no element. It is named, with the mark a person gives the element: the contract finds it by that mark, and until then by nothing.
    const styled = draftComponent(template, { ...card, anatomy: { root: { parts: { icon: { svg: '<svg><path class="a"/></svg>' } } } } }, how, "disabled");
    expect(typeof styled === "string" ? styled : styled.left).toEqual(['icon: its drawing has a class of its own in its markup, and is not written into a new component. Add it by hand, as an element with data-scope="TrialCard" data-part="icon"']);
  });

  it("writes the drawing each option and the disabled state ask for, and leaves what a hover changes by hand (0417)", () => {
    const mark = (d: string) => `<svg viewBox="0 0 8 8"><path d="${d}"/></svg>`;
    const icon = (when: Contract["when"], visible?: { prop: string }) => {
      const made = draftComponent(template, { ...card, anatomy: { root: { parts: { icon: { svg: mark("M0"), ...(visible ? { visible } : {}) } } } }, when }, how, "disabled");
      if (typeof made === "string") throw new Error(made);
      return [made.text.split("return (\n")[1]!.split("\n").slice(1, -4).map((line) => line.slice(6).replace(' data-scope="TrialCard" data-part="icon" viewBox="0 0 8 8"', "")), made.left];
    };
    const changes = (option: Record<string, string>, d: string) => ({ if: option, set: { icon: { drawing: d === "auto" ? d : mark(d) } } });
    expect(icon([changes({ tone: "loud" }, "M1")])).toEqual([['{tone === "loud" ? (', '  <svg><path d="M1"/></svg>', ") : (", '  <svg><path d="M0"/></svg>', ")}"], []]);
    // The later rule speaks over the one before it, and two options with one drawing are asked together.
    expect(icon([changes({ kind: "a" }, "M1"), changes({ tone: "loud" }, "M1"), changes({ state: "disabled" }, "M2"), changes({ state: "hover" }, "M3")])).toEqual([
      ["{disabled ? (", '  <svg><path d="M2"/></svg>', ') : tone === "loud" || kind === "a" ? (', '  <svg><path d="M1"/></svg>', ") : (", '  <svg><path d="M0"/></svg>', ")}"],
      ["icon: which drawing it is changes with a state, which a component is not told. Change it by hand."],
    ]);
    // A state that only paints it another color is the stylesheet's, where there is one (0463).
    const painted = (more: object) => ((made) => (typeof made === "string" ? made : made.left))(draftComponent(template, { ...card, anatomy: { root: { parts: { icon: { svg: mark("M0") } } } }, when: [changes({ state: "hover" }, 'M0" fill="#ff0000')] }, { ...how, ...more }, "disabled"));
    expect([painted({}).length, painted({ styles: "src/{Name}.module.css" })]).toEqual([1, []]);
    // Under a prop that shows it, it is asked for there.
    expect(icon([changes({ tone: "loud" }, "M1")], { prop: "closable" })[0]).toEqual(["{closable ? (", '  tone === "loud" ? (', '    <svg><path d="M1"/></svg>', "  ) : (", '    <svg><path d="M0"/></svg>', "  )", ") : null}"]);
  });

  it("gives a drawing's markup JSX's words, and every id in it one that no other drawing has (0417)", () => {
    const svg = '<svg aria-labelledby="dsc-1"><title id="dsc-1">Info</title><mask id="m" style="mask-type:alpha;opacity:.5"><path fill="rgb(255, 0, 0)" stroke-width="2px"/></mask><g id="layer" mask="url(#m)"/></svg>';
    const made = (text = template, hooks = true) => ((draft) => (typeof draft === "string" ? draft : draft.text))(draftComponent(text, { ...card, anatomy: { root: { parts: { icon: { svg } } } } }, how, "disabled", new Map(), hooks));
    // Two copies on one page would have the same ids: each asks React for its own (0432).
    expect(made()).toContain('data-part="icon" aria-labelledby={`${id}-icon-1`}><title id={`${id}-icon-1`}>Info</title><mask id={`${id}-icon-2`} style={{ maskType: "alpha", opacity: ".5" }}><path fill="#ff0000" strokeWidth="2"/></mask><g mask={`url(#${id}-icon-2)`}/></svg>');
    expect(made()).toMatch(/^import \{ useId \} from "react";\n[^]*\n  const id = useId\(\);\n  return \(/);
    // A template that has the name in use, or the import, is left its own.
    const busy = made(`import { useId } from "react";\n${template.replace(/^( *)return/m, "$1const id = 1;\n$1return")}`);
    expect([busy.match(/import \{ useId \}/g)!.length, busy.includes("const ids = useId();"), busy.includes("id={`${ids}-icon-1`}")]).toEqual([1, true, true]);
    // With a React that has no such hook the ids are the same in every copy.
    expect(made(template, false)).toContain('data-part="icon" aria-labelledby="TrialCard-icon-1"><title id="TrialCard-icon-1">Info</title><mask id="TrialCard-icon-2" style={{ maskType: "alpha", opacity: ".5" }}><path fill="#ff0000" strokeWidth="2"/></mask><g mask="url(#TrialCard-icon-2)"/></svg>');
  });

  const SAME = "icon: every copy of the component has the same ids in this drawing, since React's useId could not be used. Where the first copy on a page is hidden, the others can draw wrong. Give each its own by hand.";
  it("asks for a copy's own id at the top of the function that takes the props, and nowhere else (0432)", () => {
    const svg = '<svg><mask id="m"><path d="M0"/></mask><g mask="url(#m)"/></svg>';
    const draft = (text: string, hooks = true, more: Partial<Contract> = {}) => draftComponent(text, { ...card, props: [], states: [], anatomy: { root: { parts: { icon: { svg } } } }, ...more }, how, "disabled", new Map(), hooks) as Exclude<ReturnType<typeof draftComponent>, string>;
    const made = (text: string) => draft(text).text;
    // Without semicolons a helper's return looked like the one of the markup, and an import looked as if it ended after the hook.
    const plain = made('import { box } from "./box"\n\nfunction cx(...names: string[]) {\n  return names.join(" ")\n}\n\nexport function {{Name}}({ {{params}} }: Props) {\n  return (\n    {{markup}}\n  )\n}\n');
    expect(plain).toMatch(/^import \{ useId \} from "react";\nimport \{ box \}[^]*names: string\[\]\) \{\n  return names[^]*Props\) \{\n  const id = useId\(\);\n  return \(\n/);
    // Before a return of its own that comes first: a hook after one is not called in every render.
    const body = '  const [ready, setReady] = useState(false);\n  if (!ready) return null;\n  return (\n    {{markup}}\n  );\n}';
    expect(made(`export function {{Name}}({ {{params}} }: Props) {\n${body}`)).toContain("Props) {\n  const id = useId();\n  const [ready");
    expect(made(`export const {{Name}} = memo(({ {{params}} }: Props) => {\n  "use no memo";\n${body});`)).toContain('{\n  "use no memo";\n  const id = useId();\n  const [ready');
    // No hook can stand in a class, whichever way its markup is written there, or in an arrow with no body. The ids are made of the names there.
    const inClass = (head: string) => `export class {{Name}} extends Component<Props> {\n  ${head} {\n    const { {{params}} } = this.props;\n    return {{markup}};\n  }\n}`;
    for (const text of ["export const {{Name}} = ({ {{params}} }: Props) => (\n  {{markup}}\n);", ...["render()", "render = () =>", "get body()", "draw = function ()"].map(inClass)]) expect([made(text).includes("useId"), made(text).includes('<mask id="TrialCard-icon-1">'), draft(text).left]).toEqual([false, true, [SAME]]);
    // A person is told that every copy has the same ones, once for a part, also with a React that has no such hook. Where each has its own there is nothing to say.
    const loud = { props: [card.props[0]!], when: [{ if: { tone: "loud" }, set: { icon: { drawing: svg.replace("M0", "M1") } } }] };
    expect([draft(template, false).left, draft(template, false, loud).text.match(/<mask id="[^"]*"/g), draft(template, false, loud).left, draft(template, true, loud).left]).toEqual([[SAME], ['<mask id="TrialCard-icon-2-1"', '<mask id="TrialCard-icon-1"'], [SAME], []]);
    // A name is found also where the template has the first ones in use. An import under another name, or a call through React's own, takes none.
    const busy = made('import React, { useId as useOwn } from "react";\nexport function {{Name}}({ {{params}} }: Props) {\n  const [id, ids, uid] = [useOwn(), React.useId(), ""];\n  return {{markup}};\n}');
    expect(busy).toMatch(/^import \{ useId \} from "react";\nimport[^]*\{\n  const (\w+) = useId\(\);\n[^]*<mask id=\{`\$\{\1\}-icon-1`\}/);
    // What has to stand first in a file stays there, whichever quotes and line ends it is written with.
    const first = made("'use client';\r\n\r\nexport function {{Name}}({ {{params}} }: Props) {\r\n  return {{markup}};\r\n}");
    expect(first).toMatch(/^'use client';\r\nimport \{ useId \} from "react";\n\r\nexport function/);
    // Comments stay there with it, before it or behind it, and one that is read by its place. A comment about the code below it stays with that.
    const [take, rest] = ['import { useId } from "react";\n', "export function {{Name}}({ {{params}} }: Props) {\n  return {{markup}};\n}"];
    const under = (top: string, more = "") => ((text) => text.slice(0, text.indexOf("export function")))(made(`${top}${more}${rest}`)) === `${top}${take}${more}`;
    const heads: [string, string?][] = [
      ['/* Copyright 2026 */\n"use client";\n', "\n"], ['/**\n * Copyright 2026. "use" it as you like.\n */\n\n"use client";\n', "\n"], ['/* eslint-disable */\n// One more.\n"use client";\n'], ["/* a */ /* b */\r\n'use client'\r\n", "\r\n"],
      ['"use client"; // Next.js\n', "\n"], ['"use client"; /* Next.js */\n'], ['"use client" /* one\n  two */\n', "\n"], ['// a\n"use client";\n// b\n', "\n"], ['"use client";\n"use no memo";\n', "\n"],
      ['/* In use:\nimport { a } from "b";\n*/\n"use client";\n', "\n"], ["/* Copyright 2026 */\n", "\n"], ["/** @jsxImportSource preact */\n"], ["// @ts-nocheck\n"], ["", ""], ["", "\n"],
      ['"use client";\n', "\n/** A card. */\n"], ['/* Copyright 2026 */\n"use client";\n', "\n/** A card. */\n"], ["", "/** A card. */\n"],
    ];
    expect(heads.filter(([top, more]) => !under(top, more))).toEqual([]);
  });

  it("takes React's hook by another name beside a function of its name, and writes the ids of the names where the project has none (0432)", () => {
    const contract: Contract = { ...card, states: [], anatomy: { root: { parts: { icon: { svg: '<svg><mask id="m"><path d="M0"/></mask><g mask="url(#m)"/></svg>' } } } } };
    const written = (files: Record<string, string>) => {
      const dir = scratch(files);
      const made = createComponent(loadProject(dir, "tsconfig.json"), { ...how, template: "own.template" }, contract, "disabled", new Map());
      if ("problem" in made) throw new Error(made.problem);
      return { text: readFileSync(path.join(dir, made.file), "utf8"), left: made.left };
    };
    const own = 'const useId = (of: string) => `${of}-1`;\n';
    const [mine, theirs] = [written({ "own.template": `${own}\n${template}export const label = useId("a");\n` }), written({ "src/hooks.ts": `export ${own}`, "own.template": `import { useId } from "./hooks";\n\n${template}export const label = useId("a");\n` })];
    for (const { text, left } of [mine, theirs]) expect([text.includes('import { useId as useReactId } from "react";\n'), text.includes("  const id = useReactId();\n  return ("), text.includes("<mask id={`${id}-icon-1`}>"), left]).toEqual([true, true, true, []]);
    // Types of React from before the hook.
    const config = JSON.parse(readFileSync(path.join(fixture, "tsconfig.json"), "utf8"));
    const older = written({ "own.template": template, "old/react.d.ts": "export {};\n", "tsconfig.json": JSON.stringify({ ...config, compilerOptions: { ...config.compilerOptions, paths: { react: ["./old/react.d.ts"] } } }) });
    expect([older.text.includes("useId"), older.text.includes('<mask id="TrialCard-icon-1">'), older.left]).toEqual([false, true, [SAME]]);
  });

  it("quotes a part's name where it is written, so that no name ends its attribute", () => {
    // Contracts are checked for this before the writer sees them. The writer quotes all the same: one without the other is not enough.
    const hostile = 'x" data-y={(() => { /* any JavaScript */ return ""; })()} data-z="';
    const draft = draftComponent(template, { ...card, anatomy: { root: { parts: { [hostile]: { text: "hi" } } } } }, how, "disabled");
    if (typeof draft === "string") throw new Error(draft);
    expect(draft.text).toContain(`<span data-scope="TrialCard" data-part={${JSON.stringify(hostile)}}>hi</span>`);
    expect(draft.text).not.toContain('data-part="x" data-y=');
  });

  it("fills each place of the template once, from the template alone: a place's name in the contract's own text stays as it is", () => {
    // A part's words, an option and a default each hold the names of the template's places.
    const sly: Contract = {
      ...card,
      props: [{ name: "kind", type: { enum: ["{{markup}}", "{{Name}}"] }, default: "{{Name}}" }, { name: "title", type: "text", default: "{{params}} {{props}}" }],
      anatomy: { root: { parts: { note: { text: "{{markup}} of {{Name}}" }, title: { text: { prop: "title" } } } } },
    };
    const draft = draftComponent(template, sly, how, "disabled");
    if (typeof draft === "string") throw new Error(draft);
    expect(draft.text.split("\n").filter((line) => line.includes("{{"))).toEqual([
      '  kind?: "{{markup}}" | "{{Name}}";',
      '  kind = "{{Name}}",',
      '  title = "{{params}} {{props}}",',
      '      <span data-scope="TrialCard" data-part="note">{"{{markup}} of {{Name}}"}</span>',
    ]);
    // Every place of the template itself is filled: its name stands nowhere else.
    expect(draft.text.split("\n").filter((line) => line.includes("TrialCard") && !line.includes("data-scope")).length).toBe(template.split("\n").filter((line) => line.includes("{{Name}}")).length);
  });

  it("gives no component for a name that is no identifier, and makes no guess at one", () => {
    expect(draftComponent(template, { ...card, name: "2 up" }, how, "disabled")).toBe('its name, "2 up", gives no name a component can have in code ("2Up")');
    expect(draftComponent(template, { ...card, name: "…" }, how, "disabled")).toBe('its name, "…", gives no name a component can have in code ("")');
  });

  it("gives no component for a contract that keeps a prop, or an option, in Figma alone (0054): it is said, and nothing is written", () => {
    const kept = (only: "figma" | { figma: string[] }) => draftComponent(template, { ...card, props: [{ ...card.props[0]!, only }, ...card.props.slice(1)] }, how, "disabled");
    expect(kept("figma")).toBe('it keeps the prop "tone", or options of it, in Figma alone (only), and a new component is not written from such a contract yet');
    expect(kept({ figma: ["loud"] })).toBe('it keeps the prop "tone", or options of it, in Figma alone (only), and a new component is not written from such a contract yet');
    expect(typeof draftComponent(template, { ...card, props: [{ ...card.props[0]!, only: "code" }, ...card.props.slice(1)] }, how, "disabled")).toBe("object");
  });
});

describe("the text of a new component with others in it, or that is an icon", () => {
  const how = { template: "t", file: "src/{Name}/{Name}.tsx", box: "div", text: "span", styles: "src/{Name}/{Name}.module.css" };
  const template = 'import styles from "./{{Name}}.module.css";\n\nexport type {{Name}}Props = {\n  {{props}}\n};\n\nexport function {{Name}}({\n  {{params}}\n}: {{Name}}Props) {\n  return (\n    {{markup}}\n  );\n}\n';
  const made = (name: string, more: Partial<Contract>): Contract => ({ contract: 1, id: `ui.${name.toLowerCase()}`, name, bindings: { code: { file: `src/${name}/${name}.tsx`, export: name } }, props: [], states: [], ...more });
  const icon = made("Check", { anatomy: { root: { styles: { width: "16px", height: "16px" }, parts: { mark: { svg: '<svg viewBox="0 0 16 16"><path d="M2 8h12" stroke="currentColor"/></svg>', styles: { color: "#000000", width: "fill", height: "fill" } } } } } });
  const key = made("Key", { props: [{ name: "icon", type: { slot: icon.id }, default: true, bindings: { figma: { kind: "INSTANCE_SWAP", swap: "icon" } } }, { name: "lit", type: "boolean", default: false }], anatomy: { root: { parts: { check: { component: icon.id, slot: "icon", styles: { color: "own", width: "own", height: "own", display: "shown" } } } } }, when: [{ if: { lit: "true" }, set: { check: { display: "none" } } }] });
  const others = new Map([icon, key].map((one) => [one.id, one]));
  const draft = (contract: Contract) => {
    const out = draftComponent(template, contract, how, "disabled", others);
    if (typeof out === "string") throw new Error(out);
    return out;
  };

  it("writes an icon as its one drawing, which is the component's own element (0195)", () => {
    expect(draft(icon).text).toContain('    <svg className={styles.root} data-scope="Check" data-part="root" viewBox="0 0 16 16"><path d="M2 8h12" stroke="currentColor"/></svg>\n');
  });

  it("writes a set of drawings as the one its options say, with no braces where that is what the function returns (0556)", () => {
    const arrow = { ...icon, props: [{ name: "to", type: { enum: ["left", "right"] }, default: "left" }], when: [{ if: { to: "right" }, set: { mark: { drawing: '<svg viewBox="0 0 16 16"><path d="M14 8H2"/></svg>' } } }] } as Contract;
    expect(draft(arrow).text).toMatch(/return \(\n    to === "right" \? \(\n      <svg [^{]*\{styles\.root\}[^]*\n    \) : \(\n      <svg [^]*\n    \)\n  \);/);
    const held = draftComponent(template.replace("{{markup}}", "<Theme>\n      {{markup}}\n    </Theme>"), arrow, how, "disabled", others);
    expect(typeof held === "string" ? held : held.text).toMatch(/<Theme>\n      \{to === "right" \? \([^]*\n      \)\}\n    <\/Theme>/);
  });

  it("asks for what a slot always has, and shows none of it where a rule hides it (0196)", () => {
    const { text } = draft(key);
    expect(text).toContain('  icon: import("react").ReactNode;');
    expect(text).toContain("{!lit ? icon : null}");
  });

  it("takes a component under another name where the template has its name in use (0432)", () => {
    const bar = made("Bar", { anatomy: { root: { parts: { check: { component: icon.id, styles: { width: "own", height: "own" } } } } } });
    const out = draftComponent(`import { Check } from "./marks";\n${template}`, bar, how, "disabled", others);
    expect(typeof out === "string" ? out : [/import .*Check\/Check";/.exec(out.text)?.[0], /<Check.*>/.exec(out.text)?.[0]]).toEqual(['import { Check as CheckPart } from "../Check/Check";', "<CheckPart />"]);
  });

  it("fills the slot of one in it, and does not tell it of a state it has not (0194, 0201)", () => {
    const bar = made("Bar", { props: [{ name: "mood", type: { enum: ["on", "off"] }, default: "on" }], states: ["disabled"], anatomy: { root: { parts: { key: { component: key.id, styles: { "prop:icon": "true", "prop:lit": "false", width: "own", height: "own" } } } } }, when: [{ if: { mood: "off" }, set: { key: { "prop:icon": "false" } } }] });
    const { text, left } = draft(bar);
    expect(text).toContain('import { Check } from "../Check/Check";');
    expect(text).toContain('<Key icon={mood === "off" ? undefined : <Check />} />');
    expect([text.includes("<Key disabled"), left]).toEqual([false, []]);
    // One that always has something is given it also where that is nothing: code would not pass the type check without it.
    const bare = made("Bare", { anatomy: { root: { parts: { key: { component: key.id, styles: { "prop:icon": "false", "prop:lit": "false" } } } } } });
    expect(draft(bare).text).toContain("<Key icon={undefined} />");
    // What no contract in the folder is for is left to a person, by its name.
    const lost = draft({ ...bar, when: [{ if: { mood: "off" }, set: { key: { "prop:icon": "ui.gone" } } }] });
    expect(lost.left).toEqual(["key: its icon holds a component whose contract (ui.gone) names none in code. Add it by hand."]);
  });
});
