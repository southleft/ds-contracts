// A stand-in for Figma's component sets, for tests only. It follows the plugin's writer
// op by op. It encodes what we believe Figma does; the live loop is what checks that belief.
import { styleFor } from "../src/figma-look";
import { layerNamed } from "../src/look";

/** The weight a style name stands for, as Figma gives it: the one whose style it is. */
const weightOf = (style: string) => [100, 200, 300, 400, 500, 600, 700, 800, 900].find((weight) => styleFor(weight, [style]) === style);
import type { FigmaFile, FigmaProperty, FigmaSet, FigmaVariable, FigmaVariant, InstanceOf, LayerWrite, LookOp, Op, RawLayer, VariableWorth, VariableWrite } from "../src/index";

export function counter(prefix: string): () => string {
  let n = 0;
  return () => `${prefix}:${++n}`;
}

/** The set with this id, or the one a component with this id stands in (0490). */
export const whole = (sets: FigmaSet[], nodeId: string | undefined) => sets.find((set) => set.nodeId === nodeId) ?? sets.find((set) => set.variants.some((one) => one.nodeId === nodeId));
/** An instance is of the set its component stands in by now, and stands at every property of that: at what it was told, else as its component has it (0490). */
const instance = (sets: FigmaSet[], one: InstanceOf): InstanceOf => {
  const set = whole(sets, one.of), own = set?.variants.find(({ nodeId }) => nodeId === one.of)?.values;
  const has = (set?.properties ?? []).filter(({ kind }) => ["VARIANT", "BOOLEAN", "TEXT"].includes(kind));
  return set ? { ...one, of: set.nodeId, properties: Object.fromEntries(has.map(({ name, default: rest }) => [name, one.properties[name] ?? own?.[name] ?? rest!])) } : one;
};
/** What a stand-in hands out of these sets is a copy. */
export const handed = <T>(value: T, sets: FigmaSet[]): T => JSON.parse(JSON.stringify(value), (key, one) => (key === "instance" ? instance(sets, one) : one));

/** A layer in its frame's layout has no place of its own. */
const PLACE = { top: "auto", right: "auto", bottom: "auto", left: "auto" };
const same = (a: Record<string, string>, b: Record<string, string>) =>
  Object.keys(b).every((key) => a[key] === b[key]) && Object.keys(a).length === Object.keys(b).length;
/** The name Figma gives a variant. */
const named = (values: Record<string, string>) => Object.entries(values).map(([key, value]) => `${key}=${value}`).join(", ");
const layer = (name: string, type: "frame" | "text" | "icon", values: RawLayer["values"], cant: Record<string, string> = {}): RawLayer =>
  ({ name, type, values: { ...PLACE, display: "shown", ...values }, cant, bound: {}, extra: [], children: [] });
/** What a frame without auto layout cannot say. The plugin reads these as "it has no auto layout". */
/** A frame's four border weights and four corner radii, at nothing. */
const EDGES = Object.fromEntries(["strokeTopWeight", "strokeRightWeight", "strokeBottomWeight", "strokeLeftWeight", "topLeftRadius", "topRightRadius", "bottomRightRadius", "bottomLeftRadius"].map((key) => [key, 0]));
const LAID = ["direction", "justify", "align", "gap", "wrap", "lineGap", "columns", "paddingTop", "paddingRight", "paddingBottom", "paddingLeft", "width", "height"];
/** What an auto layout starts with, where it is not nothing. */
const START: Record<string, string> = { justify: "flex-start", align: "flex-start", wrap: "nowrap", columns: "none", width: "hug", height: "hug" };
const LIMITS = { minWidth: 0, minHeight: 0, maxWidth: "none", maxHeight: "none", outlineWidth: 0, outlineColor: null, outlineOffset: 0, outlineStyle: "solid", clip: "visible", gradient: "none", strokeTop: "auto", strokeRight: "auto", strokeBottom: "auto", strokeLeft: "auto", strokeStyle: "solid" };
const unlaid = () => Object.fromEntries(LAID.map((key) => [key, "it has no auto layout"]));
/**
 * A variant as the plugin first makes it, value for value as the plugin read one back on 2026-12-06: no auto layout, and everything at rest
 * but its gray fill, its round corners, and border weights of 1 with no border to show them. A drawing has to put all of that right.
 */
