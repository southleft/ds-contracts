import { describe, expect, it } from "vitest";
import { contractFacts, emptyBase, evaluate } from "../src/index";
import type { Base, CodeComponent, CodeEdit, Contract, Evaluation, FigmaSet, Part } from "../src/index";
import { naming } from "./sample";
import { counter, simulate } from "./sim";

interface World {
  contract: Contract;
  base: Base;
  code: CodeComponent;
  figma: FigmaSet | null;
}

function world(): World {
  return {
    contract: { contract: 1, id: "ui.button", name: "Button", bindings: { code: { file: "Button.tsx", export: "Button" } }, props: [], states: [] },
    base: emptyBase("ui.button"),
    code: {
      file: "Button.tsx",
      exportName: "Button",
      props: [
        { name: "size", type: "enum", options: ["sm", "md", "lg"], default: "md", optional: true },
        { name: "fullWidth", type: "boolean", default: false, optional: true },
        { name: "disabled", type: "boolean", default: false, optional: true },
        { name: "children", type: "text", optional: false },
        { name: "aria-label", type: "text", optional: true },
      ],
      notCarried: [{ name: "onClick", reason: "a function, which only code can express" }],
      inherited: 0,
    },
    figma: null,
  };
}

/** A stand-in for the React writer: makes the edits on the plain data. */
function edit(component: CodeComponent, edits: CodeEdit[]): void {
  for (const e of edits) {
    if (e.kind === "manual") continue;
    const prop = component.props.find((p) => p.name === e.prop);
    if (e.kind === "addProp") component.props.push({ name: e.prop, type: e.type, optional: true, ...(e.type === "enum" ? { options: e.options } : {}) });
    else if (e.kind === "removeProp") component.props = component.props.filter((p) => p !== prop);
    else if (e.kind === "addOption") prop!.options!.push(e.option);
    else if (e.kind === "removeOption") prop!.options = prop!.options!.filter((o) => o !== e.option);
    else prop!.default = e.value;
  }
}

const id = counter("node");

/**
 * One `sync --apply`: decide, write all three sides, read again, move the last agreed copy.
 * With `byHand`, the code edits are left for a person, as when they would break the type check.
 */
function sync(w: World, allowDelete = false, byHand = false): { first: Evaluation; second: Evaluation } {
  const look = () =>
    evaluate({ contract: w.contract, base: w.base, naming, disabledProp: "disabled", code: w.code, figma: w.figma, createFigma: !w.figma, allowDelete });
  const first = look();
  expect(first.errors).toEqual([]);
  w.contract = first.contract;
  w.base = { ...w.base, relayed: { ...w.base.relayed, ...first.relays } };
  if (!byHand) edit(w.code, first.edits);
  if (first.ops.length) w.figma = simulate(w.figma, first.ops, id);
  const second = look();
  w.base = second.base;
  return { first, second };
}

const settled = (e: Evaluation) => e.decisions.every((d) => d.action === "none") && !e.ops.length && !e.edits.length;
const synced = (): World => {
  const w = world();
  sync(w);
  return w;
};

/** Figma's "Add variant" on a component: a set around it with a copy beside it, under names a person gave or those Figma gives by itself. */
const addVariant = (w: World, property = "Property 1", options = ["Default", "Variant2"]): void =>
  void (w.figma = simulate(w.figma, [{ op: "addAxis", property, options, default: options[0]! }], id));

