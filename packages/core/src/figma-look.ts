// The look on the Figma side: a set's layers read into look facts, and look values turned into one operation.
import { addr } from "./address";
import type { Base } from "./base";
import type { Prop } from "./contract";
import { STATE_AXIS, own } from "./figma";
import type { FigmaNames, FigmaSet, FigmaVariant } from "./figma";
import { AXIS, BLURS, blurOf, CONTENT, lined, FONT_AXES, axesOf, axesText, quoted, UNDERLINE, underlineOf, drawnIn, GAUGES, COLUMNS, wrapped, columnsText, alwaysShown, awayOf, EDGE, INSETS, LAYER_OF, sameShapes, shapesOf, shows, OUTLINE, RADII, REST, RESTING, SHOWN_WIDTH, OWN, STATE, SIDE_COLORS, Z_ORDER, SIZE_WORDS, WIDTHS, WORDS, bandsOf, layerNamed, nameAmong, cellKey, cells, color, colorOf, cssColor, backgroundsOf, isToken, lookAddr, num, partsOf, px, pxOf, restCell, drawnShadows, shadowText, shadowsOf, tokenId, turnBackgrounds, turnShadows, variantKey, backgroundText, tokensIn } from "./look";
import { cover } from "./rules";
import { toPropName, words } from "./naming";
import { labelIn, partOfInstance, propertiesFor, shownIn } from "./nested";
import type { Others } from "./nested";
import { UNWRITTEN } from "./protocol";
import type { Also, Gauge, Anatomy, Cell, FigmaFile, FigmaVariable, FlatPart, InstanceOf, LayerWrite, LookOp, Part, RawLayer, RawToken, RawValue, Rgba, Space, Stood, TokenUse } from "./look";

/** The token a variable stands for: the name in its web syntax ("var(--space-2)"), with no backslash a stylesheet has in it (0427), else its own name with "-" for "/" and for a space (0077). */
export function tokenOf(variable: FigmaVariable): string {
  const hit = SYNTAX.exec(variable.syntax?.trim() ?? "");
  return hit ? hit[1]!.replace(/\\(.)/g, "$1") : variable.name.replace(/[/\s]/g, "-");
}
/** Whether a value says another where some of its tokens are said as the token of the variable theirs is an alias of (0252). */
export function unaliased(file: FigmaFile): (value: string, other: string | undefined) => boolean {
  const aliases = new Map(file.variables.flatMap((one) => ((to) => (to ? [[tokenOf(one), tokenOf(to)] as const] : []))(file.variables.find((other) => other.id === one.modes?.[0]?.alias))));
  return (value, other) => ((ours, theirs) => other !== value && ours.length === theirs.length && ours.every((piece, n) => piece === theirs[n] || (n % 2 === 1 && `{${aliases.get(piece.slice(1, -1))}}` === theirs[n])))(value.split(/(\{[^}]+\})/), other?.split(/(\{[^}]+\})/) ?? []);
}
const SYNTAX = /^var\(\s*--([^\s,)]+)\s*\)$/;
/**
 * The file, with each variable whose code syntax names no token given the token the setup file names for it (0058):
 * `"Spacing/*": "space-*"`. The star is any text without a slash, and the first line that fits counts.
 */
export function withTokens(file: FigmaFile, table: Record<string, string> = {}): FigmaFile {
  const lines = Object.entries(table).map(([from, to]): [RegExp, string] => [new RegExp(`^${from.split("*").map((text) => text.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join("([^/]+)")}$`), to]);
  const named = (variable: FigmaVariable): FigmaVariable => {
    const fit = SYNTAX.test(variable.syntax?.trim() ?? "") ? undefined : lines.find(([fits]) => fits.test(variable.name));
    return fit ? { ...variable, syntax: `var(--${fit[1].replace("*", fit[0].exec(variable.name)![1] ?? "")})` } : variable;
  };
  return { ...file, variables: file.variables.map(named) };
}

const WEIGHTS: [number, string[]][] = [
  [100, ["Thin", "Hairline"]], [200, ["Extra Light", "ExtraLight", "Ultra Light", "UltraLight"]], [300, ["Light"]], [400, ["Regular", "Roman", "Normal", "Book"]],
  [500, ["Medium"]], [600, ["Semi Bold", "SemiBold", "Demi Bold", "DemiBold"]], [700, ["Bold"]], [800, ["Extra Bold", "ExtraBold", "Heavy"]], [900, ["Black"]],
];
/** Among a family's styles where Figma draws it at any weight (0265): a weight with no style of its own is the style below it at that weight. */
/** The name a font has for a weight, upright or italic, out of the styles it comes in. The regular italic is plain "Italic". */
export function styleFor(weight: number, available: string[], italic = false): string | undefined {
  const names = WEIGHTS.find(([n]) => n === weight)?.[1] ?? [];
  return (italic ? [...(weight === 400 ? ["Italic"] : []), ...names.map((name) => `${name} Italic`)] : names).find((name) => available.includes(name));
}

const isWidth = (field: string): boolean => (WIDTHS as readonly string[]).includes(field);
type Kind = "word" | "length" | "color" | "side" | "weight" | "line" | "number" | "shadow" | "size" | "count" | "gradient" | "angle" | "tracks";
/** Each field's key on a layer, and the kind of value it holds. */
const RAW: Record<string, [key: string, kind: Kind]> = {
  "flex-direction": ["direction", "word"], "justify-content": ["justify", "word"], "align-items": ["align", "word"], gap: ["gap", "length"], "flex-wrap": ["wrap", "word"], "row-gap": ["lineGap", "length"], [COLUMNS]: ["columns", "tracks"],
  "border-top-width": ["strokeTopWeight", "length"], "border-right-width": ["strokeRightWeight", "length"], "border-bottom-width": ["strokeBottomWeight", "length"], "border-left-width": ["strokeLeftWeight", "length"],
  "border-top-left-radius": ["topLeftRadius", "length"], "border-top-right-radius": ["topRightRadius", "length"], "border-bottom-right-radius": ["bottomRightRadius", "length"], "border-bottom-left-radius": ["bottomLeftRadius", "length"],
  "padding-top": ["paddingTop", "length"], "padding-right": ["paddingRight", "length"], "padding-bottom": ["paddingBottom", "length"], "padding-left": ["paddingLeft", "length"],
  top: ["top", "size"], right: ["right", "size"], bottom: ["bottom", "size"], left: ["left", "size"],
  width: ["width", "size"], [SHOWN_WIDTH]: ["width", "size"], height: ["height", "size"], "min-width": ["minWidth", "size"], "min-height": ["minHeight", "size"], "max-width": ["maxWidth", "size"], "max-height": ["maxHeight", "size"],
  "outline-width": ["outlineWidth", "length"], "outline-color": ["outlineColor", "color"], "outline-offset": ["outlineOffset", "length"], "outline-style": ["outlineStyle", "word"],
  "border-top-color": ["strokeTop", "side"], "border-right-color": ["strokeRight", "side"], "border-bottom-color": ["strokeBottom", "side"], "border-left-color": ["strokeLeft", "side"], "border-style": ["strokeStyle", "word"],
  overflow: ["clip", "word"], "background-color": ["fill", "color"], "background-image": ["gradient", "gradient"], "border-color": ["stroke", "color"], "box-shadow": ["shadow", "shadow"], [BLURS[0]]: ["blur", "word"], [BLURS[1]]: ["backdrop", "word"], color: ["color", "color"],
  "font-family": ["fontFamily", "word"], "font-size": ["fontSize", "length"], "font-weight": ["fontWeight", "weight"], "font-style": ["fontSlant", "word"], "line-height": ["lineHeight", "line"], "letter-spacing": ["letterSpacing", "length"],
  "text-transform": ["textCase", "word"], "text-decoration-line": ["textDecoration", "word"], "text-decoration-style": ["lineStyle", "word"], "text-decoration-color": ["lineColor", "side"], "text-decoration-thickness": ["lineThickness", "size"], "text-underline-offset": ["lineOffset", "size"], "text-align": ["textAlign", "word"], "text-box": ["leadingTrim", "word"], "line-clamp": ["maxLines", "count"], opacity: ["opacity", "number"], rotate: ["turn", "angle"], display: ["display", "word"],
};

/** How thick an underline is, and how far under the letters (0433). */
const PENNED = underlineOf(0);

/** What a set looks like in Figma: a value or a reason for every address, and what is still to be drawn. */
export interface FigmaLook {
  facts: Map<string, string>;
  cant: Map<string, string>;
  notCarried: string[];
  /** cellKey → the variant's node id, for every cell that has a variant. */
  nodes: Map<string, string>;
  /** `${cellKey}/${part}` (joined with addr) for parts that have to be drawn in full: the variant is pending, or the layer is not there. */
  undrawn: Set<string>;
  /** `${cellKey}/${part}` to how that part's frame clips, where it does: with "Clip content", with the mask, or with both. */
  clips: Map<string, Clips>;
  /** By combination: how large a stand-in that hugs nothing stands in its slot (0210). */
  stood: Map<string, Stood[]>;
  /** Address to what a value is worth on its layer as a plain value, where a variable gives it (0061). */
  worth: Map<string, string>;
  /** `${cellKey}/${part}` where the part's outline is its frame's own border, which takes no room (0191), or some of its inner shadows are (0554). */
  own: Map<string, "outline" | "box-shadow">;
  /** Address to a second word that says the same look as the fact there (0211, 0215). */
  also: Also;
  /** The addresses of `drawing` where a designer made the drawing: which shapes it has is told by where they are the same, not by their text (0417). */
  sketched: Map<string, { print?: string; edited?: true }>;
  /** The parts that had a layer when the sides last agreed. */
  had: Set<string>;
  /** The parts whose element code has moved to another box, and whose layer goes there too (0472). */
  take: Set<string>;
  /** The parts whose layer stands elsewhere than under their box's, in some variant. */
  strays: Set<string>;
  /** Those of the parts code tied to another prop whose layer is not tied so yet. */
  untied: Set<string>;
  /** What a designer did to the layers that code takes from a person only (0470), in words, to the combinations it holds in. */
  told: Map<string, string[]>;
  /** The layers with no part: the part they are under and their name, to the combinations that have them (0471). */
  extra: Map<string, string[]>;
}
type Clips = NonNullable<RawLayer["clipsBy"]>;
/** The ways a frame clips, in words. */
const WAYS: Record<Clips, string> = { content: '"Clip content"', mask: "the mask", both: 'the mask and "Clip content"' };