const blank = (name: string) => {
  const edges = Object.fromEntries(Object.keys(EDGES).map((key) => [key, key.endsWith("Weight") ? 1 : 6]));
  return layer(name, "frame", { ...LIMITS, fill: { r: 235, g: 237, b: 242, a: 1 }, stroke: null, ...edges, shadow: "none", opacity: 1, turn: 0 }, unlaid());
};

/** Applies the operations to a copy of the set. A `look` operation makes its new variables in `file`, in place. */
export function simulate(set: FigmaSet | null, ops: Op[], id: () => string = counter("sim"), file: FigmaFile = { variables: [], fonts: {} }): FigmaSet {
  let current = set ? (JSON.parse(JSON.stringify(set)) as FigmaSet) : null;
  for (const op of ops) current = step(current, op, id, file);
  if (!current) throw new Error("nothing to apply to");
  return current;
}

/** A new variable's value by mode: the one it is made with, in every mode its collection has (0484). */
function modesFor(file: FigmaFile, make: { value: VariableWorth; collection: string }): NonNullable<FigmaVariable["modes"]> {
  return (file.variables.find((one) => one.collection === make.collection)?.modes ?? [{ name: "Mode 1" }]).map(({ name }) => ({ name, value: held(make.value) }));
}
const held = (value: VariableWorth): VariableWorth => (typeof value === "object" ? { r: value.r / 255, g: value.g / 255, b: value.b / 255, a: value.a } : value);
/** Like the plugin: each variable its new value, and a mode its collection lacks is added to every variable of it, at the value of the first. */
export function simulateTokens(file: FigmaFile, writes: VariableWrite[]): void {
  for (const { id, mode, value, alias } of writes) {
    const variable = file.variables.find((one) => one.id === id)!;
    if (mode !== undefined && !variable.modes!.some((one) => one.name === mode)) {
      for (const one of file.variables.filter((other) => other.collection === variable.collection)) one.modes!.push({ name: mode, value: one.modes![0]!.value });
    }
    const at = mode === undefined ? variable.modes![0]! : variable.modes!.find((one) => one.name === mode)!;
    [at.value, at.alias] = [held(value), alias];
    if (alias === undefined) delete at.alias;
  }
  follow(file);
}
/** As in Figma, a variable that takes its value from another has that one's at once: in the mode of the same name, else in its first. */
export function follow(file: FigmaFile): void {
  for (let hops = 0; hops < 8; hops++) {
    for (const mode of file.variables.flatMap((one) => one.modes ?? [])) {
      const from = file.variables.find((one) => one.id === mode.alias)?.modes;
      if (from) mode.value = (from.find((one) => one.name === mode.name) ?? from[0]!).value;
    }
  }
}

/** The id of the variable a token is bound to. One that is to be made is looked up by name first. */
function variableFor(token: string, op: LookOp, file: FigmaFile): string {
  const use = op.tokens[token];
  if (!use) throw new Error(`the operation names no variable for {${token}}`);
  if ("id" in use) {
    if (!file.variables.some((v) => v.id === use.id)) throw new Error(`there is no variable ${use.id}`);
    return use.id;
  }
  let variable = file.variables.find((v) => v.name === token);
  if (!variable) file.variables.push((variable = { id: `var:${token}`, name: token, syntax: `var(--${token})`, type: use.make.type, collection: use.make.collection, modes: modesFor(file, use.make) }));
  return variable.id;
}

/** Like the plugin, once every layer of the variant is there: the layers a write names take the places they have between them, in the order given. */
function arrange(root: RawLayer, write: LayerWrite): void {
  const at = write.path.reduce((layer, name) => layer.children.find((child) => child.part === name) ?? layerNamed(layer.children, name)!, root);
  const named = (write.order ?? []).flatMap((name) => at.children.find((child) => child.part === name) ?? layerNamed(at.children, name) ?? []);
  const places = named.map((child) => at.children.indexOf(child)).sort((a, b) => a - b);
  places.forEach((place, i) => (at.children[place] = named[i]!));
}

