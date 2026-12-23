// The one writer of a new component's stylesheet. What a contract's look is as CSS is worked out one combination at a time: a part that fills is said in
// one way where its box is a row and in another where it is a column. The properties are then folded into rules as a contract's values are (0423), so
// each combination has what was worked out for it, and nothing an earlier rule said is left over.
import { existsSync } from "node:fs";
import path from "node:path";
import { BLURS, blurOf, CONTENT, FONT_AXES, axesOf, axesText, UNDERLINE, COLUMNS, GENERIC_FAMILY, INSETS, OWN, PICTURED, REST, RESTING, SIDE_COLORS, WIDTHS, WORDS, Z_ORDER, alwaysShown, backgroundsOf, quoted, canon, capital, cells, color, colorOf, columnsText, inkedIn, isSwitch, isToken, lookAddr, matches, optionsOf, ownValue, rulesOf, settle, shadowsOf, shapesOf, spaceOf, tokenId, valueAt, words } from "@dsc/core";
import type { Cell, Contract, Others, Part } from "@dsc/core";
import { inside } from "../config";

/** The name a component the tool writes goes by, and the mark on its elements. */
export const scopeOf = (contract: Contract): string => words(contract.name).map(capital).join("");
/** The drawing a component is nothing but (0195): the one part in its root, always there and as large as it. Its svg is then the component's own element, as a person writes an icon. */
export function onlyDrawing(contract: Contract): string | undefined {
  const [[name, part] = [], more] = Object.entries(contract.anatomy?.root?.parts ?? {});
  const { styles, when } = rulesOf(contract);
  const fills = name !== undefined && ["width", "height"].every((field) => styles[name]?.[field] === "fill" && !when.some((rule) => rule.set[name]?.[field] !== undefined));
  return part?.svg !== undefined && !part.visible && !more && fills ? name : undefined;
}