describe("which component a slot is shown with (0552)", () => {
  const icon = (name: string, nodeId?: string): Contract => ({ contract: 1, id: `ui.${name.toLowerCase()}`, name, props: [], states: [], bindings: nodeId ? { figma: { nodeId } } : {} });
  const others = { contracts: new Map([icon("Plus", "1:0"), icon("Check", "2:0"), icon("Star")].map((one) => [one.id, one])), naming, disabledProp: "disabled" };
  /** What comes of a key whose contract shows its slot with `slot`, and whose set has an instance of `of` in it, where both were a plus. */
  const keyed = (of: string, slot = "ui.plus", more = {}) => {
    const contract: Contract = { contract: 1, id: "ui.key", name: "Key", states: [], bindings: { figma: { nodeId: "9:0" } }, props: [{ name: "icon", type: { slot }, default: false, bindings: { figma: { kind: "BOOLEAN", ...more } } }], anatomy: { root: { parts: { icon: { component: slot, slot: "icon", visible: { prop: "icon" } } } } } };
    const layer = { name: "Key", type: "frame", values: {}, bound: {}, cant: {}, children: [{ name: "icon", type: "instance", values: {}, bound: {}, cant: {}, children: [], instance: { of, properties: {} }, visibleProperty: "Icon", swapProperty: "Icon swap" }] } as never;
    const figma: FigmaSet = { nodeId: "9:0", name: "Key", type: "COMPONENT", properties: [{ name: "Icon", kind: "BOOLEAN", id: "1:1", default: false }], variants: [{ nodeId: "9:0", values: {}, layer }], defaultNodeId: "9:0" };
    const start = emptyBase("ui.key"), base = { ...start, figma: { ...start.figma, nodeId: "9:0" }, facts: Object.fromEntries([...contractFacts({ ...contract, props: [{ ...contract.props[0]!, type: { slot: "ui.plus" } }] }, naming)]) };
    const made = evaluate({ contract, base, naming, disabledProp: "disabled", code: null, figma, createFigma: false, allowDelete: false, others });
    return [made.contract.props[0]!.type, made.ops, made.problems, made.hands, made.decisions.find((d) => d.address === "props/icon/slot")!.cant.figma];
  };

  it("goes from the set to the contract, and from the contract to the set as the default of its swap", () => {
    expect(keyed("1:0")).toEqual([{ slot: "ui.plus" }, [], [], [], undefined]);
    expect(keyed("2:0")).toEqual([{ slot: "ui.check" }, [], [], [], undefined]);
    expect(keyed("1:0", "ui.check")).toEqual([{ slot: "ui.check" }, [{ op: "setDefault", name: "Icon swap", kind: "INSTANCE_SWAP", default: "2:0", of: "Check" }], [], [], undefined]);
  });

  it("is said where nothing can carry it: a component with no contract, one with no set, a slot of Figma's own", () => {
    expect(keyed("7:0")).toEqual([{ slot: "ui.plus" }, [], [], ['Figma shows another component by default in "icon" than Plus, and no contract in the folder is for it. Make one and sync takes it, or put the other back.'], 'the component "icon" shows has no contract in the folder']);
    expect(keyed("1:0", "ui.star")[2]).toEqual(["icon is to be shown with Star, which has no set in Figma"]);
    expect(keyed("1:0", "ui.check", { open: true, swap: "Icon swap" })[2]).toEqual(["icon is to be shown with Check: put an instance of it in that slot of the set by hand"]);
  });
});

describe("the words of a component in this one (0559)", () => {
  it("are asked for where code takes a prop for them and does nothing with it, and are no loss to Figma, which has the instance's own property", () => {
    const told = (more: Record<string, Part> = {}) => {
      const contract: Contract = { contract: 1, id: "ui.promo", name: "Promo", states: [], bindings: { code: { file: "Promo.tsx", export: "Promo" } }, props: [{ name: "title", type: "text", default: "Buy", only: "code" }], anatomy: { root: { parts: { btn: { component: "ui.btn", texts: { label: { prop: "title" } } }, ...more } } } };
      const code: CodeComponent = { file: "Promo.tsx", exportName: "Promo", props: [{ name: "title", type: "text", optional: true, unused: true }], notCarried: [], inherited: 0 };
      const { edits, notCarried } = evaluate({ contract, base: emptyBase("ui.promo"), naming, disabledProp: "disabled", code, figma: null, createFigma: false, allowDelete: false });
      return [edits.flatMap((one) => (one.kind === "manual" ? [one.text] : [])), notCarried.figma];
    };
    const ask = (what: string) => `show title as the ${what}: the component takes it and does not use it yet`;
    expect(told()).toEqual([[ask("label of btn")], []]);
    // A layer of its own that shows the same words would need a property of the set.
    expect(told({ head: { text: { prop: "title" } } })).toEqual([[ask("label of btn"), ask("words of head")], ["title: the contract keeps this prop in code alone, so Figma is not given it"]]);
  });
});

