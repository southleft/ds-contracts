// A declaration for what no change of a value gives (0241): which rule of a component's own stylesheets counts in which combinations, and
// where a line or a rule goes. As for a value (swap.ts), whether it is right is not decided here. A render decides it.
import path from "node:path";
import { RESTING, capital, type LineWanted } from "@dsc/core";
import { sets } from "./script-places";
import { MODULE, named, uncommented, type Place } from "./swap";

/** Where a rule or a declaration begins with the room before it, and all of it from there: what goes where it goes (0530). */
interface Whole {
  start: number;
  whole: string;
  line: number;
}
/** A rule of a stylesheet. `selector`: with the rules around it in it. `put`: where a declaration is added, and whether the one before it lacks its end. */
interface Sheeted extends Whole {
  file: string;
  end: number;
  selector: string;
  said: string;
  lines: (Whole & { name: string; at: number; value: string })[];
  put: number;
  open: boolean;
  /** On one line, or with this much room before each declaration. */
  room?: string;
  /** It stands in another rule. */
  inner: boolean;
}

/** The rules of a stylesheet that count at any width: none in a media or a container query, in keyframes or a font. */
export function rulesIn(file: string, text: string): Sheeted[] {
  // What stands in quotes is no sign of a rule, nor are the brackets around a name that Sass or Less puts together.
  const bare = uncommented(file, text).replace(/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|[#@]\{[^{}\n]*\}/g, (one) => one.replace(/[^\n]/g, " "));
  const found: Sheeted[] = [];
  const open: { rule?: Sheeted; selector: string; off: boolean }[] = [];
  let from = 0;
  const begins = (lead: number) => lead - /\s*$/.exec(text.slice(from, lead))![0].length;
  const declare = (to: number, ended: boolean) => {
    const [rule, hit] = [open.at(-1)?.rule, /^(\s*)([\w-]+)(\s*:\s*)(\S[\s\S]*?)\s*$/.exec(bare.slice(from, to))];
    // What a mixin says in a rule speaks over the lines before it (0246).
    if (rule && ended && /^\s*(@|\.[\w-]+\()/.test(bare.slice(from, to))) [rule.put, rule.open, rule.room] = [to + 1, false, rule.room ?? /\n([ \t]*)\S/.exec(bare.slice(from, to))?.[1]];
    if (!rule || !hit) return;
    const lead = from + hit[1]!.length, at = lead + hit[2]!.length + hit[3]!.length, start = begins(lead);
    [rule.put, rule.open] = [ended ? to + 1 : at + hit[4]!.length, !ended];
    rule.lines.push({ name: hit[2]!, at, line: bare.slice(0, at).split("\n").length, value: text.slice(at, at + hit[4]!.length), start, whole: text.slice(start, rule.put) });
    rule.room = hit[1]!.includes("\n") ? hit[1]!.slice(hit[1]!.lastIndexOf("\n") + 1) : undefined;
  };
  for (let at = 0; at < bare.length; at++) {
    const sign = bare[at];
    if (sign === "\\") at++;
    else if (sign === ";") (declare(at, true), (from = at + 1));
    else if (sign === "{") {
      const [around, said] = [open.at(-1), uncommented(file, text.slice(from, at)).trim()];
      const [lead, above] = [from + (/^\s*/.exec(bare.slice(from, at))?.[0].length ?? 0), around?.selector ?? ""];
      if (said.startsWith("@")) open.push({ selector: above, off: (around?.off ?? false) || !/^@layer\b/.test(said) });
      else {
        const selector = (above === "" ? said : said.includes("&") ? cut(said, /,/).map((one) => (/&[\w-]/.test(one) ? cut(above, /,/).map((outer) => one.replace(/&/g, outer)).join(", ") : one.replace(/&/g, `:is(${above})`))).join(", ") : `:is(${above}) ${said}`).replace(/(?<!:):(?=(?:before|after)\b)/g, "::");
        const rule: Sheeted = { file, line: bare.slice(0, lead).split("\n").length, start: begins(lead), whole: "", end: at + 1, selector, said, lines: [], put: at + 1, open: false, inner: above !== "" };
        open.push({ rule, selector, off: around?.off ?? false });
      }
      from = at + 1;
    } else if (sign === "}") {
      declare(at, false);
      const one = open.pop();
      from = at + 1;
      if (one?.rule && !one.off) found.push(Object.assign(one.rule, { end: at + 1, whole: text.slice(one.rule.start, at + 1) }));
    }
  }
  return found.sort((a, b) => a.put - b.put);
}

/** An element as a selector meets it, and the combination it is in. `end`: it is what a stylesheet puts into that element (`::before`), and a selector for it ends with that (0532). */
interface Met {
  tag: string;
  classes: string[];
  attrs?: Record<string, string>;
  end?: string;
}
interface Where {
  /** The attributes the setup says a state is marked with (0144), by state. */
  marks?: Record<string, string>;
  state: string;
  values: Record<string, string>;
  all: Met[];
  /** The parts in the component's own element. */
  rest?: Met[];
}
const DEEP = "\\((?:[^()]|\\((?:[^()]|\\((?:[^()]|\\([^()]*\\))*\\))*\\))*\\)";
const PIECE = new RegExp(`::?[\\w-]+(?:${DEEP})?|\\.(?:\\\\.|[\\w-])+|\\[[^\\]]*\\]|#(?:\\\\.|[\\w-])+|\\*|[a-zA-Z][\\w-]*`, "g");
/** A text cut at a sign that stands outside brackets. */
function cut(text: string, at: RegExp): string[] {
  const parts = [""];
  let deep = 0;
  for (const sign of text) {
    deep += "([".includes(sign) ? 1 : ")]".includes(sign) ? -1 : 0;
    if (deep === 0 && at.test(sign)) parts.push("");
    else parts[parts.length - 1] += sign;
  }
  return parts.map((one) => one.trim()).filter(Boolean);
}
export const STATED: Record<string, (state: string) => boolean> = {
  // A press is read with hover on as well.
  ":hover": (state) => state === "hover" || state === "active",
  ":active": (state) => state === "active",
  ":focus-visible": (state) => state === "focus-visible", ":focus": (state) => state === "focus-visible", ":focus-within": (state) => state === "focus-visible",
  ":disabled": (state) => state === "disabled", "[disabled]": (state) => state === "disabled", ":enabled": (state) => state !== "disabled",
};
const plainly = (text: string) => text.replace(/[^a-z0-9]/gi, "").toLowerCase();
/** Whether a selector is for an element in a combination. Undefined: it cannot be told from what the reader knows. */
export function meets(selector: string, it: Met, where: Where): boolean | undefined {
  const any = (all: (boolean | undefined)[]) => (all.includes(true) ? true : all.includes(undefined) ? undefined : false);
  const every = (all: (boolean | undefined)[]) => (all.includes(false) ? false : all.includes(undefined) ? undefined : true);
  const one = (piece: string, at: Met): boolean | undefined => {
    if (piece === "*") return true;
    if (piece.startsWith(".")) return at.classes.includes(piece.slice(1).replace(/\\(.)/g, "$1"));
    const marked = Object.entries(where.marks ?? {}).find(([, mark]) => mark === piece)?.[0];
    if (marked) return STATED[`:${marked}`]?.(where.state);
    if (STATED[piece]) return STATED[piece](where.state);
    const call = /^:(not|is|where)\(([\s\S]*)\)$/.exec(piece);
    if (call) return ((hit) => (call[1] === "not" && hit !== undefined ? !hit : hit))(meets(call[2]!, { ...at, end: undefined }, where));
    const holds = /^:has\(([\s\S]*)\)$/.exec(piece);
    if (holds) return any((where.rest ?? []).map((other) => meets(holds[1]!, other, where)));
    // An attribute as the element has it (0244). Where the reader gave none: one a script sets to say an option or a prop that is on. Any other cannot be told.
    const asks = /^\[((?:data|aria)-[\w-]+|role|type|open|checked)(?:(=)"?'?([^"'\]]*)"?'?)?\]$/.exec(piece);
    if (asks && at.attrs) return at.attrs[asks[1]!] !== undefined && (!asks[2] || at.attrs[asks[1]!] === asks[3]);
    const said = /^\[(?:data-|aria-)?([\w-]+)(?:="?([^"\]]*)"?)?\]$/.exec(piece);
    const value = said && Object.entries(where.values).find(([name]) => plainly(name) === plainly(said[1]!))?.[1];
    if (value) return plainly(value) === plainly(said![2] ?? "true");
    return /^[a-z]/i.test(piece) ? at.tag === piece.toLowerCase() : piece.startsWith("::") ? at.end === piece : undefined;
  };
  return any(cut(selector, /,/).map((each) => {
    const steps = cut(each, /[\s>+~]/).map((step) => step.match(PIECE) ?? []);
    const last = steps.pop() ?? [], own = every([!it.end || last.some((piece) => piece.startsWith("::")), ...last.map((piece) => one(piece, it))]);
    return every([own, ...steps.map((step) => any(where.all.map((at) => every(step.map((piece) => one(piece, at))))))]);
  }));
}

/** How much a selector weighs against another, by its ids, classes and elements. What stands in :where() weighs nothing, and of a list the heaviest counts. */
const weighs = (selector: string) => Math.max(...cut(selector.replace(new RegExp(`:where${DEEP}`, "g"), "").replace(/\[[^\]]*\]/g, "[]"), /,/).map((one) => [/#[\w-]/g, /\.[\w\\-]|\[|(?<!:):(?!:|(?:is|not|has)\()/g, /(?<![\w.#:\\-])[a-z]|::/gi].reduce((sum, kind) => sum * 100 + (one.match(kind)?.length ?? 0), 0)));

/** Each combination, with the elements of its parts. */
export type Seen = Map<string, { state: string; values: Record<string, string>; parts: Map<string, Met> }>;

/** Whether a combination is one asked for in another state: there a rule of its own can speak over what is said for all of them, and the render decides (0244). */
export const besides = (asked: LineWanted, seen: Seen): ((cell: string) => boolean) => {
  const its = (cell: string) => JSON.stringify(Object.entries(seen.get(cell)?.values ?? {}).sort());
  const forms = new Set(asked.cells.map(its));
  return (cell) => forms.has(its(cell));
};

/** A place that adds a line to a rule, or a rule. `rule`: the rule, as the report names it. */
export interface Added extends Place {
  rule?: string;
  after?: true;
}
type Lines = [property: string, value: string][];
/** What is to be said in a rule that is there, or in a new one after it. A line with no value is one that goes. `like`: the new one is for an option, and the rules of the prop's others say the same (0487). */
export interface Put {
  rule: Sheeted;
  selector?: string;
  like?: boolean;
  lines: Lines;
}

/** The places of what is to be said: one for each value that is there, and one for what is added to a rule. */
export function placesFor(puts: Put[]): Added[] {
  const by = new Map<string, Put>();
  for (const put of puts) ((key) => by.set(key, { ...put, lines: [...new Map([...(by.get(key)?.lines ?? []), ...put.lines])] }))(`${put.rule.file} ${put.rule.put} ${put.selector ?? ""}`);
  return [...by.values()].flatMap(({ rule, selector, lines }): Added[] => {
    const { file, line, room } = rule;
    const add = (at: number, to: string, text: string, rest: Partial<Added>): Added => ({ file, at, line, from: "", to, was: "", now: text, ...rest });
    const say = (some: Lines) => some.map(([name, value]) => `${name}: ${value};`);
    if (selector !== undefined) return [add(rule.end, room === undefined ? `\n${selector} { ${say(lines).join(" ")} }` : `\n\n${selector} {\n${say(lines).map((one) => `${room}${one}\n`).join("")}}`, say(lines).join(" "), { rule: selector, after: true })];
    // Where nothing else stands in the rule, all of it goes.
    const [goes, stay] = [rule.lines.filter(({ name }) => lines.some((one) => one[0] === name && !one[1])), lines.filter(([, value]) => value)];
    const out = (one: Whole, was: string): Added => ({ file, at: one.start, line: one.line, from: one.whole, to: "", was, now: "" });
    if (goes.length && !stay.length && /\{\s*\}$/.test(goes.reduce((all, one) => all.replace(one.whole, ""), rule.whole))) return [out(rule, `the rule ${rule.whole.trim().replace(/\s+/g, " ")}`)];
    const there = ([name]: [string, string]) => rule.lines.filter((one) => one.name === name).at(-1);
    const news = stay.filter((one) => !there(one));
    const put = `${rule.open ? ";" : ""}${say(news).map((one) => (room === undefined ? ` ${one}` : `\n${room}${one}`)).join("")}`;
    return [
      ...goes.map((one) => out(one, `${one.name}: ${named(one.value)} in ${rule.said.replace(/\s+/g, " ")}`)),
      ...stay.filter((one) => there(one) && there(one)!.value !== one[1]).map((one): Added => ((old) => ({ file, at: old.at, line: old.line, from: old.value, to: one[1] + (/\s*!important$/.exec(old.value)?.[0] ?? ""), was: named(old.value), now: named(one[1]) }))(there(one)!)),
      ...(news.length ? [add(rule.put, put, say(news).join(" ").replace(/;$/, ""), { rule: rule.said.replace(/\s+/g, " ") })] : []),
    ];
  });
}

/** Four fields that one property says where they are alike. */
const FOURS: [string, string[]][] = [
  ["border-radius", ["border-top-left-radius", "border-top-right-radius", "border-bottom-right-radius", "border-bottom-left-radius"]],
  ["border-width", ["border-top-width", "border-right-width", "border-bottom-width", "border-left-width"]],
  ["border-style", ["border-top-style", "border-right-style", "border-bottom-style", "border-left-style"]],
  ["padding", ["padding-top", "padding-right", "padding-bottom", "padding-left"]],
];
export function shorter(lines: Lines): Lines {
  const said = new Map(lines);
  return FOURS.reduce((all, [name, four]) => {
    const [a, b, c, d] = four.map((field) => said.get(field));
    const value = !a || !b || a !== c || b !== d ? undefined : a === b ? a : name === "padding" ? `${a} ${b}` : undefined;
    return value === undefined ? all : [...all.filter(([field]) => !four.includes(field)), [name, value]];
  }, lines);
}

/** What a part can come to with nothing said, and what no line has to say (0530): as large as what is in it or as its box, and displayed. */
export const OPEN = /^(hug|fill|shown)$/;
export const rests = (set: Record<string, string>) => Object.entries(set).every(([field, value]) => value === RESTING[field] || OPEN.test(value));
/** How many classes and states tell a new rule's combinations from the others, at most, and how many new rules one change may take. */
const [MOST_WORDS, MOST_RULES] = [3, 3];
const escaped = (name: string) => name.replace(/^\d|[^\w-]/g, (one) => (/\d/.test(one) ? `\\3${one} ` : `\\${one}`));
/** What a class for one option is called for another (0487): `danger`, `tone-danger` and `toneDanger`. */
export const calledFor = (name: string, was: string, next: string) => name.replace(new RegExp(((word) => `((?<![A-Za-z\\d])${word}|${capital(word)})(?![a-z\\d])`)(was.replace(/[^\w-]/g, "\\$&"))), (one) => (one === was ? next : capital(next)));

/**
 * The ways one value, or a few on the same combinations, can be said in a component's own stylesheets: the best first. `sheets`: their text. `seen`: each
 * combination, with its parts' elements. `wants`: what code has for a field once everything asked is done. `of`: the declaration that says it now has to be this part's.
 */
export function waysFor(asked: LineWanted, lines: Lines, sheets: Map<string, string>, seen: Seen, wants: (cell: string, part: string, field: string) => string | undefined, marks: Record<string, string> = {}, of?: Place): Put[][] {
  const rules = [...sheets].flatMap(([file, text]) => rulesIn(file, text));
  /** The names a stylesheet has for an element's classes: in a CSS Module the bundle puts the file's name before each. */
  const namesIn = (file: string, classes: string[]) => (MODULE.test(file) ? ((leads) => classes.flatMap((one) => leads.filter((lead) => one.startsWith(lead)).slice(0, 1).map((lead) => one.slice(lead.length))))([/\.\w+$/, MODULE].map((end) => `${path.basename(file).replace(end, "").replace(/[^\w]/g, "_")}_`)) : classes);
  const cells = [...seen].filter(([, one]) => one.parts.has(asked.part)), end = cells[0]?.[1].parts.get(asked.part)!.end ?? "";
  const inFile = (file: string) => new Map(cells.map(([cell, one]) => ((met) => [cell, { it: met(one.parts.get(asked.part)!), root: met(one.parts.get("root") ?? { tag: "", classes: [] }), where: { state: one.state, values: one.values, marks, all: [...one.parts].filter(([name]) => name !== asked.part).map(([, at]) => met(at)), rest: [...one.parts].filter(([name]) => name !== "root").map(([, at]) => met(at)) } }] as const)((at: Met) => ({ ...at, classes: namesIn(file, at.classes) }))));
  const files = new Map([...sheets.keys()].map((file) => [file, inFile(file)]));
  const right = (cell: string) => Object.entries(asked.set).every(([field, value]) => ((has) => has === undefined || has === value)(wants(cell, asked.part, field)));
  const spoken = (rule: Sheeted) => rule.lines.filter((one) => lines.some(([name]) => name === one.name) || sets(one.name, Object.keys(asked.set)));
  const speaks = (rule: Sheeted) => spoken(rule).length > 0;
  const met = rules.flatMap((rule) => {
    const hits = [...files.get(rule.file)!].map(([cell, { it, where }]) => [cell, meets(rule.selector, it, where)] as const);
    const on = hits.filter(([, hit]) => hit).map(([cell]) => cell);
    return on.length && !hits.some(([, hit]) => hit === undefined) ? [{ rule, on }] : [];
  });
  if (of && !met.some(({ rule }) => rule.file === of.file && rule.start <= of.at && of.at < rule.end)) return [];
  // A rule that says all of it already is not what is wrong.
  const says = (rule: Sheeted) => lines.length > 0 && lines.every(([name, value]) => rule.lines.filter((one) => one.name === name).at(-1)?.value === value);
  const told = met.filter(({ rule }) => !says(rule));
  /** Rules that count nowhere but where the value is wanted, the widest first, until every combination has one. What is left gets rules of its own, which may count where `anew` says. */
  const cover = (some: typeof told, anew?: typeof right): Put[] | undefined => {
    const [left, puts] = [new Set(asked.cells), [] as Put[]];
    const gain = (on: string[]) => on.filter((cell) => left.has(cell)).length;
    while (left.size) {
      const best = some.reduce((top, one) => (gain(one.on) >= Math.max(1, top ? gain(top.on) : 0) ? one : top), undefined as (typeof told)[number] | undefined) ?? (anew && puts.filter((put) => put.selector !== undefined).length < MOST_RULES ? made(left, anew) : undefined);
      if (!best) return undefined;
      puts.push({ ...best, lines });
      for (const cell of best.on) left.delete(cell);
    }
    return puts;
  };
  /** A new rule for some of the combinations: the fewest classes and states that tell them from every one that is not to have the value (`right`), or the narrowest that counts for more as well (0536). */
  const made = (left: Set<string>, right?: (cell: string) => boolean): { rule: Sheeted; on: string[]; selector: string; like: boolean } | undefined => {
    let best: { rule: Sheeted; on: string[]; selector: string; like: boolean; words: number } | undefined;
    for (const [file, met] of files) {
      const known = new Set(rules.filter((rule) => rule.file === file).flatMap((rule) => [...rule.selector.matchAll(/\.((?:\\.|[\w-])+)/g)].map((hit) => hit[1]!.replace(/\\(.)/g, "$1"))));
      const here = [...met].filter(([cell]) => left.has(cell));
      const apart = here.some(([, { it, root }]) => it.classes.join(" ") !== root.classes.join(" "));
      type Holds = (one: ReturnType<typeof inFile> extends Map<string, infer T> ? T : never) => boolean;
      // The option these share can have a class the stylesheet has yet to have, called as those of the prop's others are (0487): a CSS Module gives an element none until then.
      const shared = Object.entries(here[0]?.[1].where.values ?? {}).filter(([prop, option]) => here.every(([, { where }]) => where.values[prop] === option));
      const kin = new Map<string, Set<string>>();
      const names = (of: "it" | "root"): [string, Holds][] => {
        const its = new Map(here.flatMap(([, one]) => one[of].classes).map((name): [string, Holds] => [name, (one) => one[of].classes.includes(name)]));
        for (const [prop, option] of right ? shared : []) for (const [name, was] of new Map([...met.values()].flatMap(({ [of]: at, where }) => at.classes.map((name) => [name, where.values[prop]!] as const)))) {
          const next = calledFor(name, was, option);
          if (known.has(name) && !known.has(next)) (kin.set(next, (kin.get(next) ?? new Set()).add(name)), its.set(next, ({ where }) => where.values[prop] === option));
        }
        return [...its];
      };
      const word = (kind: "own" | "root" | "mark" | "over" | "state", text: string, holds: Holds) => ({ kind, text, on: new Set([...met].filter(([, one]) => holds(one)).map(([cell]) => cell)) });
      const states = new Set(here.map(([, { where }]) => where.state));
      const all = [
        ...names("it").map(([name, holds]) => word("own", name, holds)),
        ...(apart ? names("root").map(([name, holds]) => word("root", name, holds)) : []),
        // An option the component marks itself with, where the stylesheet has that mark: on this element, on the component's own, or on one in that (0244).
        ...[...new Set(rules.filter((rule) => rule.file === file).flatMap((rule) => rule.selector.match(/\[[\w-]+(="[^"\]]*"|='[^'\]]*')?\]/g) ?? []))].filter((text) => !Object.values(marks).includes(text)).flatMap((text) => [
          word("mark", text, ({ it, where }) => meets(`${text}${end}`, it, where) === true),
          ...(apart ? [word("over", text, ({ root, where }) => meets(text, root, where) === true)] : []),
          word(apart ? "over" : "mark", `:has(${text})`, ({ root, where }) => meets(`:has(${text})`, root, where) === true),
        ]).filter((one) => one.on.size > 0 && one.on.size < met.size),
        ...[":hover", ":hover:not(:active)", ":active", ":focus-visible", ":disabled"].filter((text) => states.has(/\w[\w-]*/.exec(text)![0])).map((text) => text.replace(/:([a-z][\w-]*)/g, (all, name: string) => (name === "not" ? all : (marks[name] ?? all)))).map((text) => word("state", text, ({ where }) => meets(text, { tag: "", classes: [] }, where) === true)),
      ];
      const walk = (from: number, words: typeof all): void => {
        const own = words.filter((one) => one.kind === "own");
        if (own.length && (words.every((one) => one.kind !== "over") || words.some((one) => one.kind === "root")) && words.some((one) => /own|root/.test(one.kind) && (known.has(one.text) || kin.has(one.text)))) {
          const on = [...met.keys()].filter((cell) => words.every((one) => one.on.has(cell)));
          const gain = on.filter((cell) => left.has(cell)).length;
          const had = best ? best.on.filter((cell) => left.has(cell)).length : 0;
          const after = gain && (!right || on.every(right)) && (gain > had || (gain === had && (right || on.length === best!.on.length ? words.length < best!.words : on.length < best!.on.length))) ? rules.filter((rule) => rule.file === file && !rule.inner && words.some((one) => /own|root/.test(one.kind) && [one.text, ...(kin.get(one.text) ?? [])].some((name) => new RegExp(`\\.${escaped(name).replace(/\\/g, "\\\\")}(?![\\w-])`).test(rule.selector)))) : [];
          const [state, outer] = [words.filter((one) => one.kind === "state").map((one) => one.text).join(""), words.filter((one) => one.kind === "root")];
          const join = (some: typeof all) => some.map((one) => `.${escaped(one.text)}`).join("");
          const [mark, over] = ["mark", "over"].map((kind) => words.filter((one) => one.kind === kind).map((one) => one.text).join(""));
          const selector = `${outer.length ? `${join(outer)}${over}${state} ${join(own)}${mark}` : `${join(own)}${mark}${state}`}${end}`;
          const like = words.some((one) => [...(kin.get(one.text) ?? [])].some((name) => rules.some((rule) => rule.file === file && speaks(rule) && rule.selector === selector.replace(`.${escaped(one.text)}`, `.${escaped(name)}`))));
          if (after.length) best = { rule: [...after, ...rules.filter((rule) => rule.file === file && !rule.inner && rule.lines.some((one) => lines.some(([name]) => name === one.name)) && (right ? on : here.map(([cell]) => cell)).some((cell) => meets(rule.selector, met.get(cell)!.it, met.get(cell)!.where)))].sort((a, b) => a.end - b.end).at(-1)!, on, words: words.length, selector, like };
        }
        if (words.length < MOST_WORDS) for (let n = from; n < all.length; n++) if (all[n]!.kind !== "state" || !words.some((one) => one.kind === "state")) walk(n + 1, [...words, all[n]!]);
      };
      walk(0, []);
    }
    return best;
  };
  /** The rules that say it in a combination, the one that has the say last: it weighs the most, or comes after the others. `or`: as if this one said it too. */
  const sayers = (cell: string, or?: Sheeted) => met.filter(({ rule, on }) => on.includes(cell) && (rule === or || speaks(rule))).map(({ rule }) => rule).sort((a, b) => weighs(a.selector) - weighs(b.selector));
  /** Whether a change in a rule moves a combination that is to have another value: where no other rule speaks over it. */
  const loose = (rule: Sheeted) => met.find((one) => one.rule === rule)!.on.some((cell) => !right(cell) && sayers(cell, rule).at(-1) === rule);
  const by = asked.cells.map((cell) => sayers(cell));
  const tops = by.every((all) => all.length) ? [...new Set(by.map((all) => all.at(-1)!))] : [];
  // They can stop saying it (0530): where the rule before says what is wanted, or none does and that is what is there with nothing said, and for a value that no line says.
  const goes = tops.length && (Object.values(asked.set).every((value) => OPEN.test(value)) || !lines.length || (!tops.some(loose) && by.every((all) => (all.length > 1 ? says(all.at(-2)!) : rests(asked.set))))) ? [tops.map((rule): Put => ({ rule, lines: spoken(rule).map((one) => [one.name, ""]) }))] : [];
  if (!lines.length) return goes;
  const near = besides(asked, seen), wider = (cell: string) => right(cell) || near(cell);
  const ways = [cover(told.filter(({ on }) => on.every(right)), right), tops.length && !tops.some(says) ? tops.map((rule): Put => ({ rule, lines })) : undefined].filter((way): way is Put[] => way !== undefined);
  const wide = cover(told.filter(({ on }) => !on.every(right) && on.every(wider)), ways.length ? undefined : wider);
  // Last, the narrowest rule for more than was asked (0529), one there is or a new one: what else its trial moves is where the old value has to be said again.
  const [narrow] = [...told, made(new Set(asked.cells)) ?? []].flat().filter(({ on }) => asked.cells.every((cell) => on.includes(cell))).sort((a, b) => a.on.length - b.on.length);
  const weight = (way: Put[]) => way.filter((put) => put.selector !== undefined).length * 10 + way.length + (way.some((put) => !put.selector && loose(put.rule)) ? 20 : 0);
  return [...goes, ...ways.sort((a, b) => weight(a) - weight(b)), ...(wide ? [wide] : []), ...(narrow ? [[{ ...narrow, lines }]] : [])];
}