const partKey = (cell: Cell, part: string): string => addr(variantKey(cell.values), cell.state, part);
const layerName = (part: FlatPart): string => part.part.bindings?.figma?.layer ?? part.name;
/** What a part painted on its parent's frame (0256) is in Figma: `bindings.figma.layer` is ".". */
export const PAINT: readonly string[] = ["background-color", "background-image", ...WIDTHS, ...EDGE, ...RADII, ...OUTLINE, "box-shadow"];

/**
 * The variant a combination is drawn in: the first that has the cell's option on every property Figma has for it. Where the set has lost a property,
 * a variant is still of the option it had (`rows`, from the last agreed copy): the one size left is not the other one too (0474).
 */
function variantOf(cell: Cell, set: FigmaSet, names: FigmaNames, rows: Base["figma"]["variants"]): FigmaVariant | undefined {
  const want: [label: string, option: string | undefined][] = [];
  for (const [prop, option] of Object.entries(cell.values)) {
    const axis = names.axes.get(prop);
    if (axis) want.push([axis.label, axis.options.get(option)]);
    // What waits for a name (0491) has only its resting option there: the component itself.
    else if ((names.waits?.get(prop) ?? option) !== option) return undefined;
  }
  const states = names.axes.get(STATE_AXIS);
  if (states) want.push([states.label, states.options.get(cell.state)]);
  else if (cell.state !== REST) return undefined;
  const was = (variant: FigmaVariant) => Object.entries(rows[variant.nodeId] ?? {}).every(([prop, option]) => names.axes.has(prop) || (cell.values[prop] ?? option) === option);
  return set.variants.find((variant) => was(variant) && want.every(([label, option]) => option !== undefined && variant.values[label] === option));
}

/** The props whose properties a designer tied a part's layer to (0477), by part: the one its words come from, and the one that shows it. */
export function tiesOf(set: FigmaSet, names: FigmaNames, flat: FlatPart[]): Map<string, { text?: string; visible?: string }> {
  const [out, propOf] = [new Map<string, { text?: string; visible?: string }>(), (label: string | undefined) => (label === undefined ? undefined : [...names.props].find(([, prop]) => prop.label === label)?.[0])];
  for (const variant of set.variants) for (const [name, layer] of layersOf(variant.layer, flat, new Set()).found) {
    const [text, visible] = [propOf(layer.textProperty), propOf(layer.visibleProperty)];
    out.set(name, { ...(text !== undefined && { text }), ...(visible !== undefined && { visible }), ...out.get(name) });
  }
  return out;
}

/**
 * Each part's layer in one variant. The root part is the variant's own layer; any other is the child under its parent's layer that carries
 * its mark, else the first with its name. A mark counts only where one layer under that frame carries it: where two do, one is a copy,
 * and neither is taken. Such a part, and every part under it, is in `twins` with the reason.
 */
/** The layer a name stands for among the layers of one frame: the one that carries it as its mark, else the first with that name. None where two carry the mark. */
const pick = (children: RawLayer[], name: string): RawLayer | undefined => {
  const marked = children.filter((child) => child.part === name);
  return marked.length === 1 ? marked[0] : marked.length ? undefined : layerNamed(children, name);
};
/** Every layer in a frame, with the frame it is in and the steps a write takes to it. */
const inside = (layer: RawLayer, path: string[] = []): Stray[] =>
  (layer.children ?? []).flatMap((one, n, all) => ((at) => [{ one, path: at, into: layer }, ...inside(one, at)])([...path, one.part ?? ((like) => (like > 1 ? `${one.name}[${like}]` : one.name))(all.slice(0, n + 1).filter((other) => other.name === one.name).length)]));
interface Stray { one: RawLayer; path: string[]; into: RawLayer }
/**
 * `moved`: the parts whose layer a designer took elsewhere in the variant, or put in a frame of their own (0470). Such a layer is known by the tool's
 * mark, or, in a set that has none, by its name, for the parts that had a layer when the sides last agreed (`had`). What is in it goes with it.
 */
function layersOf(root: RawLayer | undefined, flat: FlatPart[], had: Set<string>): { found: Map<string, RawLayer>; twins: Map<string, string>; moved: Map<string, Stray> } {
  const [found, twins, moved] = [new Map<string, RawLayer>(), new Map<string, string>(), new Map<string, Stray>()];
  const find = (part: FlatPart): void => {
    const [name, above] = [layerName(part), part.parent === undefined ? undefined : found.get(part.parent)];
    const marked = (above?.children ?? []).filter((child) => child.part === name);
    // A name with slashes in it is a path (0059): each step is found under the layer of the step before. Where a layer has the whole name
    // (a kit's "Icons / check", or "Home | Label"), it is that layer (0550).
    // A root can be a layer inside the variant (0254): it is found by its path from the variant's own frame. Names with " | " between them are
    // layers a kit shows one at a time for one part (0257): the one shown is the part's.
    const layer = name === "." ? above : part.parent === undefined ? (((path) => (path ? path.split("/").reduce((at: RawLayer | undefined, step) => at && pick(at.children ?? [], step), root) : root))(part.part.bindings?.figma?.layer))
      : (above && pick(above.children ?? [], name)) ?? (name.includes(" | ") ? ((all) => all.find((one) => one.values.display !== "none") ?? all[0])(name.split(" | ").flatMap((one) => (above && pick(above.children ?? [], one)) ?? []))
      : name.split("/").reduce((at: RawLayer | undefined, step) => at && pick(at.children ?? [], step), above));
    if (part.parent !== undefined && twins.has(part.parent)) twins.set(part.name, twins.get(part.parent)!);
    else if (marked.length > 1) twins.set(part.name, `Figma has ${marked.length} layers under "${above!.name}" that the tool marked as "${name}" (${marked.map((one) => `"${one.name}"`).join(", ")}): all but one are copies. Delete the copies.`);
    else if (layer) found.set(part.name, layer);
  };
  flat.forEach(find);
  const missing = (part: FlatPart) => part.parent !== undefined && !found.has(part.name) && !twins.has(part.name);
  const all = root && flat.some(missing) ? inside(root) : [], marks = all.some(({ one }) => one.part !== undefined);
  for (const part of all.length ? flat.filter(missing) : []) {
    if (moved.size) find(part);
    const taken = new Set(found.values()), name = layerName(part);
    const loose = missing(part) ? all.filter(({ one }) => !taken.has(one) && (one.part === name || (!marks && had.has(part.name) && one.name === name))) : [];
    if (loose.length === 1) found.set(part.name, loose[0]!.one), moved.set(part.name, loose[0]!);
  }
  return { found, twins, moved };
}

/** A plain value as text, the one way it is written. Undefined when it is not what the field holds. */
function textOf(kind: Kind, raw: RawValue | undefined): string | undefined {
  if (raw === undefined) return undefined;
  if (kind === "side") return raw === "auto" ? raw : raw !== null && typeof raw === "object" ? color(raw) : undefined;
  if (raw === null || typeof raw === "object") return kind !== "color" ? undefined : raw === null ? "transparent" : color(raw);
  if (typeof raw === "number") return kind === "length" || kind === "line" || kind === "size" ? px(raw) : kind === "weight" || kind === "count" ? String(raw) : kind === "number" ? num(raw) : kind === "angle" ? `${num(wrapped(raw))}deg` : undefined;
  if (kind === "shadow") return turnShadows(raw);
  if (kind === "gradient") return turnBackgrounds(raw);
  return kind === "word" || kind === "size" || kind === "tracks" || (kind === "line" && raw === "normal") || (kind === "count" && raw === "none") ? raw : undefined;
}

/** One field of one layer: its value, or the reason there is none. */
function readField(layer: RawLayer, field: string, file: FigmaFile): { value?: string; reason?: string; worth?: string } {
  // What goes with a font, or with an underline, is no more told than that is where a text has more than one (0443).
  if (field === FONT_AXES) return layer.cant.fontFamily === undefined ? { value: String(layer.values.fontAxes ?? "normal") } : { reason: layer.cant.fontFamily };
  const [key, kind] = RAW[field]!;
  if ((BLURS as readonly string[]).includes(field) && layer.cant[key] === undefined) return { value: String(layer.values[key] ?? "none") };
  // With no stroke there is no border, whatever is bound: but for a width bound to a token, at 0, which is that token (0274).
  if (isWidth(field) && layer.values.stroke === null && !(layer.bound[key] !== undefined && layer.values[key] === 0)) return { value: "0px" };
  // A border that is not there has no color and no style, on any side.
  if ((EDGE as readonly string[]).includes(field) && WIDTHS.every((width) => ((read) => (read.worth ?? read.value) === "0px")(readField(layer, width, file)))) return { value: RESTING[field]! };
  // Nor is there a word on how the underline of a text that has none is drawn.
  if ((UNDERLINE as readonly string[]).includes(field) && layer.values.textDecoration !== "underline") return layer.cant.textDecoration === undefined ? { value: RESTING[field]! } : { reason: layer.cant.textDecoration };
  if (layer.cant[key] !== undefined) return { reason: layer.cant[key] };
  if (layer.bound[key] !== undefined) {
    const variable = file.variables.find((candidate) => candidate.id === layer.bound[key]);
    return variable ? { value: `{${tokenOf(variable)}}`, worth: textOf(kind, layer.values[key]) } : { reason: "it is bound to a variable that is not in this file" };
  }
  const value = textOf(kind, layer.values[key]);
  // The color of a shadow can be bound by itself (0243). The layer counts its shadows from the one at the bottom, as Figma does.
  const cast = kind === "shadow" && value !== undefined ? shadowsOf(value) : undefined;
  // So can each of its lengths (0249), as `shadow.0.spread` and the like.
  const tied = (key: string) => ((at) => at && ((its) => its && tokenOf(its))(file.variables.find((one) => one.id === at)))(layer.bound[key]);
  const named = cast?.map((one, n) => {
    const [id, sized] = [tied(`shadow.${cast.length - 1 - n}`), Object.fromEntries(GAUGES.flatMap((gauge) => ((id) => (id === undefined || /[\s,]/.test(id) ? [] : [[gauge, id]]))(tied(`shadow.${cast.length - 1 - n}.${gauge}`))))];
    return { ...one, ...(id !== undefined && !/[\s,]/.test(id) && { token: id }), ...(Object.keys(sized).length && { sized }) };
  });
  if (named?.some((one) => one.token !== undefined || one.sized)) return { value: shadowText(named), worth: value };
  // So can each color of a gradient (0587), as `gradient.0.1`: the second color of the one at the bottom.
  const [grades, name] = [kind === "gradient" && value !== undefined ? backgroundsOf(value) : undefined, (n: number, m: number) => ((id) => (id === undefined || /[\s,]/.test(id) ? {} : { token: id }))(tied(`gradient.${grades!.length - 1 - n}.${m}`))];
  const inked = grades?.map((one, n) => ("stops" in one ? { ...one, stops: one.stops.map((stop, m) => ({ ...stop, ...name(n, m) })) } : one));
  if (inked && backgroundText(inked) !== value) return { value: backgroundText(inked), worth: value };
  return value === undefined ? { reason: "the plugin gave no value" } : { value };
}