describe("a component Figma has with no variants", () => {
  /** One with words alone, agreed on. `then` is what the developer adds. */
  const bare = (...then: CodeComponent["props"]): World => {
    const w = world();
    w.code.props = w.code.props.filter((prop) => prop.name === "children");
    sync(w);
    w.code.props.push(...then);
    return w;
  };
  const tone = { name: "tone", type: "enum" as const, options: ["neutral", "danger"], default: "neutral", optional: true };
  const disabled = { name: "disabled", type: "boolean" as const, default: false, optional: true };
  const variants = (w: World) => w.figma!.variants.map((one) => Object.entries(one.values).map((pair) => pair.join("=")).join(", "));

  it("has a set made around it for its first option prop or its first state, and stays in it as the variant at rest (0490)", () => {
    for (const [prop, property, options] of [[tone, "Tone", ["Neutral", "Danger"]], [disabled, "State", ["Default", "Disabled"]]] as const) {
      const w = bare(prop);
      const was = w.figma!.nodeId;
      expect(w.figma!.type).toBe("COMPONENT");
      const { first, second } = sync(w);
      expect([first.problems, first.hands, first.ops]).toEqual([[], [], [{ op: "addAxis", property, options, default: options[0], around: "Button" }]]);
      expect([w.figma!.type, w.figma!.variants[0]!.nodeId, w.base.figma.nodeId]).toEqual(["COMPONENT_SET", was, w.figma!.nodeId]);
      expect([settled(second), variants(w)]).toEqual([true, options.map((option) => `${property}=${option}`)]);
    }
  });

  it("is found in the set a person made around it, whose property is taken for the prop or the state that waits (0491)", () => {
    const cases: [CodeComponent["props"][number], string | undefined, string[] | undefined, string[]][] = [
      [tone, undefined, undefined, ["Tone=Neutral", "Tone=Danger"]],
      [disabled, undefined, undefined, ["State=Default", "State=Disabled"]],
      // The person named the one and not the other.
      [tone, undefined, ["Neutral", "Danger"], ["Tone=Neutral", "Tone=Danger"]],
      [tone, "Tone", undefined, ["Tone=Neutral", "Tone=Danger"]],
      [disabled, "State", undefined, ["State=Default", "State=Disabled"]],
      // One that has only the component in it, and one the tool still has to give an option.
      [tone, undefined, ["Default"], ["Tone=Neutral", "Tone=Danger"]],
      [{ ...tone, options: ["neutral", "danger", "info"] }, undefined, ["Default", "Danger"], ["Tone=Neutral", "Tone=Danger", "Tone=Info"]],
    ];
    for (const [prop, property, options, after] of cases) {
      const w = bare(prop);
      addVariant(w, property, options);
      const { first, second } = sync(w);
      expect([first.problems, first.hands, first.edits, first.decisions.filter((d) => d.action === "conflict")]).toEqual([[], [], [], []]);
      expect([settled(second), variants(w), w.contract.props.map((one) => one.name), w.contract.states]).toEqual([true, after, prop === disabled ? ["children"] : ["children", "tone"], prop === disabled ? ["disabled"] : []]);
    }
  });

  const asks = (property: string, options: string[]) => `Figma has the variant property "${property}" with the options ${options.map((one) => `"${one}"`).join(", ")}. It still has a name Figma gives by itself, so it is no prop yet. Name the property and its options in Figma, then run this again.`;
  const late = (...what: string[]) => `Figma does not get ${what.join(", ")} until then: a variant with no name may be meant for that, or would be copied along. Where it is meant for that, give it that name.`;
  const rename = (w: World, property: string, to: string, ...options: [string, string][]) =>
    void (w.figma = simulate(w.figma, [{ op: "renameProperty", from: property, to, kind: "VARIANT" }, ...options.map(([from, to2]) => ({ op: "renameOption" as const, property: to, from, to: to2 }))], id));
  const said = { tone: '"Tone" ("Neutral", "Danger")', state: '"State" ("Default", "Disabled")' };

  it("never gives code a prop, an option or a state under a name Figma gives by itself: a person is asked for the names, and only what would be added to the set waits (0491)", () => {
    const loud = { name: "loud", type: "boolean" as const, default: false, optional: true };
    const three = { ...tone, options: ["neutral", "danger", "info"] };
    // Two may be meant, an option cannot be told, or the property cannot be what waits. Each time the rest of the component goes on.
    const cases: [CodeComponent["props"], string[], string[]][] = [
      [[tone, disabled, loud], ["Default", "Variant2"], [said.tone, said.state]],
      [[three, loud], ["Default", "Variant2"], ['"Tone" ("Neutral", "Danger", "Info")']],
      [[tone, loud], ["Default", "Variant2", "Variant3"], [said.tone]],
      // The person's own word is on the copy, and the component itself, "Default", is no "Danger".
      [[tone, loud], ["Default", "Neutral"], [said.tone]],
    ];
    for (const [then, options, waits] of cases) {
      const w = bare(...then);
      addVariant(w, "Property 1", options);
      const { first, second } = sync(w);
      expect([first.problems, first.hands, first.ops, first.edits, first.unnamed]).toEqual([[], [asks("Property 1", options), late(...waits)], [{ op: "addProperty", name: "Loud", kind: "BOOLEAN", default: false }], [], true]);
      expect([second.hands, second.ops, variants(w)]).toEqual([first.hands, [], options.map((one) => `Property 1=${one}`)]);
    }
    // Named so, it is what the person says it is.
    const w = bare(three);
    addVariant(w);
    sync(w);
    rename(w, "Property 1", "Tone", ["Default", "Neutral"], ["Variant2", "Danger"]);
    expect([sync(w).first.hands, settled(sync(w).first), variants(w)]).toEqual([[], true, ["Tone=Neutral", "Tone=Danger", "Tone=Info"]]);
  });

  it("asks for the names of two such properties, and gives no two the name of one prop (0491)", () => {
    const w = bare(tone);
    addVariant(w);
    addVariant(w, "Property 2");
    expect([sync(w).first.hands, sync(w).first.ops]).toEqual([[asks("Property 1", ["Default", "Variant2"]), asks("Property 2", ["Default", "Variant2"]), late(said.tone)], []]);
    rename(w, "Property 1", "Tone", ["Default", "Neutral"], ["Variant2", "Danger"]);
    expect([sync(w).first.hands, w.contract.props.map((one) => one.name)]).toEqual([[asks("Property 2", ["Default", "Variant2"])], ["children", "tone"]]);
  });

  it("takes a copy for what waits only while it still looks as the component does, and writes no name for a prop the sides do not agree on (0491)", () => {
    const top = (w: World) => void (w.figma = simulate(w.figma, [{ op: "defaultVariant", values: { "Property 1": "Variant2" } }], id));
    // Moved to the top left, the copy is the set's default and says nothing by that. The component is the one at rest, and is the default again.
    const w = bare(tone);
    addVariant(w);
    top(w);
    const was = w.base.figma.nodeId;
    const { first, second } = sync(w);
    expect([first.decisions.filter((d) => d.action === "conflict"), first.ops.at(-1), settled(second), w.figma!.defaultNodeId, variants(w)]).toEqual([[], { op: "defaultVariant", values: { Tone: "Neutral" } }, true, was, ["Tone=Neutral", "Tone=Danger"]]);
    // One a designer has drawn on is theirs, whatever waits.
    const drawn = bare(tone);
    addVariant(drawn);
    drawn.figma!.variants[1]!.layer!.values.paddingLeft = 20;
    expect([sync(drawn).first.hands, sync(drawn).first.ops]).toEqual([[asks("Property 1", ["Default", "Variant2"]), late(said.tone)], []]);
    // Code and the contract say two things of the prop that waits: no name is written for it either.
    const torn = bare(tone);
    torn.contract = { ...torn.contract, props: [...torn.contract.props, { name: "tone", type: { enum: ["neutral", "danger"] }, default: "danger" }] };
    addVariant(torn);
    const e = sync(torn).first;
    expect([e.decisions.filter((d) => d.result === "differs" && d.action === "conflict").length > 0, e.hands, e.ops]).toEqual([true, [asks("Property 1", ["Default", "Variant2"])], []]);
  });

  it("carries what is named later, and leaves a copy with no name where nothing waits (0491)", () => {
    const none = bare();
    addVariant(none);
    const { first } = sync(none);
    expect([first.hands, first.problems, first.ops, first.edits, none.contract.props.length]).toEqual([[asks("Property 1", ["Default", "Variant2"])], [], [], [], 1]);
    rename(none, "Property 1", "Emphasis");
    expect([sync(none).first.hands, none.contract.props.length]).toEqual([[asks("Emphasis", ["Default", "Variant2"])], 1]);
    rename(none, "Emphasis", "Emphasis", ["Variant2", "Strong"]);
    expect(sync(none).first.edits).toEqual([{ kind: "addProp", prop: "emphasis", type: "enum", options: ["default", "strong"] }]);
    // One option with a name of its own makes the property no prop: "property1" is nobody's word either.
    const hover = bare();
    addVariant(hover, "Property 1", ["Default", "Hover"]);
    expect([sync(hover).first.hands, sync(hover).first.edits, hover.contract.props.length]).toEqual([[asks("Property 1", ["Default", "Hover"])], [], 1]);
    // The same for the next option and the next state of a set that is there. What code adds waits with them.
    const w = synced();
    w.figma = simulate(w.figma, [{ op: "addOption", property: "Size", option: "Variant4", cloneFrom: "Lg" }, { op: "addOption", property: "State", option: "Variant3", cloneFrom: "Disabled" }], id);
    const held = sync(w);
    const names = [
      'Figma has the option "Variant4" of "Size". That is a name Figma gives by itself, so it is no option yet. Name it in Figma, then run this again.',
      'Figma has the option "Variant3" of "State". That is a name Figma gives by itself, so it is no state yet. Name it in Figma, then run this again.',
    ];
    expect(held.first.hands).toEqual(names);
    expect([held.first.edits, held.first.ops, held.first.contract]).toEqual([[], [], w.contract]);
    w.code.props[0]!.options!.push("xl");
    w.code.props[0]!.default = "xl";
    expect([sync(w).first.hands, sync(w).first.ops]).toEqual([[...names, late('"Xl" of "Size"')], []]);
  });

  it("goes on with such a name where the contract has it already, or where the set is a kit's and a person named the property (0491)", () => {
    const kit = (property: string) => {
      const w = bare();
      addVariant(w, property);
      return evaluate({ contract: w.contract, base: emptyBase("ui.button"), naming, disabledProp: "disabled", code: null, figma: w.figma });
    };
    expect(kit("Type").contract.props.map((prop) => [prop.name, prop.type])).toEqual([["children", "text"], ["type", { enum: ["default", "variant2"] }]]);
    expect([kit("Property 1").contract.props.length, kit("Property 1").hands.length]).toEqual([1, 1]);
    // A contract made before has the prop. It stays, whoever adds an option under a name.
    const w = bare({ name: "property1", type: "enum", options: ["default", "variant2"], default: "default", optional: true });
    expect(sync(w).first.ops).toMatchObject([{ op: "addAxis", property: "Property1" }]);
    w.contract.props[1]!.bindings!.figma = { kind: "VARIANT", property: "Property 1" };
    expect(sync(w).first.ops).toEqual([{ op: "renameProperty", from: "Property1", to: "Property 1", kind: "VARIANT" }]);
    const again = sync(w);
    expect([settled(again.first), again.first.hands]).toEqual([true, []]);
  });
});

