// Where a value the look is made of stands in a script: a declaration in a template, a property of an object, or a class of the page's
// stylesheets (0173). As for a stylesheet (swap.ts), whether a place is the right one is not decided here. A render decides it.
import path from "node:path";
import ts from "typescript";
import { color, cssColor, pxOf, RESTING } from "@dsc/core";
import type { Project } from "./read-props";
import { inUnit, named, placesOf, TOKEN, wordOf, type Place } from "./swap";

/** A rule of a stylesheet, whole: where it stands, what it is for and what it says. */
export interface Rule {
  file: string;
  at: number;
  end: number;
  selector: string;
  body: string;
  /** The layers it stands in. Which of two rules wins is told by those before it is told by their order. */
  layer?: string;
}
/** The classes of the page's stylesheets, each with the rules that are for it. */
export type Classes = Map<string, Rule[]>;

export const escaped = (name: string) => name.replace(/[^\w-]/g, "\\$&");
const classIn = /\.((?:\\.|[\w-])+)/g;

/** The outermost rules of a stylesheet, also those inside an at-rule, by the classes their selectors name. */
export function classesOf(file: string, text: string, into: Classes = new Map()): Classes {
  // Comments and what stands in quotes are blanked at their own length: a brace in one opens nothing.
  const bare = text.replace(/\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g, (one) => " ".repeat(one.length));
  const open: { at: number; from: number; rule: boolean }[] = [];
  let from = 0;
  for (let at = 0; at < bare.length; at++) {
    const sign = bare[at];
    if (sign === "\\") at++;
    else if (sign === ";") from = at + 1;
    else if (sign === "{") [open[open.length], from] = [{ at, from, rule: !bare.slice(from, at).trim().startsWith("@") }, at + 1];
    else if (sign === "}") {
      const one = open.pop();
      from = at + 1;
      if (!one?.rule || open.some((outer) => outer.rule)) continue;
      const selector = text.slice(one.from, one.at).trim();
      const layer = open.map((outer) => bare.slice(outer.from, outer.at).trim()).filter((said) => said.startsWith("@layer")).join(" ");
      const rule = { file, at: one.from, end: at + 1, selector, body: text.slice(one.at + 1, at), layer };
      for (const name of new Set([...selector.matchAll(classIn)].map((hit) => hit[1]!.replace(/\\(.)/g, "$1")))) into.set(name, [...(into.get(name) ?? []), rule]);
    }
  }
  return into;
}