/** Whether a part's drawing is one a new component takes as it is (0417): no mark of how a page made it, and no single color of its own. */
const plainly = (svg = ""): boolean => drawnIn({ drawn: svg })!.svg === svg;
/** Which drawing a layer is, held against its part's (0139): `auto` for that one, else its markup. */
function drawingOf(layer: RawLayer, svg: string | undefined): string {
  const its = layer.svg ?? (layer.drawn === undefined ? undefined : plainly(svg) ? drawnIn(layer)!.svg : layer.drawn);
  return its === undefined || sameShapes(its, svg) ? "auto" : shapesOf(its);
}
/** The one color of a drawing the tool made in a color of its own, for a part that takes it with that color as its text color. */
const inkOf = (layer: RawLayer, svg = ""): string | undefined => (layer.drawn !== undefined && plainly(svg) ? drawnIn(layer)!.ink : undefined);

const itsOwn = (instance: InstanceOf, part: Part, others: Others | undefined): boolean => instance.of === others?.contracts.get(part.component!)?.bindings.figma?.nodeId;
/** Whether a layer is of its part's kind. For a component part (0167) that is an instance of the set that the contract it names goes with, and any instance in a slot: which one that is is a fact of its own (0552). A circle is read as a box, and is a drawing to a part that has it as one (0417). */
const ofKind = (layer: RawLayer, part: FlatPart, others: Others | undefined): boolean => (part.kind === "instance" ? layer.instance !== undefined && (part.part.slot !== undefined || itsOwn(layer.instance, part.part, others)) : layer.type === LAYER_OF[part.kind] || (part.kind === "icon" && layer.svg !== undefined) || (part.kind === "box" && layer.box !== undefined));
/** What is said of a layer that is not of its part's kind. Nothing is read from such a layer, and nothing is written to it. */
const otherKind = (layer: RawLayer, part: FlatPart): string => part.kind === "instance" ? `layer "${layer.name}" is not an instance of the component the part names` : `layer "${layer.name}" is not a ${LAYER_OF[part.kind] === "icon" ? "drawing the tool made" : LAYER_OF[part.kind]}`;

/**
 * A layer whose border takes no room as one with what takes none in CSS: an outline inside its edge (0191), as wide, and as far in as it is wide, or, where its sides are not alike, an inner shadow for each that
 * has a line (0554). One in several colors stays a border, and so do dashes on some sides alone. A frame does not cut off its own border, so with an outline it clips as one with a mask does.
 */
function outlined(layer: RawLayer): RawLayer {
  const [keys, stroke] = [WIDTHS.map((field) => RAW[field]![0]), layer.values.stroke as Rgba | null | undefined];
  const [wide, ids, cast] = [keys.map((key) => layer.values[key] as number), keys.map((key) => layer.bound[key]), typeof layer.values.shadow === "string" ? shadowsOf(layer.values.shadow) : undefined];
  if (!stroke || SIDE_COLORS.some((field) => (layer.values[RAW[field]![0]] ?? "auto") !== "auto")) return layer;
  const bound = Object.fromEntries(Object.entries(layer.bound).filter(([key]) => key !== "stroke" && !keys.includes(key))), values = { ...layer.values, ...Object.fromEntries(keys.map((key) => [key, 0])), stroke: null };
  if (wide.some((one) => one !== wide[0])) {
    if (!cast || (layer.values.strokeStyle ?? "solid") !== "solid") return layer;
    const lines = [0, 1, 2, 3].filter((side) => wide[side]! > 0).map((side) => ({ side, inset: true, x: [0, -1, 0, 1][side]! * wide[side]!, y: [1, 0, -1, 0][side]! * wide[side]!, blur: 0, spread: 0, color: stroke }));
    // Its color can be the line's variable, and its length too where it is not less than nothing: CSS has the lines at the right and at the bottom so.
    for (const [n, { side }] of lines.entries()) Object.assign(bound, layer.bound.stroke && { [`shadow.${cast.length + n}`]: layer.bound.stroke }, ids[side] && side % 3 === 0 && { [`shadow.${cast.length + n}.${side ? "x" : "y"}`]: ids[side] });
    return { ...layer, values: { ...values, shadow: shadowText([...cast, ...lines]) }, bound, extra: [...layer.extra, ...(ids[1] ?? ids[2] ? ["the variable of its border's width"] : [])] };
  }
  // An inner shadow was told from the inner edge of the border (0165). With none it starts at the frame's edge, as Figma draws it.
  const shadow = cast && shadowText(cast.map((one) => (one.inset ? { ...one, spread: one.spread + wide[0]! } : one)));
  return {
    ...layer, values: { ...values, ...(shadow !== undefined && { shadow }), outlineWidth: wide[0]!, outlineOffset: -wide[0]!, outlineColor: stroke, outlineStyle: layer.values.strokeStyle ?? "solid" },
    bound: { ...bound, ...(ids[0] && { outlineWidth: ids[0] }), ...(layer.bound.stroke && { outlineColor: layer.bound.stroke }) }, ...(layer.clipsBy && { clipsBy: "mask" as const }),
  };
}
/**
 * Reads the look a set has in Figma: a fact or a reason for every field of every part in every combination. `lines`: the parts, each in a combination, whose border
 * is an outline where it takes no room (0191). `had`: the parts that had a layer when Figma and the contract last agreed. `take`: those whose element code has moved, `tied`: those that code ties to another prop (0472). `told`: whether a value is taken for another word for it (0211).
 * `wordsOf`: what a text prop that only code has says where it is given nothing, as someone chose it (0559).
 */