const PAINTED = / ((?:fill|stroke|stop)(?:-color|-opacity|-width)?|opacity)="([^"]*)"/g;
/** The paint of each shape of a drawing, by the way to it from the `svg` element as a selector, and the property. */
function paintsOf(markup: string): Map<string, string> {
  const [at, out] = [[0], new Map<string, string>()];
  for (const [, ends, attrs, alone] of markup.matchAll(/<(\/?)[\w:-]+((?:\s+[\w:-]+="[^"]*")*)\s*(\/?)>/g)) {
    if (ends) at.pop();
    else {
      at[at.length - 1]! += 1;
      const way = at.slice(1).map((n) => `>:nth-child(${n})`).join("");
      for (const [, prop, value] of attrs!.matchAll(PAINTED)) out.set(`${way && `${way} `}${prop}`, value!);
      if (!alone) at.push(0);
    }
  }
  return out;
}
/**
 * The paint of a part's drawing where a state changes it, and changes nothing else of the drawing (0463). A component is not told its state, so the
 * stylesheet says it: each property under the shape it is of, with its value in each drawing the part has. Undefined: no state does, or it changes more.
 */
export function repainted(contract: Contract, name: string, { svg }: Part): Map<string, (drawing: string) => string> | undefined {
  const { styles, when } = rulesOf(contract), by = when.filter((rule) => rule.set[name]?.drawing != null);
  if (svg === undefined || !by.some((rule) => rule.if.state !== undefined)) return undefined;
  const all = new Map(["auto", styles[name]?.drawing ?? "auto", ...by.map((rule) => rule.set[name]!.drawing!)].map((one) => [canon(one), one === "auto" ? svg : one]));
  if (new Set([...all.values()].map((one) => shapesOf(one).replace(PAINTED, ""))).size > 1) return undefined;
  const paints = new Map([...all].map(([drawing, markup]) => [drawing, paintsOf(markup)]));
  const some = [...new Set([...paints.values()].flatMap((one) => [...one.keys()]))].filter((key) => new Set([...paints.values()].map((one) => one.get(key))).size > 1);
  return new Map(some.map((key) => [key, (drawing) => paints.get(drawing)?.get(key) ?? (/(^| )opacity$/.test(key) ? "1" : "inherit")]));
}

/** The fields the writer can write: the CSS property has the field's own name and takes the contract's value as it is. */
const WRITES = new Set([
  "flex-direction", "justify-content", "align-items", "gap", "flex-wrap", "row-gap", "padding-top", "padding-right", "padding-bottom", "padding-left", "min-width", "min-height", "max-width", "max-height",
  "background-color", "border-top-width", "border-right-width", "border-bottom-width", "border-left-width", "border-color", "border-style", "border-top-color", "border-right-color", "border-bottom-color", "border-left-color",
  "border-top-left-radius", "border-top-right-radius", "border-bottom-right-radius", "border-bottom-left-radius", "outline-width", "outline-style", "outline-color", "outline-offset", "overflow", ...BLURS, "opacity", "rotate",
  "color", "font-family", "font-size", "font-weight", "font-style", FONT_AXES, "line-height", "letter-spacing", "text-transform", "text-decoration-line", ...UNDERLINE, "text-align", "text-box", "display",
]);
/** A token's custom property as a stylesheet names it: what is no letter in the name has a backslash before it (0427, 0550). Undefined: it has a sign that ends a declaration, a rule or a text. */
export const propertyOf = (id: string): string | undefined => (/^[^\0- \x7f{};"'\\]+$/.test(id) ? `--${id.replace(/[^\w\p{L}\p{M}\p{N}\u{10000}-\u{10ffff}-]/gu, "\\$&")}` : undefined);
/** One browser's own word for the system's font (0229). In quotes it is a font of that name, which no machine has. */
const SYSTEM_FAMILY = /^(-[a-z][\w-]*|BlinkMacSystemFont)$/;
/** What stands behind a family where a machine or a browser lacks it: the browser's own choice has serifs (0446), and each browser knows the system's font by another word. One with letters of one width is told by a word of its name; a few others start with `mono` too (Monotype, Monoton). */
const behind = (family: string): string =>
  family === "-apple-system" ? ", BlinkMacSystemFont, system-ui, sans-serif" : family === "ui-serif" ? ", serif" : /^("|ui-)/.test(family) && words(family).some((word) => /mono$|^(mono(?!type|ton|maniac|makh|line)|courier)|^(code|consolas|console|inconsolata|menlo|monaco)$/.test(word)) ? ", monospace"
  : /^(BlinkMacSystemFont|ui-sans-serif|ui-rounded|-)/.test(family) ? ", system-ui, sans-serif" : /^("|system-ui)/.test(family) ? ", sans-serif" : "";
/** What a token is declared as that is worth this on a field (0077, 0483). A family has what stands behind it with it: where a component names the token there is no other place for that. */
export const tokenValue = (field: string, said: string): string | undefined => ((css) => css && (field === "font-family" && !isToken(said) ? css + behind(css) : css))(cssValue(field, said));
/** A contract's value as a stylesheet says it. Undefined: not one the writer can write for that field. */
export function cssValue(field: string, said: string): string | undefined {
  // The value in the one form the contract's check and the comparison read it in. Every value below is built from that form, never passed
  // on as it was written: no line goes into a stylesheet that a browser's parser would drop.
  const value = canon(said);
  // A token is written as var(--name), where its name is a name.
  if (isToken(value)) return ((name) => name && `var(${name})`)(propertyOf(tokenId(value)));
  if (field === "line-height" && value === "normal") return value;
  if (field === FONT_AXES) return axesText(axesOf(value)) === value ? value : undefined;
  if ((BLURS as readonly string[]).includes(field)) return value === "none" || blurOf(value) ? value : undefined;
  // The font's own place for an underline is said by another property.
  if ((UNDERLINE as readonly string[]).includes(field) && (value === "auto" || value === "from-font")) return field === "text-decoration-color" ? "currentcolor" : field === "text-underline-offset" && value !== "auto" ? undefined : value;
  // A part that is not displayed. "shown" over an earlier "none" is not written: which display the element had is not known here.
  if (field === "display") return value === "none" ? "none" : undefined;
  if (WORDS[field]) return WORDS[field].includes(value) ? value : undefined;
  // A generic family is the keyword it is. In quotes it would be a font of that name, which no machine has. A named font is a string.
  if (field === "font-family") return GENERIC_FAMILY.test(value) || SYSTEM_FAMILY.test(value) ? value : cssString(value.replace(/^"(.*)"$/, "$1"));
  const tint = colorOf(value);
  if (tint) return tint.a === 0 ? "transparent" : tint.a === 1 ? color(tint) : `rgb(${tint.r} ${tint.g} ${tint.b} / ${Math.round(tint.a * 100)}%)`;
  return /^-?\d+(\.\d+)?(px)?$/.test(value) || (field === "rotate" && /^-?[\d.]+deg$/.test(value)) || (value === "none" && field.startsWith("max-")) ? value : undefined;
}
/** A value as a stylesheet says it for every one of these fields alike (0088): a token, or a value of fields whose property takes it as it is. */
export function written(fields: string[], value: string): string | undefined {
  const length = (field: string) => /px$/.test(value) && ["width", "height", ...INSETS].includes(field);
  const all = new Set(fields.map((field) => (isToken(canon(value)) || WRITES.has(field) || length(field) ? cssValue(field, value) : undefined)));
  return all.size === 1 ? [...all][0] : undefined;
}
/** Two lists of shadows or of gradients that differ in colors and lengths alone, piece by piece as a stylesheet says them (0587). None where something else differs. */
export function piecesOf(from: string, to: string): { from: string; to: string }[] {
  const [has = [], wins = []] = [from, to].map((value): string[] => value.match(/\{[^{}]+\}|[^\s,()]+|[\s,()]+/g) ?? []);
  const pairs = has.length === wins.length ? has.flatMap((one, n) => (one === wins[n] ? [] : [[one, wins[n]!].map((value) => cssValue("color", value))])) : [];
  return pairs.some((pair) => pair.includes(undefined)) ? [] : [...new Map(pairs.map(([from, to]) => [`${from} ${to}`, { from: from!, to: to! }])).values()];
}
const tinted = (text: string) => text.replace(/#[0-9a-f]{6}(?:\/\d{1,2}%)?|\{[^{}]+\}/g, (tint) => cssValue("color", tint) ?? tint);
/** How many lines a text is cut off after. After one it ends in an ellipsis in the middle of a word too, as Figma's does (0430). After more, it is the box that counts lines. */
const clamped = (lines: string, one = lines === "1", space = "normal"): [string, string][] => Object.entries({ "white-space": one ? "nowrap" : space, "text-overflow": one ? "ellipsis" : "clip", "-webkit-box-orient": lines === "none" || one ? "horizontal" : "vertical", "-webkit-line-clamp": one ? "none" : lines, overflow: lines === "none" ? "visible" : "hidden" });
/** The contract's words for a size and a side that a stylesheet has others for (0533). */
const SIZED: Record<string, string> = { hug: "fit-content", fill: "100%", auto: "auto" };
/** One field as the declarations that say it on an element that has a look already (0241). `bare`: it has no such line or border at all yet. */
export function lineFor(field: string, value: string, bare: boolean): [string, string][] {
  if (field === "line-clamp") return [["display", /^(none|1)$/.test(value) ? "block" : "-webkit-box"], ...clamped(value).filter(([name, css]) => !bare || css !== (PLAIN[name] ?? RESTING[name]))];
  // A gradient is written as it is. A picture needs its file.
  const css = field === "box-shadow" ? (shadowsOf(canon(value)) ? tinted(canon(value)) : undefined) : field === "background-image" ? (backgroundsOf(canon(value))?.every((one) => !("hash" in one)) ? tinted(canon(value)) : undefined)
    : (["width", "height", ...INSETS].includes(field) ? SIZED[value] : undefined) ?? written([field], value);
  const style = bare && (field === "outline-width" ? "outline-style" : /^border-.*-width$/.test(field) ? field.replace(/width$/, "style") : undefined);
  return css === undefined ? [] : [[field, css], ...(style ? [[style, "solid"] as [string, string]] : [])];
}
const STATES: Record<string, string> = { hover: ":hover", active: ":active", "focus-visible": ":focus-visible" };
/** A text as a string in a stylesheet. Nothing in it can end the string: a quote and a backslash are escaped, a line break and the like are written by number. */
const cssString = (text: string) => `"${text.replace(/["\\]/g, "\\$&").replace(/[\0-\x1f\x7f]/g, (one) => `\\${one.charCodeAt(0).toString(16)} `)}"`;

/** The fields that are said beside others, not each by itself. */
const SPOKEN: ReadonlySet<string> = new Set(["flex-direction", "gap", "outline-style", "overflow", "display", "text-underline-offset", ...SIDE_COLORS]);

/**
 * One declaration of a new component's stylesheet: its lines, under the selector of its part. `rule`: -2 for what every box starts with, -1 for the
 * part's own, else the place of the conditions it stands under. `says`: the values of the contract it is there for, in the combinations it has the
 * say in (`cells`).
 */
export interface Declared {
  rule: number;
  part: string;
  selector: string;
  lines: string[];
  says: [part: string, field: string][];
  cells: Cell[];
}
/** What a property is on an element nothing is said of. One that is not here is what its field is at rest. */
const PLAIN: Record<string, string> = {
  top: "auto", right: "auto", bottom: "auto", left: "auto", width: "auto", height: "auto", "min-width": "auto", "min-height": "auto", flex: "0 1 auto", "align-self": "auto", "justify-self": "auto", position: "static", translate: "none", order: "0", "z-index": "auto", margin: "0", "margin-left": "0px", "margin-top": "0px",
  "clip-path": "none", "column-gap": "0px", "outline-style": "none", "text-underline-position": "auto", "-webkit-line-clamp": "none", "-webkit-box-orient": "horizontal", "white-space": "normal", "text-overflow": "clip", "background-size": "auto", "background-position": "0% 0%", "background-repeat": "repeat",
};
/** What a part looks like in one combination: each part's fields with their values. */
type Look = Map<string, Record<string, string>>;

/**
 * Every declaration of a contract's look. A selector is the part's own path from the root, class by class, each a child of the one before, so it
 * reaches no other component. Its conditions stand on the root inside :where(), which gives them no weight: of two rules the later one wins.
 * `firm`: the sizes ("part field") that did not hold in a render, said so that nothing around the part moves them. `loud`: what the contract leaves at rest and a
 * rule of the project's own gives the part all the same, said as at rest (0454).
 */
export function declarationsOf(contract: Contract, disabledProp: string, where?: { root: string; sheet: string; lost?: Set<string>; coming?: Set<string> }, others: Map<string, Contract> = new Map(), firm: ReadonlySet<string> = new Set(), loud: ReadonlySet<string> = new Set()): Declared[] {
  const [paths, kinds, nested, kin, theirs, blank, mixed, keeps, broken] = [new Map<string, string[]>(), new Map<string, "box" | "text" | "icon" | "component">(), new Map<string, string>(), new Map<string, [string, Part][]>(), new Map<string, Contract>(), new Set<string>(), new Set<string>(), new Map<string, string>(), new Set<string>()], repaints = new Map<string, Map<string, (drawing: string) => string>>();
  const dot = (part: string) => `.${part.replace(/^(-?)(\d)/, "$1\\3$2 ")}`;
  const walk = (name: string, part: Part, above: string[], beside: string[] = [], around = "") => {
    paths.set(name, [...above, name]);
    // A component in this one has no class of this stylesheet. It is found by the mark on its own element, and is told its size, place and color alone (0194). What a slot is given is any component, where no other stands beside it.
    const other = part.component === undefined ? undefined : others.get(part.component);
    if (other) theirs.set(name, other);
    kinds.set(name, part.component !== undefined ? "component" : part.text !== undefined ? "text" : part.svg !== undefined ? "icon" : "box");
    ((its) => its && repaints.set(name, its))(repainted(contract, name, part));
    const any = part.slot === undefined ? "" : beside.includes("") ? around : "&";
    if (part.slot !== undefined && !any) mixed.add(name);
    if (part.component !== undefined) return void (other ? nested.set(name, any ? any.replace("&", () => `[data-scope]${[scopeOf(contract), ...beside.filter(Boolean)].map((scope) => `:not([data-scope="${scope}"])`).join("")}`) : `[data-scope="${scopeOf(other)}"]`) : paths.delete(name));
    const words = typeof part.text === "object" ? contract.props.find((prop) => prop.name === (part.text as { prop: string }).prop)?.default : part.text;
    if (kinds.get(name) === "text" && !String(words ?? "").trim()) blank.add(name);
    // A text in Figma shows each line break and blank in its words, and a browser folds them (0553). One that shows a prop keeps the breaks of any words it is given. A blank at the end of a line is not seen.
    const all = kinds.get(name) !== "text" ? [] : [words, ...[rules.styles, ...rules.when.map((rule) => rule.set)].map((set) => quoted(set[name]?.[CONTENT] ?? ""))].map((one) => String(one ?? "").replace(/[ \t]+(?=\n|$)/g, ""));
    if (all.some((one) => one.trim().includes("\n"))) broken.add(name);
    if (all.some((one) => /^[ \t]|[ \t]{2}|\t|\n[ \t]/.test(one))) keeps.set(name, "pre-wrap"); else if (broken.has(name) || typeof part.text === "object") keeps.set(name, "pre-line");
    // Of two slots in a box each is found by the parts around it that are always there, where no other slot stands between the same ones (0552).
    const parts = Object.entries(part.parts ?? {}), unclear = (each: Part) => each.component !== undefined && (each.slot !== undefined || !others.has(each.component));
    const firm = parts.map(([, each]) => each.component === undefined && !each.visible);
    const between = (n: number, from = firm.lastIndexOf(true, n), to = firm.indexOf(true, n)): string =>
      (from < 0 && to < 0) || parts.slice(from + 1, to < 0 ? undefined : to).filter(([, each]) => unclear(each)).length > 1 ? "" : `${from < 0 ? "" : `${dot(parts[from]![0])} ~ `}&${to < 0 ? "" : `:has(~ ${dot(parts[to]![0])})`}`;
    parts.forEach(([child, one], n) => walk(child, one, [...above, name], parts.flatMap(([key, each]) => (key === child || each.component === undefined ? [] : [unclear(each) ? "" : scopeOf(others.get(each.component)!)])), between(n)));
    // Of more than one of a component side by side, each is found by which of them it is (0208).
    for (const [child, { component, slot }] of parts) ((same) => component !== undefined && slot === undefined && same.length > 1 && kin.set(child, same))(parts.filter(([, one]) => one.component === component && one.slot === undefined));
  };
  const [rules, space, only] = [rulesOf(contract), spaceOf(contract), onlyDrawing(contract)];
  walk("root", contract.anatomy?.root ?? {}, []);
  const above = (part: string): string | undefined => paths.get(part)!.at(-2);
  const beside = (box: string): string[] => [...paths.keys()].filter((part) => above(part) === box);
  const drawn = [...kinds].filter(([, kind]) => kind === "icon").map(([part]) => part);
  /** The one drawing of a component with nothing else in it that has a color: it takes the color of the component's own element, which what is around it can give it (0194). */
  const sole = drawn.length === 1 && ![...kinds.values()].some((kind) => kind === "text" || kind === "component") ? drawn[0] : undefined;
  /** Every value some rule gives a part's field. Which parts have a thing anywhere is asked of it: they say it everywhere. */
  const given = new Map<string, Map<string, Set<string>>>([...paths.keys()].map((part) => [part, new Map()]));
  for (const set of [rules.styles, ...rules.when.map((rule) => rule.set)]) for (const [part, fields] of Object.entries(set)) for (const [field, value] of Object.entries(fields)) {
    const own = given.get(part);
    if (own && value !== null) own.set(field, (own.get(field) ?? new Set()).add(canon(value)));
  }
  for (const [part, field] of [...loud].map((one) => one.split(" ") as [string, string])) ((own) => own?.set(field, (own.get(field) ?? new Set()).add(RESTING[field]!)))(given.get(part));
  const some = (part: string, fields: readonly string[], is: (value: string) => boolean) => fields.some((field) => [...(given.get(part)?.get(field) ?? [])].some(is));
  for (const part of mixed) if (theirs.has(part) && some(part, ["width", "height", "color"], (value) => value !== OWN)) where?.lost?.add(`${part}: no part that is always there stands between it and the slot beside it, so a stylesheet cannot tell the two apart. Its size and color are written for ${scopeOf(theirs.get(part)!)} alone, and anything else put there keeps its own. Give each of the two an element of its own by hand`);
  const lies = (part: string) => some(part, INSETS, (value) => value !== "auto");
  // A box that holds a part out of the layout has a position of its own: that part's sides are told from it.
  const holds = new Set([...paths.keys()].filter(lies).map(above));
  const wraps = (box: string) => some(box, ["flex-wrap"], (value) => value === "wrap") || some(box, [COLUMNS], (value) => value !== "none");

  /** Backgrounds, the top one first as the contract has them. A picture is written only where the contract names its file and the file is there, as the way to it from the stylesheet. */
  const backgrounds = (part: string, value: string): [string, string][] => {
    const [list, files] = [backgroundsOf(canon(value)), [...value.matchAll(/url\(([^#]*)#([0-9a-f]{40})/g)].map((hit) => hit[1]!)];
    const none = list && files.find((file) => !where || !file || !inside(where.root, file) || !(where.coming?.has(file) || existsSync(path.join(where.root, file))));
    if (none !== undefined) where?.lost?.add(`the background of ${part} is left By hand: ${none ? `the contract names ${none} for its picture, and no such file is in this folder` : "the contract has its picture's hash and names no file for it"}. A picture is written only from a file in this folder that the contract names, before the "#" of its hash: url(path/to/picture.png#...). Put the file there and name it in the contract before sync writes the component, or write the background into the stylesheet yourself afterwards.`);
    if (!list || none !== undefined) return [];
    const from = (file: string) => path.posix.relative(path.posix.dirname(where!.sheet), file).replace(/^(?!\.\.\/)/, "./");
    const fits = list.map((one) => ("hash" in one && one.fit !== "repeat" ? one.fit : undefined));
    const layers = tinted(canon(value)).replace(PICTURED, () => `url(${JSON.stringify(from(files.shift()!))})`);
    // A picture that covers its box or fits in it stands in the middle and is not repeated. That is said for every background, in their order.
    const fitted = (plain: string, how: (fit: string) => string) => fits.map((fit) => (fit ? how(fit) : plain)).join(", ");
    return [["background-image", layers], ...(fits.some(Boolean) ? [["background-size", fitted("auto", (fit) => fit.split(" at ")[0]!)], ["background-position", fitted("0% 0%", (fit) => fit.split(" at ")[1] ?? "center")], ["background-repeat", fitted("repeat", () => "no-repeat")]] as [string, string][] : [])];
  };

  /** What one part says in one combination: each property with its value, and the field it says, of the part itself or of its box. */
  type Said = [prop: string, value: string | undefined, field: string, of?: string];
  const say = (look: Look, part: string): Said[] => {
    const [out, kind, box] = [[] as Said[], kinds.get(part)!, above(part)];
    const at = (field: string, of = part): string | undefined => look.get(of)?.[field] ?? RESTING[field];
    const told = (field: string) => given.get(part)!.has(field);
    /** The value of a field, and for a component in this one what it has of its own, as it stands at the options it is given here (0203, 0212). */
    const its = (field: string): string | undefined => {
      if (at(field) !== OWN) return at(field);
      const [other, from] = [theirs.get(part)!, field === "color" ? inkedIn(theirs.get(part))[0]?.name : "root"];
      return from === undefined || !some(part, [field], (value) => value !== OWN) ? undefined : ownValue({ component: other.id }, from, field, (one) => look.get(part)?.[one], { contracts: others } as Others);
    };
    const put = (field: string, prop = field, value = its(field)) => void out.push([prop, value === undefined ? undefined : cssValue(field, value), field]);
    if (kind !== "component" && at("display") === "none") return [["display", "none", "display"]];
    const lifted = (of: string) => INSETS.some((side) => at(side, of) !== "auto");
    const shown = (of: string) => kinds.get(of) === "component" || at("display", of) !== "none";
    const [row, grid] = box === undefined ? [undefined, false] : [at("flex-direction", box) === undefined ? undefined : at("flex-direction", box) === "row", at(COLUMNS, box) !== "none"];

    if (kind === "box") {
      const columns = at(COLUMNS)!;
      const lays = columns !== "none" && columnsText(columns) !== undefined ? "grid" : at("flex-direction") !== undefined ? "flex" : "block";
      const display = part === "root" && at("width") === "hug" ? `inline-${lays}` : lays;
      for (const field of ["flex-direction", ...(told("display") ? ["display"] : []), ...(part === "root" ? ["width"] : []), ...(told(COLUMNS) ? [COLUMNS] : [])]) out.push(["display", display, field]);
      if (lays === "grid") out.push([COLUMNS, columns.replace(/([\d.]+fr)/g, "minmax(0, $1)"), COLUMNS]);
      else if (lays === "flex") put("flex-direction");
      // `gap` in a stylesheet is also the room between lines, which a row that wraps has a field of its own for (0176). One under zero is the items' margin.
      if (told("gap") && !at("gap")!.startsWith("-")) put("gap", wraps(part) ? "column-gap" : "gap");
    } else if (kind !== "component" && part !== only) out.push(["display", at("line-clamp") !== "none" && kind === "text" ? (at("line-clamp") === "1" && !broken.has(part) ? "block" : "-webkit-box") : at("width") === "fill" && kind === "icon" ? "block" : "inline", told("display") ? "display" : told("line-clamp") ? "line-clamp" : "width"]);

    for (const [prop, paint] of repaints.get(part) ?? []) out.push([prop, paint(at("drawing")!), "drawing"]);

    // Where it stands: out of the layout at its sides (0042), or in it. Held to the middle is half of the box in and half of the part's own size back.
    for (const of of [part, ...(holds.has(part) ? beside(part) : [])].filter(lies)) for (const side of INSETS) if (given.get(of)!.has(side)) out.push(["position", lifted(part) ? "absolute" : holds.has(part) || kind === "component" ? "relative" : "static", side, of]);
    for (const side of INSETS.filter(told)) out.push([side, at(side) === "center" ? "50%" : at(side) === "auto" ? "auto" : cssValue(side, at(side)!), side]);
    if (some(part, ["top", "left"], (value) => value === "center")) for (const side of ["top", "left"].filter(told)) out.push(["translate", ((back) => (back === "0 0" ? "none" : back))(["left", "top"].map((one) => (at(one) === "center" ? "-50%" : "0")).join(" ")), side]);

    // Parts that fill a row or a column share it alike in Figma. In CSS each has its paddings and borders beside its share, so where those are not alike every one starts from the most any has (0584).
    const share = (field: string): string => {
      const ends = field === "width" ? ["left", "right"] : ["top", "bottom"], has = (of: string, one: string) => (kinds.get(of) === "component" ? ownValue({ component: theirs.get(of)!.id }, "root", one, (option) => look.get(of)?.[option], { contracts: others } as Others) : at(one, of));
      const sums = new Set(beside(box!).filter((of) => shown(of) && !lifted(of) && at(field, of) === "fill").map((of) => {
        const list = ends.flatMap((end) => [`padding-${end}`, `border-${end}-width`]).flatMap((one) => ((value) => (value === undefined || value === "0px" ? [] : [cssValue(one, value) ?? []].flat()))(has(of, one)));
        return list.every((one) => /px$/.test(one)) ? `${list.reduce((sum, one) => sum + parseFloat(one), 0)}px` : `calc(${list.join(" + ")})`;
      }));
      const most = [...sums].filter((one) => one !== "0px");
      return sums.size < 2 ? "1" : `1 1 ${most.length === 1 ? most[0] : most.every((one) => /px$/.test(one)) ? `${Math.max(...most.map(parseFloat))}px` : `max(${most.join(", ")})`}`;
    };
    // A size as the reader reads it (0041). Hug and fill are how the box above lays the part out: along its direction a part fills where it grows, across it
    // where it stretches. A length along a box that does not hug is held: no layer in Figma shrinks. The root fills as a block, and hugs as an inline box.
    for (const field of part === only ? [] : ["width", "height"].filter(told)) {
      const value = its(field);
      if (value === undefined) continue;
      const [fills, length, along, held] = [value === "fill", value === "hug" || value === "fill" ? "auto" : cssValue(field, value), row !== undefined && !grid && (field === "width") === row, firm.has(`${part} ${field}`)];
      if (length === undefined) continue;
      if (part === "root") out.push([field, length, field]);
      // A drawing that fills is as large as its box, whatever size its markup has (0194).
      else if (fills && kind === "icon") out.push([field, "100%", field]);
      else if (lifted(part)) out.push([field, held && value === "hug" ? "max-content" : length, field]);
      else if (grid) out.push([field, length, field], [field === "width" ? "justify-self" : "align-self", fills ? "stretch" : "start", field]);
      else if (along) out.push([field, length, field], ["flex", fills ? share(field) : held || (length !== "auto" && (kind === "icon" || kind === "component" || at(field, box) !== "hug")) ? "none" : "0 1 auto", field], ...(fills && (at(`min-${field}`) ?? "0px") === "0px" ? [[`min-${field}`, "0px", field] as Said] : []));
      else out.push([field, held && value === "hug" ? "max-content" : length, field], ...(row === undefined ? [] : [["align-self", fills ? "stretch" : at("align-items", box) === undefined ? "flex-start" : "auto", field] as Said]));
    }
    // The order of a box's parts is how they stand in it, and which lies over which. The first is `order`; a z-index is said only where what lies over what does
    // not follow: a part with a position, or one that is turned or clear, lies over the others.
    if (box !== undefined && (given.get(box)!.has(Z_ORDER) || holds.has(box))) {
      const all = beside(box).filter(shown), named = at(Z_ORDER, box) === "auto" ? all : at(Z_ORDER, box)!.split(" ").filter((one) => all.includes(one));
      const wanted = [...named, ...all.filter((one) => !named.includes(one))], [stand, flow] = [wanted, all].map((list) => list.filter((one) => !lifted(one))) as [string[], string[]];
      const moved = stand.join() !== flow.join(), over = (one: string) => lifted(one) || holds.has(one) || at("opacity", one) !== "1" || at("rotate", one) !== "0deg" || BLURS.some((field) => at(field, one) !== "none");
      out.push(["order", String(moved && stand.includes(part) ? stand.indexOf(part) : 0), Z_ORDER, box]);
      const natural = [...(moved ? [...stand, ...all.filter(lifted)].sort((a, b) => Math.max(0, stand.indexOf(a)) - Math.max(0, stand.indexOf(b))) : all)];
      const lie = [...natural.filter((one) => !over(one)), ...natural.filter(over)];
      out.push(["z-index", lie.join() === wanted.join() ? "auto" : String(wanted.indexOf(part) + 1), Z_ORDER, box]);
    }
    // A gap under zero is no `gap` in CSS: each item but the first is drawn back over the one before it, as the reader reads it (0095).
    if (box !== undefined && some(box, ["gap"], (value) => value.startsWith("-")) && !lifted(part) && row !== undefined) {
      const first = beside(box).find((one) => shown(one) && !lifted(one)) === part;
      out.push([`:not(:first-child) margin-${row ? "left" : "top"}`, first || !at("gap", box)!.startsWith("-") ? "0px" : cssValue("gap", at("gap", box)!), "gap", box]);
    }
    // Turned in the layout, it takes the room it then covers, as in Figma (0233, 0583): w sin + h cos high, and w cos + h sin wide.
    if (told("rotate")) {
      const [turn, w, h] = [at("rotate")!, ...["width", "height"].map((field) => (/^(hug|fill)$/.test(at(field) ?? "hug") ? undefined : cssValue(field, at(field)!)))] as [string, string?, string?];
      const [sin, cos] = [Math.sin, Math.cos].map((of) => Math.round(Math.abs(of((parseFloat(turn) * Math.PI) / 180)) * 1e4) / 1e4) as [number, number];
      const times = (a: string, by: number) => (by === 1 ? a : `${a} * ${by}`), sum = (list: [string, number][]) => list.filter(([, by]) => by !== 0).map(([a, by]) => times(a, by)).join(" + ");
      const half = (a: string, b: string) => (/px$/.test(a) && /px$/.test(b) ? `${Math.round((parseFloat(a) * sin + parseFloat(b) * (cos - 1)) * 50) / 100}px` : `calc((${sum([[a, sin], [b, cos]])} - ${b}) / 2)`);
      out.push(["rotate", turn, "rotate"], ["margin", sin !== 0 && !lifted(part) && w !== undefined && h !== undefined && (w !== h || sin !== 1) ? `${half(w, h)} ${half(h, w)}` : "0", "rotate"]);
    }
    if (told("background-image")) for (const [prop, value] of backgrounds(part, at("background-image")!)) out.push([prop, value, "background-image"]);
    // Figma clips at the outer edge of a border, `overflow` inside it (0217): asked where the box has a border and holds a part that reaches into it, and nothing is around it that a clip of the whole box would cut off.
    if (told("overflow")) {
      const cuts = at("overflow") === "hidden", edged = WIDTHS.some((field) => at(field) !== "0px") && beside(part).some((one) => INSETS.some((side) => at(side, one)!.startsWith("-")))
        && at("outline-width") === "0px" && (shadowsOf(at("box-shadow")!) ?? []).every((one) => one.inset);
      out.push(["overflow", cuts && !edged ? "hidden" : "visible", "overflow"], ["clip-path", cuts && edged ? "border-box" : "none", "overflow"]);
    }
    if (told("box-shadow")) out.push(["box-shadow", shadowsOf(at("box-shadow")!) ? tinted(at("box-shadow")!) : undefined, "box-shadow"]);
    // A text cut off after one line ends in an ellipsis in the middle of a word too, as Figma's does (0430). After more, it is the box that counts lines.
    if (told("line-clamp")) for (const [prop, value] of clamped(at("line-clamp")!, at("line-clamp") === "1" && !broken.has(part), keeps.get(part))) out.push([prop, value, "line-clamp"]);
    if (told("text-underline-offset")) ((at) => out.push(["text-underline-offset", at === "from-font" ? "auto" : cssValue("text-underline-offset", at), "text-underline-offset"], ["text-underline-position", at === "from-font" ? at : "auto", "text-underline-offset"]))(at("text-underline-offset")!);
    // One side of another color than the border's is said for all four: the short word would speak over it.
    const sided = some(part, SIDE_COLORS, (value) => value !== "auto");
    if (sided) for (const side of SIDE_COLORS) put(at(side) === "auto" ? "border-color" : side, side);
    // An outline's width is nothing without a line to draw. Nor is a plain line written where its width did not come out: it would be as wide as a browser likes (0489).
    if (told("outline-width")) for (const field of at("outline-style") === "solid" ? ["outline-width"] : ["outline-width", "outline-style"]) out.push(["outline-style", at("outline-width") === "0px" ? "none" : at("outline-style"), field]);
    // A least size of nothing is none (0446): the browser's own word for that, which is written over a rule of the project's (0454). A part that fills has said its own.
    for (const field of given.get(part)!.keys()) if (WRITES.has(field) && !SPOKEN.has(field) && !(field === "border-color" && sided) && !(field === "rotate"))
      field.startsWith("min-") && at(field) === "0px" ? out.some(([prop]) => prop === field) || out.push([field, "auto", field]) : put(field);
    const family = at("font-family") && cssValue("font-family", at("font-family")!);
    if (family) out.push(["font-family", family + behind(family), "font-family"]);
    if (told("color") && !WRITES.has("color")) put("color");
    return out;
  };

  const all = cells(space);
  const looks = all.map((cell): Look => {
    const look: Look = new Map([...paths.keys()].map((part) => [part, {}]));
    for (const set of [rules.styles, ...rules.when.filter((rule) => matches(rule, cell)).map((rule) => rule.set)]) for (const [part, fields] of Object.entries(set)) {
      const own = look.get(part);
      // A picture keeps the file it is from, which the form values are compared in leaves out.
      if (own) for (const [field, value] of Object.entries(fields)) if (value === null) delete own[field]; else own[field] = field === "background-image" ? value : canon(value);
    }
    return look;
  });
  // What is not displayed says nothing but that, and what is in it nothing at all: the rules may then give it anything there (0419).
  const off = (look: Look, part: string | undefined): boolean => part !== undefined && ((kinds.get(part) !== "component" && look.get(part)?.display === "none") || off(look, above(part)));
  const plain = (part: string, prop: string): string | undefined => {
    const [kind, name] = [kinds.get(part), prop.replace(/^\S* /, "")];
    if (name === "display") return kind === "box" ? "block" : "inline";
    if (kind === "component") return /^(width|height|color)$/.test(name) ? undefined : name === "position" ? "relative" : PLAIN[name];
    return PLAIN[name] ?? (RESTING[name] === undefined || RESTING[name] === "none" ? RESTING[name] : cssValue(name, RESTING[name]!));
  };
  /** Whether a component is in the markup with these options, as the new component asks it, and the props that asks. */
  const there = ([key, one]: [string, Part], values: Record<string, string>): boolean => valueAt(rules, { values, state: REST }, key, "display") !== "none" &&
    (!one.visible || values[one.visible.prop] === "true" || alwaysShown(one, values) || (rules.when.some((rule) => rule.set[key]?.display !== undefined) && isSwitch(contract.props.find((prop) => prop.name === one.visible!.prop)!)));
  const asks = ([key, { visible }]: [string, Part], prop: string): boolean => visible?.prop === prop || visible?.always?.[prop] !== undefined || rules.when.some((rule) => rule.set[key]?.display !== undefined && rule.if[prop] !== undefined);
  /**
   * The way to a part from the root, under the conditions of a rule. One of several of a component in a box is told by which it is of those that are there (0208): from the
   * end that takes fewer words, once for each way the props on the root say which are there (0558). One that is not there under these conditions has no way.
   */
  const reach = (part: string, asked: Record<string, string> = {}, after = ""): string => {
    const to = (step = nested.get(part) ?? dot(part), on = "") => [`.root${[on, when(asked)].map((one) => one && `:where(${one})`).join("")}`, ...paths.get(part)!.slice(1, -1).map(dot), ...(part === "root" ? [] : [step])].join(" > ") + after;
    if (!kin.has(part)) return to();
    const told = ["", "last-"].flatMap((last) => {
      const order = last ? [...kin.get(part)!].reverse() : kin.get(part)!, at = order.findIndex(([key]) => key === part), before = order.slice(0, at);
      // Whether it is there itself is asked only where another would stand in its place without it.
      const own = at < order.length - 1 ? [order[at]!] : [], props = contract.props.filter((prop) => [...before, ...own].some((one) => asks(one, prop.name))).map((prop) => [prop.name, optionsOf(prop).length ? optionsOf(prop) : ["false", "true"]] as const);
      // More ways than this are no selector a person can read: it is left at its place among all of them, and what does not hold in a render is left by hand.
      if (props.reduce((n, [, options]) => n * options.length, 1) > 32) return [];
      const ways = props.reduce<Record<string, string>[]>((all, [name, options]) => all.flatMap((way) => options.filter((one) => (asked[name] ?? one) === one).map((one) => ({ ...way, [name]: one }))), [{}]);
      const places = new Map<number, string[]>();
      for (const way of ways) if (own.every((one) => there(one, way))) ((n) => places.set(n, [...(places.get(n) ?? []), when(way)]))(before.filter((one) => there(one, way)).length + 1);
      return [[...places].map(([n, all]) => to(`:nth-${last}child(${n} of ${nested.get(part)})`, all.length === ways.length ? "" : all.join(", "))).join(", ")];
    });
    return told.sort((a, b) => a.length - b.length)[0] ?? to(`:nth-child(${kin.get(part)!.findIndex(([key]) => key === part) + 1} of ${nested.get(part)})`);
  };
  /** Each property of each part ("part\nproperty"): its value in every combination it has one in, and the values of the contract it says. */
  const [values, says] = [new Map<string, Map<number, string>>(), new Map<string, Map<string, [of: string, field: string, at: Set<number>]>>()];
  for (const part of paths.keys()) {
    const seen = all.flatMap((_, i) => (off(looks[i]!, above(part)) ? [] : [i])), there = seen.filter((i) => !off(looks[i]!, part));
    const mine = new Set<string>();
    for (const i of seen) for (const [prop, value, field, of = part] of say(looks[i]!, part)) {
      const key = `${part}\n${prop}`;
      ((all, name) => says.set(key, all.set(name, [of, field, (all.get(name)?.[2] ?? new Set<number>()).add(i)])))(says.get(key) ?? new Map<string, [string, string, Set<number>]>(), `${of} ${field}`);
      if (value !== undefined) values.set(key, (values.get(mine.add(key) && key) ?? new Map()).set(i, value));
    }
    for (const key of mine) for (const i of key.endsWith("\ndisplay") ? seen : there) if (!values.get(key)!.has(i)) ((rest) => rest !== undefined && values.get(key)!.set(i, rest))(plain(part, key.slice(part.length + 1)));
  }
  // A property stands under the contract's own rules where each of them has one value of it in all the combinations it has the last word in: the stylesheet
  // then reads as the contract does. Any other is folded into rules of its own, as a contract's values are.
  const [told, base, wanted, ids] = [rules.when.map((rule) => ({ rule, set: new Map<string, string>() })), new Map<string, string>(), new Map<string, string>(), new Map<string, string>()];
  const hits = new Map<(typeof rules.when)[number], boolean[]>();
  const holdsIn = (rule: (typeof rules.when)[number], i: number) => (hits.get(rule) ?? hits.set(rule, all.map((cell) => matches(rule, cell))).get(rule)!)[i]!;
  const last = (among: number[], i: number) => among.find((index) => holdsIn(told[index]!.rule, i)) ?? -1;
  for (const [key, by] of values) {
    const [part, prop] = key.split("\n") as [string, string];
    if (new Set(by.values()).size < 2) {
      base.set(key, by.values().next().value!);
      continue;
    }
    const asks = [(set: Record<string, Record<string, unknown>>) => [...says.get(key)!.values()].some(([of, field]) => set[of]?.[field] !== undefined), (set: Record<string, unknown>) => set[part] !== undefined || set[above(part) ?? ""] !== undefined];
    const fits = asks.some((ask) => {
      let among = rules.when.flatMap((rule, index) => (ask(rule.set as never) ? [index] : [])).reverse();
      const owned = new Map<number, number[]>();
      for (const i of by.keys()) ((owner) => owned.set(owner, [...(owned.get(owner) ?? []), i]))(last(among, i));
      if (![...owned.values()].every((cells) => cells.every((i) => by.get(i) === by.get(cells[0]!)))) return false;
      // One that says what holds without it is left out, the last first.
      for (const index of among) {
        const [rest, mine] = [among.filter((one) => one !== index), owned.get(index) ?? []];
        if (!mine.every((i) => ((owner) => (owned.has(owner) ? by.get(owned.get(owner)![0]!) : undefined))(last(rest, i)) === by.get(i))) continue;
        // Its combinations are another rule's from here on, which can then go only where one says the same for them too.
        for (const i of mine) owned.get(last(rest, i))!.push(i);
        owned.delete(index);
        among = rest;
      }
      for (const index of [...among, -1]) if (owned.has(index)) (index < 0 ? base : told[index]!.set).set(key, by.get(owned.get(index)![0]!)!);
      return true;
    });
    if (!fits) for (const [i, value] of by) wanted.set(lookAddr(all[i]!, part, prop), ids.get(value) ?? ids.set(value, `v${ids.size}`).get(value)!);
  }
  const [texts, folded] = [new Map([...ids].map(([text, id]) => [id, text])), settle({ styles: {}, when: [] }, wanted, space, (at) => !wanted.has(at))];
  const keyed = (set: Record<string, Record<string, string | null>>) => new Map(Object.entries(set).flatMap(([part, props]) => Object.entries(props).flatMap(([prop, id]) => (id === null ? [] : [[`${part}\n${prop}`, texts.get(id)!] as const]))));
  for (const [key, value] of keyed(folded.styles)) base.set(key, value);
  for (const rule of folded.when) told.push({ rule, set: keyed(rule.set) });
  const attribute = (prop: string) => `data-${words(contract.props.find((one) => one.name === prop)?.bindings?.code?.prop ?? prop).join("-")}`;
  // An option is a string. A state is its pseudo-class, the disabled one the disabled prop's attribute, and at rest is none of the states the contract has.
  // A press is made with the pointer over the component, and one that is disabled is under it as well: each state is said as not the ones that speak over it.
  const state = (name: string) => STATES[name] ?? `[${attribute(disabledProp)}="true"]`;
  const alone = (name: string) => ((over) => state(name) + (over.length ? `:not(${over.map(state).join(", ")})` : ""))(contract.states.filter((one) => (name === "hover" && one === "active") || (/^(hover|active)$/.test(name) && one === "disabled")));
  const when = (asked: Record<string, string>) => Object.entries(asked).map(([key, value]) => (key !== "state" ? `[${attribute(key)}=${cssString(value)}]` : value !== REST ? alone(value) : contract.states.length ? `:not(${contract.states.map(state).join(", ")})` : "")).join("");
  /** One property under one rule (-1: the part's own styles), with the combinations it has the say in there. */
  const declare = (rule: number, key: string, value: string): Declared[] => {
    const [part, prop] = key.split("\n") as [string, string], [after, name] = prop.includes(" ") ? prop.split(" ") as [string, string] : ["", prop];
    const speaks = told.flatMap((one, index) => (one.set.has(key) ? [index] : [])).reverse();
    const held = [...values.get(key)!.keys()].filter((i) => last(speaks, i) === rule);
    // What it says elsewhere is no reason for it here: a part's height that is right anyway keeps no line that is there for its width.
    const fields = [...says.get(key)!.values()], here = fields.filter(([, , at]) => held.some((i) => at.has(i)));
    // What an element is with nothing said is not said, and neither is what a component in this one has of its own (0194).
    const own = kinds.get(part) === "component" && held.every((i) => fields.every(([of, field]) => looks[i]!.get(of)?.[field] === OWN));
    if (rule < 0 && (own || value === plain(part, prop)) && !fields.some(([of, field]) => loud.has(`${of} ${field}`))) return [];
    const selector = reach(part === only || (name === "color" && part === sole) ? "root" : part, told[rule]?.rule.if, after);
    return selector ? [{ rule, part, selector, lines: [`${name}: ${value};`], says: (here.length ? here : fields).map(([of, field]) => [of, field]), cells: held.map((i) => all[i]!) }] : [];
  };
  const starts = (part: string, lines: string[]): Declared => ({ rule: -2, part, selector: reach(part), lines, says: [], cells: [] });
  return [
    ...[...paths.keys()].flatMap((part) => [
      ...(keeps.has(part) && !given.get(part)!.has("line-clamp") ? [starts(part, [`white-space: ${keeps.get(part)};`])] : []),
      ...(kinds.get(part) === "box" ? [starts(part, [...(part === "root" && only !== undefined && rules.styles.root?.overflow !== "hidden" ? ["overflow: visible;"] : []), "box-sizing: border-box;", "border: 0 solid transparent;"])] : []),
      ...[...values.keys()].flatMap((key) => (key.startsWith(`${part}\n`) && base.has(key) ? declare(-1, key, base.get(key)!) : [])),
      // A text with no words keeps its line, as an empty text layer does.
      ...(blank.has(part) ? [starts(part, ["min-height: 1lh;"])] : []),
    ]),
    ...told.flatMap((one, rule) => [...values.keys()].flatMap((key) => (one.set.has(key) ? declare(rule, key, one.set.get(key)!) : []))),
  ];
}

/** The stylesheet's text: a rule for each selector, in the order the declarations come, one declaration on a line. */
export function sheetText(name: string, kept: Declared[]): string {
  // What every box starts with and a part's own styles are one rule. Each `when` rule keeps its place among the others, also where an
  // earlier one has the same conditions: the later rule has to win, as in the contract.
  const blocks = new Map<string, string[]>();
  for (const one of kept) {
    const place = `${one.selector}\n${Math.max(one.rule, -1)}`;
    blocks.set(place, [...new Set([...(blocks.get(place) ?? []), ...one.lines])]);
  }
  const head = `/* ${name}: written by dsc from its contract. Each line was tried in a render before it was kept, and what does not come out as the contract says is in the report. A box's first lines are what every box starts with, and were not compared. It is yours from here on. */\n`;
  return head + [...blocks].map(([place, lines]) => `\n${place.split("\n")[0]} {\n${lines.map((line) => `  ${line}`).join("\n")}\n}\n`).join("");
}