describe("evaluate", () => {
  it("fills a new contract from code and plans the Figma set, and then everything agrees", () => {
    const w = world();
    const { first, second } = sync(w);
    expect(first.ops.map((op) => op.op)).toEqual(["create"]);
    expect(w.contract.props.map((p) => [p.name, p.default])).toEqual([
      ["size", "md"],
      ["fullWidth", false],
      ["children", "Children"],
      ["aria-label", ""],
    ]);
    expect(w.contract.props[3]!.visual).toBe(false);
    expect(w.contract.states).toEqual(["disabled"]);
    expect(w.figma!.properties.map((p) => [p.name, p.kind, p.default])).toEqual([
      ["Size", "VARIANT", "Md"],
      ["State", "VARIANT", "Default"],
      ["Full width", "BOOLEAN", false],
      ["Children", "TEXT", "Children"],
      ["Aria label", "TEXT", ""],
    ]);
    expect(settled(second)).toBe(true);
    expect(second.contract).toBe(w.contract);
    expect(w.base.facts["props/size/options/lg"]).toBe(true);
    expect(first.notCarried.code).toEqual(["onClick: a function, which only code can express"]);
  });

  it("carries a new option from code to the contract and Figma", () => {
    const w = synced();
    w.code.props[0]!.options!.push("xl");
    const { first, second } = sync(w);
    expect(first.ops).toEqual([{ op: "addOption", property: "Size", option: "Xl", cloneFrom: "Lg" }]);
    expect(first.edits).toEqual([]);
    expect(w.contract.props[0]!.type).toEqual({ enum: ["sm", "md", "lg", "xl"] });
    expect(settled(second)).toBe(true);
  });

  it("carries Figma changes to the contract and code, and holds a deletion until it is allowed", () => {
    const w = synced();
    w.figma = simulate(w.figma, [
      { op: "addOption", property: "Size", option: "Extra large", cloneFrom: "Lg" },
      { op: "renameProperty", from: "Size", to: "Scale", kind: "VARIANT" },
      { op: "removeAxis", property: "State", keep: "Default" },
    ], id);

    const held = sync(w);
    const size = w.contract.props[0]!;
    expect(size.type).toEqual({ enum: ["sm", "md", "lg", "extra-large"] });
    expect(size.bindings).toEqual({ figma: { kind: "VARIANT", property: "Scale" }, code: { prop: "size" } });
    expect(held.first.edits).toEqual([{ kind: "addOption", prop: "size", option: "extra-large" }]);
    expect(held.first.ops).toEqual([]);
    expect(w.contract.states).toEqual(["disabled"]);
    expect(held.second.decisions.filter((d) => d.action === "held").map((d) => d.address)).toContain("states/disabled");
    expect(w.base.facts["states/disabled"]).toBe(true);

    const allowed = sync(w, true);
    expect(allowed.first.edits).toEqual([{ kind: "removeProp", prop: "disabled" }]);
    expect(w.contract.states).toEqual([]);
    expect(settled(allowed.second)).toBe(true);
    expect("states/disabled" in w.base.facts).toBe(false);
  });

  it("removes nothing on any side without leave to delete, wherever the removal started", () => {
    const inFigma = (ops: Parameters<typeof simulate>[1]) => (w: World) => void (w.figma = simulate(w.figma, ops, id));
    const without = (name: string) => (w: World) => void (w.code.props = w.code.props.filter((p) => p.name !== name));
    const starts: [string, (w: World) => void][] = [
      ["Figma loses a state's variants", inFigma([{ op: "removeOption", property: "State", option: "Disabled" }])],
      ["Figma loses the state property", inFigma([{ op: "removeAxis", property: "State", keep: "Default" }])],
      ["Figma loses an option", inFigma([{ op: "removeOption", property: "Size", option: "Lg" }])],
      ["Figma loses a property", inFigma([{ op: "removeProperty", name: "Full width", kind: "BOOLEAN" }])],
      ["code loses an option", (w) => void w.code.props[0]!.options!.pop()],
      ["code loses a prop", without("fullWidth")],
      ["code loses the disabled prop", without("disabled")],
      ["the contract loses an option", (w) => void (w.contract.props[0]!.type as { enum: string[] }).enum.pop()],
      ["the contract loses a prop", (w) => void w.contract.props.splice(1, 1)],
      ["the contract loses a state", (w) => void (w.contract.states = [])],
    ];
    for (const [what, start] of starts) {
      const w = synced();
      const before = JSON.stringify(w.contract);
      start(w);
      const edited = JSON.stringify(w.contract);
      const e = evaluate({ contract: w.contract, base: w.base, naming, disabledProp: "disabled", code: w.code, figma: w.figma });
      expect(e.ops.filter((op) => op.op.startsWith("remove")), what).toEqual([]);
      expect(e.edits.filter((x) => x.kind === "removeProp" || x.kind === "removeOption"), what).toEqual([]);
      // The contract keeps what it had, unless a person took it out of the contract by hand.
      expect(JSON.stringify(e.contract), what).toBe(edited === before ? before : edited);
      expect(e.decisions.some((d) => d.action === "held"), what).toBe(true);
    }
  });

  it("carries a hand edit of the contract to both sides", () => {
    const w = synced();
    w.contract.props[0]!.default = "lg";
    const { first, second } = sync(w);
    expect(first.ops).toEqual([{ op: "defaultVariant", values: { Size: "Lg", State: "Default" } }]);
    expect(first.edits).toEqual([{ kind: "setDefault", prop: "size", value: "lg" }]);
    expect(first.contract).toBe(w.contract);
    expect(settled(second)).toBe(true);
  });

  it("leaves the default variant in the state a designer drew it in, and says so by name", () => {
    const w = synced();
    w.figma = simulate(w.figma, [{ op: "defaultVariant", values: { Size: "Md", State: "Disabled" } }], id);
    const look = evaluate({ contract: w.contract, base: w.base, naming, disabledProp: "disabled", code: w.code, figma: w.figma });
    // Status and sync have to say the same: nothing differs, so nothing is written.
    expect(settled(look)).toBe(true);
    expect(look.notCarried.figma).toEqual(['default variant: its State is "Disabled", not the resting "Default"; it is left as it is']);
    w.contract.props[0]!.default = "lg";
    const { first, second } = sync(w);
    expect(first.ops).toEqual([{ op: "defaultVariant", values: { Size: "Lg", State: "Disabled" } }]);
    expect(settled(second)).toBe(true);
  });

  it("takes an option from the one variant a designer drew for it, in a set that is no longer a full grid", () => {
    const w = synced();
    w.figma!.variants.push({ nodeId: "hand:1", values: { Size: "Huge", State: "Default" } });
    w.figma!.properties[0]!.options!.push("Huge");
    const { first, second } = sync(w);
    expect(first.ops).toEqual([]);
    expect(first.edits).toEqual([{ kind: "addOption", prop: "size", option: "huge" }]);
    expect(w.contract.props[0]!.type).toEqual({ enum: ["sm", "md", "lg", "huge"] });
    expect(settled(second)).toBe(true);
    // A new state is a copy of what is drawn, so the grid stays as the designer left it.
    w.contract.states = ["hover", "disabled"];
    const more = sync(w);
    expect(more.first.ops).toEqual([{ op: "addOption", property: "State", option: "Hover", cloneFrom: "Default" }]);
    expect(w.figma!.variants.filter((v) => v.values.Size === "Huge").map((v) => v.values.State)).toEqual(["Default", "Hover"]);
    expect(settled(more.second)).toBe(true);
  });

  it("sees nothing to do when code changes in a way Figma cannot express", () => {
    const w = synced();
    w.code.notCarried.push({ name: "onHover", reason: "a function, which only code can express" });
    expect(settled(sync(w).first)).toBe(true);
  });

  it("lists a conflict and writes nothing for that prop", () => {
    const w = synced();
    w.contract.props[0]!.default = "sm";
    w.code.props[0]!.default = "lg";
    const { first } = sync(w);
    expect(first.decisions.find((d) => d.address === "props/size/default")!.action).toBe("conflict");
    expect(first.ops).toEqual([]);
    expect(first.edits).toEqual([]);
    expect(first.contract.props[0]!.default).toBe("sm");
    expect(w.base.facts["props/size/default"]).toBe("md");
  });

  it("compares the contract with code alone when Figma was not read", () => {
    const w = synced();
    w.code.props[0]!.options!.push("xl");
    const e = evaluate({ contract: w.contract, base: w.base, naming, disabledProp: "disabled", code: w.code, figma: null, unread: { figma: "the plugin is not connected" } });
    const xl = e.decisions.find((d) => d.address === "props/size/options/xl")!;
    expect(xl).toMatchObject({ action: "write", to: ["contract"], cant: { figma: "the plugin is not connected" } });
    expect(e.ops).toEqual([]);
    expect(e.base.figma).toEqual(w.base.figma);
  });

  it("keeps Figma's facts where they were agreed while Figma is not read", () => {
    const w = synced();
    w.code.props[0]!.options!.push("xl");
    const offline = () =>
      evaluate({ contract: w.contract, base: w.base, naming, disabledProp: "disabled", code: w.code, figma: null, unread: { figma: "the plugin is not connected" } });
    w.contract = offline().contract;
    w.base = offline().base;
    expect("props/size/options/xl" in w.base.facts).toBe(false);
    // So when Figma is back, the missing option is something to add there, not a deletion.
    expect(sync(w).first.ops).toEqual([{ op: "addOption", property: "Size", option: "Xl", cloneFrom: "Lg" }]);
  });

  it("starts from nothing when a contract is first paired with a set that already exists", () => {
    const w = world();
    const alone = () => evaluate({ contract: w.contract, base: w.base, naming, disabledProp: "disabled", code: w.code, figma: null });
    w.contract = alone().contract;
    w.base = alone().base;
    expect(w.base.facts["props/size/options/lg"]).toBe(true);

    const existing = simulate(null, [
      {
        op: "create",
        name: "Button",
        axes: [{ property: "Size", options: ["Sm", "Md", "Huge"], default: "Md" }],
        props: [{ name: "Full width", kind: "BOOLEAN", default: true }],
      },
    ], id);
    const e = evaluate({ contract: w.contract, base: w.base, naming, disabledProp: "disabled", code: w.code, figma: existing });
    const at = (address: string) => e.decisions.find((d) => d.address === address)!;
    expect(at("props/size/options/lg")).toMatchObject({ action: "write", winner: true, to: ["figma"] });
    expect(at("props/size/options/huge")).toMatchObject({ action: "write", winner: true, to: ["contract", "code"] });
    expect(at("states/disabled")).toMatchObject({ action: "write", winner: true, to: ["figma"] });
    expect(at("props/fullWidth/default").action).toBe("conflict");
    expect(e.base.figma.nodeId).toBe(existing.nodeId);
    expect("props/fullWidth/default" in e.base.facts).toBe(false);
  });

  it("takes an option out of the contract again when Figma, where it came from, takes it back", () => {
    const w = synced();
    expect("relayed" in w.base).toBe(false);
    const xl = (e: Evaluation) => e.decisions.find((d) => d.address === "props/size/options/xl");
    w.figma = simulate(w.figma, [{ op: "addOption", property: "Size", option: "Xl", cloneFrom: "Lg" }], id);
    sync(w, false, true);
    expect(w.contract.props[0]!.type).toEqual({ enum: ["sm", "md", "lg", "xl"] });
    expect(w.base.relayed).toEqual({ "props/size/options/xl": { value: true, from: ["figma"] } });

    // While nothing changes, code is the one that is behind. The contract only passed the option on.
    const waiting = sync(w, false, true).first;
    expect(xl(waiting)).toMatchObject({ action: "write", from: ["figma"], to: ["code"] });
    expect(waiting.ops).toEqual([]);

    w.figma = simulate(w.figma, [{ op: "removeOption", property: "Size", option: "Xl" }], id);
    const back = sync(w, false, true);
    expect(xl(back.first)).toMatchObject({ action: "write", from: ["figma"], to: ["contract"] });
    expect([back.first.ops, back.first.edits]).toEqual([[], []]);
    expect(w.contract.props[0]!.type).toEqual({ enum: ["sm", "md", "lg"] });
    expect(settled(back.second)).toBe(true);
    expect("relayed" in w.base).toBe(false);
  });

  it("forgets that the contract only passed a value on once every side has it", () => {
    const w = synced();
    w.figma = simulate(w.figma, [{ op: "addOption", property: "Size", option: "Xl", cloneFrom: "Lg" }], id);
    sync(w, false, true);
    w.code.props[0]!.options!.push("xl");
    expect(settled(sync(w).second)).toBe(true);
    expect(w.base.facts["props/size/options/xl"]).toBe(true);
    expect("relayed" in w.base).toBe(false);
  });

  it("takes a prop out of the contract again with everything that hangs off it, and asks no side for anything", () => {
    const w = synced();
    w.figma = simulate(w.figma, [{ op: "addProperty", name: "Busy", kind: "BOOLEAN", default: false }], id);
    sync(w, false, true);
    expect(w.contract.props.at(-1)).toMatchObject({ name: "busy", type: "boolean" });
    w.figma = simulate(w.figma, [{ op: "removeProperty", name: "Busy", kind: "BOOLEAN" }], id);
    const back = sync(w, false, true);
    expect(back.first.decisions.filter((d) => d.action === "conflict")).toEqual([]);
    expect([back.first.ops, back.first.edits]).toEqual([[], []]);
    expect(w.contract.props.map((p) => p.name)).toEqual(["size", "fullWidth", "children", "aria-label"]);
    expect(settled(back.second)).toBe(true);
  });

  it("puts a state back in the contract when Figma, which dropped it, draws it again", () => {
    const w = synced();
    w.figma = simulate(w.figma, [{ op: "removeAxis", property: "State", keep: "Default" }], id);
    sync(w, true, true);
    expect(w.contract.states).toEqual([]);
    w.figma = simulate(w.figma, [{ op: "addAxis", property: "State", options: ["Default", "Disabled"], default: "Default" }], id);
    const back = sync(w, false, true);
    expect(back.first.decisions.find((d) => d.address === "states/disabled")).toMatchObject({ action: "write", winner: true, from: ["figma"], to: ["contract"] });
    expect([back.first.ops, back.first.edits]).toEqual([[], []]);
    expect(w.contract.states).toEqual(["disabled"]);
    expect(settled(back.second)).toBe(true);
  });

  it("takes it from either side when a true/false prop becomes a variant property, and gives it to the other", () => {
    const kindOf = (w: World) => [w.contract.props[1]!.bindings!.figma!.kind, w.figma!.properties.find((p) => p.name === "Full width")!.kind];
    // A designer replaces the true/false property by a variant property with True and False.
    const w = synced();
    w.figma = simulate(w.figma, [
      { op: "removeProperty", name: "Full width", kind: "BOOLEAN" },
      { op: "addAxis", property: "Full width", options: ["False", "True"], default: "False" },
    ], id);
    const drawn = sync(w);
    expect([drawn.first.ops, drawn.first.edits, kindOf(w)]).toEqual([[], [], ["VARIANT", "VARIANT"]]);
    expect([w.contract.props[1]!.type, w.contract.props[1]!.default, settled(drawn.second)]).toEqual(["boolean", false, true]);
    // A person writes it in the contract, and takes it back again.
    for (const kind of ["BOOLEAN", "VARIANT"] as const) {
      w.contract.props[1]!.bindings!.figma!.kind = kind;
      const written = sync(w);
      expect(written.first.ops.map((op) => op.op)).toEqual(kind === "VARIANT" ? ["removeProperty", "addAxis"] : ["addProperty", "removeAxis"]);
      expect([written.first.edits, kindOf(w), settled(written.second)]).toEqual([[], [kind, kind], true]);
    }
  });

  it("reports a true/false property named like the disabled prop, and does not carry it as a prop", () => {
    const w = synced();
    w.figma = simulate(w.figma, [{ op: "addProperty", name: "Disabled", kind: "BOOLEAN", default: false }], id);
    const { first } = sync(w);
    expect(first.notCarried.figma).toEqual(['Disabled: in code "disabled" is the disabled state; in Figma, draw it as an option of "State"']);
    expect(settled(first)).toBe(true);
    w.contract.props.push({ name: "off", type: "boolean", bindings: { code: { prop: "disabled" } } });
    const e = evaluate({ contract: w.contract, base: w.base, naming, disabledProp: "disabled", code: w.code, figma: w.figma });
    expect(e.errors).toEqual(['props.off: its code prop "disabled" is the one that carries the disabled state; list "disabled" under states instead']);
  });

  it("stops when two things in the contract would get the same name on one side", () => {
    const w = synced();
    w.contract.props.push({ name: "state", type: { enum: ["on", "off"] } }, { name: "scale", type: "text", bindings: { code: { prop: "size" } } });
    w.contract.props[0]!.bindings!.figma!.values = { sm: "Small", md: "Small" };
    const e = evaluate({ contract: w.contract, base: w.base, naming, disabledProp: "disabled", code: w.code, figma: w.figma });
    expect(e.errors).toEqual([
      'props.size.bindings.figma.values: "Small" is used for two options',
    ]);
    delete w.contract.props[0]!.bindings!.figma!.values;
    (w.contract.props[0]!.type as { enum: string[] }).enum.push("extraLarge", "extra-large");
    // Two props under one label: the line says what a person does about it.
    w.contract.props.push({ name: "__size", type: "text" });
    const clash = evaluate({ contract: w.contract, base: w.base, naming, disabledProp: "disabled", code: w.code, figma: w.figma });
    expect(clash.errors).toEqual([
      'option "extra-large" of props.size and option "extraLarge" of props.size have the same Figma label: "Extra large"',
      'props.scale and props.size have the same code prop: "size"',
      'props.__size and props.size have the same Figma label: "Size". Name one of the two under code.attributes in the setup file, or give it a label of its own in its contract',
      'the state property and props.state have the same Figma label: "State"',
    ]);
    expect(clash.ops).toEqual([]);
    expect(clash.edits).toEqual([]);
  });

  it("plans nothing when the merged contract would not be valid", () => {
    const w = synced();
    w.contract.id = "";
    w.code.props[0]!.options!.push("xl");
    const e = evaluate({ contract: w.contract, base: w.base, naming, disabledProp: "disabled", code: w.code, figma: w.figma });
    expect(e.errors).toEqual(["id: must be a non-empty string"]);
    expect(e.contract).toBe(w.contract);
    expect(e.ops).toEqual([]);
    expect(e.edits).toEqual([]);
  });
});