export function figmaLook(set: FigmaSet, names: FigmaNames, anatomy: Anatomy, space: Space, file: FigmaFile, others?: Others, lines = new Set<string>(), had = new Set<string>(), rows: Base["figma"]["variants"] = {}, take = new Set<string>(), tied = new Set<string>(), told: (at: string, now: string | undefined, other: string) => boolean = () => true, wordsOf: (prop: string) => string | undefined = () => undefined): FigmaLook {
  const look: FigmaLook = { had, take, strays: new Set(), untied: new Set(), told: new Map(), extra: new Map(), also: new Map(), sketched: new Map(), own: new Map(), facts: new Map(), cant: new Map(), notCarried: [], nodes: new Map(), undrawn: new Set(), clips: new Map(), worth: new Map(), stood: new Map() };
  const flat = partsOf(anatomy, "figma");
  const note = (line: string) => void (look.notCarried.includes(line) || look.notCarried.push(line));
  const tell = (to: Map<string, string[]>, line: string, cell: Cell) => void to.set(line, [...(to.get(line) ?? []), cellKey(cell)]);
  // A variant further from rest than the contract reaches (0056) is in none of its combinations: such are counted, and not read.
  const reach = space.reach ?? Infinity;
  const valuesOf = (variant: (typeof set.variants)[number]) => Object.fromEntries(space.props.flatMap((prop) => ((axis) => (axis ? [[prop.name, prop.options.find((option) => axis.options.get(option) === variant.values[axis.label]) ?? ""]] : []))(names.axes.get(prop.name))));
  const far = reach === Infinity ? 0 : set.variants.filter((variant) => awayOf(space, { ...restCell(space).values, ...valuesOf(variant) }) > reach).length;
  if (far) note(`${far} of the set's ${set.variants.length} variants have more than ${reach} ${reach === 1 ? "prop" : "props"} away from rest, and the contract does not reach them ("reach": ${reach})`);
  // A part no variant has a layer for is one that is not drawn yet: its absence says nothing (0078). But where it had one when the sides last
  // agreed, a designer took it out of every variant (0469).
  const somewhere = new Set([...had, ...set.variants.flatMap((variant) => (variant.pending ? [] : [...layersOf(variant.layer, flat, had).found.keys()]))]);
  // A layer that is hidden in a variant has no property there: one that is tied as the contract says anywhere is, and one tied to nothing is so everywhere.
  for (const part of flat.filter((one) => tied.has(one.name))) {
    const layers = set.variants.flatMap((variant) => layersOf(variant.layer, flat, had).found.get(part.name) ?? []);
    const { visible, text } = part.part;
    for (const [key, prop] of [["visibleProperty", visible?.prop], ["textProperty", typeof text === "object" ? text.prop : undefined]] as const) {
      if (prop === undefined ? layers.some((layer) => layer[key] !== undefined) : !layers.some((layer) => layer[key] !== undefined && layer[key] === names.props.get(prop)?.label)) look.untied.add(part.name);
    }
    // One that said a prop's words and has its own now still says the ones that prop rested at, which are nobody's (0478).
    if (typeof text === "string" && layers.length && layers.every((layer) => layer.characters !== text)) look.untied.add(part.name);
  }
  for (const cell of cells(space)) {
    if (!shows(space, "figma", cell)) continue;
    const variant = variantOf(cell, set, names, rows);
    if (variant) look.nodes.set(cellKey(cell), variant.nodeId);
    const { found: layers, twins, moved } = layersOf(variant?.layer, flat, had);
    const claimed = new Set(layers.values());
    // Where a layer stands is a matter of code's elements, which a person writes. It is said once for the layers that went to one place together.
    const holds = (top: RawLayer, one: RawLayer): boolean => top === one || (top.children ?? []).some((child) => holds(child, one));
    // One that code moved goes after its element, and is no news.
    for (const name of moved.keys()) look.strays.add(name);
    for (const into of new Set([...moved].flatMap(([name, stray]) => (take.has(name) ? [] : [stray.into])))) {
      const [names, home] = [flat.filter((part) => moved.get(part.name)?.into === into && !take.has(part.name)), [...layers].find(([, layer]) => layer === into)?.[0]];
      const line = `Figma has ${names.map((part) => `"${layerName(part)}"`).join(" and ")} in ${home === "root" ? "the component's own frame" : `"${into.name}"`} now, and code has ${names.length > 1 ? "them" : "it"} in ${names[0]!.parent}\n${home === undefined ? `Code has no element for "${into.name}": put one around ${names.length > 1 ? "them" : "it"}` : "Move the element in code"}, or put the ${names.length > 1 ? "layers" : "layer"} back.`;
      tell(look.told, line, cell);
    }
    for (const part of flat) {
      const held = layers.get(part.name), own = (part.kind === "box" && held?.box) || held;
      const layer = own?.roomless && lines.has(partKey(cell, part.name)) ? outlined(own) : own;
      if (layer !== own) look.own.set(partKey(cell, part.name), layer!.values.outlineWidth === own!.values.outlineWidth ? "box-shadow" : "outline");
      else if (own?.roomless && own !== held) note(`Figma: "${own.name}" is a line, which takes no room in its layout, and in code it takes the ${Math.min(...own.laidOut!)}px it is thick`);
      else if (own?.roomless && (["height", "width"] as const).some((size, n) => own.values[size] === "hug" && WIDTHS.some((side, at) => at % 2 === n && own.values[RAW[side]![0]]))) note(`Figma: a border on "${part.name === "root" ? set.name : own.name}" takes no room in its layout, and in code it does: the box is larger in code by it`);
      let whole: string | undefined;
      if (!variant) whole = "Figma has no variant for this combination";
      else if (variant.pending) whole = "not drawn yet";
      else if (!variant.layer) whole = "the plugin did not read its layers";
      else if (twins.has(part.name)) whole = twins.get(part.name);
      else if (!layer) whole = `Figma has no layer "${layerName(part)}"`;
      else if (!ofKind(layer, part, others)) whole = otherKind(layer, part);
      // An instance that was agreed on, and is one of another component now, or none (0471).
      if (layer && part.kind === "instance" && had.has(part.name) && !ofKind(layer, part, others)) {
        const [was, now] = [others?.contracts.get(part.part.component!)?.name ?? part.part.component, [...(others?.contracts.values() ?? [])].find((one) => one.bindings.figma?.nodeId === layer.instance?.of)?.name];
        tell(look.told, `Figma has ${layer.instance ? (now ?? "an instance of another component") : "plain layers"} where code and the contract have ${was} ("${layer.name}")\nChange by hand which component stands there, in code and in the contract, or put it back in Figma.`, cell);
      }
      // A part whose layer has a copy beside it is not drawn again: that would make a third.
      if (variant && !twins.has(part.name) && (variant.pending || (variant.layer && !layer))) look.undrawn.add(partKey(cell, part.name));
      if (layer?.clipsBy && whole === undefined) look.clips.set(partKey(cell, part.name), layer.clipsBy);
      // The words of an instance are written with it and are no value that is compared: where a designer gave it others, that is said.
      const texts = Object.entries(part.part.texts ?? {}).map(([prop, said]) => ({ prop, said, label: labelIn(part.part, prop, others) ?? "" }));
      for (const { prop, said, label } of texts) ((has, mine) => typeof has === "string" && mine !== undefined && lined(has, mine) !== mine && note(`Figma: ${prop} of "${layer!.name}" says "${has}", and the contract "${mine}"`))(layer?.instance?.properties[label], typeof said === "string" ? said : wordsOf(said.prop));
      // What a designer exposed of an instance can be set wherever this component is used, and in code only where it has a prop for it (0559). What stands in a slot is given by whoever uses it.
      const open = set.made || part.part.slot !== undefined ? [] : (layer?.instance?.exposed ?? []).filter((one) => !texts.some(({ said, label }) => label === one && typeof said === "object"));
      if (open.length) note(`Figma: "${layer!.name}" is exposed, so ${open.map((one) => `"${one}"`).join(", ")} can be set on each ${set.name}, and the component has no prop for ${open.length > 1 ? "them" : "it"}${texts.flatMap(({ prop, label }) => (open.includes(label) ? [`. The contract can name one for the words: "texts": { "${prop}": { "prop": a text prop } }`] : []))[0] ?? ""}`);
      const by = part.part.visible && names.props.get(part.part.visible.prop);
      if (by && layer && layer.visibleProperty === undefined && layer.values.display !== "none" && !alwaysShown(part.part, cell.values)) {
        note(`Figma: "${layer.name}" is shown in some variants whatever "${by.label}" says, and the contract shows it only with that prop. The contract can say where: "visible": { "prop": "${part.part.visible!.prop}", "always": { a prop: [its options] } }`);
      }
      // A set that was drawn before the contract said so does not follow by itself: a write leaves the property that shows a layer.
      if (by && layer?.visibleProperty !== undefined && alwaysShown(part.part, cell.values)) note(`Figma: "${layer.name}" goes by "${by.label}" in some variants where the contract always shows it. Take that property off the layer there by hand`);
      for (const extra of part.kind === "icon" && layer?.instance ? [] : (layer?.extra ?? [])) note(`Figma: ${extra} on ${part.name === "root" && set.type === "COMPONENT_SET" ? "the variants' own frame" : `"${layer!.name}"`}`);
      for (const child of (!variant?.pending && layer?.children) || []) if (!claimed.has(child) && !flat.some((one) => twins.has(one.name) && child.part === layerName(one))) note(`Figma: layer "${child.name}" has no part in the contract`), [...moved.values()].some(({ one }) => holds(child, one)) || tell(look.extra, `${part.name}/${child.name}`, cell);
      // The order of a box's parts is the order their layers stand in. A part with no layer is taken to be in its place, where the others are
      // in theirs. Where they are not, the order cannot be told: a value that leaves a part out is none the contract takes.
      const under = flat.filter((one) => one.parent === part.name);
      const kids = under.filter((one) => layer && layers.has(one.name) && layerName(one) !== "." && holds(layer, layers.get(one.name)!)).map((one) => one.name);
      const place = (name: string) => (layer?.children ?? []).findIndex((child) => holds(child, layers.get(name)!));
      const stand = [...kids].sort((a, b) => place(a) - place(b));
      const gone = under.find((one) => !layers.has(one.name));
      const order = stand.join() === kids.join() ? { value: "auto" } : gone ? { reason: `the order of its layers cannot be told while Figma has no layer "${layerName(gone)}"` } : { value: stand.join(" ") };
      // A part whose layer a drawn variant does not have is not displayed there (0078): a designer deletes a layer where the tool hides it.
      const absent = Boolean(part.parent !== undefined && variant?.layer && !variant.pending && !layer && !twins.has(part.name) && somewhere.has(part.name));
      for (const field of part.fields) {
        // The width a root is shown at is told where the contract is known: a layer's width alone does not say whether it fills (see `decideLook`). Of
        // layers a kit shows one at a time, nothing is said of which drawing each is (0257). One with a bar in its own name is as any other (0550).
        const got: { value?: string; reason?: string; worth?: string } = absent && field === "display" ? { value: "none" } : field === "drawing" && layerName(part).includes(" | ") && !(layer?.part ?? layer?.name)?.includes(" | ") ? {} : whole !== undefined ? { reason: whole } : field === Z_ORDER ? order : field === SHOWN_WIDTH ? { value: "none" } : field === CONTENT && look.untied.has(part.name) ? { reason: UNWRITTEN } : field === CONTENT ? ((words) => ({ value: words === part.part.text ? "auto" : JSON.stringify(words) }))(lined(layer!.characters ?? "", part.part.text)) : field === "drawing" ? (layer!.shape && layer!.svg === undefined ? { reason: "it is hidden in Figma, which gives no shapes for it" } : { value: drawingOf(layer!, part.part.svg) })
          // A circle or a component read as what it is, held against a drawing: that is as large as it stands, in the color it shows (0417).
          : part.kind === "icon" && (layer!.type === "frame" || layer!.instance) && layer!.laidOut && (field === "width" || field === "height") ? { value: px(layer!.laidOut[field === "width" ? 0 : 1]) }
          : part.kind === "icon" && layer!.type === "frame" && field === "color" ? readField(layer!, "background-color", file)
          : field === "color" && layer!.cant.color !== undefined && inkOf(layer!, part.part.svg) !== undefined ? { value: inkOf(layer!, part.part.svg)! }
          : part.kind === "instance" && (field === STATE || field.startsWith("prop:")) ? ((said) => ("value" in said ? said : { reason: said.cant }))(itsOwn(layer!.instance!, part.part, others) ? shownIn(layer!.instance!, field, part.part, others) : { cant: otherKind(layer!, part) })
          : part.kind === "instance" && layer!.instance!.own?.includes(field as "width") ? { value: OWN }
          : part.kind === "instance" && layer!.instance!.fills?.includes(field as "width") ? { value: "fill" }
          // What stands in a slot and hugs nothing is as large as what is given there makes itself (0210).
          : part.kind === "instance" && part.part.slot !== undefined && layer!.hugs?.includes(field as "width") ? (look.stood.set(cellKey(cell), [...(look.stood.get(cellKey(cell)) ?? []), [part.part.slot, field as "width", Number(layer!.values[field])]]), note(`Figma: "${layer!.name}" hugs, and nothing is in it to hug: the set shows it ${layer!.values[field]}px ${field === "width" ? "wide" : "high"}, and code as large as what the slot is given`), { value: OWN })
          // A frame that hugs, with nothing in it but instances that are parts, hugs them: the size it stands at (0080) is for one whose instances nobody reads.
          : layer!.hugs?.includes(field as "width") && flat.some((one) => one.parent === part.name && one.kind === "instance" && layers.has(one.name)) ? { value: "hug" }
          : PAINT.includes(field) && under.some((one) => layerName(one) === ".") ? { value: RESTING[field]! } : readField(layer!, field, file);
        if (field === "drawing" && got.value !== undefined && layer?.svg !== undefined) look.sketched.set(lookAddr(cell, part.name, field), { print: layer.print, edited: layer.edited });
        // One the tool made is held in the words the contract has for it: as code draws it, or as a new component takes it.
        if (field === "drawing" && got.value !== undefined && layer?.drawn !== undefined) look.also.set(lookAddr(cell, part.name, field), shapesOf(plainly(part.part.svg) ? layer.drawn : drawnIn(layer)!.svg));
        // The font's own underline is what a contract that leaves it to the browser gets from a designer, and so is the browser's in pixels (0433): half as far off as the line is thick, where how thick is not taken for the browser's too.
        if (field in PENNED) ((at, thick) => [undefined, "from-font", px(underlineOf(Number(layer?.values.fontSize), look.also.has(at) && told(at, look.facts.get(at), "auto") ? undefined : thick || undefined)[field]!)].indexOf(got.value) > 0 && look.also.set(lookAddr(cell, part.name, field), "auto"))(lookAddr(cell, part.name, UNDERLINE[2]), Number(layer?.values.lineThickness));
        if (field === "line-clamp" && layer?.uncut !== undefined) look.also.set(lookAddr(cell, part.name, field), String(layer.uncut));
        // A side or an underline that follows is one told the color it follows (0585).
        const follows = got.value === "auto" && layer && whole === undefined ? ((SIDE_COLORS as readonly string[]).includes(field) ? "border-color" : field === UNDERLINE[1] ? "color" : undefined) : undefined;
        if (follows) ((tint) => tint.value !== undefined && look.also.set(lookAddr(cell, part.name, field), tint.value))(readField(layer!, follows, file) as { value?: string });
        // A shadow that draws nothing is left out, as in code; a contract that has it keeps it (0245).
        const full = field === "box-shadow" && got.value !== undefined ? shadowsOf(got.value) : undefined;
        const drawn = full && drawnShadows(full);
        if (full && drawn!.length < full.length) {
          look.also.set(lookAddr(cell, part.name, field), got.value!);
          got.value = shadowText(drawn!);
          if (got.worth !== undefined) got.worth = shadowText(shadowsOf(got.worth)!.filter((_, n) => drawn!.includes(full[n]!)));
        }
        if (got.worth !== undefined) look.worth.set(lookAddr(cell, part.name, field), got.worth);
        if (got.value !== undefined) look.facts.set(lookAddr(cell, part.name, field), got.value);
        else if (got.reason !== undefined) look.cant.set(lookAddr(cell, part.name, field), got.reason);
      }
    }
  }
  return look;
}