/** Carries out one layer write under a variant's own layer. */
function draw(root: RawLayer, write: LayerWrite, op: LookOp, file: FigmaFile): void {
  let at = root;
  write.path.forEach((name, depth) => {
    let next = at.children.find((child) => child.part === name) ?? layerNamed(at.children, name);
    // Like the plugin, a layer whose element stands in another box of code's now is taken into that one's frame, with all it holds (0472).
    if (!next && write.from && depth === write.path.length - 1) {
      const home = write.from.slice(0, -1).reduce((layer, step) => layer.children.find((child) => child.part === step) ?? layerNamed(layer.children, step)!, root), last = write.from.at(-1)!;
      const taken = home.children.find((child) => child.part === last) ?? layerNamed(home.children, last);
      if (taken) next = home.children.splice(home.children.indexOf(taken), 1)[0], at.children.push(next!);
    }
    // Like the plugin, a drawing that is to be another is taken out and made again in its place (0139), and it keeps the markup it was made from.
    const place = next && write.svg !== undefined && depth === write.path.length - 1 ? at.children.indexOf(next) : undefined;
    if (place !== undefined) next = void at.children.splice(place, 1);
    if (!next && write.make && depth === write.path.length - 1) {
      next = write.make.type === "instance" ? { ...layer(name, "frame", { width: "own", height: "own", color: "own" }), type: "other", instance: { of: write.instance!.of, properties: {} } } : write.make.type === "icon" ? { ...layer(name, "icon", {}), drawn: write.svg } : write.make.type === "frame"
        ? layer(name, "frame", { direction: "row", ...START, gap: 0, lineGap: 0, paddingTop: 0, paddingRight: 0, paddingBottom: 0, paddingLeft: 0, ...LIMITS, fill: null, stroke: null, ...EDGES, shadow: "none", opacity: 1, turn: 0 })
        : { ...layer(name, "text", { color: { r: 0, g: 0, b: 0, a: 1 }, fontFamily: "Inter", fontWeight: 400, fontSlant: "normal", fontSize: 12, lineHeight: "normal", letterSpacing: 0, textCase: "none", textDecoration: "none", textAlign: "left", leadingTrim: "normal", maxLines: "none", width: "hug", height: "hug", opacity: 1 }), characters: "" };
      at.children.splice(place ?? write.make.index, 0, next);
    }
    if (!next) throw new Error(`there is no layer "${name}"`);
    // Like the plugin, it marks every layer it makes or finds, so a rename by a designer does not lose it.
    at = Object.assign(next, { part: name });
  });
  if (at.instance && write.instance) Object.assign(at.instance.properties, write.instance.properties), write.instance.swaps && (at.instance.swaps = { ...at.instance.swaps, ...write.instance.swaps });
  // Like the plugin, lines that are written as shadows go from the frame's own border (0554), and a border it writes takes room in the layout (0191).
  if (write.own && write.set?.shadow !== undefined && at.values.strokeTopWeight !== at.values.strokeBottomWeight) Object.assign(at.values, { strokeTopWeight: 0, strokeRightWeight: 0, strokeBottomWeight: 0, strokeLeftWeight: 0, stroke: null });
  if (write.set?.stroke !== undefined || write.bind?.stroke !== undefined || at.values.stroke === null) delete at.roomless;
  for (const [name, value] of Object.entries(write.set ?? {})) {
    // A text's weight is written as a style name.
    const key = name === "fontStyle" ? "fontWeight" : name;
    // An italic is a style of its own: "Italic" at the regular weight, "Bold Italic" and the like.
    const weight = name === "fontStyle" ? weightOf(value === "Italic" ? "Regular" : String(value).replace(/ Italic$/, "")) : undefined;
    if (name === "fontStyle") at.values.fontSlant = /Italic$/.test(String(value)) ? "italic" : "normal";
    if (name === "fontStyle" && weight === undefined) throw new Error(`there is no weight for the style "${value}"`);
    // A variant's own frame has nothing to fill, so the plugin leaves it hugging. However a frame clips, it reads as hidden, and the plugin says which way.
    at.values[key] = weight ?? (value === "fill" && at === root ? "hug" : key === "clip" && value !== "visible" ? "hidden" : value);
    if (key === "clip" && (value === "content" || value === "mask")) at.clipsBy = value;
    else if (key === "clip") delete at.clipsBy;
    delete at.bound[key];
    delete at.cant[key];
    // New shadows have none of the variables the old ones had.
    if (key === "shadow") for (const one of Object.keys(at.bound)) if (one.startsWith("shadow.")) delete at.bound[one];
  }
  // A text that is as wide as its words takes a fixed width once it is told to fill its height: seen on 2026-12-11 on a label in a row that
  // stretches it, which read back "36px". The stand-in knows no width of words, so it gives that one.
  if (at.type === "text" && at.values.width === "hug" && at.values.height === "fill") at.values.width = 36;
  for (const [key, token] of Object.entries(write.bind ?? {})) {
    at.bound[key] = variableFor(token, op, file);
    // A color is bound through a paint. The plugin gives a layer that has none a black one first.
    if (key === "fill" || key === "stroke" || key === "color") at.values[key] ??= { r: 0, g: 0, b: 0, a: 1 };
  }
  // A variant's own frame has no place of its own, whatever is written. A layer held on both sides is as large as the room between them.
  for (const side of at === root ? Object.keys(PLACE) : []) {
    at.values[side] = "auto";
    delete at.bound[side];
  }
  // A layer out of the layout is held along both pairs of sides. Along one that was given no side, Figma holds it to the near one, at 0:
  // seen on 2026-12-10 on a thumb that code places by its left side alone, which read back "top: 0px".
  const out = Object.keys(PLACE).some((side) => typeof at.values[side] === "number" || at.values[side] === "center");
  for (const [near, far] of [["left", "right"], ["top", "bottom"]] as const) if (at !== root && out && at.values[near] === "auto" && at.values[far] === "auto") at.values[near] = 0;
  for (const [near, far, size] of [["left", "right", "width"], ["top", "bottom", "height"]] as const) {
    if (typeof at.values[near] !== "number" || typeof at.values[far] !== "number") continue;
    at.values[size] = "fill";
    delete at.bound[size];
  }
  // An outline with no width is taken away, and with it its color and its distance.
  if (at.values.outlineWidth === 0) Object.assign(at.values, { outlineColor: null, outlineOffset: 0, outlineStyle: "solid" });
  if (at.type === "frame") {
    // Auto layout comes with the direction: from then on gap and paddings read as numbers, and before that not at all.
    const laid = at.values.direction !== undefined;
    for (const key of LAID.slice(1)) {
      if (laid) at.values[key] ??= START[key] ?? 0;
      else delete at.values[key];
    }
    at.cant = { ...Object.fromEntries(Object.entries(at.cant).filter(([key]) => !LAID.includes(key))), ...(laid ? {} : unlaid()) };
    // Figma shares out the room itself then, and has no gap to tell. Once that ends, the frame has the gap it is written, or none.
    if (laid && String(at.values.justify).startsWith("space")) {
      delete at.values.gap;
      delete at.bound.gap;
      at.cant.gap = "its gap is automatic";
    }
  }
  // An instance says along which sides it is as large as its component.
  // One that holds a drawing shows one color here, and the plugin reads such an instance as a drawing a designer made too (0082).
  if (at.instance && (write.set?.color ?? write.bind?.color) !== undefined) Object.assign(at, { type: "icon", shape: true });
  if (at.instance) at.instance.own = (["width", "height", "color"] as const).filter((key) => at.values[key] === "own");
  if (write.characters !== undefined) at.characters = write.characters;
  if (write.textProperty === null) delete at.textProperty;
  else if (write.textProperty !== undefined) at.textProperty = write.textProperty;
  if (write.visibleProperty === null) delete at.visibleProperty;
  else if (write.visibleProperty !== undefined) at.visibleProperty = write.visibleProperty;
  else if (write.set?.display === "none") delete at.visibleProperty;
  if (write.swapProperty !== undefined) at.swapProperty = write.swapProperty;
  if (write.open) at.open = true;
}

