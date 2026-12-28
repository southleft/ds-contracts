// The look: which style fields a contract carries, the one way each value is written,
// and the plain shapes the two readers hand over. No reading and no deciding happens here.
import { addr, decode, encode } from "./address";
import type { Spoke } from "./look-merge";

/** The four border widths and the four corner radii, as CSS orders them. */
export const WIDTHS = ["border-top-width", "border-right-width", "border-bottom-width", "border-left-width"] as const;
/** The color of one side of a border, where it is not the border's: "auto" is the border's color. */
export const SIDE_COLORS = ["border-top-color", "border-right-color", "border-bottom-color", "border-left-color"] as const;
/** A border's color, its sides' own colors and its style: with the widths, one stroke in Figma. */
export const EDGE = ["border-color", ...SIDE_COLORS, "border-style"] as const;
export const RADII = ["border-top-left-radius", "border-top-right-radius", "border-bottom-right-radius", "border-bottom-left-radius"] as const;
/** A box's outline: a line around it that takes no room. In Figma it is a layer of its own. */
export const OUTLINE = ["outline-width", "outline-color", "outline-offset", "outline-style"] as const;
/** Fields of a box (a frame in Figma). A border has one color on all sides, as in Figma. */
/** A box's size, and the smallest and largest it may be. A text has the first two. */
export const SIZES = ["width", "height", "min-width", "min-height", "max-width", "max-height"] as const;
const MARGINS = ["margin-top", "margin-right", "margin-bottom", "margin-left"] as const;
/** Where a part stands when it is out of its box's layout: its distance to each side of the box. In the flow, all four are "auto". */
export const INSETS = ["top", "right", "bottom", "left"] as const;
/** Where an item of a grid is placed, when it is not placed in its turn. */
export const LINES = ["grid-row-start", "grid-row-end", "grid-column-start", "grid-column-end"] as const;
/** What the React reader asks for as the styles state it ("auto", "100%", "40px", "auto 1fr"), not as it was laid out. */
export const STATED = [...SIZES, ...MARGINS, ...INSETS, "grid-template-columns", "grid-template-rows"] as const;
/** The order a box's parts are drawn in, bottom first: "auto" for the order of the parts, or their names in another order. */
export const Z_ORDER = "z-order";
/** The columns of a grid whose items fill its cells in their order (0182): each a number of shares (`1fr`), `auto` or pixels. "none" for any other box. */
export const COLUMNS = "grid-template-columns";
/** Such columns in the one way they are written, or undefined where they are not all of the three kinds. */
export function columnsText(text: string): string | undefined {
  const flat = text.replace(/repeat\((\d+), ((?:[^()]|\([^()]*\))*)\)/g, (_, times: string, inner: string) => Array<string>(Number(times)).fill(inner).join(" "));
  const all = (flat.match(/[\w-]+\([^()]*\)|\S+/g) ?? []).map((one) => one.replace(/^minmax\(0(?:px)?, ([\d.]+fr)\)$/, "$1").replace(/^max-content$/, "auto"));
  return all.length && all.every((one) => /^(auto|[\d.]+(fr|px))$/.test(one)) ? all.map((one) => (one === "auto" ? one : num(parseFloat(one)) + one.replace(/^[\d.]+/, ""))).join(" ") : undefined;
}
/** The width a component that fills is shown at, where nothing holds it (0050). It says something on the root only, and only where its width is "fill". */
export const SHOWN_WIDTH = "shown-width";
/** The step a browser lays a length out in, in pixels. A component is as wide as it is declared (0050) where it is that wide to within one step. */
export const LAID_STEP = 1 / 64;
/** The fields a layout gives a length, and how far two such lengths are apart at most to be one (0192): which way a browser cuts a length between two steps is its own affair. */
export const LAID: ReadonlySet<string> = new Set([...SIZES, ...INSETS, "gap", "row-gap", "padding-top", "padding-right", "padding-bottom", "padding-left"]);
export const HAIR = 0.04;
/** A box that is blurred, and one that blurs what lies behind it (0460): `none`, or `blur(8px)`. Figma's radius for a blur is twice CSS's. */
export const BLURS = ["filter", "backdrop-filter"] as const;
export const blurOf = (text = ""): number | undefined => ((m) => (m ? Number(m[1]) : undefined))(/^blur\((\d+(?:\.\d+)?)px\)$/.exec(text));
export const BOX_FIELDS = [
  "flex-direction", "justify-content", "align-items", "gap", "flex-wrap", "row-gap", COLUMNS, Z_ORDER, "padding-top", "padding-right", "padding-bottom", "padding-left",
  ...SIZES, SHOWN_WIDTH, ...INSETS, "background-color", "background-image", ...WIDTHS, ...EDGE, ...RADII, ...OUTLINE, "overflow", "box-shadow", ...BLURS, "opacity", "rotate", "display",
] as const;
/**
 * How an underline is drawn (0433), asked of a text that has one. `auto`: as the browser draws it where the styles say nothing. `from-font`: as thick as the
 * font has it, and where, which is what Figma draws where nothing is said.
 */
export const UNDERLINE = ["text-decoration-style", "text-decoration-color", "text-decoration-thickness", "text-underline-offset"] as const;
/** The browser's own underline in pixels (measured in Chrome): a tenth of the font size thick, and half its thickness under the letters. */
export const underlineOf = (size: number, thick = size / 10): Record<string, number> => ({ [UNDERLINE[2]]: Math.max(1, Math.floor(size / 10)), [UNDERLINE[3]]: Math.max(1, Math.ceil(thick / 2)) });
/** The words of a text that shows no prop: `auto`, the part's own, or others in quotes, as CSS has them (0437). Which they are can change with an option, as a drawing's shapes do. */
export const CONTENT = "content";
/** The axis a font's weight moves along. The others it has are `font-variation-settings` (0443): how full an icon font draws its icons, say. */
export const AXIS = "wght";
export const FONT_AXES = "font-variation-settings";
export const axesOf = (text: string): Record<string, number> => Object.fromEntries([...text.matchAll(/"([\w ]{4})"\s+(-?[\d.]+)/g)].map(([, axis, n]) => [axis!, Number(n)]));
/** Where an axis rests: a font there shows what it shows with no word about it (0590). */
const RESTS: Record<string, number> = { slnt: 0, wdth: 100, GRAD: 0 };
export const axesText = (axes: Record<string, number>): string => Object.keys(axes).filter((axis) => axis !== AXIS && axes[axis] !== RESTS[axis]).sort().map((axis) => `"${axis}" ${Math.round(axes[axis]! * 100) / 100}`).join(", ") || "normal";
/** The words a value of `content` holds. Undefined for `auto`, and for what is no words in quotes. */
export const quoted = (value = ""): string | undefined => {
  try {
    return value.startsWith('"') ? (JSON.parse(value) as string) : undefined;
  } catch {
    return undefined;
  }
};
/** Words as a browser shows them: a run of blanks as one, and none at the ends. A line break stays: words on two lines are another look. */
export const unspaced = (words: string): string => words.replace(/[ \t]+/g, " ").replace(/^[ \n]+|[ \n]+$/g, "");
/** Figma's words as they are seen (0553): its break inside a paragraph (shift and return) is a line break, where a browser breaks no line at that sign, and a blank at the end of a line is none. Words that were agreed as they are stay so. */
export const lined = (words: string, agreed?: unknown): string => (words === agreed ? words : words.replaceAll("\u2028", "\n").replace(/(\S)[ \t]+(?=\n|$)/g, "$1"));
/** Fields of a text (a text layer in Figma). */
export const TEXT_FIELDS = [CONTENT, "color", "font-family", "font-size", "font-weight", "font-style", FONT_AXES, "line-height", "letter-spacing", "text-transform", "text-decoration-line", ...UNDERLINE, "text-align", "line-clamp", "text-box", "width", "height", ...INSETS, "opacity", "display"] as const;
/** The fields whose value is one of a few words, with those words. */
export const WORDS: Record<string, readonly string[]> = {
  "flex-direction": ["row", "column"],
  // Whether the items of a row go on to a next line (0176). The room between two lines is `row-gap`.
  "flex-wrap": ["nowrap", "wrap"],
  "justify-content": ["flex-start", "center", "flex-end", "space-between", "space-around", "space-evenly"],
  "align-items": ["flex-start", "center", "flex-end", "baseline"],
  "font-style": ["normal", "italic"],
  "text-transform": ["none", "uppercase", "lowercase", "capitalize"],
  "text-decoration-line": ["none", "underline", "line-through"],
  "text-decoration-style": ["solid", "dotted", "wavy"],
  "text-align": ["left", "center", "right", "justify"],
  // Whether a text's box is cut to the height of its capitals (0098), as a browser answers for `text-box: trim-both cap alphabetic`.
  "text-box": ["normal", "cap alphabetic"],
  "border-style": ["solid", "dashed", "dotted"],
  "outline-style": ["solid", "dashed", "dotted"],
  // Whether what sticks out of a box is cut off.
  overflow: ["visible", "hidden"],
  // Whether the part is displayed at all (0047). "none": it is not, and takes no room: `display: none` in code, a hidden layer in Figma.
  display: ["shown", "none"],
};
/** The size of a component in this one where it is the size its own contract gives it (0167). Only such a part takes the word. */
export const OWN = "own";
/** The words a size can be in place of a length. */
export const SIZE_WORDS: Record<string, readonly string[]> = {
  width: ["hug", "fill", OWN], height: ["hug", "fill", OWN], "max-width": ["none"], "max-height": ["none"], [SHOWN_WIDTH]: ["none"], [UNDERLINE[2]]: ["auto", "from-font"], [UNDERLINE[3]]: ["auto", "from-font"],
  // "center": held to the middle. The near side of a pair says so, for the pair.
  ...Object.fromEntries(INSETS.map((side) => [side, side === "top" || side === "left" ? ["auto", "center"] : ["auto"]])),
};
/** The state key of a component at rest. */
export const REST = "default";
/** Fields of a drawing (an inline SVG). Its color is the text color at it, which is what `currentColor` stands for. `drawing` is which drawing it is: `auto`, the part's own, or the markup of another (0139). */
export const ICON_FIELDS = ["color", "drawing", "width", "height", ...INSETS, "opacity", "rotate", "display"] as const;
/** The state another component stands in, as a field of the part it is (0167). */
export const STATE = "state";
/** Fields of a component in this one. Its options are fields too (`prop:<name>`), and the `color` its drawings take (0169): the ones its part has. The rest of its look is its own contract's. */
export const INSTANCE_FIELDS = [STATE, "width", "height", ...INSETS, "display"] as const;
const resting = (value: string, ...fields: string[]) => Object.fromEntries(fields.map((field) => [field, value]));
/** The value a field has when nothing is there. A part's styles leave such a value unsaid; a field with no resting value is always written. */
export const RESTING: Record<string, string> = {
  ...resting("auto", ...INSETS, Z_ORDER, ...SIDE_COLORS, "drawing", CONTENT, ...UNDERLINE.slice(1)),
  ...resting("0px", "gap", "row-gap", "padding-top", "padding-right", "padding-bottom", "padding-left", ...WIDTHS, ...RADII, "min-width", "min-height", "outline-width", "outline-offset", "letter-spacing"),
  ...resting("none", "max-width", "max-height", SHOWN_WIDTH, COLUMNS, "background-image", "box-shadow", ...BLURS, "text-transform", "text-decoration-line", "line-clamp"),
  ...resting("transparent", "background-color", "border-color", "outline-color"),
  "flex-wrap": "nowrap", overflow: "visible", opacity: "1", rotate: "0deg", "border-style": "solid", "outline-style": "solid", "text-decoration-style": "solid", "font-style": "normal", [FONT_AXES]: "normal", "text-box": "normal", display: "shown", [STATE]: REST,
};
/** Of a few values, the one most of them are: the first such on a tie. A border's color is this of its sides' colors. */
export function mostOf<T>(values: T[]): T | undefined {
  const count = (value: T) => values.filter((other) => other === value).length;
  return values.find((value) => values.every((other) => count(value) >= count(other)));
}
/**
 * How a border whose sides differ in color is drawn as one gradient: in bands down the frame where left and right are one color,
 * across it where top and bottom are. The sides come from the top around to the right; one with no line is undefined, and is free.
 */