/** The one operation that draws the look, or none, with what could not be written. */
export interface LookPlan {
  op: LookOp | null;
  problems: string[];
  /** Variables the op makes: token id and its value as text. */
  variables: { id: string; value: string }[];
}

/** What code says a token is worth: as a layer takes it, as text, and as the type of variable that holds it. */
export function worth(token: RawToken | undefined): { raw: Rgba | number | string; text: string; type: "COLOR" | "FLOAT" | "STRING" } | undefined {
  if (!token) return undefined;
  const resolved = token.resolved.trim();
  if (token.type === "color") {
    const rgba = cssColor(resolved);
    return rgba && { raw: rgba, text: color(rgba), type: "COLOR" };
  }
  if (token.type === "family") {
    const name = resolved.split(",")[0]!.trim().replace(/^["']|["']$/g, "");
    return name ? { raw: name, text: name, type: "STRING" } : undefined;
  }
  const n = token.type === "length" ? pxOf(resolved) : resolved === "" ? NaN : Number(resolved);
  return n === undefined || Number.isNaN(n) ? undefined : { raw: n, text: token.type === "length" ? px(n) : String(n), type: "FLOAT" };
}

/** What a token of code's is worth, in the words a contract has for a plain value. Undefined where code has no such token. */
export const tokenText = (tokens: Record<string, RawToken>, id: string): string | undefined => worth(own(tokens, id))?.text;

/** A plain value of the contract as a layer takes it. Undefined when it is not one the field can hold. */
function rawOf(field: string, value: string): RawValue | undefined {
  const [key, kind] = RAW[field]!;
  if (kind === "side") return value === "auto" ? value : colorOf(value);
  if (kind === "color" && value === OWN) return value;
  if (kind === "color") return (key === "fill" || key === "outlineColor") && value === "transparent" ? null : colorOf(value);
  if (kind === "word") return WORDS[field]?.includes(value) || ((BLURS as readonly string[]).includes(field) && (value === "none" || blurOf(value) !== undefined)) ? value : undefined;
  if (kind === "shadow") return shadowsOf(value) ? turnShadows(value) : undefined;
  if (kind === "gradient") return backgroundsOf(value) ? turnBackgrounds(value) : undefined;
  if (kind === "size" && SIZE_WORDS[field]?.includes(value)) return value;
  if (kind === "count") return value === "none" ? value : /^[1-9]\d*$/.test(value) ? Number(value) : undefined;
  if (kind === "number") return value === "" || Number.isNaN(Number(value)) ? undefined : Number(value);
  if (kind === "tracks") return value === "none" ? value : columnsText(value);
  if (kind === "angle") return /^-?[\d.]+deg$/.test(value) ? parseFloat(value) : undefined;
  return kind === "line" && value === "normal" ? value : pxOf(value);
}

type Draft = { part: string; set: Record<string, RawValue>; bind: Record<string, string> };
type How = TokenUse | "plain" | "skip";

/**
 * Plans the one operation that draws what the contract wants: the fields named in `write`, and
 * every part that is not drawn yet in full. What cannot be written comes back as a named problem.
 */
export function planLook(input: {
  anatomy: Anatomy;
  /** The whole look the contract wants, by address (unfolded). */
  contract: Map<string, string>;
  /** The addresses to write. For an undrawn part, all of its fields are written whatever this says. */
  write: Set<string>;
  look: FigmaLook;
  set: FigmaSet;
  file: FigmaFile;
  /** What code knows about each token: its kind and value. Empty when code was not rendered. */
  tokens: Record<string, RawToken>;
  /** The pictures code has, by the hash of their bytes. Left out: none. */
  pictures?: Record<string, { bytes: string }>;
  /** The variable collection new variables go into. Left out: none are made. */
  collection?: string;
  /** Contract prop name to the label of its text or true/false property in Figma. */
  labels: Map<string, string>;
  /** The other contracts, and what each text prop of this one says: for the instances of other components in it (0167). */
  others?: Others;
  words?: (prop: string) => string;
  /** The label of the instance swap of each prop that takes a component (0168), and whether it is a slot of Figma's own (0248). */
  swaps?: Map<string, [label: string, open?: true]>;
  space: Space;
}): LookPlan {
  const { anatomy, contract, write, look, set, file, tokens, collection, labels, others, space } = input;
  const flat = partsOf(anatomy, "figma");
  const byName = new Map(flat.map((part) => [part.name, part]));
  /** The parts whose layer, in the variant being planned, has the part's whole layer name, slashes and all: no path. */
  let [entire, moved] = [new Map<string, string>(), new Map<string, Stray>()];
  const strayed = (part: FlatPart) => (look.take.has(part.name) ? undefined : moved.get(part.name)?.path);
  const pathOf = (part: FlatPart): string[] => strayed(part) ?? (part.parent === undefined ? (part.part.bindings?.figma?.layer?.split("/") ?? []) : [...pathOf(byName.get(part.parent)!), ...(layerName(part) === "." ? [] : entire.has(part.name) ? [entire.get(part.name)!] : layerName(part).split("/"))]);
  const problems: string[] = [];
  const problem = (line: string) => void (problems.includes(line) || problems.push(line));
  const used = new Map<string, TokenUse>();
  const variables: LookPlan["variables"] = [];
  const known = (id: string) => worth(own(tokens, id));

  /** Frames whose way of clipping is put back, though no fact differs: by part, what they have and what they get. */
  const mends = new Map<string, { part: string; have: Clips; way: Clips; cells: string[] }>();
  const ways = new Map<string, How>();
  /** How a token can be written: bound to a variable that is there or is made first, as its plain value, or not at all. */
  const way = (id: string, percent = false): How => {
    let how = ways.get(id);
    if (how !== undefined) return how;
    const value = known(id);
    // One of another kind is not the token's (0152). Of several, the one in the collection the setup names counts (0161).
    const named = file.variables.filter((candidate) => tokenOf(candidate) === id && (!value || candidate.type === value.type));
    const variable = named.find((candidate) => collection !== undefined && candidate.collection === collection) ?? named[0];
    if (variable) how = { id: variable.id };
    else if (!value) how = "skip";
    // A variable that gives a layer its opacity counts from 0 to 100 in Figma.
    else how = collection === undefined ? "plain" : { make: { type: value.type, value: percent && typeof value.raw === "number" ? Number(num(value.raw * 100)) : value.raw, collection } };
    if (how === "skip") problem(`token {${id}} is not in code and has no variable in Figma, so nothing is written for it`);
    if (how === "plain") problem("no variable collection is declared (figma.collection), so new tokens are written as plain values");
    ways.set(id, how);
    return how;
  };
  const bind = (to: Draft, key: string, id: string, how: TokenUse) => {
    to.bind[key] = id;
    if (used.has(id)) return;
    used.set(id, how);
    if ("make" in how) variables.push({ id, value: typeof how.make.value === "number" && how.make.value !== known(id)!.raw ? String(how.make.value) : known(id)!.text });
  };
  /** Puts shadows on a layer whose colors are tokens, some or all: each as its plain color, with its variable beside it (0243). */
  const cast = (to: Draft, text: string) => {
    const list = shadowsOf(text)!.map((one) => ({ ...one, how: one.token === undefined ? ("plain" as const) : way(one.token), hows: Object.entries(one.sized ?? {}).map(([gauge, id]) => [gauge, id, way(id)] as const) }));
    if (list.some((one) => one.how === "skip" || one.hows.some(([, , how]) => how === "skip"))) return;
    const length = (id: string, plain: number) => ((raw) => (typeof raw === "number" ? raw : plain))(known(id)?.raw);
    to.set.shadow = turnShadows(shadowText(list.map(({ token, how: _, hows: __, sized, ...one }) => ({ ...one, ...Object.fromEntries(Object.entries(sized ?? {}).map(([gauge, id]) => [gauge, length(id, one[gauge as Gauge])])), color: token === undefined ? one.color : ((known(token)?.raw as Rgba | undefined) ?? one.color) }))));
    for (const [n, { token, how, hows }] of [...list].reverse().entries()) {
      if (token !== undefined && how !== "plain" && how !== "skip") bind(to, `shadow.${n}`, token, how);
      for (const [gauge, id, how] of hows) if (how !== "plain" && how !== "skip") bind(to, `shadow.${n}.${gauge}`, id, how);
    }
  };
  /** The same for backgrounds with tokens among their colors (0587). */
  const shade = (to: Draft, text: string) => {
    const list = backgroundsOf(text)!.map((one) => ("stops" in one ? { ...one, stops: one.stops.map((stop) => ({ ...stop, how: stop.token === undefined ? ("plain" as const) : way(stop.token) })) } : one));
    if (list.some((one) => "stops" in one && one.stops.some((stop) => stop.how === "skip"))) return;
    to.set.gradient = turnBackgrounds(backgroundText(list.map((one) => ("stops" in one ? { ...one, stops: one.stops.map(({ token, at, color }) => ({ at, color: (token === undefined ? undefined : (known(token)?.raw as Rgba | undefined)) ?? color })) } : one))));
    for (const [n, one] of [...list].reverse().entries()) for (const [m, { token, how }] of "stops" in one ? one.stops.entries() : []) if (token !== undefined && how !== "plain" && how !== "skip") bind(to, `gradient.${n}.${m}`, token, how);
  };
  /** Puts one value on a layer. A token is bound, and set as well when code knows what it is worth. */
  const give = (to: Draft, field: string, value: string) => {
    const [key] = RAW[field]!;
    if (field === "box-shadow" && value.includes("{")) return cast(to, value);
    if (field === "background-image" && tokensIn(value).length && backgroundsOf(value)) return shade(to, value);
    const how = isToken(value) ? way(tokenId(value), field === "opacity") : "plain";
    const raw = isToken(value) ? known(tokenId(value))?.raw : rawOf(field, value);
    if (how === "skip") return;
    if (raw !== undefined) to.set[key] = raw;
    else if (!isToken(value)) problem(`${to.part}: "${value}" is not a value Figma can take for ${field}`);
    if (how !== "plain") bind(to, key, tokenId(value), how);
  };
  /** A border's widths, its colors and its style go together, as one stroke: no width on any side is no stroke at all. */
  const border = (to: Draft, widths: (string | undefined)[], edge: (string | undefined)[]) => {
    if (widths.every((width) => width === "0px")) return void (to.set.stroke = null);
    // One gradient draws sides of different colors, down the frame or across it. Sides that differ both ways are not written.
    const tints = SIDE_COLORS.map((_, side) => (widths[side] === "0px" ? undefined : edge[side + 1] === undefined || edge[side + 1] === "auto" ? (edge[0] ?? "") : edge[side + 1]));
    if (!bandsOf(tints)) return problem(`${to.part}: Figma cannot draw a border that differs in color from left to right, and from top to bottom too`);
    widths.forEach((width, side) => width !== undefined && give(to, WIDTHS[side]!, width));
    EDGE.forEach((field, i) => edge[i] !== undefined && give(to, field, edge[i]!));
  };
  /** A font's family, weight and slant go together: Figma takes a family with one of the styles it comes in, and an italic is a style. */
  const font = (to: Draft, family: string | undefined, weight: string | undefined, slant: string | undefined, along = "normal") => {
    if (family === undefined) return;
    const token = isToken(family) ? tokenId(family) : undefined;
    const how = token === undefined ? "plain" : way(token);
    if (how === "skip") return;
    const name = token === undefined ? family : known(token)?.text;
    const styles = (name === undefined ? undefined : own(file.fonts, name)) ?? [];
    if (name === undefined || !styles.length) return problem(`"${name ?? family}" is not a font this Figma file can use. Name the family Figma draws in its place in the setup file (figma.fonts)`);
    const italic = slant === "italic";
    to.set.fontFamily = name;
    to.set.fontStyle = italic && styles.includes("Italic") ? "Italic" : styles.includes("Regular") ? "Regular" : styles[0]!;
    if (how !== "plain") bind(to, "fontFamily", token!, how);
    const axes = axesOf(along), lacks = Object.keys(axes).filter((axis) => !styles.includes(axis));
    if (lacks.length) problem(`${name} does not move along ${lacks.join(", ")} in this Figma file: name in figma.fonts a family that does`);
    // A font is written whole: with no word on its axes it has none (0443).
    const moves = Object.entries(axes).filter(([axis]) => !lacks.includes(axis));
    if (moves.length) to.set.fontAxes = axesText(Object.fromEntries(moves));
    if (weight === undefined) return;
    const id = isToken(weight) ? tokenId(weight) : undefined;
    const bound = id === undefined ? "plain" : way(id);
    if (bound === "skip") return;
    // A weight code does not know (a token only Figma has) is bound, and keeps the style set above.
    const n = id === undefined ? Number(weight) : known(id)?.raw;
    const [upright, style] = typeof n === "number" ? [styleFor(n, styles), styleFor(n, styles, italic)] : [];
    const below = typeof n === "number" && upright === undefined && styles.includes(AXIS) ? WEIGHTS.filter(([at]) => at < n).reverse().map(([at]) => styleFor(at, styles)).find(Boolean) ?? styleFor(400, styles) : undefined;
    if (below) Object.assign(to.set, { fontStyle: below, fontWeight: n });
    else if (typeof n === "number" && upright === undefined) return problem(`${name} has no style for weight ${id === undefined ? weight : n} in this Figma file: name in figma.fonts a family Figma has at that weight, or one with a weight axis`);
    // A family with no italic for the weight leaves the text upright.
    if (italic && upright !== undefined && style === undefined) problem(`${name} has no italic style for weight ${n} in this Figma file`);
    if (upright !== undefined) to.set.fontStyle = style ?? upright;
    if (bound !== "plain") bind(to, "fontWeight", id!, bound);
  };
  const label = (part: FlatPart, prop: string): string | undefined => {
    if (!labels.has(prop)) problem(`${part.name}: Figma has no property for ${prop} yet`);
    return labels.get(prop);
  };

  /** What to write to one part's layer in one combination. Undefined when there is nothing: a write that sets nothing on a drawn layer is left out. */
  const layerFor = (cell: Cell, part: FlatPart, there: boolean, has: (name: string) => boolean): LayerWrite | undefined => {
    // A drawing that is to be another is made again, and every field of it written (0139).
    const again = there && part.kind === "icon" && write.has(lookAddr(cell, part.name, "drawing"));
    // One whose element stands in another box now is taken there, and written whole: another frame gives its sizes another meaning (0472).
    const from = (one: FlatPart) => (look.take.has(one.name) ? moved.get(one.name)?.path : undefined);
    // One that was hidden and shows from now on has what it had when it was hidden, which is nobody's word (0419): it is written whole, with what is in it.
    const woken = (one?: FlatPart): boolean => one !== undefined && ((at) => (write.has(at) && contract.get(at) === "shown") || woken(flat.find((up) => up.name === one.parent)))(lookAddr(cell, one.name, "display"));
    const full = again || from(part) !== undefined || look.undrawn.has(partKey(cell, part.name)) || (there && woken(part));
    const told = (field: string) => write.has(lookAddr(cell, part.name, field));
    // Lines of the frame's own border that are read as inner shadows go as soon as it is given a border, so the shadows are written then too (0554).
    const wanted = (field: string) => full || told(field) || (field === "box-shadow" && look.own.get(partKey(cell, part.name)) === field && [...WIDTHS, ...EDGE].some(told));
    // Of a pair, the half that is not written stays as Figma has it (it may be a conflict), and so does a half the contract does not speak of.
    const value = (field: string, pair = false) => {
      const [mine, now] = [contract.get(lookAddr(cell, part.name, field)), pair ? look.facts.get(lookAddr(cell, part.name, field)) : undefined];
      return wanted(field) ? (mine ?? now) : (now ?? mine);
    };
    const to: Draft = { part: part.name, set: {}, bind: {} };
    const out: LayerWrite = { path: pathOf(part), ...(from(part) && { from: from(part)! }), ...(look.own.has(partKey(cell, part.name)) && { own: true as const }) };
    if (part.kind === "instance") {
      const other = others?.contracts.get(part.part.component!);
      const of = other?.bindings.figma?.nodeId;
      if (!other || of === undefined) return problem(`${part.name}: ${other?.name ?? `"${part.part.component}"`} has no set in Figma yet, so no instance of it is drawn`), undefined;
      const told = new Map(part.fields.filter((field) => (field === STATE || field.startsWith("prop:")) && wanted(field)).flatMap((field) => ((one) => (one === undefined ? [] : [[field, one] as const]))(value(field))));
      const { properties, swaps, lost } = propertiesFor(part.part, told, full ? (input.words ?? ((prop) => prop)) : undefined, other, others!);
      for (const line of lost) problem(`${part.name}: ${line}`);
      if (full || Object.keys(properties).length || Object.keys(swaps).length) out.instance = { of, properties, ...(Object.keys(swaps).length ? { swaps } : {}) };
    }
    for (const field of part.fields) {
      if (field === STATE || field.startsWith("prop:")) continue;
      if (field === WIDTHS[0]) {
        if ([...WIDTHS, ...EDGE].some(wanted)) border(to, WIDTHS.map((width) => value(width, true)), EDGE.map((field) => value(field, true)));
      } else if (field === OUTLINE[0]) {
        // An outline is one layer in Figma, so its width, color and distance are written together.
        // Its dashes are written where they are asked for or are no solid line (0403).
        if (OUTLINE.some(wanted)) for (const one of OUTLINE) if (value(one, true) !== undefined && (one !== "outline-style" || wanted(one) || value(one, true) !== "solid")) give(to, one, value(one, true)!);
      } else if (field === "text-decoration-line" && value(field, true) === "underline") {
        // An underline goes with how it is drawn (0433). What the contract leaves to the browser the plugin draws in pixels, for the size the text has there. What Figma can't say of it, as where one word has a line of its own, is left as it is.
        if ([field, "font-size", ...UNDERLINE].some(wanted)) for (const one of [field, ...UNDERLINE]) if (full || [undefined, UNWRITTEN].includes(look.cant.get(lookAddr(cell, part.name, one)))) give(to, one, value(one, true) ?? RESTING[one]!);
      } else if (field === "overflow") {
        // How a frame clips goes with its outline: one that clips and has an outline is clipped by the mask, so that the outline is not cut off.
        // So is one with a drop shadow and no fill, whose shadow Figma draws on a rectangle in it alone (0221).
        const [clips, ring, have] = [value(field, true), value(OUTLINE[0], true), look.clips.get(partKey(cell, part.name))];
        const bare = ["background-color", "background-image"].every((one) => /^(transparent|none)?$/.test(value(one, true) ?? "")) && (shadowsOf(value("box-shadow", true) ?? "none") ?? []).some((one) => !one.inset && one.color.a > 0);
        const way = clips === undefined ? undefined : clips !== "hidden" ? "visible" : (ring !== undefined && ring !== "0px") || bare ? "mask" : "content";
        const written = wanted(field) || wanted(OUTLINE[0]) || (bare && ["background-color", "background-image", "box-shadow"].some(wanted));
        // Figma and the contract agree that it clips, and it clips another way: that is put back, and said.
        const off = have !== undefined && way !== undefined && way !== "visible" && have !== way;
        if (way !== undefined && (written || off)) to.set.clip = way;
        if (off && !written) {
          const key = JSON.stringify([part.name, have, way]);
          mends.set(key, { part: part.name, have, way, cells: [...(mends.get(key)?.cells ?? []), cellKey(cell)] });
        }
      } else if (field === Z_ORDER) {
        // The layers are put in their order when the contract's order is to be written, and when one of them is made: a new layer starts at its part's own place.
        const kids = flat.filter((one) => one.parent === part.name && layerName(one) !== "." && strayed(one) === undefined);
        const order = value(field);
        const names = order === undefined || order === "auto" ? kids : order.split(" ").flatMap((name) => kids.find((one) => one.name === name) ?? []);
        // A part that has no layer and gets none (0078) is in no order.
        const due = (one: FlatPart) => look.undrawn.has(partKey(cell, one.name));
        if (kids.length > 1 && order !== undefined && (wanted(field) || kids.some((one) => from(one) || (!has(one.name) && due(one))))) out.order = names.filter((one) => has(one.name) || due(one)).map(layerName);
      } else if (field === SHOWN_WIDTH) {
        // Only on the root, where it fills (0050): its frame is drawn at that width, so this is written after the width. With none the frame hugs, as "fill" has it.
        const at = value(field);
        if (part.parent === undefined && wanted(field) && at !== undefined && value("width") === "fill") give(to, at === "none" ? "width" : field, at === "none" ? "fill" : at);
      } else if (field === INSETS[0]) {
        // Where a layer stands is told by its four sides together.
        if (INSETS.some(wanted)) for (const one of INSETS) if (value(one, true) !== undefined) give(to, one, value(one, true)!);
      } else if (field === "display" && part.parent === undefined) {
        // A variant's own frame is the variant. Figma has no way to hide it in one variant, so nothing is written: it stays shown, and the
        // comparison says so (0070).
      } else if (field === "gap" && wanted("justify-content") && !look.facts.has(lookAddr(cell, part.name, field))) {
        // Figma has no gap to tell while it shares out the room itself. A write that ends that says the gap too, or the frame comes out with none (0171).
        if (value(field) !== undefined) give(to, field, value(field)!);
      } else if (["flex-direction", "gap", "row-gap", COLUMNS].includes(field) && (wanted(COLUMNS) || (wanted("flex-direction") && value(COLUMNS, true) !== undefined && value(COLUMNS, true) !== "none"))) {
        // A frame becomes a grid, or ends being one, with the room between its columns and rows in the same write (0182).
        if (value(field, true) !== undefined) give(to, field, value(field, true)!);
      } else if (field === "font-family") {
        if (wanted(field) || wanted("font-weight") || wanted("font-style") || wanted(FONT_AXES)) font(to, value(field, true), value("font-weight", true), value("font-style", true), value(FONT_AXES, true));
      } else if (!(EDGE as readonly string[]).includes(field) && !isWidth(field) && ![...OUTLINE, ...INSETS, ...UNDERLINE].includes(field as never) && field !== "font-weight" && field !== "font-style" && field !== FONT_AXES && field !== "drawing" && field !== CONTENT && wanted(field) && value(field) !== undefined) give(to, field, value(field)!);
    }
    // A layer the contract hides in this combination is hidden whatever its property says, so it has none there (0236).
    const anew = look.untied.has(part.name);
    const visible = !(full || anew || wanted("display")) || value("display") === "none" || alwaysShown(part.part, cell.values) ? undefined : part.part.visible;
    const visibleProperty = visible ? label(part, visible.prop) : undefined;
    if (visibleProperty !== undefined) out.visibleProperty = visibleProperty;
    const { text } = part.part;
    if (typeof text === "string" && (anew || wanted(CONTENT))) out.characters = quoted(value(CONTENT)) ?? text;
    const textProperty = (full || anew) && typeof text === "object" ? label(part, text.prop) : undefined;
    if (textProperty !== undefined) out.textProperty = textProperty;
    // One that is shown always now, or says words of its own, lets go of the property it was tied to (0472).
    if (anew && !part.part.visible) out.visibleProperty = null;
    if (anew && typeof text === "string") out.textProperty = null;
    if (full) {
      const siblings = part.parent === undefined ? undefined : Object.keys(byName.get(part.parent)!.part.parts ?? {});
      if ((!there || again) && siblings) out.make = { type: LAYER_OF[part.kind], index: siblings.indexOf(part.name) };
      if ((!there || again) && part.part.svg !== undefined) out.svg = ((other) => (other === undefined || other === "auto" ? part.part.svg : other))(contract.get(lookAddr(cell, part.name, "drawing")));
      // An instance a swap decides is the same component in every variant: one whose options change with this one's has no swap (0168).
      const swap = input.swaps?.get(part.part.slot ?? "");
      const still = part.fields.every((field) => !field.startsWith("prop:") || new Set(cells(space).map((one) => contract.get(lookAddr(one, part.name, field)))).size < 2);
      if (swap !== undefined && still) Object.assign(out, { swapProperty: swap[0] }, swap[1] && value("position", true) !== "absolute" && { open: true });
    }
    if (Object.keys(to.set).length) out.set = to.set;
    if (Object.keys(to.bind).length) out.bind = to.bind;
    return full || out.set || out.bind || out.order || out.instance || out.characters !== undefined || out.textProperty !== undefined || out.visibleProperty !== undefined ? out : undefined;
  };

  const variants: LookOp["variants"] = [];
  for (const variant of set.variants) {
    // A part whose layer has a copy beside it is not made again, and nothing is written to it: which of the two would take it is not known.
    const { found, twins, moved: strays } = layersOf(variant.layer, flat, look.had);
    moved = strays;
    const there = (name: string) => found.has(name) || twins.has(name);
    // Several combinations can share a variant. It is written from the first that has something to write.
    for (const cell of cells(space)) {
      if (look.nodes.get(cellKey(cell)) !== variant.nodeId) continue;
      // A look is written only to a layer of its part's kind: a box to a frame, a text to a text, a drawing to a drawing the tool made. What the
      // reader calls can't compare is not written, in a new variant either: a frame that stands for a drawing would be filled with its color.
      const odd = (part: FlatPart) => found.has(part.name) && !ofKind(found.get(part.name)!, part, others);
      // It is said where something was to be written to it: in a variant that is still to be drawn, or for a field that is to change.
      const due = (part: FlatPart) => look.undrawn.has(partKey(cell, part.name)) || part.fields.some((field) => write.has(lookAddr(cell, part.name, field)));
      for (const part of flat.filter((one) => odd(one) && due(one))) problem(`${part.name}: ${otherKind(found.get(part.name)!, part)}, so nothing is written to it`);
      entire = new Map(flat.flatMap((part) => ((layer): [string, string][] => !layer ? [] : layerName(part).includes(" | ") ? [[part.name, layer.name]] : layer.part === layerName(part) || layer.name === layerName(part).replace(/\[\d+\]$/, "") || layer.name === layerName(part) ? [[part.name, layerName(part)]] : [])(found.get(part.name))));
      // A rectangle is read as a box, and nothing is written to one (0079).
      // An instance that shows one color is a drawing too (0082), and takes what an instance takes where its part is a component (0169).
      const shape = (part: FlatPart) => ((layer) => layer?.shape === true && !(part.kind === "instance" && layer.instance))(found.get(part.name));
      for (const part of flat.filter((one) => shape(one) && due(one))) problem(`${part.name}: its layer in Figma is a shape, and the tool writes to frames and texts only. Change it in Figma by hand`);
      // No layer is made at a path (0059), nor under one that is not there.
      const lost = (part: FlatPart): boolean => !found.has(part.name) && (part.parent === undefined ? part.part.bindings?.figma?.layer !== undefined : /\/| \| /.test(layerName(part)) || lost(byName.get(part.parent)!));
      for (const part of flat.filter((one) => lost(one) && due(one) && (layerName(one).includes("/") || one.parent === undefined))) problem(`${part.name}: its layer is named by a path ("${layerName(part)}"), and the tool makes no layer at a path. Draw it in Figma first`);
      // A copy that is not drawn yet has the drawing of the variant it was made from. Where its own is another, it is made as if there were none (0492).
      const borrowed = (part: FlatPart) => part.kind === "icon" && found.has(part.name) && look.undrawn.has(partKey(cell, part.name)) && !sameShapes(drawingOf(found.get(part.name)!, part.part.svg), contract.get(lookAddr(cell, part.name, "drawing")) ?? "auto");
      const layers = flat.flatMap((part) => (twins.has(part.name) || odd(part) || shape(part) || lost(part) ? [] : (layerFor(cell, part, there(part.name) && !borrowed(part), there) ?? [])));
      if (!layers.length) continue;
      variants.push({ nodeId: variant.nodeId, layers });
      break;
    }
  }
  // The bytes of every picture a layer is given go along, where code has them.
  const shown = variants.flatMap((variant) => variant.layers).flatMap((layer) => [...String(layer.set?.gradient ?? "").matchAll(/url\(#([0-9a-f]{40})\)/g)].map((hit) => hit[1]!));
  const sent = Object.fromEntries([...new Set(shown)].flatMap((hash) => (input.pictures?.[hash]?.bytes ? [[hash, input.pictures[hash]!.bytes]] : [])));
  const said = [...mends.values()].map((mend) => `change how ${mend.part} clips from ${WAYS[mend.have]} to ${WAYS[mend.way]} (${cover(mend.cells, space)})`);
  return { op: variants.length ? { op: "look", tokens: Object.fromEntries(used), variants, ...(Object.keys(sent).length ? { pictures: sent } : {}), ...(said.length ? { mends: said } : {}) } : null, problems, variables };
}

/** The options of one prop whose every variant shows a layer with no property on it, where those are all the variants that do (0216, 0232). */
function alwaysIn(set: FigmaSet, names: FigmaNames, layerIn: (variant: FigmaSet["variants"][number]) => RawLayer | undefined): Record<string, string[]> | undefined {
  const there = set.variants.flatMap((variant) => ((layer) => (layer ? [{ variant, bare: layer.visibleProperty === undefined && layer.values.display !== "none" }] : []))(layerIn(variant)));
  for (const [prop, { label, options }] of there.some((one) => one.bare) ? names.axes : []) {
    const having = (option: string) => there.filter((one) => one.variant.values[label] === options.get(option));
    const all = [...options.keys()].filter((option) => having(option).length > 0 && having(option).every((one) => one.bare));
    if (prop !== STATE_AXIS && all.length && there.every((one) => !one.bare || all.some((option) => having(option).includes(one)))) return { [prop]: all };
  }
  return undefined;
}

/**
 * The parts of a set that has no contract yet, proposed from the layers of its default variant, in their order. A frame is a box and a
 * text is a text: one linked to a text property shows that prop, any other has its words. A layer a true/false property shows gets
 * `visible`. A layer gets a part only where the tool can keep it in step: it is a frame or a text, and it is that in every variant that has it.
 * `left` names the layers that got none, each with why; `count` is how many layers that leaves out, with what is in them, out of `total`.
 * A layer only other variants have gets its part from the first variant that has it (0078), where that puts it (0213); `more` names those that got none.
 */
export function proposeFromFigma(given: FigmaSet, names: FigmaNames, others?: Others): { anatomy: Anatomy; left: string[]; count: number; total: number; more: string[]; swaps: Map<string, { slot: string; swap: string; open?: true }>; lent: Prop[] } {
  // A straight line is a box in a new contract (0557).
  const plain = (layer: RawLayer): RawLayer => layer.box ?? { ...layer, children: layer.children.map(plain) };
  const set = { ...given, variants: given.variants.map((variant) => ({ ...variant, ...(variant.layer && { layer: plain(variant.layer) }) })) };
  const first = set.variants.find((variant) => variant.nodeId === set.defaultNodeId) ?? set.variants[0];
  const variants = set.variants.filter((variant) => variant !== first);
  const propOf = (label: string | undefined): string | undefined => (label === undefined ? undefined : [...names.props].find(([, prop]) => prop.label === label)?.[0]);
  const size = (layer: RawLayer): number => 1 + layer.children.reduce((sum, child) => sum + size(child), 0);
  const used = new Set(["root"]);
  const out = { left: [] as string[], count: 0, total: first?.layer ? size(first.layer) - 1 : 0, more: [] as string[], swaps: new Map<string, { slot: string; swap: string; open?: true }>(), lent: [] as Prop[] };
  const under = (layer: RawLayer, path: string[], extra = false, by?: string): Record<string, Part> => {
    const parts: Record<string, Part> = {};
    const kids = layer.children.map((child): [RawLayer[], RawLayer, boolean] => [layer.children, child, extra]);
    for (const variant of variants) {
      const beside = path.reduce<RawLayer | undefined>((found, name) => found && pick(found.children, name), variant.layer)?.children ?? [];
      const has = (child: RawLayer) => kids.findIndex(([all, one]) => nameAmong(all, one) === nameAmong(beside, child));
      // It stands before the first layer after it that has a part already (0213).
      beside.forEach((child, at) => {
        if (has(child) < 0) kids.splice(beside.slice(at + 1).map(has).find((place) => place >= 0) ?? kids.length, 0, [beside, child, true]);
      });
    }
    for (const [siblings, child, late] of kids) {
      const at = siblings.indexOf(child);
      // The name the reader will find this layer under: its mark where that counts, else its own name. Neither: the reader would take another layer.
      const key = [child.part, nameAmong(siblings, child)].find((name) => name !== undefined && pick(siblings, name) === child);
      const here = [...path, key ?? child.name];
      // A variant that does not have the layer does not display the part (0078). One that has it as another kind of layer cannot be kept in step.
      const elsewhere = variants.map((variant) => here.reduce<RawLayer | undefined>((found, name) => found && pick(found.children, name), variant.layer));
      const same = elsewhere.every((layer) => [undefined, child.type].includes(layer?.type));
      // One that is another component in some variants, and shows one color in each, is a drawing that changes (0417).
      const its = child.instance && partOfInstance(child.instance, others);
      const made = its && !(child.type === "icon" && elsewhere.some((layer) => layer?.type === "icon" && layer.instance?.of !== child.instance!.of)) ? its : undefined;
      // Its markup is what it has in the first variant that says it: Figma gives none for a layer that is hidden.
      const markup = made || child.type !== "icon" ? undefined : [child, ...elsewhere].flatMap((layer) => (layer && drawnIn(layer)?.svg) || [])[0];
      const why =
        made && key !== undefined ? (elsewhere.every((layer) => layer === undefined || layer.instance?.of === child.instance!.of) ? undefined : "it is an instance of another component in some variants")
        : child.type === "icon" && markup === undefined ? (child.shape ? "it is a drawing that is hidden in every variant, and Figma gives no shapes for it" : "it is a drawing the tool drew before it kept what it was made from")
        : child.type === "other" ? "it is not a frame, a text or a drawing the tool can read"
        : key === undefined && siblings.findIndex((one) => one.name === child.name) !== at ? "another layer beside it has its name"
        : key === undefined ? "the tool's mark for its name is on another layer beside it, so it would not be read"
        : !same ? "it is another kind of layer in some variants"
        : child.type === "text" && propOf(child.textProperty) === undefined && !child.characters ? "it is a text with no words" : undefined;
      if (why !== undefined) {
        (late ? out.more : out.left).push(`"${child.name}" (${why})`);
        if (!late) out.count += size(child);
        continue;
      }
      // A name of digits alone would come first in the contract, whatever its place in the layer, and no class begins with one (0550).
      let name = (words(key!).join("-") || "part").replace(/^(?=\d)/, "part-");
      for (let n = 2, plain = name; used.has(name); n++) name = `${plain}-${n}`;
      used.add(name);
      const [shows, visible] = [propOf(child.textProperty), propOf(child.visibleProperty)];
      const always = visible === undefined ? undefined : alwaysIn(set, names, (variant) => here.reduce<RawLayer | undefined>((found, name) => found && pick(found.children, name), variant.layer));
      const head = { ...(visible === undefined ? {} : { visible: { prop: visible, ...(always && { always }) } }), ...(name === key ? {} : { bindings: { figma: { layer: key! } } }) };
      const inside = child.type === "frame" ? under(child, here, late, visible ?? by) : {};
      // One with a swap on it is what a prop of this component is given (0168): the one that shows it, or the box it is in.
      // One nothing shows or hides is always given: the prop is the swap's own (0196).
      const slot = made && child.swapProperty !== undefined ? (visible ?? by ?? toPropName(child.swapProperty, others!.naming.labelCase)) : undefined;
      if (slot !== undefined) out.swaps.set(slot, { slot: made!.component!, swap: child.swapProperty!, ...(child.open && { open: true as const }) });
      // The words of one that a designer exposed are a text of this component's, kept in code: in Figma they are the instance's own property (0559).
      const texts = Object.entries(made?.texts ?? {}).map(([prop, said]): [string, string | { prop: string }] => {
        if (given.made || slot !== undefined || !child.instance!.exposed?.includes(labelIn(made!, prop, others)!)) return [prop, said];
        let mine = toPropName(`${name} ${prop}`, "title");
        // A slot that gets its name from its swap can come after it, so every property's own name is taken.
        for (let n = 2, plain = mine; [...names.props.keys(), ...names.axes.keys(), ...given.properties.map((one) => toPropName(one.name, others!.naming.labelCase)), ...out.lent.map((one) => one.name)].includes(mine); n++) mine = `${plain}${n}`;
        out.lent.push({ name: mine, type: "text", default: said as string, only: "code" });
        return [prop, { prop: mine }];
      });
      // A drawing a designer made comes with its markup (0082).
      parts[name] = made ? { ...made, ...(texts.length && { texts: Object.fromEntries(texts) }), ...(slot === undefined ? {} : { slot }), ...head } : child.type === "text" ? { text: shows === undefined ? lined(child.characters!) : { prop: shows }, ...head } : markup !== undefined ? { svg: markup, ...head } : { ...head, ...(Object.keys(inside).length ? { parts: inside } : {}) };
    }
    return parts;
  };
  const parts = first?.layer ? under(first.layer, []) : {};
  return { anatomy: { root: Object.keys(parts).length ? { parts } : {} }, ...out };
}