/** A value that is to become another, as a stylesheet says both, and the fields of the look it is asked on. */
export interface Pair {
  from: string;
  to: string;
  fields: string[];
}
export const DECLARED = /(?<![\w-])([a-z-]+)(\s*:(?!:)\s*)([^;{}]+)/g;
const SIDES = /^(inset|top|right|bottom|left|inline|block|start|end|row|column)$/;
const LOGICAL: Record<string, string> = { inset: "", inline: "left|right", block: "top|bottom", start: "top|left", end: "bottom|right" };
const SIZES: Record<string, string> = { "inline-size": "width", "block-size": "height", "min-inline-size": "min-width", "max-inline-size": "max-width", "min-block-size": "min-height", "max-block-size": "max-height" };
/** Whether a property can set one of the fields: it is the field's own, or a shorter or a logical name for it (`start` is the left). One that names a side, or one of the two gaps, is for that one alone (0427). */
export const sets = (property: string, fields: string[]) => fields.some((field) => {
  const [mine, its] = [SIZES[property] ?? property, field].map((name) => name.split("-").filter((word) => !SIDES.test(word)).join("-")) as [string, string];
  const apart = /(^|-)(top|right|bottom|left|row)(-|$)/.test(field) && property.split("-").some((word) => SIDES.test(word) && !new RegExp(LOGICAL[word] ?? word).test(field));
  return !apart && (mine === its || (its.startsWith(`${mine}-`) && !/radius$/.test(its)));
});
/** Whether what a class's rule gives is the value that is looked for. Undefined: it is no length and no color that can be told. `worth`: what a token is worth. */
const same = (value: string, from: string, worth: (token: string) => string | undefined): boolean | undefined => {
  const said = value.trim().replace(/\s*!important$/, "").replace(/^calc\(infinity ?\* ?1px\)$/, "9999px").replace(/var\((--(?:[\w-]|\\.)+)\)/g, (whole, token: string) => worth(token) ?? whole);
  const tint = (text: string) => ((hex) => hex ?? (cssColor(text) && color(cssColor(text)!)))(/^#[0-9a-f]{6}$/i.exec(text)?.[0].toLowerCase());
  const [has, looked] = [tint(said), tint(TOKEN.test(from) ? (worth(from.slice(4, -1)) ?? "") : from)];
  if (has && looked) return has === looked;
  const px = (length: string) => ((hit) => (hit ? Number(hit[1]) * (hit[2] ? 16 : 1) : pxOf(length)))(/^(-?[\d.]+)(rem|)$/.exec(length));
  const times = /^calc\(([\d.]+(?:px|rem))\s*\*\s*(-?[\d.]+)\)$/.exec(said);
  const [all, wanted] = [times ? [px(times[1]!)! * Number(times[2])] : said.split(/\s+/).map(px), px(TOKEN.test(from) ? (worth(from.slice(4, -1)) ?? from) : from)];
  return wanted !== undefined && all.every((one) => one !== undefined) ? all.some((one) => Math.abs(one! - wanted) < 0.01) : undefined;
};

/** One step of a scale by itself: a token with no number in its name. */
const ONCE = /^var\((--[a-z-]+)\)$/;
const unbracketed = (value: string): string => ((bare) => (bare === value ? value : unbracketed(bare)))(value.replace(/\([^()]*\)/g, ""));
/** What a rule declares, less what is the build's own: a property of its own (--x), and a value that is one no token is named for, or one worth no words (0530). */
const declared = (rule: Rule, worth: (token: string) => string | undefined) =>
  [...rule.body.matchAll(DECLARED)].map((hit) => [hit[1]!, hit[3]!.trim()] as const).filter(([name, value], _, all) => !name.startsWith("-") && !(/^border.*-style$/.test(name) && all.some(([other]) => other === name.replace(/style$/, "width"))) && ((own) => !own || !/^(""|'')?$/.test(worth(own) ?? ""))(/^var\((--[\w-]+)\)$/.exec(value)?.[1]));
/** The one property a class sets, or the few that it sets to one value, with a space between them. */
export const solely = (rules: Rule[], worth: (token: string) => string | undefined): string | undefined => {
  const all = rules.length === 1 && !/[{}]/.test(rules[0]!.body) ? declared(rules[0]!, worth) : [];
  // A list that a build puts together from pieces (Tailwind's shadows) is no value one class says: another class of that name says another thing.
  return all.length && all.every(([, value]) => value === all[0]![1] && !unbracketed(value).includes(",")) ? all.map(([name]) => name).sort().join(" ") : undefined;
};
/** Whether a class's rule gives a property this value: a token and the plain value it is worth are two (0485). */
export const gives = (rule: Rule, key: string, value: string, worth: (token: string) => string | undefined): boolean =>
  declared(rule, worth).some(([name, said]) => key.split(" ").includes(name) && (said.replace(/\s+/g, "") === value.replace(/\s+/g, "") || (![said, value].some((one) => TOKEN.test(one) || /\s/.test(one.replace(/^calc\(.*\)$/, ""))) && same(said, value, worth) === true)));
/** What a class's rule says where it counts: in the innermost block of one that stands in a query or a state. */
export const inner = (rule: Rule) => /\{([^{}]*)\}/.exec(rule.body)?.[1] ?? rule.body;
/** What stands before the last colon outside brackets says when a class counts (hover:, data-[size=lg]:). */
export const whenOf = (name: string) => name.slice(0, Math.max(0, ...[...name.matchAll(/:(?![^[]*\])/g)].map((hit) => hit.index + 1)));
/** The classes that set one property and no other, with no condition, by that property. `more`: those with one as well. */
export function singles(classes: Classes, worth: (token: string) => string | undefined, more = false): Map<string, string[]> {
  const found = new Map<string, string[]>();
  for (const [name, rules] of classes) {
    // One behind a colon (`disabled:opacity-50`) tells the name and what it says too, where no plain one does (0244).
    const bare = name.slice(whenOf(name).length);
    const property = rules[0]!.selector === `.${escaped(name)}` && bare === name ? solely(rules, worth) : more && bare !== name ? solely([{ ...rules[0]!, body: inner(rules[0]!) }], worth) : undefined;
    if (property) found.set(property, [...(found.get(property) ?? []), name]);
  }
  return found;
}
/**
 * What stands before the value in a class's name, as its rule bears out (0244). The value is the longest end that the rule says (0527): `gray-200` of border-gray-200
 * with `var(--color-gray-200)`, `4` of p-4 with `* 4`, `50` of opacity-50 with `.5`, `col` of flex-col with `column`. `border` with `border-width` is a name and no
 * value, `uppercase` a value and no name. What stands behind a slash (`text-sm/6`) says a second thing (0485). A build leaves out `* 1` (0531): `1` of p-1 with `var(--spacing)`. A dash before it is the value's sign (0534): `top` of -top-1 with `* -1`.
 * Undefined: a library's `alert-warning` may set a color alone, and its build makes no `alert-[#7a1f5c]`.
 */
const nameOf = (name: string, body: string): string | undefined => {
  const plain = name.slice(whenOf(name).length).replace(/^-(?=[a-z])/, "");
  const said = /^[a-z]/.test(plain) ? [...body.matchAll(DECLARED)].filter(([, property]) => !property!.startsWith("-")) : [];
  const says = (end: string) => said.some(([, , , value]) => (/^[a-z]{3,}$/.test(end) && /^[a-z-]+$/.test(value!.trim()) && value!.trim().startsWith(end)) || (end === "1" && ONCE.test(value!.trim())) || [end.replace(/\/(\[[^\]]*\]|[\w.]+)$/, "").replace(/^[[(]|[\])]$/g, "").replace(/_/g, " "), ...(/^\d+$/.test(end) ? [`0.${end.padStart(2, "0").replace(/0$/, "")}`] : [])].some((one) =>
    new RegExp(`(^|[^\\w.])(--[\\w-]*-|1(?=[a-z]))?${one.replace(/[^\w\s-]/g, "\\$&")}((?<=\\d)[a-z]+|%)?(?![\\w.-])`).test(value!.replace(/(^|[^\d])\.(?=\d)/g, "$10."))));
  const cut = [...plain.matchAll(/-(?![^[(]*[\])])/g)].find((dash) => says(plain.slice(dash.index + 1)));
  return cut ? plain.slice(0, cut.index) : said.some(([, property]) => property!.startsWith(`${plain}-`)) ? plain : said.some(([, , , value]) => value!.trim() === plain) ? "" : undefined;
};
/** Whether all a class says is put together from pieces, its own and those of other classes (0534), as a utility build says a shadow, a ring or a blur. A library's class says its own value. */
const pieced = (rule: Rule): boolean => {
  const all = [...inner(rule).matchAll(DECLARED)], [says, ...more] = all.filter(([, property]) => !property!.startsWith("-"));
  const mine = [...(says?.[3] ?? "").matchAll(/var\((--[\w-]+)/g)].map((hit) => all.some(([, property]) => property === hit[1]));
  return !more.length && mine.includes(true) && mine.includes(false) && /^(var[,\s]*)+$/.test(unbracketed(says![3]!));
};
/** The name that some classes share (0242): `rounded` of rounded-md and rounded-full, `text` of text-primary-foreground and text-white. Those with another first word count where they are more. */
const stemOf = (names: string[], classes: Classes): string | undefined => {
  const all = names.flatMap((name) => ((own) => (own ? [own.split("-")] : []))(nameOf(name, classes.get(name)![0]!.body)));
  const most = all.map(([first]) => first!).find((one, _, firsts) => firsts.filter((other) => other === one).length * 2 > firsts.length);
  return most && all.filter(([first]) => first === most).reduce((shared, words) => shared.filter((word, n) => words[n] === word && shared.slice(0, n).every((one, k) => words[k] === one))).join("-");
};

/** How the page's classes say values: with the stylesheets' own, and in the forms the setup declares for one of one's own. */
export function sayings(classes: Classes, worth: (token: string) => string | undefined, forms?: string) {
  // The second form the setup can have says the property by its own name (0244).
  const [form, exact] = ["{name}", "{property}"].map((word) => forms?.split(" ").find((one) => one.includes(word)));
  const [by, loose] = [singles(classes, worth), singles(classes, worth, true)];
  const stems = new Map([...loose.keys()].map((key) => [key, stemOf(by.get(key) ?? loose.get(key)!, classes)]));
  const valueIn = (rule: Rule, key: string) => new RegExp(`(?<![\\w-])${key.split(" ")[0]}\\s*:\\s*([^;}]+)`).exec(rule.body)![1]!.trim();
  /** The rule of a class that says a property, or where there is none one that says some other alone: the build puts them together. */
  const first = (key: string) => ((rule) => ({ ...rule, body: inner(rule) }))((classes.get((by.get(key) ?? loose.get(key) ?? [...by.values()][0])?.[0] ?? "") ?? [...classes.values()][0]!)[0]!);
  /** Whether a build can tell what a name is for with this value in it (0527): a length, a number or a color says so by itself, and a token or a word only where no other property that takes one has the name. Where nothing else can say it, a token is taken for a color. */
  const clear = (key: string, stem: string, value: string) => (/[\d#(]/.test(value) && !value.startsWith("var(")) || (!exact && /color$/.test(key)) || ![...stems].some(([other, its]) => other !== key && its === stem && loose.get(other)!.some((name) => /[\d#(]/.test(valueIn(classes.get(name)![0]!, other))));
  /** Whether a class is one of the page's own words for a property. A library's, which may say this value alone today, stays (0244). */
  const tells = (name: string, key: string) => ["[", stems.get(key)].some((stem) => stem && name.slice(whenOf(name).length).startsWith(stem)) || nameOf(name, classes.get(name)![0]!.body) !== undefined || pieced(classes.get(name)![0]!);
  /** The classes that say a value, the best first, each with its rule where the stylesheets have none. */
  const names = (key: string, value: string, stem = stems.get(key)): { name: string; body?: string }[] => {
    const all = by.get(key) ?? [];
    const there = all.filter((name) => gives(classes.get(name)![0]!, key, value, worth)).map((name) => ({ name }));
    // A class whose name ends in a number that its rule has as well is one of a scale. One with a dash before it has the numbers under zero, and without it the others (0534).
    // The first step of a build that leaves the 1 out is the token itself, and no length (0531).
    const step = all.flatMap((name) => {
      const [rule, [, less, bare, count], wants] = [classes.get(name)![0]!, /^(-?)(.*-)(\d+(?:\.\d+)?)$/.exec(name) ?? [], /^(-?[\d.]+)px$/.exec(value)?.[1]];
      const said = valueIn(rule, key), unit = (count === "1" && ONCE.exec(said)) || /^calc\((?:var\((--[\w-]+)\)|([\d.]+(?:px|rem)))\s*\*\s*(-?[\d.]+)\)$/.exec(said);
      if (!unit || (unit[3] ?? "1") !== `${less}${count}`) return [];
      const one = unit[1] ? `var(${unit[1]})` : unit[2]!, size = /^([\d.]+)(px|rem)$/.exec((unit[1] ? worth(unit[1]) : one) ?? "");
      const next = value === one ? 1 : size && wants ? Number(wants) / (Number(size[1]) * (size[2] === "rem" ? 16 : 1)) : NaN;
      const fits = next !== 1 || value === one || [...classes.values()].some(([other]) => other!.body.includes(`calc(${one} * 1)`));
      return fits && (next > 0 || (next < 0 && less)) && (next * 2) % 1 === 0 ? [{ name: `${next < 0 ? "-" : ""}${bare}${Math.abs(next)}`, body: rule.body.replaceAll(said, next === 1 ? one : `calc(${one} * ${next})`) }] : [];
    }).slice(0, 1);
    // A token that names a class of another property (`bg-primary`) names one for this property too (0244), where this property has such classes.
    const named = (said: string, some: string[]) => some.flatMap((other) => (by.get(other) ?? []).flatMap((name) => {
      const [end, tokens] = [name.slice((stems.get(other) ?? name).length + 1), [...inner(classes.get(name)![0]!).matchAll(/var\((--[\w-]+)\)/g)].map((hit) => hit[0])];
      return end && tokens.length && name === `${stems.get(other)}-${end}` && tokens.every((one) => one.endsWith(`${end})`) && (!said || one === said)) ? [end] : [];
    }));
    const end = value.startsWith("var(") && named("", [key]).length ? named(value, [...by.keys()])[0] : undefined;
    const token = end ? [{ name: `${stem}-${end}`, body: `${key}:${value}` }] : [];
    const own = (one: string, body: string) => [{ name: one.replace("{value}", value.replace(/\s+/g, "_").replace(/"/g, "'")), body }];
    // A build has names of its own for words (`items-end`) and makes nothing of one in brackets (`items-[flex-end]`), so a word is said by the property's name (0527).
    return [...there, ...step, ...token, ...(form && stem && /[\d#(]/.test(value) && clear(key, stem, value) ? own(form.replace("{name}", stem), loose.has(key) ? first(key).body.replaceAll(valueIn(first(key), key), value) : `${key}:${value}`)
      : exact && !key.includes(" ") ? own(exact.replace("{property}", key), `${key}:${value}`) : [])].map((one) => (classes.has(one.name) ? { name: one.name } : one));
  };
  return { loose, stems, first, names, clear, tells };
}

/**
 * What a class can become so that it sets another value (0173), the best first: the same class with the value changed where it stands in
 * its name, a class that is there with the same declarations and the wanted value, the same class with its number changed where its rule has
 * that number, and what else says the value (`sayings`). `rules`: what the project's build has yet to make, as places where a text is put into the stylesheets.
 */
function classesFor(name: string, classes: Classes, { from, to, fields }: Pair, worth: (token: string) => string | undefined, page: ReturnType<typeof sayings>): { to: string; rules: Place[] }[] {
  const all = classes.get(name)!;
  const own = all.filter((rule) => [...rule.body.matchAll(DECLARED)].some((hit) => sets(hit[1]!, fields) && same(hit[3]!, from, worth) !== false));
  if (!own.length) return [];
  const flat = (text: string) => text.replace(/\s+/g, "");
  const found: { to: string; rules: Place[] }[] = [];
  const made = (next: string, body: (rule: Rule) => string) => {
    if (next === name || found.some((one) => one.to === next)) return;
    const there = classes.has(next);
    const text = (rule: Rule) => `${rule.selector.replaceAll(`.${escaped(name)}`, `.${escaped(next)}`)}{${body(rule)}}`;
    found.push({ to: next, rules: there ? [] : all.map((rule) => ({ file: rule.file, at: rule.end, line: 0, from: "", to: text(rule), was: "", now: "" })) });
  };
  // What stands before the last colon stays.
  const [when, plain] = [whenOf(name), name.slice(whenOf(name).length)];
  // The value stands in the class's own name: `p-[16px]`, `[padding:var(--a)_8px]`, or a token alone in round brackets, `rounded-(--a)`.
  const [token, next] = [from, to].map((value) => TOKEN.exec(value)?.[1]);
  const turned = (text: string, space = " ") => text.replace(wordOf(from.replace(/\s+/g, space)), (one) => inUnit(one, from, to)?.replace(/\s+/g, space) ?? one);
  const inName = /[[(]/.test(plain) ? turned(plain, "_") : plain;
  const renamed = inName === plain && token ? plain.replace(new RegExp(`(?<!var)\\(${token.replace(/[^\w-]/g, "\\$&")}\\)`), next ? `(${next})` : `[${to}]`) : inName;
  const its = [...new Set(all.map((rule) => solely([{ ...rule, body: inner(rule) }], (one) => worth(one) ?? (one === token ? from : undefined))))];
  const key = its.length === 1 && its[0]?.split(" ").some((property) => sets(property, fields)) ? its[0] : undefined;
  // What the name is for has to be as clear with the new value in it: `text-[13px]` is a size, and `text-[var(--large)]` a color (0527).
  if (renamed !== plain && (token || !key || plain.startsWith("[") || page.clear(key, plain.slice(0, plain.indexOf("-[")), to))) made(when + renamed, (rule) => turned(rule.body));
  const swapped = own.map((rule) => flat(rule.body.replaceAll(from, to)));
  const says = (rule: Rule) => declared(rule, worth).map(([property]) => property).sort().join(" ");
  // One that sets the same properties, and this one to the wanted value: a system's next text size, with its line height (0485).
  const alike = (rule: Rule, n: number) => says(rule) === says(all[n]!) && declared(rule, worth).some(([property]) => sets(property, fields) && gives(rule, property, to, worth));
  if (own.length === all.length) for (const test of [...(own.some((rule) => rule.body.includes(from)) ? [(rule: Rule, n: number) => flat(rule.body) === swapped[n]] : []), alike])
    for (const [other, rules] of classes) if (other !== name && whenOf(other) === when && rules.length === own.length && rules.every(test)) made(other, () => "");
  const [was, wants, count] = [from, to].map((value) => /^(-?[\d.]+)px$/.exec(value)?.[1]).concat(/[-/](\d+(?:\.\d+)?)$/.exec(plain)?.[1]).map((one) => (one === undefined ? undefined : Number(one))) as [number?, number?, number?];
  const number = new RegExp(`(?<![\\w.]|\\w-)${String(count).replace(".", "\\.")}(?![\\w.%-])`, "g");
  if (was && wants && count && all.every((rule) => rule.body.search(number) >= 0)) {
    const step = Math.round(((count * wants) / was) * 100) / 100;
    if (step > 0 && step !== 1 && (step * 2) % 1 === 0) made(`${when}${plain.replace(/[\d.]+$/, "")}${step}`, (rule) => rule.body.replace(number, String(step)));
  }
  // Only for a class that says one thing (0485): of a name with several, as `text` of text-sm, the build makes what the tool can't tell. All it says of that one is then the new value.
  if (key && page.tells(name, key)) {
    const said = (rule: Rule) => [...inner(rule).matchAll(DECLARED)].find(([, property]) => key.split(" ").includes(property!))![3]!.trim();
    const value = (rule: Rule) => rule.body.replace(DECLARED, (one, property: string, sign: string, was: string) => (key.split(" ").includes(property) || was.trim() === said(rule) ? `${property}${sign}${to}` : one));
    for (const one of page.names(key, to, page.stems.get(key) ?? nameOf(name, all[0]!.body))) made(when + one.name, value);
  }
  return found;
}

/** A place in a script, with the other words that can stand there and the rules the project's build has yet to make for them. */
export interface ScriptPlace extends Place {
  rules?: Place[];
  /** Where the class stands that is to go: the place begins at the space before it. */
  word?: number;
}

/**
 * The places of a script where a value that is to become another can stand. `within`: the parts of the file that are the component's. A class
 * comes once for each class that can take its place, in order.
 */
export function placesIn(file: string, text: string, within: [number, number][], pair: Pair, classes: Classes, worth: (token: string) => string | undefined = () => undefined, form?: string): ScriptPlace[] {
  const { from, to, fields } = pair;
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, /x$/.test(file) ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const found: ScriptPlace[] = [];
  const lineAt = (at: number) => source.getLineAndCharacterOfPosition(at).line + 1;
  const put = (at: number, was: string, now: string, rules?: Place[]) => found.push({ file, at, line: lineAt(at), from: was, to: now, was: named(was), now: named(now), ...(rules ? { rules } : {}) });
  /** The property of an object that a value is for, as a stylesheet writes it: also through a condition, a list or a nested table of values. */
  const propertyOf = (node: ts.Node): string | undefined => {
    for (let at = node.parent; at && !ts.isStatement(at); at = at.parent) {
      if (ts.isPropertyAssignment(at) && (ts.isIdentifier(at.name) || ts.isStringLiteral(at.name))) return at.name.text.replace(/[A-Z]/g, (one) => `-${one.toLowerCase()}`);
      if (!ts.isConditionalExpression(at) && !ts.isParenthesizedExpression(at) && !ts.isAsExpression(at)) return undefined;
    }
    return undefined;
  };
  const string = (value: string) => JSON.stringify(value);
  const all = new Set(within.flatMap(([a, b]) => text.slice(a, b).match(/[^\s"'`]+/g) ?? []).filter((word) => classes.has(word)));
  const page = sayings(classes, worth, form);
  /** The one property a class says, also where its rule stands in a query or a state of its own. */
  const sole = (name: string) => ((rules) => (rules.length === 1 ? solely([{ ...rules[0]!, body: inner(rules[0]!) }], worth) : undefined))(classes.get(name) ?? []);
  const walk = (node: ts.Node): void => {
    const start = node.getStart(source);
    const mine = within.some(([a, b]) => start >= a && node.end <= b);
    if (mine && ts.isNumericLiteral(node)) {
      const property = propertyOf(node);
      const [was, next] = [from, to].map((value) => /^([\d.]+)(px)?$/.exec(value));
      if (property && sets(property, fields) && was && Number(was[1]) === Number(node.text)) put(start, text.slice(start, node.end), next && next[2] === was[2] ? next[1]! : string(to));
    } else if (mine && (ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddleOrTemplateTail(node))) {
      const [at, end] = [start + 1, node.end - (ts.isTemplateHead(node) || ts.isTemplateMiddle(node) ? 2 : 1)];
      const words = text.slice(at, end);
      const property = ts.isStringLiteralLike(node) ? propertyOf(node) : undefined;
      const styled = [...words.matchAll(/[^\s"'`]+/g)].filter((word) => classes.has(word[0]));
      // A value of an object is read as the declaration it stands for.
      const lead = property ? `${property}:` : "";
      for (const place of placesOf(file, `${lead}${words}${property ? ";" : ""}`, from, to, fields)) if (property || (/[:;]/.test(words) && !styled.some((word) => place.at >= word.index && place.at < word.index + word[0].length))) put(at + place.at - lead.length, place.from, place.to);
      // A class can go where another of this file says the same property, or where the value is there with nothing said (0534): what a designer took back leaves nothing behind (0242).
      for (const word of styled) ((key) => {
        if (word.index && key && (fields.every((field) => RESTING[field] === to) || [...all].some((other) => other !== word[0] && sole(other) === key))) found.push({ file, at: at + word.index - 1, word: at + word.index, line: lineAt(at + word.index), from: ` ${word[0]}`, to: "", was: word[0], now: "" });
      })(classesFor(word[0], classes, pair, worth, page).length ? sole(word[0]) : undefined);
      for (const word of styled) for (const one of classesFor(word[0], classes, pair, worth, page)) put(at + word.index, word[0], one.to, one.rules);
    }
    ts.forEachChild(node, walk);
  };
  walk(source);
  return found;
}

/**
 * The scripts that are a component's own, with the parts of them that are: its own file, less what another component of that file is made
 * with, and whole files beside it that no other file of the project imports.
 */
export function ownScripts(project: Project, scripts: string[], file: string, exportName?: string): Map<string, [number, number][]> {
  const checker = project.program.getTypeChecker();
  const full = (one: string) => path.resolve(project.root, one);
  const own = new Map<string, [number, number][]>();
  const source = project.program.getSourceFile(full(file));
  if (!source) return own;
  const made = new Map<string, ts.Statement>();
  for (const statement of source.statements) {
    if (ts.isVariableStatement(statement)) for (const { name } of statement.declarationList.declarations) if (ts.isIdentifier(name)) made.set(name.text, statement);
    if ((ts.isFunctionDeclaration(statement) || ts.isClassDeclaration(statement)) && statement.name) made.set(statement.name.text, statement);
  }
  /** The statements of the file that one of its names is made with, itself among them. */
  const reach = (name: string, seen = new Set<ts.Statement>()): Set<ts.Statement> => {
    const statement = made.get(name);
    if (!statement || seen.has(statement)) return seen;
    seen.add(statement);
    const names = (node: ts.Node): void => {
      if (ts.isIdentifier(node) && made.has(node.text)) reach(node.text, seen);
      ts.forEachChild(node, names);
    };
    names(statement);
    return seen;
  };
  const module = checker.getSymbolAtLocation(source);
  const exported = (module ? checker.getExportsOfModule(module) : []).map((one) => {
    const real = one.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(one) : one;
    const at = real.valueDeclaration ?? real.declarations?.[0];
    return { name: one.name, local: at && ts.isExportAssignment(at) && ts.isIdentifier(at.expression) ? at.expression.text : real.name };
  });
  const mine = exported.find((one) => one.name === (exportName ?? "default"))?.local ?? exportName;
  const others = new Set([...made.keys()].filter((name) => /^[A-Z][a-z]/.test(name) && exported.some((one) => one.local === name) && name !== mine).flatMap((name) => [...reach(name)]));
  const parts = mine && made.has(mine) ? [...reach(mine)].filter((one) => !others.has(one)) : others.size ? [] : [...source.statements];
  own.set(file, parts.map((one) => [one.getStart(source), one.end]));
  const near = scripts.filter((script) => script !== file && `${full(script)}`.startsWith(`${path.dirname(path.dirname(full(file)))}${path.sep}`));
  // Who takes a file: every other that names it, and through an index that only hands on (`export * from`), every one that takes something of it there (0247).
  const real = (one: ts.Symbol) => (one.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(one) : one);
  const taken = new Map<ts.SourceFile, Set<ts.SourceFile>>();
  if (near.length) for (const one of project.program.getSourceFiles()) if (!one.isDeclarationFile) for (const statement of one.statements) {
    const from = ts.isImportDeclaration(statement) || ts.isExportDeclaration(statement) ? statement.moduleSpecifier : undefined;
    const module = from && checker.getSymbolAtLocation(from);
    if (!module || (ts.isExportDeclaration(statement) && one.statements.every((each) => ts.isExportDeclaration(each)))) continue;
    const names = ts.isImportDeclaration(statement) ? statement.importClause?.namedBindings : undefined;
    const only = names && ts.isNamedImports(names) && !(statement as ts.ImportDeclaration).importClause?.name ? names.elements.map((each) => checker.getSymbolAtLocation(each.name)).filter((each) => each !== undefined) : checker.getExportsOfModule(module);
    for (const at of [...(module.declarations ?? []), ...only.flatMap((each) => real(each).declarations ?? [])]) ((held) => held !== one && taken.set(held, (taken.get(held) ?? new Set()).add(one)))(at.getSourceFile());
  }
  for (const script of near) {
    const at = project.program.getSourceFile(full(script));
    const takers = at && taken.get(at);
    if (takers?.size === 1 && takers.has(source)) own.set(script, [[0, at!.end]]);
  }
  return own;
}