export function bandsOf<T>([top, right, bottom, left]: (T | undefined)[]): "down" | "across" | undefined {
  const one = (a: T | undefined, b: T | undefined) => a === undefined || b === undefined || a === b;
  return one(left, right) ? "down" : one(top, bottom) ? "across" : undefined;
}
/** The dashes of a border this wide, as the reader's browser draws them: the length of a dash and of the space after it. None for a solid border. */
export const dashesOf = (style: string, width: number): number[] =>
  style === "dashed" ? (width < 3 ? [3 * width, 2 * width] : [2 * width, width]) : style === "dotted" ? [width, width] : [];
export type PartKind = "box" | "text" | "icon" | "instance";
/** The fields of a part. A component part has one for each option its styles name. */
export const fieldsOf = (kind: PartKind, styles: object = {}): readonly string[] =>
  kind === "text" ? TEXT_FIELDS : kind === "icon" ? ICON_FIELDS : kind === "instance" ? [...Object.keys(styles).filter((field) => field.startsWith("prop:")), STATE, ...("color" in styles ? ["color"] : []), ...INSTANCE_FIELDS.slice(1)] : BOX_FIELDS;
/** A part with `component` is another component, one with `text` is a text, one with `svg` is a drawing, any other is a box. */
export const kindOf = (part: { component?: unknown; text?: unknown; svg?: unknown }): PartKind => (part.component !== undefined ? "instance" : part.text !== undefined ? "text" : part.svg !== undefined ? "icon" : "box");
/** The kind of Figma layer each kind of part is. */
/** A drawing's markup without the size its `svg` element is laid out at: a drawing is the same drawing where its shapes are the same. */
export const shapesOf = (markup = ""): string => markup.replace(/^<svg\b[^>]*>/, (open) => open.replace(/ (?:width|height)="[^"]*"/g, ""));
/** The same, held against another: a view box that only says the drawing's own size draws as none does (0327). */
const plainOf = (markup = ""): string => shapesOf(markup.replace(/^<svg\b[^>]*>/, (open) => ((w, h) => (w && h ? open.replace(` viewBox="0 0 ${w} ${h}"`, "") : open))(/ width="([\d.]+)"/.exec(open)?.[1], / height="([\d.]+)"/.exec(open)?.[1])));
/** What a shape or a gradient's stop has where nothing is said of it. All but the last four an element hands down to what it holds. */
const UNSAID: Record<string, string> = { fill: "#000000", stroke: "none", "stroke-width": "1", "fill-opacity": "1", "stroke-opacity": "1", "stroke-linecap": "butt", "stroke-linejoin": "miter", "stroke-miterlimit": "4", "stroke-dasharray": "none", "stroke-dashoffset": "0", "fill-rule": "nonzero", "clip-rule": "nonzero", opacity: "1", offset: "0", "stop-color": "#000000", "stop-opacity": "1" };
const HANDED = new Set(Object.keys(UNSAID).slice(0, -4));
/** The colors that have a plain name. Figma writes the first two by it. */
const NAMED: Record<string, string> = { white: "#fff", black: "#000", red: "#f00", lime: "#0f0", blue: "#00f", yellow: "#ff0", aqua: "#0ff", cyan: "#0ff", fuchsia: "#f0f", magenta: "#f0f", gray: "#808080", grey: "#808080", silver: "#c0c0c0", maroon: "#800000", green: "#008000", navy: "#000080", olive: "#808000", purple: "#800080", teal: "#008080", orange: "#ffa500" };
/**
 * What a drawing's markup draws, as text (0425): without its names for a screen reader, blanks and what a drawing program keeps for itself; each color and
 * each length in one form, what an element hands down on the shapes and the words in it, no word for what they are anyway, its ids in the order they are
 * asked for, and each element's attributes in the order of their names. Whether the drawing's own element cuts off what stands outside it is not held
 * against another: Figma's side writes it, and what a browser reads leaves it out (0592).
 */
function paintOf(markup: string): string {
  const held = painted.get(markup);
  if (held !== undefined) return held;
  const open: { name: string; paint: [string, string][] }[] = [];
  const all = markup.replace(/<!--[\s\S]*?-->|<(title|desc|metadata)\b[^>]*?(?:\/>|>[\s\S]*?<\/\1>)/g, "").replace(/<(\/?)([\w:-]+)([^>]*?)(\/?)>|[^<]+/g, (piece, end: string, name: string, its: string, alone: string) => {
    if (name === undefined || end) return end ? (open.pop(), piece) : open.some((one) => one.name === "text") ? piece : piece.trim();
    const said = [...its.matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(([, one, value, or]): [string, string] => [one!, value ?? or!]).filter(([one, value]) => !/^(aria-|data-|xmlns|(role|focusable|tabindex|version|p-id|t|xml:space)$)/.test(one) && (open.length > 0 || one !== "overflow") && !/^(xMidYMid( meet)?|mask-type: ?luminance;?)$/.test(value)).map(([one, value]): [string, string] => {
      const tint = /^(fill|stroke)$|color$/.test(one) ? (cssColor(value) ?? colorOf(canon(NAMED[value.toLowerCase()] ?? value))) : undefined;
      return [one, tint ? color(tint) : one !== "id" && /^(?:-?(?:\d+(?:\.\d*)?|\.\d+)(?:px)?(?:[\s,]+|$))+$/.test(value) ? value.trim().split(/[\s,]+/).map(parseFloat).join(" ") : value];
    });
    const paint = [...new Map([...(open.at(-1)?.paint ?? []), ...said.filter(([one]) => HANDED.has(one))])];
    if (!alone) open.push({ name, paint });
    const own = [...said.filter(([one]) => !HANDED.has(one)), ...(/^(path|rect|circle|ellipse|line|poly\w+|text|tspan|textPath|use)$/.test(name) ? paint : [])];
    return `<${name}${own.filter(([one, value]) => UNSAID[one] !== value).map(([one, value]) => ` ${one}="${value}"`).sort().join("")}>${alone && `</${name}>`}`;
  });
  const ids = [...new Set([...all.matchAll(/(?:url\(#|href="#)([^)"]+)/g)].map((hit) => hit[1]!))];
  const out = all.replace(/ id="([^"]*)"/g, (_, id: string) => (ids.includes(id) ? ` id="${ids.indexOf(id)}"` : "")).replace(/(url\(#|href="#)([^)"]+)/g, (_, up: string, id: string) => `${up}${ids.indexOf(id)}`);
  painted.set(markup, out);
  return out;
}
const painted = new Map<string, string>();
/** A drawing with its view box widened to the shape of the box it stands in: it is drawn whole in the middle of either (0393). */
function viewIn(markup: string, [w, h]: readonly [number, number]): string {
  // One told to stand elsewhere in its box, or to be stretched to it, is not drawn in the middle. And a place in percent is of the view, and would move with it.
  if (/^<svg\b[^>]* preserveAspectRatio="(?!xMidYMid(?: meet)?")|<(?!(?:\w+Gradient|stop|mask|filter|pattern|fe\w+)\b(?![^>]*userSpace))[^>]* (?:[xy][12]?|[cr][xy]|r|width|height|stroke-\w+)="[^"%]*%/.test(markup)) return markup;
  return markup.replace(/ viewBox="([-\d.]+) ([-\d.]+) ([\d.]+) ([\d.]+)"/, (said, ...all) => {
    const [x, y, wide, high] = all.slice(0, 4).map(Number) as [number, number, number, number];
    const [to, down] = [Math.max(wide, (high * w) / h), Math.max(high, (wide * h) / w)], round = (n: number) => Math.round(n * 100) / 100 + 0;
    return wide > 0 && high > 0 ? ` viewBox="${round(x - (to - wide) / 2)} ${round(y - (down - high) / 2)} ${round(to)} ${round(down)}"` : said;
  });
}
/** Whether two drawings draw the same. `box`: the size of the box both stand in, where it is known. */
export const sameShapes = (a = "", b = "", box?: readonly [number, number]): boolean => a === b || [shapesOf, plainOf].some((form) => ((one, other) => one === other || (box !== undefined && paintOf(viewIn(form(a), box)) === paintOf(viewIn(form(b), box))))(paintOf(form(a)), paintOf(form(b))));
/**
 * The markup of a drawing's layer as a new component takes it (0417): Figma's own SVG of one a designer made, or the markup the tool made it from.
 * One made in a single color that is not the text color takes that color as its text color, as a designer's drawing of one color does: `ink` says which.
 */
export function drawnIn({ svg, drawn }: { svg?: string; drawn?: string }): { svg: string; ink?: string } | undefined {
  if (svg || drawn === undefined) return svg ? { svg } : undefined;
  const held = cleaned.get(drawn);
  if (held) return held;
  // One the page made of a box (`data-cut`) says its paint as it was computed there; the page says it of an svg element in a browser's words.
  const plain = drawn.replace(/ data-cut="[^"]*"/, "").replace(/="(#[0-9a-f]{6})"/g, (_, hex: string) => ((c) => `="rgb(${c.r}, ${c.g}, ${c.b})"`)(colorOf(hex)!)).replace(/ stroke-width="([\d.]+)"/g, ' stroke-width="$1px"');
  const [own, inks] = [drawn.includes(" data-cut=") ? plain : drawn, new Set([...drawn.matchAll(/ (?:fill|stroke)="(?!none")([^"]*)"/g)].map((hit) => hit[1]!))];
  const ink = inks.size === 1 && !/<(image|use|text|linearGradient|radialGradient)\b/.test(own) ? (cssColor([...inks][0]!) ?? colorOf([...inks][0]!)) : undefined;
  // A shape that says no paint is black: then the drawing has that color too.
  const all = ink !== undefined && [...own.matchAll(/<(?:path|rect|circle|ellipse|line|poly\w+)\b[^>]*>/g)].every(([shape]) => / fill="/.test(shape));
  const out = all ? { svg: own.replace(/ (fill|stroke)="(?!none")[^"]*"/g, ' $1="currentColor"'), ink: color(ink) } : { svg: own };
  cleaned.set(drawn, out);
  return out;
}
const cleaned = new Map<string, { svg: string; ink?: string }>();
export const sumOf = (text: string): string => [...text].reduce((sum, one) => Math.imul(sum ^ one.codePointAt(0)!, 0x01000193) >>> 0, 0x811c9dc5).toString(36);
/** A drawing's markup in a few letters, to know it by in the last agreed copy (0461). */
export const markOf = (markup = ""): string => sumOf(shapesOf(markup));
/**
 * What the shapes of a drawing in Figma are, in a few letters and numbers, whatever size it stands at (0461). `words`: what is the same or is not;
 * `points`: where everything stands in it, as shares of its size; `lines`: how wide its lines are in pixels, in a drawing `wide` pixels wide.
 */
export const printFrom = (words: string, points: number[], lines: number, wide: number): string =>
  [sumOf(words), points.length, ...[...[() => 1, Math.cos, Math.sin].map((weigh) => points.reduce((sum, one, i) => sum + one * weigh(i), 0)), lines, lines / (wide || 1)].map((n) => Math.round(n * 1e5) / 1e5 + 0)].join(" ");
/** Whether two prints are of one drawing. Its lines are as wide as they were, or scaled with it: a person who resizes a drawing leaves them, and the tool does not (0156). */
export const samePrint = (a: string, b: string): boolean => {
  const [x, y] = [a.split(" "), b.split(" ")], near = (i: number) => Math.abs(Number(x[i]) - Number(y[i])) < 0.005;
  return x[0] === y[0] && x[1] === y[1] && [2, 3, 4].every(near) && (near(5) || near(6));
};
export const LAYER_OF = { box: "frame", text: "text", icon: "icon", instance: "instance" } as const;

/** One part of a component. A part with `text` is a text, one with `svg` is a drawing; any other part is a box. */
export interface Part {
  /** The side that alone has the part and every part under it (0057). Left out: both have it. */
  only?: Spoke;
  /** The id of another contract (0167): the part is that component, and what is in it is that contract's. */
  component?: string;
  /** For a component: the prop of this one it is given through (0168). Left out: this component always has it. */
  slot?: string;
  /** For a component: what its text props say, by their names. This component's text prop, or the words themselves. */
  texts?: Record<string, { prop: string } | string>;
  /** The text prop that fills it, or the literal text it always shows. */
  text?: { prop: string } | string;
  /** The markup of the drawing, an `svg` element that stands on its own. */
  svg?: string;
  /** The true/false prop that shows it, and the options of one option prop where it is shown whatever that prop says (0216). Left out: always shown. */
  visible?: { prop: string; always?: Record<string, string[]> };
  styles?: Record<string, string>;
  bindings?: {
    /** A CSS selector under the parent part's element. A text with none is its parent's own text. */
    code?: { selector?: string };
    /** The layer's name under the parent part's layer. Left out: the part's name. */
    figma?: { layer?: string };
  };
  parts?: Record<string, Part>;
}
export interface Anatomy {
  root: Part;
}
/** Whether a part that a true/false prop shows is shown in this combination whatever the prop says (0216). */
export const alwaysShown = ({ visible }: Part, values: Record<string, string>): boolean => Object.entries(visible?.always ?? {}).some(([prop, options]) => options.includes(values[prop]!));
/** Changes the look where every entry of `if` holds: enum props by name, and `state`. Later rules win. */
export interface Rule {
  if: Record<string, string>;
  set: Record<string, Record<string, string | null>>;
}
/** The look without the tree: what each part has to start with, and the rules. Null: nothing is said there. */
export interface Rules {
  styles: Record<string, Record<string, string | null>>;
  when: Rule[];
}

export interface FlatPart {
  name: string;
  parent?: string;
  kind: PartKind;
  part: Part;
  fields: readonly string[];
}
/** Every part from the root down, parents before their children. The root's name is "root". */
/** The parts, each after the part it is in. With a side: without those the other side alone has (0057). */
export function partsOf(anatomy: Anatomy | undefined, side?: Spoke): FlatPart[] {
  const list: FlatPart[] = [];
  const walk = (name: string, part: Part, parent?: string) => {
    if (side && part.only && part.only !== side) return;
    list.push({ name, ...(parent === undefined ? {} : { parent }), kind: kindOf(part), part, fields: fieldsOf(kindOf(part), part.styles).filter((field) => field !== CONTENT || typeof part.text === "string") });
    for (const [child, value] of Object.entries(part.parts ?? {})) walk(child, value, name);
  };
  if (anatomy?.root) walk("root", anatomy.root);
  return list;
}

const escape = (text: string) => text.replace(/[%,=]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
/** One combination of enum options as text: "size=sm,variant=primary", names sorted; "-" when there are none. */
export function variantKey(values: Record<string, string>): string {
  const names = Object.keys(values).sort();
  return names.length ? names.map((name) => `${escape(name)}=${escape(values[name]!)}`).join(",") : "-";
}

/** The combinations a component has: its enum props (contract names) with their options, and its states. */
export interface Space {
  /** `sides`: the options each side shows, where the contract keeps the prop, or some of its options, on one side (0054). */
  props: { name: string; options: string[]; default?: string; sides?: Record<Spoke, string[]> }[];
  /** Without the resting state. */
  states: string[];
  /** How far the contract reaches (0056): the most props a combination may have away from rest. Left out: every combination. */
  reach?: number;
}
/** One combination: an option for every enum prop, and "default" or a state. */
export interface Cell {
  values: Record<string, string>;
  state: string;
}
/** The option a prop rests at: its default, or its first option when none is stated. */
const restOf = (prop: Space["props"][number]): string => (prop.default !== undefined && prop.options.includes(prop.default) ? prop.default : (prop.options[0] ?? ""));
/**
 * Whether an option is a step away from rest (0056). The reach is counted in what code has: an option only Figma has (0054) is none,
 * because nothing is mounted for it, and a set in Figma has it in every combination of the others.
 */
const steps = (prop: Space["props"][number], option: string | undefined): boolean => option !== restOf(prop) && (prop.sides?.code ?? prop.options).includes(option ?? "");
/** How many props a combination has away from rest. */
export const awayOf = (space: Space, values: Record<string, string>): number => space.props.filter((prop) => steps(prop, values[prop.name])).length;
/**
 * How many combinations have exactly none, one, two and so on of their props away from rest. `sizes`: how many options each prop has.
 * `free`: how many of them are no step away (one where not given: the resting option).
 */
export const awayCounts = (sizes: number[], free: number[] = []): number[] =>
  sizes.reduce<number[]>((counts, size, at) => [...counts, 0].map((count, away) => count * (free[at] ?? 1) + (away ? counts[away - 1]! * (size - (free[at] ?? 1)) : 0)), [1]);
/** Every combination in every state, within the space's reach (0056). The first prop changes slowest; the resting state comes first. */
export function cells(space: Space): Cell[] {
  const reach = space.reach ?? Infinity;
  const rows = (side?: Spoke) =>
    space.props.reduce<[values: Record<string, string>, away: number][]>((rows, prop) => rows.flatMap(([row, away]) => ((side && prop.sides?.[side]) ?? prop.options).flatMap((option): [Record<string, string>, number][] => {
      const far = away + Number(steps(prop, option));
      return far > reach ? [] : [[{ ...row, [prop.name]: option }, far]];
    })), [[{}, 0]]).map(([row]) => row);
  // Where something is kept on one side (0054): code's combinations, then those only Figma has. Never the product of the two.
  const seen = new Set<string>();
  const all = space.props.some((prop) => prop.sides) ? [...rows("code"), ...rows("figma")].filter((values) => seen.size !== seen.add(variantKey(values)).size) : rows();
  return all.flatMap((values) => [REST, ...space.states].map((state) => ({ values, state })));
}
/** Whether a side shows a combination: each prop is at an option that side has. */
export const shows = (space: Space, side: Spoke, cell: Cell): boolean => space.props.every((prop) => !prop.sides || prop.sides[side].includes(cell.values[prop.name]!));
export const cellKey = (cell: Cell): string => addr(variantKey(cell.values), cell.state);
/** The combination with every prop at its default (its first option when none is stated), at rest. */
export const restCell = (space: Space): Cell => ({
  values: Object.fromEntries(space.props.map((prop) => [prop.name, restOf(prop)])),
  state: REST,
});
/** The address of one value: one field of one part in one combination. A large component has a million of them, so what they begin with is held for each combination. */
export const lookAddr = (cell: Cell, part: string, field: string): string => {
  let head = heads.get(cell);
  if (head === undefined) heads.set(cell, (head = `look/${cellKey(cell)}`));
  return `${head}/${encode(part)}/${encode(field)}`;
};
const heads = new WeakMap<Cell, string>();
/** A look address taken apart; `cell` is the combination's key, as it stands in the address. Undefined for any other address. */
export function lookParts(address: string): { cell: string; part: string; field: string } | undefined {
  if (!address.startsWith("look/")) return undefined;
  const field = address.lastIndexOf("/"), part = address.lastIndexOf("/", field - 1), state = address.indexOf("/", 5);
  return state < 0 || address.lastIndexOf("/", part - 1) !== state ? undefined : { cell: address.slice(5, part), part: decode(address.slice(part + 1, field)), field: decode(address.slice(field + 1)) };
}

/** The second and later of the layers of one frame that have one name, by their place among them (0193): "Item[2]". */
const NTH = /^([^]*)\[([1-9]\d*)\]$/;
/** The layer a name stands for among those of one frame: the first with that name, or the one at that place among the ones that share a name. */
export function layerNamed<T extends { name: string }>(layers: readonly T[], name: string): T | undefined {
  const hit = NTH.exec(name);
  return layers.find((one) => one.name === name) ?? (hit ? layers.filter((one) => one.name === hit[1])[Number(hit[2]) - 1] : undefined);
}
/** The name that stands for a layer among those beside it. */
export function nameAmong<T extends { name: string }>(layers: readonly T[], layer: T): string {
  const at = layers.filter((one) => one.name === layer.name).indexOf(layer);
  return at > 0 ? `${layer.name}[${at + 1}]` : layer.name;
}

/**
 * Where a part's element is, under its parent part's element: one step to a child, written
 * "tag", "tag.class", ".class" or "tag:nth-of-type(n)", or the mark of a component the tool wrote (`markStep`). The first child that fits is taken.
 */
export const STEP = /^(?:::before|::after|::placeholder|::picture(?:\.dsc-layer-[1-9]\d*)?|\[data-scope="[A-Za-z][A-Za-z0-9]*"\]\[data-part="[\w-]+"\]|(?=.)(?:[a-z][a-z0-9-]*)?(?:\.[A-Za-z_][\w-]*)*(?::nth-of-type\([1-9]\d*\))?)$/;
/** The step that finds an element by the mark the tool wrote on it: the component's name and the part's. It names no tag. */
export const markStep = (scope: string, part: string): string => `[data-scope="${scope}"][data-part="${part}"]`;
/** Whether an element is one a stylesheet adds before or after another's content. */
export const isPseudo = (tag: string): boolean => tag.startsWith("::");

export const isToken = (value: string): boolean => /^\{[^{}]+\}$/.test(value);
export const tokenId = (value: string): string => value.slice(1, -1);

/** Red, green and blue from 0 to 255; alpha from 0 to 1. */
export interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

/** A number the one way it is written: at most two decimals. */
export function num(n: number): string {
  const rounded = Math.round(n * 100) / 100;
  return String(rounded === 0 ? 0 : rounded);
}
/** A length the one way it is written: pixels, at most two decimals. */
export const px = (n: number): string => `${num(n)}px`;
/** A length in pixels. One a browser says with an exponent, a million or more, is endless (`calc(infinity * 1px)`), and is said as an endless corner is by hand (0488). */
export function pxOf(value: string): number | undefined {
  const hit = /^(-?\d+(?:\.\d+)?(?:e-\d+)?)(e\+?\d+)?px$/.exec(value);
  return hit ? (hit[2] ? Math.sign(Number(hit[1])) * 9999 : Number(hit[1])) : undefined;
}

/**
 * A color the one way it is written: "#rrggbb", "#rrggbb/NN%" with alpha, "transparent" with none.
 * Alpha is cut to 8 bits first, so a browser's 0.16 and Figma's 0.1599999 give the same text.
 */
export function color(c: Rgba): string {
  const percent = Math.round((Math.round(Math.min(1, Math.max(0, c.a)) * 255) / 255) * 100);
  if (percent === 0) return "transparent";
  const hex = [c.r, c.g, c.b].map((n) => Math.min(255, Math.max(0, Math.round(n))).toString(16).padStart(2, "0")).join("");
  return percent === 100 ? `#${hex}` : `#${hex}/${percent}%`;
}
/** The font families that are keywords of CSS, not names of fonts. */
export const GENERIC_FAMILY = /^(serif|sans-serif|monospace|cursive|fantasy|system-ui|ui-serif|ui-sans-serif|ui-monospace|ui-rounded|emoji|math|fangsong)$/;
export function colorOf(value: string): Rgba | undefined {
  if (value === "transparent") return { r: 0, g: 0, b: 0, a: 0 };
  const hit = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})(?:\/(\d{1,2})%)?$/.exec(value);
  if (!hit) return undefined;
  const [r, g, b] = [hit[1]!, hit[2]!, hit[3]!].map((pair) => parseInt(pair, 16));
  return { r: r!, g: g!, b: b!, a: hit[4] === undefined ? 1 : Number(hit[4]) / 100 };
}
/** A hand-written value in the one form it is compared in: "#2563EB" and "8.0px" read as "#2563eb" and "8px". */
export function canon(value: string): string {
  const text = unpathed(value.trim());
  if (/^("(?!wght")[\w ]{4}"\s+-?(\d*\.)?\d+(,\s*(?=")|$))+$/.test(text)) return axesText(axesOf(text)); // Only a whole list of axes without the weight (0443): the contract's check refuses any other.
  if (isToken(text) || text.startsWith("<svg") || text.startsWith('"')) return text;
  // Shadows: each piece is a length, a color or a word.
  if (text.includes(" ")) return text.split(", ").map((one) => one.split(" ").map(canon).join(" ")).join(", ");
  const length = /^(-?\d+(?:\.\d+)?)px$/.exec(text);
  if (length) return px(Number(length[1]));
  if (/^\d*\.\d+$/.test(text)) return num(Number(text));
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(text);
  const hex = short ? `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}` : text;
  const parsed = colorOf(hex.toLowerCase().replace(/\/100%$/, ""));
  return parsed ? color(parsed) : text;
}

/** One shadow of a box: outside it, or inside it (`inset`). */
export interface Shadow {
  inset: boolean;
  x: number;
  y: number;
  blur: number;
  spread: number;
  color: Rgba;
  /** The token its color is, where it is one (0243). `color` is then what it is worth, where that is known. */
  token?: string;
  /** The tokens its lengths are, where some are (0249). The length is then what the token is worth, where that is known. */
  sized?: Partial<Record<Gauge, string>>;
}
/** A shadow's lengths, in the order they are written. */
export const GAUGES = ["x", "y", "blur", "spread"] as const;
export type Gauge = (typeof GAUGES)[number];
/** Shadows the one way they are written: "none", or each as "x y blur spread color" with "inset " in front of an inner one, joined by ", ". */
export const shadowText = (list: Shadow[]): string =>
  list.map((s) => `${s.inset ? "inset " : ""}${GAUGES.map((at) => (s.sized?.[at] === undefined ? px(s[at]) : `{${s.sized[at]}}`)).join(" ")} ${s.token === undefined ? color(s.color) : `{${s.token}}`}`).join(", ") || "none";
/** Those that draw something (0245): a class can put a list together from pieces that are nothing until another class says them. One whose color is a token can show in another mode. */
export const drawnShadows = (list: Shadow[]): Shadow[] => list.filter((one) => (one.token !== undefined || one.color.a > 0) && (one.sized !== undefined || GAUGES.some((at) => one[at] !== 0)));
/** CSS draws the first shadow on top and Figma the last (seen on 2026-12-06), so the order turns around between them. */
export const turnShadows = (text: string): string => text.split(", ").reverse().join(", ");
/** The corners a gradient's line can run to. The angle it then runs at depends on the size of the box. */
export const DIAGONALS = ["to top right", "to bottom right", "to bottom left", "to top left"] as const;
/** The angle of a gradient that runs to a corner of a box of this size, as CSS has it: the line across it at half way goes through the two other corners. */
export function cornerAngle(corner: string, width: number, height: number): number {
  const up = (Math.atan2(height, width) * 180) / Math.PI;
  return [up, 180 - up, 180 + up, 360 - up][(DIAGONALS as readonly string[]).indexOf(corner)] ?? 0;
}
/**
 * A gradient along a line: the angle the line runs at, as CSS counts it (0 is up, 90 is to the right), or the corner it runs to,
 * and its colors, each at a percent of the line.
 */
export interface Gradient { angle: number | (typeof DIAGONALS)[number]; stops: { color: Rgba; at: number; /** The token it is, where it is one (0587). `color` is then what it is worth, where that is known. */ token?: string }[] }
/** A gradient around the middle of the box, as CSS draws one when nothing more is said: an ellipse of the box's shape that reaches its corners. */
export interface Radial { radial: true; stops: Gradient["stops"] }
/** A picture as a background: the hash of the file's bytes (SHA-1), and how it is fitted to the box: over all of it, all of it inside, or again and again at its own size, or a piece of it (0214). */
export interface Picture { hash: string; fit: "cover" | "contain" | "repeat" | `${number}% ${number}% at ${number}% ${number}%` }
const FIT = "cover|contain|repeat|[\\d.]+% [\\d.]+% at [\\d.]+% [\\d.]+%";
/** A picture as the look writes it, without its file's path. */
export const PICTURED = new RegExp(`url\\(#([0-9a-f]{40})\\) (${FIT})`, "g");
/**
 * The piece of a picture a box shows, where the picture is at least as large as the box and leaves none of it free: how large it is drawn and where it
 * stands, across and down, in percents of the box as CSS counts them. Where it is as long as the box its place moves nothing: the middle.
 */
export function pieceOf(size: number[], at: number[]): Picture["fit"] | undefined {
  const places = at.map((one, i) => (Math.abs(size[i]! - 100) < 0.01 ? 50 : one));
  if (!size.every((one) => one >= 99.99) || !places.every((one) => one >= -0.01 && one <= 100.01)) return undefined;
  return [size, places].map((pair) => pair.map((one) => `${num(Math.min(Math.max(one, 0), pair === places ? 100 : one))}%`).join(" ")).join(" at ") as Picture["fit"];
}
export type Background = Gradient | Radial | Picture;
/** A picture larger than this, in bytes, is named and not sent to Figma. */
export const PICTURE_LIMIT = 4 * 1024 * 1024;
/** The most combinations of options and states a look is compared over. On the first real system 5,616 took 66 seconds and 1.4 GB, and 17,280 and more filled the heap. */
export const COMBINATION_LIMIT = 6000;
/**
 * Backgrounds the one way they are written, the top one first, joined by ", ". None: "none". A gradient: `linear-gradient(180deg, #2563eb 0%, #1d4ed8 100%)`.
 * A picture: `url(#<hash>) cover`. A contract's file has the picture's path before the "#", for the reader; the sides compare without it.
 */
export const backgroundText = (list: Background[]): string =>
  list.map((one) => {
    if ("hash" in one) return `url(#${one.hash}) ${one.fit}`;
    const stops = one.stops.map((stop) => `${stop.token === undefined ? color(stop.color) : `{${stop.token}}`} ${num(stop.at)}%`).join(", ");
    return "radial" in one ? `radial-gradient(${stops})` : `linear-gradient(${typeof one.angle === "number" ? `${num(one.angle)}deg` : one.angle}, ${stops})`;
  }).join(", ") || "none";
const eachGradient = (text: string): string[] => (text === "none" ? [] : text.split(/, (?=linear-gradient\(|radial-gradient\(|url\()/));
/**
 * The same value without the path a contract's file gives a picture. A path may have a bracket in it; it ends at the "#" of the hash.
 * Each background by itself: one with no hash is never taken for the start of the next one's path.
 */
export const unpathed = (text: string): string => (text.includes("url(") ? eachGradient(text).map((one) => one.replace(/^url\([^#]*#([0-9a-f]{40})\)/, "url(#$1)")).join(", ") : text);
/** A picture written with its file's path, where that reads back as the picture: not a path with a "#", a quote or a backslash in it, or one that reads as two backgrounds. */
export const pathed = (path: string, hash: string): string | undefined => (!/["\\]/.test(path) && unpathed(`url(${path}#${hash}) cover`) === `url(#${hash}) cover` ? `url(${path}#${hash})` : undefined);
/** Figma has the last fill on top, CSS the first background. The same gradients, the other way around. */
export const turnBackgrounds = (text: string): string => eachGradient(text).reverse().join(", ") || "none";
/** The gradients a text written that way stands for. Undefined when it is not written that way. */
export function backgroundsOf(text: string): Background[] | undefined {
  const list: Background[] = [];
  for (const one of eachGradient(text)) {
    const picture = new RegExp(`^${PICTURED.source}$`).exec(one);
    if (picture) {
      list.push({ hash: picture[1]!, fit: picture[2] as Picture["fit"] });
      continue;
    }
    const hit = /^(linear|radial)-gradient\((?:(?:(\d+(?:\.\d+)?)deg|(to (?:top|bottom) (?:left|right))), )?(.+)\)$/.exec(one);
    const [, shape, degrees, corner] = hit ?? [];
    const stops = (hit?.[4] ?? "").split(", ").map((stop) => {
      const [tint = "", at = ""] = stop.split(" ");
      const [rgba, percent] = [isToken(tint) ? { r: 0, g: 0, b: 0, a: 1 } : colorOf(tint), /^(\d+(?:\.\d+)?)%$/.exec(at)];
      return rgba && percent && Number(percent[1]) <= 100 ? { color: rgba, at: Number(percent[1]), ...(isToken(tint) && { token: tokenId(tint) }) } : undefined;
    });
    // A gradient along a line says where it runs, and one around the middle does not.
    if (!hit || (shape === "linear") === (degrees === undefined && corner === undefined) || Number(degrees ?? 0) >= 360 || stops.length < 2 || stops.some((stop) => !stop)) return undefined;
    if (shape === "radial") list.push({ radial: true, stops: stops as Gradient["stops"] });
    else list.push({ angle: degrees === undefined ? (corner as (typeof DIAGONALS)[number]) : Number(degrees), stops: stops as Gradient["stops"] });
  }
  return list;
}
/** The shadows a text written that way stands for. Undefined when it is not written that way. */
export function shadowsOf(text: string): Shadow[] | undefined {
  const list: Shadow[] = [];
  for (const one of text === "none" ? [] : text.split(", ")) {
    const pieces = one.split(" ");
    const inset = pieces[0] === "inset";
    const lengths = pieces.slice(inset ? 1 : 0, -1);
    const [x, y, blur, spread] = lengths.map((one) => (isToken(one) ? 0 : pxOf(one)));
    const [last, sized] = [pieces.at(-1) ?? "", Object.fromEntries(lengths.flatMap((one, n) => (isToken(one) ? [[GAUGES[n], tokenId(one)]] : [])))];
    const tint = isToken(last) ? { r: 0, g: 0, b: 0, a: 1 } : colorOf(last);
    if (pieces.length !== (inset ? 6 : 5) || x === undefined || y === undefined || blur === undefined || blur < 0 || spread === undefined || !tint) return undefined;
    list.push({ inset, x, y, blur, spread, color: tint, ...(isToken(last) ? { token: tokenId(last) } : {}), ...(Object.keys(sized).length ? { sized } : {}) });
  }
  return list;
}
/** The tokens a value names: it is one, or it is a list of shadows or gradients with some in it (0243, 0587). A name with a space or a comma in it cannot stand in a list. Words and drawings have none. */
export const tokensIn = (value: string): string[] => (isToken(value) ? [tokenId(value)] : /^("|<svg)/.test(value) ? [] : [...value.matchAll(/(?<!url\()(?<![^\s,(])\{([^{}\s,]+)\}/g)].map((hit) => hit[1]!));
/** What a side says in other words that are as true (0211), by address: one, or several. */
export type Also = Map<string, string | string[]>;

/**
 * A color as a browser prints it: "rgb(1, 2, 3)" or "rgba(1, 2, 3, 0.5)", and the two forms it prints for a mixed color (`color-mix`),
 * "color(srgb 0.5 0.5 0.5 / 0.4)" and "oklab(0.7 0 -0.03 / 0.4)", a relative color in linear light (0314), and a color written as "oklch(0.6 0.2 250)", "lab(98 0 0)"
 * or "lch(60 60 30)", which it prints as written, as the red, green and blue they come to. Anything else is not read.
 */
export function cssColor(text: string): Rgba | undefined {
  const hit = /^rgba?\(\s*([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\s*\)$/.exec(text.trim());
  if (hit) return { r: Math.round(Number(hit[1])), g: Math.round(Number(hit[2])), b: Math.round(Number(hit[3])), a: hit[4] === undefined ? 1 : Number(hit[4]) };
  const mixed = /^(color\(srgb-linear|color\(srgb|oklab\(|oklch\(|lab\(|lch\()\s*(-?[\d.e-]+|none) (-?[\d.e-]+|none) (-?[\d.e-]+|none)(?: \/ ([\d.]+))?\)$/.exec(text.trim());
  if (!mixed) return undefined;
  const [first, second, third] = mixed.slice(2, 5).map((part) => (part === "none" ? 0 : Number(part))) as [number, number, number];
  // A color told by its lightness, its strength and its hue (oklch) is the same color in oklab: the hue is the angle the other two turn by.
  const [x, y, z] = /lch\($/.test(mixed[1]!) ? [first, second * Math.cos((third * Math.PI) / 180), second * Math.sin((third * Math.PI) / 180)] : [first, second, third];
  // Oklab to light as the eye's three cones take it, to linear red, green and blue, to the curve a screen has (Ottosson's matrices).
  const cones = [x + 0.3963377774 * y + 0.2158037573 * z, x - 0.1055613458 * y - 0.0638541728 * z, x - 0.0894841775 * y - 1.291485548 * z].map((cone) => cone ** 3) as [number, number, number];
  const linear = [[4.0767416621, -3.3077115913, 0.2309699292], [-1.2684380046, 2.6097574011, -0.3413193965], [-0.0041960863, -0.7034186147, 1.707614701]].map((row) => row[0]! * cones[0] + row[1]! * cones[1] + row[2]! * cones[2]);
  // Lab and lch (0508): to the light of a white page at noon, to linear red, green and blue.
  const [fy, back] = [(x + 16) / 116, (n: number) => (n ** 3 > 216 / 24389 ? n ** 3 : (116 * n - 16) / (24389 / 27))], light = [0.9642956764 * back(y / 500 + fy), x > 8 ? fy ** 3 : x / (24389 / 27), 0.8251046025 * back(fy - z / 200)] as const;
  const noon = [[3.1341359570, -1.6173863321, -0.4906619460], [-0.9787955029, 1.9162545673, 0.0334427312], [0.0719553799, -0.2289768264, 1.4053860583]].map((row) => row[0]! * light[0] + row[1]! * light[1] + row[2]! * light[2]);
  // A color in linear light needs only the curve (0314).
  const [r, g, b] = (mixed[1] !== "color(srgb" ? (mixed[1] === "color(srgb-linear" ? [x, y, z] : /^l/.test(mixed[1]!) ? noon : linear).map((part) => (part <= 0.0031308 ? 12.92 * part : 1.055 * part ** (1 / 2.4) - 0.055)) : [x, y, z]).map((part) => Math.round(Math.min(1, Math.max(0, part)) * 255)) as [number, number, number];
  return { r, g, b, a: mixed[5] === undefined ? 1 : Number(mixed[5]) };
}

// ---- What the React reader is asked for, and what it hands back ----

/** What stands in for a text prop's words when a component is mounted: this, then the prop's name. */
export const MARKER = "dsc:";

/** The CSS properties read from every element: what the fields are made of, and a watch list of what is not carried. */
export const CSS_PROPS = [
  "display", "flex-direction", "justify-content", "align-items", "row-gap", "column-gap",
  ...STATED, "box-sizing", "flex-grow", "align-self", "vertical-align", "position", "z-index", "float",
  "grid-template-areas", "grid-auto-flow", "grid-auto-columns", "grid-auto-rows", "justify-items", "align-content", "justify-self", "order", ...LINES,
  "padding-top", "padding-right", "padding-bottom", "padding-left",
  "background-color", "background-image",
  "border-top-width", "border-right-width", "border-bottom-width", "border-left-width",
  "border-top-style", "border-right-style", "border-bottom-style", "border-left-style",
  "border-top-color", "border-right-color", "border-bottom-color", "border-left-color",
  "border-top-left-radius", "border-top-right-radius", "border-bottom-right-radius", "border-bottom-left-radius",
  "color", "font-family", "font-size", "font-weight", "font-style", "line-height", "letter-spacing", "text-transform", "text-decoration-line", "text-align", "text-box", "box-shadow", "opacity",
  ...OUTLINE, "overflow", "white-space", "text-overflow", "-webkit-line-clamp", "aspect-ratio",
  // The last two are the width and the height as laid out, where "width" and "height" are read as the styles state them.
  "text-shadow", "content", "inline-size", "block-size", "transform", "transform-origin", "background-size", "background-repeat", "background-position", "object-fit",
  "flex-wrap", "flex-basis", "flex-shrink", "filter", "backdrop-filter", "mix-blend-mode", "background-blend-mode", "clip-path", "mask-image", "border-image-source",
  "rotate", "scale", "translate", "visibility", "writing-mode", "direction", "perspective", "will-change", "contain", "list-style-type",
  // Watched only: each changes what shows, and the look has no field for it.
  "zoom", "unicode-bidi", "background-clip", "background-origin", "background-attachment", "isolation", "overflow-clip-margin", "scrollbar-width", "scrollbar-gutter", "image-rendering", "content-visibility",
  "-webkit-mask-box-image-source", "object-position", "column-count", "column-width", "text-decoration-style", "text-decoration-color", "text-decoration-thickness", "accent-color", "-webkit-text-fill-color", "-webkit-text-stroke-width", "font-synthesis",
  "font-variation-settings", "font-feature-settings", "font-variant-numeric", "font-variant-caps", "font-stretch", "font-kerning", "font-optical-sizing", "font-size-adjust", "font-palette", "text-underline-offset",
  "text-align-last", "font-variant-position", "font-variant-ligatures", "font-variant-east-asian", "font-variant-alternates",
  "text-underline-position", "text-decoration-skip-ink", "text-emphasis-style", "text-combine-upright", "text-indent", "word-spacing", "tab-size", "line-break", "word-break", "hyphens", "text-wrap-style",
] as const;
/** A turn in degrees as the one between -180 (left out) and 180 that looks the same: 270 is -90. */
export const wrapped = (degrees: number): number => ((by) => (by <= -179.995 ? by + 360 : by))(degrees - 360 * Math.ceil((degrees - 180) / 360));
/** Two things the reader adds to an element's styles, which only the layout knows: over how many lines its box breaks, and how many pixels what is in it sticks out of its width. */
/** And that the margins of an element turned by 90 degrees make the room it then takes (0233): the page says those margins as none. */
export const [PIECES, OVER, SPUN] = ["dsc-pieces", "dsc-over", "dsc-spun"];
/** On an element the reader says is not displayed only because all of it lies outside a box that clips it (0211). */
export const BEYOND = "dsc-beyond";
/** On a drawing or an image: the sizes its styles state as all of its box (0426). It is told at the size it is laid out at, and fills as truly. */
export const FILLED = "dsc-filled";
/** On a row whose styles put its items on their baseline, and whose items no words stand on: it is read as one at its top (0360), and its styles' own word is as true. */
export const BASED = "dsc-based";
/** Before a line's width or an outline's distance: the one its styles state, where the browser cut it to whole pixels of its screen (0489). */
export const CUT = "dsc-cut-";
/** On a box around an item: its padding is room the line keeps for letters (0218). */
export const LINED = "dsc-lined";

/**
 * One mount of the component: the props it is given and the state it is put in. A state is
 * forced on the root element ("hover", "active", "focus-visible"); "disabled" is the declared
 * prop, already in `props`. Text props are given a marker, "dsc:<prop>", so their text is found.
 */
export interface RenderCase {
  /** Code prop name to option, for the enum props. */
  values: Record<string, string>;
  /** "default", or the state the component is put in. */
  state: string;
  /** The true/false code prop switched away from its default in this mount, when there is one. */
  flip?: string;
  /** The option prop this mount leaves out, to see which option the component then looks like (0055). `values` has it at rest all the same. */
  without?: string;
  /** Everything the component is mounted with, by code prop name. */
  props: Record<string, string | boolean>;
  /** The width its box is given (0050): pixels or a token. Left out: the box is as wide as the page. */
  width?: string;
}
export interface RenderJob {
  /** The contract id; the answer carries it back. */
  key: string;
  /** The component's file, relative to the folder of dsc.config.json. */
  file: string;
  exportName: string;
  cases: RenderCase[];
  /** What every mount is given besides its own props: the setup's values for the attributes the component declares (0092). */
  given?: Record<string, string | number | boolean>;
  /** The component every mount is put inside, within the setup's wrapper: what a part of a larger component needs around it (0413). */
  parent?: { file: string; exportName: string };
  /** An item with a margin across its row is given as standing in a box of its own (0141): for a new contract, and for one that has a part for such a box: the classes, or tags, of what its boxes are around (0439). */
  boxed?: boolean | string[];
  /** Of those, the ones whose box has the room beside them in the contract: it stays there where it comes out even with the rest of the room (0531). */
  spaced?: string[];
  /** The words a field shows are given (0166): for a new contract, and for one that has a part for them. */
  words?: boolean;
  /** An empty box cut to a polygon is given as a drawing (0230): for a new contract, and for one that has such a drawing. */
  cuts?: boolean;
  /** A drawing with a line or a shadow around it is given as a box with the drawing in it (0455): for a new contract, and for one that has such a box. */
  rings?: boolean | string[];
  /** Whether a background clipped inside a clear border is a box of its own (0450): for a new contract, or one with a part for such a box. */
  clips?: boolean;
  /** The text props, by their names in code: an element that shows one's words is as large as they are (0449). */
  texts?: string[];
  /** The components of the other contracts (0167): an element one of them made is said as that one's. For a new contract, and for one with such a part. */
  others?: { id: string; file: string; exportName: string }[];
  /** The props that take a component (0168): the one each is given where it is on, by its contract's id, and what that one is given itself. */
  slots?: Record<string, { id: string; props: Record<string, string | boolean>; bare?: true }>;
  /** Figma's picture of the variant each case goes with (0162): the mounts are held against them, and no look is read. */
  pictures?: FigmaPicture[];
  /** Its words are in a font one side does not have, so where they stand is left out of the pictures. */
  lettered?: boolean;
}

/** One element as the browser rendered it. */
export interface RawNode {
  tag: string;
  classes: string[];
  /** The attributes a stylesheet can ask for (data-…, aria-… and a few more), as the element has them (0244). No look is told by them. */
  attrs?: Record<string, string>;
  /** The element's own text, without its children's, trimmed. */
  text: string;
  /** Computed values of CSS_PROPS. The sizes and margins (STATED) are as the styles state them ("auto", "100%", "40px"), not as laid out. */
  styles: Record<string, string>;
  /** The same, read again with every token replaced by its marker. */
  marked: Record<string, string>;
  /** By mode and field, what the page shows for it at rest and in that further mode (0484), where the two differ or a token worth the first does. */
  themed?: Record<string, Record<string, [rest: string, then: string]>>;
  /** Child elements, in document order. An `svg` element has none: it is one drawing. */
  children: RawNode[];
  /** The mark of a component the tool wrote, where the element has one: `data-scope` and `data-part`. */
  mark?: [string, string];
  /** Where the element's own words stand, when they are one piece: how many child elements come before them. Not given when they are in several pieces. */
  textAt?: number;
  /** The room white space takes in the line before this element, in pixels, as the browser laid it out; -1 where it could not be measured. `textLead`: the same before the element's own words. */
  lead?: number;
  textLead?: number;
  /** The tags of the elements that stood among the element's own words, where the words are read as one text and those elements are left out. */
  inner?: string[];
  /** For an `svg` element: its markup, made to stand on its own. A shape its styles hide is not in it. */
  svg?: string;
  /** For an `svg` element: why the markup is not the drawing the browser shows. Its styles move or change a shape beyond its paint. */
  altered?: string;
  /** For an `img` element that shows a picture: the hash of the picture's bytes, and its own width and height in pixels. */
  picture?: string;
  natural?: [number, number];
  /** The component of another contract that made the element (0167), for a job that asks. */
  made?: Made;
}
/** A component of another contract as it was given its props. `holds`: the props that are elements, not words. `focus`: the state's focus is on it or in it. */
export interface Made {
  id: string;
  /** Its place in what its box is given, as React counts it (0193). */
  at?: number;
  props: Record<string, string | number | boolean>;
  /** The prop of this component it came through (0168). */
  slot?: string;
  holds?: string[];
  /** Of those, the ones that are one component of another contract, or that component itself: the contract's id (0201). */
  fills?: Record<string, string>;
  /** It is given a class or a style of its own, which its instance in Figma does not have. */
  dressed?: string[];
  focus?: true;
}
export interface RawMount {
  values: Record<string, string>;
  state: string;
  flip?: string;
  without?: string;
  /** Null when the component rendered nothing, or could not be mounted (`error` says why). */
  root: RawNode | null;
  error?: string;
  /** The width its box was given, as the case has it (0050). Left out: the box was as wide as the page. */
  width?: string;
}
/**
 * A custom property declared on the root element. `marker` is the computed value that stood in
 * for it in the second read, and `resolved` its own computed value, both as the browser prints
 * them for its kind: a color ("rgb(1, 128, 131)"), a length ("2003px"), a number ("103"), a
 * family ("dsc-token-3" against "Inter, system-ui, sans-serif").
 */
export interface RawToken {
  type: "color" | "length" | "number" | "family";
  marker: string;
  resolved: string;
}
/** One component as rendered: its tokens by name (without the dashes) and its mounts, in the order of the cases. */
export interface RawLook {
  tokens: Record<string, RawToken>;
  /** The tokens in each further mode the setup file names (0161), by the mode's name. */
  modes?: Record<string, Record<string, RawToken>>;
  mounts: RawMount[];
  /** The mounts that leave a prop out (0055), after the others in the order of the cases. They are no combination, and are read for nothing but a default. */
  bare?: RawMount[];
  /**
   * The pictures the styles and the `img` elements show, by the hash of their bytes (SHA-1): the file's path from the project's folder ("" when
   * it is no file of the bundle), its kind ("image/png"), and its bytes as base64 ("" with `over` when it is larger than PICTURE_LIMIT). A style names one as `url(#<hash>)`.
   */
  pictures?: Record<string, { path: string; type: string; bytes: string; over?: true }>;
  /** The font families the elements name first that this machine does not have, as the browser writes them. Their words were laid out in another font. */
  missing?: string[];
  /** The addresses its scripts asked for as it ran (0367), which the page does not give. */
  asked?: string[];
  /** Of `missing`, the families whose every @font-face takes them from the web (0374). */
  fetched?: string[];
  /** It draws something elsewhere in the page beside what it shows in place (0412), which is not read. */
  beside?: boolean;
  /** For a job with pictures: how many pixels of each mount are far from its picture. */
  far?: number[];
}

/** A variant as a picture on nothing, at its own size, and where the picture begins from the variant's corner: a shadow lies outside it (0162). */
export type Stood = [slot: string, side: "width" | "height", size: number];
export interface FigmaPicture {
  nodeId: string;
  x: number;
  y: number;
  width: number;
  height: number;
  /** The bytes in base64. Empty where the variant shows nothing. */
  png: string;
  /** Not the plugin's: the sizes in pixels that what stands in a slot hugs to in Figma, by the slot's prop in code (0225). */
  stood?: Stood[];
}

// ---- What the plugin hands back about layers, and what it is asked to write ----

export type RawValue = number | string | Rgba | null;
/**
 * A layer as Figma has it, in a few plain values. A frame (a variant is one too) has:
 *   direction "row" | "column"; justify, align (the words of justify-content and align-items);
 *   gap, paddingTop, paddingRight, paddingBottom, paddingLeft,
 *   strokeTopWeight, strokeRightWeight, strokeBottomWeight, strokeLeftWeight, and
 *   topLeftRadius, topRightRadius, bottomRightRadius, bottomLeftRadius (numbers);
 *   fill, stroke (a color, or null for none); shadow (its shadows as box-shadow is written, but in Figma's order: the top one last).
 * A text has: color (a color, or null); fontFamily; fontWeight, fontSize (numbers);
 *   lineHeight (a number of pixels, or "normal"); letterSpacing (a number of pixels);
 *   textCase, textDecoration, textAlign, leadingTrim (the words of text-transform, text-decoration-line, text-align and text-box). With an underline:
 *   lineStyle, lineColor ("auto" for the text's own), lineThickness and lineOffset ("from-font" for the font's).
 * Both have: opacity (a number from 0 to 1); width, height ("hug", "fill", or a number of pixels).
 * A frame also has: minWidth, minHeight (numbers); maxWidth, maxHeight (a number, or "none");
 *   outlineWidth, outlineOffset (numbers) and outlineColor (a color, or null), read from the frame the plugin draws an outline as.
 * A value that cannot be given as one plain value is left out and named in `cant`.
 */
export interface RawLayer {
  name: string;
  /** The layer name the tool made or found it under: its own mark, which a rename in Figma leaves alone. */
  part?: string;
  /** "icon": a drawing. One the tool made from an SVG, or one a designer made of one color (0082), which comes with `svg` and is a `shape`. */
  type: "frame" | "text" | "icon" | "other";
  /** For a drawing a designer made: Figma's own SVG of the layer, with its one color as `currentColor`. */
  svg?: string;
  /** For a straight line: itself as a box as thick as it (0557), which a new contract has it as. One that has it as a drawing goes on reading that. */
  box?: RawLayer;
  /** For a drawing the tool made: the markup it was made from (0139). A set drawn before that has none. */
  drawn?: string;
  /** For a drawing with `svg`: what its shapes are (0461), so that another drawing is told from the same one written another way. */
  print?: string;
  /** A drawing the tool made whose shapes a person changed since (0461). It comes with `svg`, and the tool can make it again. */
  edited?: true;
  values: Record<string, RawValue>;
  /** Keys that have no single plain value on this layer, with the reason. */
  cant: Record<string, string>;
  /** Key to variable id, for the values a variable gives. */
  bound: Record<string, string>;
  characters?: string;
  /** The set property (by label) that gives this layer its text. */
  textProperty?: string;
  /** The set property (by label) that shows and hides this layer. */
  visibleProperty?: string;
  /** The set property (by label) that says which component this instance is of (0168). */
  swapProperty?: string;
  /** That property is a slot of Figma's own, and this instance stands in its frame (0248). */
  open?: true;
  /** Things seen on the layer that the look does not carry, in plain words. */
  extra: string[];
  /**
   * How a frame that clips does it: with "Clip content", with the mask the plugin makes for a frame that also has an outline, or with both.
   * Left out when it does not clip. No fact: both ways are `overflow: hidden`. Core holds it against the way it planned.
   */
  clipsBy?: "content" | "mask" | "both";
  /** Its border is drawn inside it and takes no room in its layout (0191), or it is a line that takes none (0557). `values` has it as a border; core says what it is. */
  roomless?: true;
  /** The layer's width and height as it stands, in pixels. No fact: a size is a word or pixels in `values`. It is here so that what was drawn can be checked. */
  laidOut?: [number, number];
  /** A rectangle a designer drew, read as a frame with no auto layout and nothing in it (0079). The tool writes nothing to it. */
  shape?: true;
  /** For an instance: the set it comes from and the properties it stands at (0167). */
  instance?: InstanceOf;
  /** The sides along which a frame hugs, where only instances are in it: `values` has the size it stands at (0080). */
  hugs?: ("width" | "height")[];
  /** For a text as wide as its words: the limit of lines it has, which cuts nothing (0215). `values` has none. */
  uncut?: number;
  /** The layers in it, the bottom one first. */
  children: RawLayer[];
}
export interface InstanceOf {
  /** The set's node id, or the component's where it is in none. */
  of: string;
  /** Its properties by their labels. */
  properties: Record<string, string | boolean>;
  /** The set, or the component in none, that each instance swap of it stands at, by its label (0201). */
  swaps?: Record<string, string>;
  /** As it is read: the sides along which it is as large as its component, and whether its drawings have the color they have there (0169). */
  own?: ("width" | "height" | "color")[];
  /** The sides along which it fills, where it is read as a drawing too: `values` has the size it stands at. */
  fills?: ("width" | "height")[];
  /** What a designer lets anyone set on it from the component around it, by its properties' labels (0559). Left out where the tool exposed it. */
  exposed?: string[];
}
export interface FigmaVariable {
  id: string;
  name: string;
  /** Its code syntax for the web, when it has one: "var(--space-2)". */
  syntax?: string;
  type: "COLOR" | "FLOAT" | "STRING" | "BOOLEAN";
  /** The collection it is in, and what it is worth in each mode of it, the first mode first (0161). `alias`: it takes the value from that variable. */
  collection?: string;
  modes?: { name: string; value: VariableWorth; alias?: string }[];
}
/** A variable's value as Figma holds it: a color counts from 0 to 1. */
export type VariableWorth = number | string | boolean | Rgba;
/** One new value for a variable (0161), as Figma takes it. With no mode it is the collection's first; a mode the collection lacks is added to it. `alias`: it takes it from that variable from now on (0482). */
export interface VariableWrite {
  id: string;
  mode?: string;
  value: Rgba | number | string;
  alias?: string;
}
/** What a reply says about the file as a whole. */
export interface FigmaFile {
  /** The file's own variables. */
  variables: FigmaVariable[];
  /** Font family to the styles the file can use, for the families the request named and the ones in use. */
  fonts: Record<string, string[]>;
}

/**
 * What to do to one layer. Everything is optional except where the layer is.
 * `set` takes the keys a layer is read with, except that a text's weight is written as
 * `fontStyle` (a style name such as "Medium"), together with `fontFamily`.
 * `bind` takes: gap, the four paddings, stroke weights and corner radii, fill, stroke, color, fontFamily,
 * fontWeight, fontSize, lineHeight, letterSpacing, opacity, and the sizes. A key in both is set first and then bound.
 */
export interface LayerWrite {
  /** Layer names from the variant down. Empty: the variant itself. */
  path: string[];
  /** Where the layer is now, when it is to be taken to `path`: its element stands in another box of code's (0472). */
  from?: string[];
  /** Make the layer when it is not there: its kind, and its place among its parent's layers. */
  make?: { type: "frame" | "text" | "icon" | "instance"; index: number };
  /** The set an instance is made from, and the properties to give it. */
  instance?: InstanceOf;
  /** The markup a drawing is made from. */
  svg?: string;
  /** Under `clip`, how a frame is to clip: "visible" (not at all), "content" (with "Clip content") or "mask" (with the mask, for a frame that also has an outline). */
  set?: Record<string, RawValue>;
  /** The outline this layer has is its own border, inside it and with no room (0191), or the lines among its inner shadows are (0554). */
  own?: true;
  /** The names of the layers in it that are parts, in the order they are to stand in, the bottom one first. A layer that is not named keeps its place. */
  order?: string[];
  /** Key to token id. The variable is in the operation's `tokens`. */
  bind?: Record<string, string>;
  characters?: string;
  /** The label of the text property that gives the layer its text. Null: the one that did does so no longer. */
  textProperty?: string | null;
  /** The label of the true/false property that shows the layer. Null: the one that did does so no longer. */
  visibleProperty?: string | null;
  /** The label of the instance swap that says which component the instance is of (0168): made where the set has none, with this one as its default. */
  swapProperty?: string;
  /** In place of the swap, a slot of Figma's own with that label, whose frame holds the instance (0248). */
  open?: true;
}
export type TokenUse = { id: string } | { make: { type: "COLOR" | "FLOAT" | "STRING"; value: Rgba | number | string; collection: string } };
/** Draws or changes the look of variants. Safe to run twice: it sets, it never adds on top. */
export interface LookOp {
  op: "look";
  /** Token id to its variable: one that is there, or one to make first (looked up by name before it is made). */
  tokens: Record<string, TokenUse>;
  /** The layers to write per variant. A variant named here is drawn after this, so it is not pending any more. */
  variants: { nodeId: string; layers: LayerWrite[] }[];
  /** The pictures the layers show that code has the bytes of: the hash of the bytes to the bytes, as base64. Left out when there is none. */
  pictures?: Record<string, string>;
  /**
   * What this operation puts back in Figma that is no fact of the contract, in plain words, for the report: the way a frame clips.
   * It is the one such thing. Left out when there is none.
   */
  mends?: string[];
}