function step(set: FigmaSet | null, op: Op, id: () => string, file: FigmaFile): FigmaSet {
  if (op.op === "create") {
    const rows = op.axes.reduce<Record<string, string>[]>(
      (list, axis) => list.flatMap((row) => axis.options.map((option) => ({ ...row, [axis.property]: option }))),
      [{}],
    );
    const nodeId = id();
    const variants: FigmaVariant[] = op.axes.length
      ? rows.map((values) => ({ nodeId: id(), values, pending: true, layer: blank(named(values)) }))
      : [{ nodeId, values: {}, pending: true, layer: blank(op.name) }];
    const defaults = Object.fromEntries(op.axes.map((axis) => [axis.property, axis.default]));
    return {
      nodeId,
      name: op.name,
      type: op.axes.length ? "COMPONENT_SET" : "COMPONENT",
      properties: [
        ...op.axes.map((a): FigmaProperty => ({ name: a.property, kind: "VARIANT", default: a.default, options: [...a.options] })),
        ...op.props.map((p): FigmaProperty => ({ name: p.name, id: id(), kind: p.kind, default: p.default })),
      ],
      variants,
      defaultNodeId: variants.find((v) => same(v.values, defaults))!.nodeId,
      // The plugin puts its mark on a set it makes, and says so of it.
      made: true,
    };
  }
  if (!set) throw new Error(`${op.op}: there is no set yet`);
  const find = (name: string, kind: string) => {
    const hit = set.properties.find((p) => p.kind === kind && p.name === name);
    if (!hit) throw new Error(`no ${kind} property "${name}"`);
    return hit;
  };
  const clone = (property: string, from: string, to: string) => {
    for (const v of set.variants.filter((x) => x.values[property] === from)) {
      // A copy has its source's layers, and is not drawn yet. A set that was read without layers stays without.
      set.variants.push({ nodeId: id(), values: { ...v.values, [property]: to }, pending: true, ...(v.layer ? { layer: JSON.parse(JSON.stringify(v.layer)) as RawLayer } : {}) });
    }
  };
  switch (op.op) {
    case "renameProperty": {
      find(op.from, op.kind).name = op.to;
      if (op.kind === "VARIANT") {
        for (const v of set.variants) {
          v.values = Object.fromEntries(Object.entries(v.values).map(([k, value]) => [k === op.from ? op.to : k, value]));
        }
      }
      break;
    }
    case "renameOption": {
      const axis = find(op.property, "VARIANT");
      axis.options = axis.options!.map((option) => (option === op.from ? op.to : option));
      for (const v of set.variants) if (v.values[op.property] === op.from) v.values[op.property] = op.to;
      break;
    }
    case "removeAxis":
      set.variants = set.variants.filter((v) => v.values[op.property] === op.keep);
      for (const v of set.variants) delete v.values[op.property];
      set.properties = set.properties.filter((p) => !(p.kind === "VARIANT" && p.name === op.property));
      // A variant in a set always has a property: with its last one it goes on under the names Figma gives, as the plugin has it (0490).
      if (set.properties.some((p) => p.kind === "VARIANT")) break;
      set.properties.push({ name: "Property 1", kind: "VARIANT", default: "Default", options: ["Default"] });
      for (const v of set.variants) v.values = { "Property 1": "Default" };
      break;
    case "removeOption":
      find(op.property, "VARIANT");
      set.variants = set.variants.filter((v) => v.values[op.property] !== op.option);
      break;
    case "removeProperty": {
      // Like Figma, it takes the property off the layers too, and like the plugin it shows those that the property did (0472).
      const loose = (layer: RawLayer): void => {
        // A text keeps the words it shows.
        if (op.kind === "TEXT" && layer.textProperty === op.name) delete layer.textProperty, (layer.characters = String(find(op.name, op.kind).default));
        if (op.kind === "BOOLEAN" && layer.visibleProperty === op.name) delete layer.visibleProperty, (layer.values.display = "shown");
        layer.children.forEach(loose);
      };
      for (const v of set.variants) if (v.layer) loose(v.layer);
      set.properties = set.properties.filter((p) => p !== find(op.name, op.kind));
      break;
    }
    case "addAxis":
      // The set the plugin makes around a component (0490): a new node, with the component in it under its own id, and the component's properties on the set.
      if (set.type === "COMPONENT") Object.assign(set, { nodeId: id(), type: "COMPONENT_SET" });
      set.properties.push({ name: op.property, kind: "VARIANT", default: op.default, options: [op.default] });
      for (const v of set.variants) v.values[op.property] = op.default;
      for (const option of op.options) if (option !== op.default) clone(op.property, op.default, option);
      break;
    case "addOption":
      find(op.property, "VARIANT");
      clone(op.property, op.cloneFrom, op.option);
      break;
    case "addProperty":
      set.properties.push({ name: op.name, id: id(), kind: op.kind, default: op.default });
      break;
    case "setDefault": {
      find(op.name, op.kind).default = op.default;
      // What stands in a slot is what its swap shows by default (0552).
      const swap = (layer: RawLayer): void => {
        if (op.of !== undefined && layer.swapProperty === op.name && layer.instance) layer.instance = { ...layer.instance, of: String(op.default), properties: {} };
        layer.children.forEach(swap);
      };
      for (const v of set.variants) if (v.layer) swap(v.layer);
      break;
    }
    case "defaultVariant": {
      const hit = set.variants.find((v) => same(v.values, op.values));
      if (!hit) throw new Error("no variant with those values");
      set.defaultNodeId = hit.nodeId;
      break;
    }
    case "look":
      for (const entry of op.variants) {
        const variant = set.variants.find((v) => v.nodeId === entry.nodeId);
        if (!variant) throw new Error(`there is no variant ${entry.nodeId}`);
        variant.layer ??= blank(set.type === "COMPONENT" ? set.name : named(variant.values));
        // Like the plugin: a variant that is still the placeholder loses its gray and its round corners before it is drawn.
        if (variant.pending && Object.keys(variant.layer.cant).length && !variant.layer.children.length) Object.assign(variant.layer.values, { fill: null, topLeftRadius: 0, topRightRadius: 0, bottomRightRadius: 0, bottomLeftRadius: 0 });
        for (const write of entry.layers) draw(variant.layer, write, op, file);
        for (const write of entry.layers) arrange(variant.layer, write);
        // A swap is the set's own property: the plugin makes it with the first instance that has it (0168).
        // One of Figma's own slots has no default (0248).
        for (const { swapProperty: name, instance, open } of entry.layers) if (name !== undefined && !set.properties.some((one) => one.kind === (open ? "SLOT" : "INSTANCE_SWAP") && one.name === name)) set.properties.push({ name, id: id(), kind: open ? "SLOT" : "INSTANCE_SWAP", default: open ? "" : instance!.of });
        delete variant.pending;
      }
      break;
  }
  // Figma derives a variant property's options and default from the variants themselves.
  const top = set.variants.find((v) => v.nodeId === set.defaultNodeId) ?? set.variants[0]!;
  set.defaultNodeId = top.nodeId;
  // A variant's own layer is named after its values.
  for (const v of set.variants) if (v.layer && set.type === "COMPONENT_SET") v.layer.name = named(v.values);
  for (const property of set.properties.filter((p) => p.kind === "VARIANT")) {
    const present = new Set(set.variants.map((v) => v.values[property.name]!));
    property.options = [...(property.options ?? []).filter((o) => present.has(o)), ...[...present].filter((o) => !property.options?.includes(o))];
    property.default = top.values[property.name]!;
  }
  return set;
}
