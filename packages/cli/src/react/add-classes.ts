// A class for what no change of a class gives (0242): which text of classes in a component's script is for exactly the combinations asked, and
// which class says the value. As everywhere, a render decides whether it is right.
import ts from "typescript";
import type { LineWanted } from "@dsc/core";
import { besides, meets, rests, type Added, type Seen } from "./add-lines";
import { DECLARED, escaped, gives, inner, sayings, sets, solely, whenOf, type Classes, type Rule } from "./script-places";
import type { Place } from "./swap";

/** A text of classes in a script. `end`: where a class is added. `alone`: the classes no other text of the component has. */
interface Text {
  file: string;
  line: number;
  words: { at: number; name: string }[];
  end: number;
  alone: string[];
}
/** The texts of classes in the parts of the scripts that are the component's. */
export function textsOf(scripts: Map<string, [number, number][]>, texts: Map<string, string>, classes: Classes): Text[] {
  const found: Omit<Text, "alone">[] = [];
  for (const [file, within] of scripts) {
    const text = texts.get(file)!;
    const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, /x$/.test(file) ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const walk = (node: ts.Node): void => {
      const start = node.getStart(source);
      if (within.some(([a, b]) => start >= a && node.end <= b) && (ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddleOrTemplateTail(node))) {
        const [opens, goesOn] = [ts.isTemplateMiddleOrTemplateTail(node), ts.isTemplateHead(node) || ts.isTemplateMiddle(node)];
        const inside = text.slice(start + 1, node.end - (goesOn ? 2 : 1));
        // A word that touches what a script puts in is a piece of one.
        const words = [...inside.matchAll(/\S+/g)].filter((hit) => !(opens && hit.index === 0) && !(goesOn && hit.index + hit[0].length === inside.length)).map((hit) => ({ at: start + 1 + hit.index, name: hit[0] }));
        if (words.some(({ name }) => classes.has(name)) && !/;|:\s/.test(inside)) found.push({ file, line: source.getLineAndCharacterOfPosition(words.at(-1)!.at).line + 1, words, end: words.at(-1)!.at + words.at(-1)!.name.length });
      }
      ts.forEachChild(node, walk);
    };
    walk(source);
  }
  return found.map((one) => ({ ...one, alone: one.words.map(({ name }) => name).filter((name) => !found.some((other) => other !== one && other.words.some((word) => word.name === name))) }));
}

/**
 * A class that is to be in a text; with no name, only the other goes (0530). `drop`: the one of that text whose place it takes, with any other that takes it. `rule`: what the build has yet to make for it.
 * `says`: the property it says, and in which state. `lent`: a text of more combinations had it (0535), so it is for a text that gets no other for that property.
 */
export interface Worded {
  text: Text;
  name: string;
  drop?: { at: number; name: string };
  rule?: Place;
  says?: string;
  lent?: true;
}

/** The places of the classes that are to be in texts: one for each that is replaced, and one for what is added to a text. */
export function wordPlaces(all: Worded[]): (Added & { rules?: Place[] })[] {
  const by = new Map<string, Worded[]>();
  for (const one of all.filter((one) => !one.lent || !all.some((other) => !other.lent && other.text === one.text && other.says === one.says))) ((key, had) => had.some((other) => other.name === one.name && (one.name || other.drop!.at === one.drop!.at)) || by.set(key, [...had, one]))(`${one.text.file} ${one.text.end}`, by.get(`${one.text.file} ${one.text.end}`) ?? []);
  return [...by.values()].flatMap((some) => {
    const { file, line, end, words } = some[0]!.text;
    const rules = (from: Worded[]) => ((made) => (made.length ? { rules: made } : {}))(from.flatMap((one) => (one.rule ? [one.rule] : [])));
    const news = some.filter((one) => !one.drop);
    const said = news.map((one) => one.name).join(" ");
    const gone = new Map(some.flatMap((one) => (one.drop ? [[one.drop.at, one.drop.name] as const] : [])));
    return [
      ...[...gone].map(([at, name]) => ((these) => ((to) => ({ file, line, at: at - Number(!to && at !== words[0]!.at), from: to ? name : at !== words[0]!.at ? ` ${name}` : words.length > 1 ? `${name} ` : name, to, was: name, now: to, ...rules(these) }))(these.map((one) => one.name).filter(Boolean).join(" ")))(some.filter((one) => one.drop?.at === at))),
      ...(news.length ? [{ file, line, at: end, from: "", to: ` ${said}`, was: "", now: said, rule: `"${words.slice(0, 3).map(({ name }) => name).join(" ")}${words.length > 3 ? " ..." : ""}"`, ...rules(news) }] : []),
    ];
  });
}

/** Two sides that one class can say. */
const PAIRS = ["padding", "margin"].flatMap((name) => [[`${name}-left`, `${name}-right`, `${name}-inline`], [`${name}-top`, `${name}-bottom`, `${name}-block`]] as const);

/** The ways a few declarations on the same combinations can be said with classes: with the stylesheet's own where it has them, and with the form for a value of one's own. */
export function wordsFor(asked: LineWanted, lines: [string, string][], texts: Text[], classes: Classes, seen: Seen, has: (cell: string, part: string, field: string) => string | undefined, worth: (token: string) => string | undefined, forms?: string, of?: Place): Worded[][] {
  const { loose, first, names, tells } = sayings(classes, worth, forms);
  // What is to be said, by what one class says.
  const said = new Map(lines);
  for (const [a, b, both] of PAIRS) {
    const key = [both, `${a} ${b}`].find((one) => loose.has(one));
    if (key && said.has(a) && said.get(a) === said.get(b)) (said.set(key, said.get(a)!), said.delete(a), said.delete(b));
  }
  // A class for a line's width can bring its style with it.
  for (const key of [...said.keys()]) ((width) => said.has(width) && (!loose.has(key) || (loose.has(width) && first(width).body.includes(key))) && said.delete(key))(/-style$/.test(key) ? key.replace(/style$/, "width") : "");
  /** What stands before a class so that it counts in a state, with a class that has it. */
  const before = new Map<string, { when: string; name: string; rule: Rule }>();
  const cells = [...seen].filter(([, one]) => one.parts.has(asked.part));
  const counts = (state: string, one: (typeof cells)[number][1]) => meets(`*${state}`, { ...one.parts.get(asked.part)!, tag: "", classes: [] }, { state: one.state, values: one.values, all: [] });
  for (const [name, rules] of classes) {
    const [when, rule] = [whenOf(name), rules[0]!];
    const state = when && rules.length === 1 ? `${rule.selector.replace(`.${escaped(name)}`, "")}${/&((?::[\w-]+|\[[^\]]*\])+)\s*\{/.exec(rule.body)?.[1] ?? ""}`.replace(/(?<!:):(?=(?:before|after)\b)/g, "::") : "";
    if (/^(::?[\w-]+|\[[^\]]*\])+$/.test(state) && !before.has(state) && cells.every(([, one]) => counts(state, one) !== undefined) && !/@(?!media\s*\(hover:\s*hover\))/.test(rule.body)) before.set(state, { when, name, rule });
  }
  const right = (cell: string) => Object.entries(asked.set).every(([field, value]) => ((now) => now === undefined || now === value)(has(cell, asked.part, field)));
  const near = besides(asked, seen);
  const each = texts.filter((text) => text.alone.length && (!of || text.words.some(({ at }) => at === of.at && text.file === of.file))).flatMap((text) => {
    const on = cells.filter(([, one]) => one.parts.get(asked.part)!.classes.some((name) => text.alone.includes(name)));
    return ["", ...before.keys()].map((state) => ({ text, state, on: on.filter(([, one]) => counts(state, one)).map(([cell]) => cell) }));
  }).filter(({ on }) => on.length);
  const told = each.filter(({ on }) => on.every((cell) => right(cell) || near(cell)));
  /** The class of a text that says a property, in a state or with no word for one. `among`: with others beside it, as text-sm says a line's height too (0485). */
  const saying = ({ text, state }: Pick<(typeof told)[number], "text" | "state">, key: string, among = false) => text.words.find(({ name }) => {
    const [when, rules] = [state ? before.get(state)!.when : "", classes.get(name)];
    return whenOf(name) === when && !!rules?.length && rules.every((rule) => (among ? [...inner(rule).matchAll(DECLARED)].some(([, property]) => sets(property!, key.split(" "))) : solely([{ ...rule, body: inner(rule) }], worth) === key));
  });
  // The widest first, and one with no state before one with.
  const cover = (some: typeof told, all = asked.cells): typeof told => {
    const [left, taken] = [new Set(all), [] as typeof told];
    while (left.size) {
      const gain = (one: (typeof told)[number]) => one.on.filter((cell) => left.has(cell)).length;
      const best = some.reduce((top: typeof told, one) => (gain(one) > (top[0] ? gain(top[0]) : 0) ? [one] : top), [])[0];
      if (!best) return [];
      taken.push(best);
      for (const cell of best.on) left.delete(cell);
    }
    return taken;
  };
  // What says otherwise can go (0530), where that leaves what a part comes to with nothing said. A library's class stays (0244), but for one that hides and does no more.
  const lets = (one: (typeof told)[number]) => [...new Set([...Object.keys(asked.set), ...said.keys()])].flatMap((key) => ((word) => (word && (key === "display" || tells(word.name, key)) ? [{ text: one.text, name: "", drop: word }] : []))(saying(one, key) ?? (key === "display" ? undefined : saying(one, key, true))));
  const goes = rests(asked.set) ? cover(told.filter((one) => lets(one).length)).flatMap(lets) : [];
  // A text that has the value already is not what is wrong.
  const fresh = told.filter((one) => ![...said].every(([key, value]) => ((word) => word && gives(classes.get(word.name)![0]!, key, value, worth))(saying(one, key))));
  const strict = cover(fresh.filter(({ on }) => on.every(right)));
  const taken = strict.length ? strict : cover(fresh);
  const all = [...said].map(([key, value]) => ({ key, found: names(key, value) }));
  if (!taken.length || !all.length || all.some(({ found }) => !found.length)) return goes.length ? [goes] : [];
  const way = (pick: <T>(of: T[]) => T, among: boolean) => taken.flatMap(({ text, state }) => all.map(({ key, found }): Worded => {
    const [{ name: plain, body }, front] = [pick(found), state ? before.get(state)! : undefined];
    const name = `${front?.when ?? ""}${plain}`;
    const mine = [...classes.keys()].filter((one) => whenOf(one) === (front?.when ?? "") && classes.get(one)!.some((rule) => key.split(" ").some((property) => new RegExp(`(?<![\\w-])${property}\\s*:`).test(rule.body))));
    // A library's class (`alert-warning`) stays, though it says this value alone today: only one named as the others for this property goes (0244).
    const drop = ((word) => (word && tells(word.name, key) ? word : undefined))(saying({ text, state }, key) ?? (among ? saying({ text, state }, key, true) : undefined));
    const says = `${state} ${key}`;
    if (classes.has(name)) return { text, name, says, ...(drop ? { drop } : {}) };
    // Its rule goes before every other of that property in its layer: what is right there does not hang on where the build puts it.
    const old = first(key), rule = body ?? classes.get(plain)![0]!.body;
    const there = mine.flatMap((one) => classes.get(one) ?? []).filter((rule) => rule.file === (front?.rule ?? old).file && rule.layer === (front?.rule ?? old).layer).sort((a, b) => a.at - b.at)[0];
    const selector = front ? front.rule.selector.replace(`.${escaped(front.name)}`, `.${escaped(name)}`) : `.${escaped(name)}`;
    const whole = `${selector}{${front && front.rule.body.includes("{") ? front.rule.body.replace(/\{[^{}]*\}/, () => `{${rule}}`) : rule}}`;
    return { text, name, says, ...(drop ? { drop } : {}), rule: { file: (front?.rule ?? old).file, at: there?.at ?? (front?.rule ?? old).at, line: 0, from: "", to: whole, was: "", now: "" } };
  }));
  // Beside a class that says it among other things, and then in that one's place: what else it said moves along, and is said again (0244).
  const more = taken.some((one) => all.some(({ key }) => !saying(one, key) && saying(one, key, true)));
  const [plain, ...others] = [false, ...(more ? [true] : [])].flatMap((among) => [way((of) => of[0]!, among), ...(all.some(({ found }) => found.length > 1) ? [way((of) => of.at(-1)!, among)] : [])]);
  // A class that a text of more combinations has for the same property can win over the new one: by the order of the build, or as one for a state. So that one goes, and the texts of the others have it from then on (0535).
  const over = each.filter((one) => !taken.includes(one) && taken.some(({ state, on }) => (!state || state === one.state) && on.some((cell) => one.on.includes(cell) && asked.cells.includes(cell))));
  const apart = over.flatMap((one) => all.map(({ key }): Worded[] | undefined => {
    const [word, rest] = [saying(one, key) ?? saying(one, key, true), one.on.filter((cell) => !asked.cells.includes(cell) && !near(cell))];
    const homes = cover(each.filter((home) => home.state === one.state && home.on.every((cell) => rest.includes(cell))), rest);
    if (!word) return [];
    return tells(word.name, key) && (homes.length || !rest.length) ? [{ text: one.text, name: "", drop: word }, ...homes.filter((home) => !saying(home, key)).map(({ text }): Worded => ({ text, name: word.name, says: `${one.state} ${key}`, lent: true }))] : undefined;
  }));
  return [...(goes.length ? [goes] : []), plain!, ...(apart.some((one) => one?.length) && !apart.includes(undefined) ? [[...(rests(asked.set) ? [] : way((of) => of[0]!, more)), ...apart.flatMap((one) => one!)]] : []), ...others];
}
