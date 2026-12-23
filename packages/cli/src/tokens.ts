// The values of tokens (0161): code's custom properties and Figma's variables, kept in step mode by mode. Once for a run, not once a
// component. What is to be done is decided in core. Here it is read, written, and said.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { FIRST_MODE, canon, nextTokens, num, pxOf, tokenDecisions, tokenOf, tokenText } from "@dsc/core";
import type { CodeTokens, FigmaFile, FigmaSet, RawToken, TokenBase, TokenDecision } from "@dsc/core";
import { SWITCH, shut, type Config } from "./config";
import { TOKEN, uncommented } from "./react/swap";
import { cssValue, propertyOf, tokenValue } from "./react/write-styles";

/** What a run says of the tokens' values. `did`: what was written, or in a run that writes nothing what would be. `open`: how many still differ. `held`: what waits on a person beside those (0480). Either ends the command with code 1. */
export interface TokenReport {
  said: string[];
  did: string[];
  left: string[];
  held: string[];
  open: number;
}
export interface Holding {
  config: Config;
  used: Map<string, Set<string>>;
  code: CodeTokens;
  file: FigmaFile;
  sets: FigmaSet[];
  made: Set<string>;
  /** Tokens a change of Figma's names and code has not: the field each was read for, and what it is worth there (0483). `given`: those the run has written into code. */
  lacking: Record<string, [field: string, plain: string]>;
  given: Set<string>;
  prefer?: "contract" | "code" | "figma";
  /** status compares, sync tries and says what would be written, apply writes it. */
  mode: "status" | "sync" | "apply";
  /** The run ends with this, and it read every component of the folder: a token none of them has is gone from code (0483). */
  whole: boolean;
  /** What the run says of declarations it leaves at an old value (0481). */
  still: string[];
  /** Reads the tokens of a page that has this one again, with other texts for these stylesheets, and in these themes beside the setup's modes. Undefined where it did not render that way. */
  retry(token: string, texts: Record<string, string>, themes: Record<string, string>): Promise<CodeTokens | undefined>;
  /** Gives variables their new values. Left out where Figma is only read. */
  write?(writes: TokenDecision[]): Promise<{ refused: { at: number; why: string }[]; file: FigmaFile }>;
}

/** A variable that stands at a family the setup file has Figma draw as another (0268): it was made before the setup said so. */
export const drawnAs = (family: string, to: string) => `${family}, which the setup file has Figma draw as ${to}`;

const fileOf = (config: Config) => path.join(config.root, config.contracts, ".base", "tokens.json");
const shortOf = (config: Config) => path.posix.join(config.contracts, ".base", "tokens.json");

/** The last agreed values, and the first mode of each collection of several then (0480). */
interface Agreed { tokens: TokenBase; first?: Record<string, string> }
export function agreedTokens(config: Config): Agreed {
  if (!existsSync(fileOf(config))) return { tokens: {} };
  try {
    const raw = JSON.parse(readFileSync(fileOf(config), "utf8")) as Agreed;
    if (typeof raw.tokens === "object" && raw.tokens !== null) return raw;
  } catch {
    // Said below: a file that cannot be read is not written over.
  }
  throw new Error(`${shortOf(config)} cannot be read. It holds the last agreed values of the tokens. Put it right, or remove it to start from none`);
}
const sorted = <T>(bag: Record<string, T>): [string, T][] => Object.entries(bag).sort(([a], [b]) => (a < b ? -1 : 1));
const format = ({ tokens: base, first = {} }: Agreed): string => `${JSON.stringify({ base: 1, ...(Object.keys(first).length ? { first: Object.fromEntries(sorted(first)) } : {}), tokens: Object.fromEntries(sorted(base).map(([token, modes]) => [token, Object.fromEntries(sorted(modes))])) }, null, 2)}\n`;

/**
 * A declaration of a token. `at`: where its value starts in the text. `themes`: for each selector around it, what puts it in force (0481): nothing
 * at rest, a theme's switch as code.modes says one, or what no page of the tool's shows (print, a button). `asks`: what it asks of the browser itself.
 * `room`: where a line after it goes, past a comment beside it, and what stands before that line's name.
 */
interface Declared {
  file: string;
  token: string;
  at: number;
  line: number;
  value: string;
  themes: string[];
  asks: string;
  room: [at: number, before: string];
}
/** A declaration with the value it is given and the mode that is for. A line that is new has no value yet. `along`: the tokens that take theirs from it. */
interface Put extends Declared { now: string; mode: string; along: string[] }
const [ASKS, bared] = [/^@(supports|media[^,]*color-gamut)/, (how: string) => how.replace(/["'\s]/g, "")];
/** What a selector asks of the page, part by part, and a comment beside what it follows, up to the end of the line or the rule. */
const [PARTS, BESIDE] = [/[.#]?(?:\\.|[\w-])+|::?[\w-]+|\[[^\]]*\]/g, /^(?:[ \t]*(?:\/\*(?:(?!\*\/)[\s\S])*\*\/|\/\/[^\r\n]*))+[ \t]*(?=\r?\n|$|\})/];
/** Each selector a list of them stands for, with what :is() and :where() hold written out and without what :not() does. Any other such word is a part by itself. */
const ways = (text: string): string[] => ((bare) => ((hit) => (hit ? hit[1]!.split(",").flatMap((one) => ways(bare.replace(hit[0], () => one))) : [bare]))(/:(?:is|where)\(([^()]*)\)/.exec(bare)))(
  text.replace(/:(?!(?:is|where)\()([\w-]+)\([^()]*\)/g, (said, word) => (word === "not" ? "" : said.replace(/[(),]/g, "-"))));
/** Every declaration of a custom property in a stylesheet, outside comments. One in a mixin stands wherever the same file includes that (0484). */
function declarations(file: string, text: string): Declared[] {
  const bare = uncommented(file, text).replace(/"[^"\n]*"|'[^'\n]*'|\burl\([^)"'\n]*\)/g, (said) => said.replace(/[{};]/g, " "));
  const [found, around, uses]: [Declared[], string[], Map<string, string[][]>] = [[], [], new Map()];
  const themes = (all: string[]): string[] => (uses.get(/^@mixin\s+([\w-]+)/.exec(all[0] ?? "")?.[1] ?? "")?.map((use) => [...use, ...all.slice(1)]) ?? [all]).flatMap((all) => {
    const media = all.filter((one) => one.startsWith("@") && !/^@(layer|theme)\b/.test(one) && !ASKS.test(one)).map((one) => one.replace(/^@media\s*((only\s+)?(screen|all)(\s+and\b|$))?/i, ""));
    return ways(all.filter((one) => !one.startsWith("@")).map((one) => `:is(${one})`).join(" ")).map((one) => [...media, ...(one.match(PARTS) ?? [])].map(bared).filter((part) => !/^(:root|html|body)?$/.test(part)).join(" "));
  });
  let line = 1;
  for (const { 0: all, 1: said = "", 2: sign, index } of bare.matchAll(/([^{};]*)([{};])/g)) {
    const [, lead, name, value] = (sign !== "{" && /^(\s*--((?:[^\\\s:]|\\.)+)\s*:\s*)([\s\S]*?)\s*(?:!important\s*)?$/.exec(said)) || [];
    if (lead !== undefined) {
      const [at, end, gap] = [index + lead.length, index + (sign === ";" ? all : said.trimEnd()).length, /^\s*/.exec(said)![0].replace(/^[\s\S]*(?<!\r)(?=\r?\n)/, "")];
      // A new line goes after a comment beside this one, where that is a comment here ("//" is none in plain CSS) and ends before what is written after it.
      const beside = ((own) => (bare.slice(end, end + own.length).trim() || (own.includes("//") && !(sign === ";" && gap.includes("\n"))) ? "" : own.trimEnd()))(BESIDE.exec(text.slice(end))?.[0] ?? "");
      found.push({
        file, token: name!.replace(/\\(.)/g, "$1"), at, line: line + lead.split("\n").length - 1, value: text.slice(at, at + value!.length), asks: around.filter((one) => ASKS.test(one)).join(" "),
        themes: [...around], room: [end + beside.length, sign === ";" ? gap : `;${gap}`],
      });
    }
    for (const [, mixin] of sign === "{" ? [] : said.matchAll(/^\s*@include\s+([\w-]+)/g)) uses.set(mixin!, [...(uses.get(mixin!) ?? []), [...around]]);
    if (sign === "{") around.push(said.trim());
    else if (sign === "}") around.pop();
    line += all.split("\n").length - 1;
  }
  return found.map((one) => ({ ...one, themes: themes(one.themes) }));
}

/** A new value as this declaration would say it: in the unit it has, and for a font as the first of the families it lists. Undefined: its value is no plain one. */
function restated(old: string, kind: RawToken, was: string, next: string): string | undefined {
  if (/\b(var|calc|env|min|max|clamp|color-mix|light-dark)\(/.test(old)) return undefined;
  if (kind.type === "family") {
    const [first = "", ...rest] = old.split(",");
    const family = cssValue("font-family", next);
    return family && first.trim() ? [family, ...rest].join(",") : undefined;
  }
  if (kind.type === "color") return cssValue("color", next);
  const [, n, unit] = /^(-?[\d.]+)([a-z]*)$/i.exec(old) ?? [];
  const [from, to] = kind.type === "length" ? [pxOf(was), pxOf(next)] : [Number(was), Number(next)];
  if (n === undefined || from === undefined || to === undefined) return undefined;
  if (kind.type === "number") return num(to);
  // A length in another unit stays in it, where what it is worth now says how much one of it is.
  return unit && unit !== "px" && Number(n) !== 0 && from !== 0 ? `${Number(((to / from) * Number(n)).toFixed(4))}${unit}` : cssValue("width", next) ?? `${num(to)}px`;
}

const named = (d: Pick<TokenDecision, "token" | "mode">) => `{${d.token}}${d.mode === FIRST_MODE ? "" : ` in ${d.mode}`}`;
const worthOf = (code: CodeTokens, d: Pick<TokenDecision, "token" | "mode">) => ((text) => (text === undefined ? undefined : canon(text)))(tokenText(code[d.mode] ?? {}, d.token));
/** What it counts as there: where the mode's page has no value for it, what it is at rest (0483). */
const stands = (code: CodeTokens, d: Pick<TokenDecision, "token" | "mode">) => worthOf(code, d) ?? worthOf(code, { token: d.token, mode: FIRST_MODE });
/** A trial's page, with the tokens other components' pages have and this one has not as they were read. */
const over = (code: CodeTokens, seen: CodeTokens | undefined): CodeTokens => Object.fromEntries(Object.entries(code).map(([mode, tokens]) => [mode, { ...tokens, ...seen?.[mode] }]));
/** The tokens that are worth something else on the one page than on the other, in any mode. */
const turned = (from: CodeTokens, to: CodeTokens) => [...new Set(Object.keys(from).flatMap((mode) => Object.keys(from[mode]!).filter((token) => worthOf(to, { token, mode }) !== worthOf(from, { token, mode }))))];

/** The stylesheets with another value at one place. */
const put = (texts: Map<string, string>, one: Declared, now: string) => new Map(texts).set(one.file, ((text) => text.slice(0, one.at) + now + text.slice(one.at + one.value.length))(texts.get(one.file)!));
/** Whether each token counts as the same in the one mode as in the other. */
const alike = (code: CodeTokens, one: string, other: string) => Object.keys({ ...code[one], ...code[other] }).every((token) => stands(code, { token, mode: one }) === stands(code, { token, mode: other }));

/** The mode each switch of the setup's puts in force, and the look at rest, which none does. */
const switches = (config: Config) => new Map([["", FIRST_MODE], ...Object.entries(config.code.modes).map(([mode, how]): [string, string] => [bared(how), mode])]);
/** The modes a declaration speaks for. Undefined: what puts it in force is no switch of the setup's. */
const modesOf = (one: Declared, modes: Map<string, string>) => one.themes.map((how) => how.split(" ").map((part) => modes.get(part)).find(Boolean));
const every = (texts: Map<string, string>) => [...texts].flatMap(([file, text]) => declarations(file, text));
const textsOf = (config: Config, files: string[]) => new Map(files.flatMap((name) => ((full) => (existsSync(full) ? [[name, readFileSync(full, "utf8")] as const] : []))(path.join(config.root, name))));
/** Where a token that the page has not is declared for part of it alone, as a component's own rule does (`.chip { --chip-bg: … }`). A line at the page's root would be read by nothing there (0483). */
export const apart = (config: Config, sheets: string[], token: string): string | undefined => every(textsOf(config, [...sheets, ...config.code.styles])).filter((one) => one.token === token && modesOf(one, switches(config)).every((mode) => mode === undefined)).map((one) => `${one.file} line ${one.line}`)[0];

/**
 * Writes one new value into code's stylesheets: the one declaration whose change gives this token its new value in this mode. A token that takes its
 * value from this one moves along, as it is meant to (0482). The same token in a mode where both sides have the same does not: that mode gets a line of
 * its own with what it had, and so does a further mode whose new value no declaration has for it alone (0483). Each place is tried in a render; none is
 * guessed. Where the token has its old value once more, a declaration that gives this theme by another switch goes along, and one that no render
 * shows is named (0481). Hands back what is put where and the texts as they then are, or why there is none.
 */
async function declare(h: Holding, d: TokenDecision, texts: Map<string, string>, code: CodeTokens, closed: (one: Declared) => string | undefined, agrees: (mode: string) => boolean): Promise<{ puts: Put[]; left: Declared[]; texts: Map<string, string>; code: CodeTokens } | string> {
  const [all, modes, token] = [every(texts), switches(h.config), d.token];
  const [of, its] = [(one: Declared) => modesOf(one, modes), (from: Declared[]) => from.filter((one) => one.token === token)];
  const [kind, had, link] = [code[d.mode]![token] ?? code[FIRST_MODE]![token]!, stands(code, d)!, d.follows && `var(${propertyOf(d.follows)})`];
  // A declaration made of other tokens takes its value from the token its variable takes it from (0482).
  const says = (one: Declared) => restated(one.value, kind, had, d.figma!) ?? (link === one.value ? undefined : link);
  /** Whether it stands under this switch, and under none of another mode's. */
  const under = (one: Declared, how: string) => one.themes.includes(how) && one.themes.every((other) => other === how || !modes.has(other));
  const [mine, rest] = [d.mode, FIRST_MODE].map((mode) => its(all).filter((one) => of(one).includes(mode))) as [Declared[], Declared[]];
  const plain = [...mine, ...its(all).filter((one) => !mine.includes(one) && of(one).includes(undefined))].filter((one) => says(one) !== undefined);
  const [open, fresh, home] = [plain.filter((one) => !closed(one)), d.mode !== FIRST_MODE && !mine.some((one) => under(one, bared(h.config.code.modes[d.mode]!))), rest.at(-1)];
  if (!its(all).length) return "no stylesheet named under code.styles declares it";
  if (!fresh && !plain.length) return ((one) => `its value is made of other ones (${one.value}, ${one.file} line ${one.line})`)(mine[0] ?? its(all)[0]!);
  if (!fresh && !open.length) return `${plain[0]!.file} ${closed(plain[0]!)}, so its source is to be changed`;
  // A theme that a stylesheet has for it and the setup does not name is read with each trial, and one that has a token a theme of the setup's has too.
  const themed = new Set([token, ...all.filter((one) => of(one).some((mode) => mode && mode !== FIRST_MODE)).map((one) => one.token)]);
  const themes = Object.fromEntries(all.filter((one) => themed.has(one.token)).flatMap((one) => one.themes.filter((how) => SWITCH.test(how) && !modes.has(how)).map((how) => [`#${how}`, how])));
  const trial = (next: Map<string, string>) => h.retry(token, Object.fromEntries(next), themes);
  const astray = (seen: CodeTokens) => Object.keys(code).filter((mode) => mode !== d.mode && agrees(mode) && stands(seen, { token, mode }) !== stands(code, { token, mode }));
  /** A line for it under one switch: after the last one there, in the file that has it at rest where that has some, else in a rule of its own at that file's end (0483). */
  const line = (from: Map<string, string>, how: string, mode: string, now: string): [Map<string, string>, Put] | undefined => {
    const there = every(from).filter((one) => under(one, how) && !one.asks && !closed(one));
    const [last, said] = [there.filter((one) => one.file === home?.file).at(-1) ?? there.at(-1), Object.values(h.config.code.modes).find((one) => bared(one) === how)];
    if (!propertyOf(token) || (!last && (!said || !home || closed(home)))) return undefined;
    const [{ file }, media] = [last ?? home!, said?.startsWith("(")];
    const text = from.get(file)!;
    const rule = (media ? [`\n\n@media ${said} {\n  :root {\n    `, "\n  }\n}\n"] : [`\n\n${said} {\n  `, "\n}\n"]).map((part) => (text.includes("\r\n") ? part.replaceAll("\n", "\r\n") : part));
    const [at, before, after] = last ? [...last.room, text.slice(last.room[0])] as const : [text.trimEnd().length, rule[0]!, rule[1]!] as const;
    return [new Map(from).set(file, `${text.slice(0, at)}${before}${propertyOf(token)}: ${now};${after}`), { ...(last ?? home!), token, themes: last?.themes ?? [how], asks: "", value: "", now, mode, along: [] }];
  };
  let moved: string[] = [];
  for (const place of [...open, ...(fresh && home ? [undefined] : [])]) {
    const [puts, left]: [Put[], Declared[]] = [place ? [{ ...place, now: says(place)!, mode: d.mode, along: [] }] : [], []];
    let next = place ? put(texts, place, says(place)!) : texts;
    let got = place || Object.keys(themes).length ? await trial(next) : code;
    if (!got || (place && worthOf(got, d) !== d.figma)) continue;
    // One of another mode the setup names is compared by itself, and one in a file with a source elsewhere is that source's.
    const others = place ? its(all).filter((one) => one !== place && !closed(one) && !of(one).some((mode) => mode && mode !== d.mode)) : [];
    // What one is worth that no page shows is asked beside this one: white is #ffffff (0481).
    const asked = others.filter((one) => one.value !== place!.value && !one.themes.some((how) => `#${how}` in got!));
    const told = asked.length ? await trial(put(texts, place!, [place!.value, ...asked.map((one, n) => `--dsc-was-${n}: ${one.value}`)].join("; "))) : undefined;
    for (const one of others) {
      const [theme, n] = [one.themes.map((how) => `#${how}`).find((how) => worthOf(got!, { token, mode: how }) === had), asked.indexOf(one)];
      const same = one.value === place!.value || canon(one.value) === had || (one.asks !== place!.asks && of(one).includes(d.mode)) || (n >= 0 && (!told || worthOf(told, { token: `dsc-was-${n}`, mode: d.mode }) === had));
      // The look at rest said once more is no switch of a further mode, also where that has the same value as yet (0483). The system's dark setting is not light, so there it is named.
      const light: boolean = theme !== undefined && d.mode !== FIRST_MODE && alike(got!, FIRST_MODE, theme);
      if (theme ? light && !theme.includes("prefers-color-scheme") : !same) continue;
      const along: Map<string, string> | undefined = theme && !light && says(one) !== undefined ? put(next, its(every(next))[its(all).indexOf(one)]!, says(one)!) : undefined;
      const then: CodeTokens | undefined = along && (await trial(along));
      if (then && alike(then, d.mode, theme!) && !turned(over(code, got), over(code, then)).length) {
        [next, got] = [along!, then];
        puts.push({ ...one, now: says(one)!, mode: d.mode, along: [] });
      } else left.push(one);
    }
    moved = place ? astray(got).map((mode) => named({ token, mode })) : [];
    if (place && astray(got).includes(FIRST_MODE)) continue;
    // A line goes under the mode's own switch, and under each other one whose page is the same theme and not the look at rest.
    const lines = place ? astray(got).map((mode) => [mode, place.value] as const) : [[d.mode, says(home!) ?? restated(kind.resolved, kind, had, d.figma!)] as const];
    const twins: [mode: string, key: string][] = [];
    for (const [mode, now] of lines) for (const key of [bared(h.config.code.modes[mode]!), ...Object.keys(themes).filter((key) => alike(got!, mode, key) && !alike(got!, FIRST_MODE, key))]) {
      const how = key.replace("#", "");
      const more = now === undefined || puts.some((one) => !one.value && one.mode === mode && one.themes.includes(how)) ? undefined : line(next, how, mode, now);
      if (!more) continue;
      next = more[0];
      puts.push(more[1]);
      if (key !== how) twins.push([mode, key]);
    }
    const seen = lines.length ? await trial(next) : got;
    if (!seen || worthOf(seen, d) !== d.figma || astray(seen).length || twins.some(([mode, key]) => !alike(seen, mode, key))) continue;
    const then = over(code, seen);
    puts[0]!.along = turned(code, then).filter((one) => one !== token);
    return { puts, left, texts: next, code: then };
  }
  return moved.length ? `a change of its declaration would also change ${moved.join(", ")}`
    : !fresh ? "no one declaration of it under code.styles gives it that value"
    : `code has no value of its own for it in ${d.mode}, and ${home && closed(home) ? `${home.file} ${closed(home)}, so its source is to be changed` : `a line for it under ${h.config.code.modes[d.mode]} did not give it one`}`;
}

/** Holds the values of the run's tokens against each other, and with `apply` writes what one side changed to the other. `changed`: whether a stylesheet was, `file`: Figma's variables as they then are, `added`: the stylesheets with a line for each token code had not. */
export async function holdTokens(h: Holding): Promise<TokenReport & { changed: boolean; added: Record<string, string>; file: FigmaFile }> {
  const [trying, apply] = [h.mode !== "status", h.mode === "apply"];
  let { tokens: base, first: stood } = agreedTokens(h.config);
  const prefer = h.prefer === "contract" ? undefined : h.prefer;
  const stale = (d: TokenDecision) => Object.entries(h.config.figma.fonts).some(([from, to]) => d.figma === drawnAs(from, to));
  // A family read back is one of those the setup draws as its stand-in: where code's is another of them, it is code's (0402).
  const shared = (d: TokenDecision, to = h.config.figma.fonts) => d.figma !== undefined && d.figma !== d.code && to[d.figma] !== undefined && to[d.figma] === to[d.code];
  const [modes, unnamed, shuts]: [Map<string, string>, Record<string, string[]>, Map<string, string | undefined>] = [switches(h.config), {}, new Map()];
  // One no contract names, which moved with another (it has no field), counts where the two had the same before, in each mode by itself (0482).
  const met = (d: TokenDecision) => h.used.get(d.token)?.size !== 0 || d.base !== undefined || !(d.settled || d.result === "conflict");
  const decide = (code: CodeTokens, file: FigmaFile, agreed = base) => ((got) => ({ ...got, decisions: got.decisions.map((d) => (stale(d) ? { ...d, result: "figma" as const, raw: d.code } : shared(d) ? { ...d, figma: d.code, result: "match" as const } : d)).filter(met) }))(
    tokenDecisions({ used: h.used, code, file, base: agreed, sets: h.sets, made: h.made, given: h.given, unnamed, ...(stood ? { first: stood } : {}), ...(h.config.figma.collection === undefined ? {} : { collection: h.config.figma.collection }), ...(prefer ? { prefer } : {}) }));
  const [lines, puts, others, done, hand] = [[] as string[], [] as Put[], [] as [TokenDecision, Declared[]][], new Set<string>(), new Map<string, string>()];
  let [texts, seen]: [Map<string, string>, CodeTokens | undefined] = [textsOf(h.config, h.config.code.styles), undefined];
  const was = new Map(texts);
  /** Why nothing is written into the file it is in, asked once a file. */
  const closed = ({ file }: Declared) => (shuts.has(file) ? shuts : shuts.set(file, shut(h.config, file, was.get(file)!))).get(file);
  // What a stylesheet gives a token, or one it is made of, under a switch the setup does not name, where no page of the setup's shows the same and no declaration for one of its modes says it (0484).
  // Where light has a block for the system's light setting, that is the look at rest and what stands outside it is dark. light-dark() has a half that no page shows where all of them show one value.
  const [there, at, stand] = [every(texts), (token: string) => worthOf(h.code, { token, mode: FIRST_MODE }), new Map([...h.file.variables].reverse().map((one) => [tokenOf(one), one.name]))];
  const means = (one: Declared) => ((to) => (to && at(to.slice(2).replace(/\\(.)/g, "$1"))) ?? canon(one.value))(TOKEN.exec(one.value)?.[1]);
  for (const [token, parts] of [...h.used.keys()].map((id) => [id, new Set([id])] as const)) for (const part of parts) {
    const its = there.filter((one) => one.token === part), shown = Object.keys(h.code).map((mode) => worthOf(h.code, { token: part, mode })), rest = its.flatMap((one) => one.themes).find((how) => how === "(prefers-color-scheme:light)") ?? "";
    const read = [...shown, ...its.filter((one) => one.themes.includes(rest) || modesOf(one, modes).some((mode) => mode && mode !== FIRST_MODE)).map(means)];
    for (const one of its) for (const [, id] of one.value.matchAll(/var\(\s*--((?:[\w-]|\\.)+)/g)) parts.add(id!.replace(/\\(.)/g, "$1"));
    const hows = shown[0] === undefined ? [] : its.flatMap((one) => [...(read.includes(means(one)) ? [] : one.themes.map((how) => (how || !rest ? how : "(prefers-color-scheme:dark)")).filter((how) => SWITCH.test(how) && !modes.has(how))),
      ...(/\blight-dark\(/.test(one.value) && new Set(shown).size === 1 ? ["the dark half of light-dark()"] : [])]);
    if (hows.length) unnamed[token] = [...new Set([...(unnamed[token] ?? []), ...hows])];
  }

  // A token code has not is a line at rest, beside the one there whose name begins like it. From then on it is held like any other. Where the page does not take one, the others are tried without it (0483).
  const kin = (token: string, one: Pick<Declared, "token">) => ((own, its) => ((at) => (at < 0 ? own.length : at))(own.findIndex((word, n) => word !== its[n])))(token.split("-"), one.token.split("-"));
  do {
    [texts, puts.length] = [new Map(was), 0];
    for (const [token, [field, plain]] of Object.entries(h.lacking).filter(([token]) => !hand.has(token))) {
      const rest = every(texts).filter((one) => one.themes.includes("") && !one.asks);
      const [beside, from] = [rest.filter((one) => !closed(one)).sort((a, b) => kin(token, a) - kin(token, b)).at(-1), h.file.variables.find((one) => tokenOf(one) === token)?.modes?.[0]?.alias];
      // One whose variable takes its value from another takes it from that one's token (0482).
      const link = h.file.variables.flatMap((one) => (one.id === from && tokenOf(one) in h.code[FIRST_MODE]! ? [`{${tokenOf(one)}}`] : []))[0];
      const now = propertyOf(token) && tokenValue(field, link ?? plain);
      if (now && beside) {
        const text = texts.get(beside.file)!;
        texts.set(beside.file, `${text.slice(0, beside.room[0])}${beside.room[1]}${propertyOf(token)}: ${now};${text.slice(beside.room[0])}`);
        puts.push({ ...beside, token, value: "", now, mode: FIRST_MODE, along: [] });
      } else hand.set(token, !now ? "a stylesheet cannot have its name or its value" : rest[0] ? `${rest[0].file} ${closed(rest[0])}, so its source is to be changed` : "no stylesheet named under code.styles has a token to put it beside");
    }
    seen = puts.length ? await h.retry(puts[0]!.token, Object.fromEntries(texts), {}) : undefined;
  } while (puts.filter((one) => !seen?.[FIRST_MODE]?.[one.token] && hand.set(one.token, `the page did not take a line for it in ${one.file}`)).length);
  for (const [token, why] of hand) h.still.push(`{${token}}: Figma has it (${h.lacking[token]![1]}) and code does not. Add it to your tokens by hand: ${why}.`);
  const [added, own] = [Object.fromEntries([...texts].filter(([name, text]) => text !== was.get(name))), puts.length ? Object.fromEntries(Object.entries(h.code).map(([mode, tokens]) => [mode, { ...tokens, ...Object.fromEntries(puts.map(({ token }) => [token, seen![mode]![token]!])) }])) : h.code];
  for (const { token } of puts) h.given.add(token) && h.used.set(token, new Set([h.lacking[token]![0]]));
  const first = decide(own, h.file);
  let [code, file, changed] = [own, h.file, false];

  // A token no contract names is held too where it moved with one of these, and where a declaration names it whose own variable takes its value from another
  // (0482). It counts from what the two had the same before (`past`: on the page as it was). Hands back what Figma alone changed.
  const join = (tokens: string[], past?: CodeTokens): TokenDecision[] => {
    const [more, known] = [tokens.filter((token) => !h.used.has(token) && stand.has(token) && !first.decisions.some((d) => d.token === token)), new Set(first.decisions.map(named))];
    if (!more.length) return [];
    for (const token of more) h.used.set(token, new Set());
    const its = (page: CodeTokens) => decide(page, h.file).decisions.filter((d) => !known.has(named(d)));
    if (past) base = nextTokens(base, its(past));
    first.decisions.push(...its(own));
    return first.decisions.filter((d) => d.result === "code" && !known.has(named(d)));
  };
  const toCode = first.decisions.filter((d) => d.result === "code");
  /** The declaration that gives a token its value in a mode, with the mode that one is for, and the token it takes it from, where that is all it says. */
  const told = (d: Pick<TokenDecision, "token" | "mode">) => [d.mode, FIRST_MODE].flatMap((mode) => there.filter((one) => one.token === d.token && modesOf(one, modes).includes(mode)).slice(-1).map((one) => [one.value, mode] as const))[0];
  const names = (d: Pick<TokenDecision, "token" | "mode">) => TOKEN.exec(told(d)?.[0] ?? "")?.[1]?.slice(2).replace(/\\(.)/g, "$1");
  /** The first tier of it, and the mode that is declared for. */
  const tier = (token: string, mode: string, hops = 0): [token: string, mode: string] => ((to) => (to !== undefined && to in own[mode]! && hops < 8 ? tier(to, mode, hops + 1) : [token, told({ token, mode })?.[1] ?? mode]))(names({ token, mode }));
  // The page as it was before the developer changed a token has the old value on the first tier of it, over everything, in a trial that is written nowhere. Where another
  // token of that tier had another value then (one of the two names it since), it is on the token alone.
  const old = [...new Set(first.decisions.filter((d) => trying && d.base !== undefined && d.base !== d.code).map((d) => d.token))];
  if (old.length && there.some((one) => stand.has(one.token) && !h.used.has(one.token))) {
    const had = first.decisions.flatMap((d) => (d.base === undefined ? [] : [[`${tier(d.token, d.mode)}`, d.base] as const]));
    const lines = Object.entries(own).flatMap(([mode, tokens]) => old.flatMap((token) => ((kind, to, top) => {
      const [its, at] = had.some(([other, value]) => other === `${top}` && value !== to) ? [token, mode] : top;
      return kind ? [[at, `${propertyOf(its)}: ${(to && restated(kind.resolved, kind, to, to)) ?? kind.resolved} !important;`] as const] : [];
    })(tokens[token], base[token]?.[mode], tier(token, mode))));
    const rules = Object.keys(own).map((mode) => ((how, its) => (how.startsWith("(") ? `@media ${how} { :root, :root * { ${its} } }` : `${how}, ${how} * { ${its} }`))(
      h.config.code.modes[mode] ?? ":root", lines.flatMap(([at, line]) => (at === mode ? [line] : [])).join(" ")));
    const [name, text] = [...texts].at(-1)!;
    const past = over(own, await h.retry(old[0]!, Object.fromEntries(new Map(texts).set(name, [text, ...rules, ""].join("\n"))), {}));
    toCode.push(...join(turned(own, past), past));
  }
  const points = new Map(first.decisions.filter((d) => d.result === "figma" && d.alias !== undefined).flatMap((d) => ((to) => (to ? [[named(d), to] as const] : []))(names(d))));
  toCode.push(...join([...points.values()]));

  // Into code, one at a time, so that each is proved by itself, and one that takes its value from another after that one. A trial writes nothing: a run without --apply says what would be written.
  const deep = (d: TokenDecision, hops = 0): number => ((from) => (from && hops < 8 ? deep(from, hops + 1) : hops))(toCode.find((one) => one.token === d.follows && one.mode === d.mode));
  /** Whether code has what Figma has. A token the run gave code has to have it on the mode's own page (0483). */
  const has = (d: TokenDecision) => (h.given.has(d.token) ? worthOf : stands)(code, d) === d.figma;
  const queue = trying ? [...toCode].sort((a, b) => deep(a) - deep(b)) : [];
  for (const d of queue) {
    // One that follows another token was given its value with that one.
    if (has(d)) continue;
    const got = await declare(h, d, texts, code, closed, (mode) => mode === FIRST_MODE || first.decisions.some((one) => one.token === d.token && one.mode === mode && has(one)));
    if (typeof got === "string") { hand.set(named(d), got); continue; }
    [code, texts] = [got.code, got.texts];
    puts.push(...got.puts);
    if (got.left.length) others.push([d, got.left]);
    queue.push(...join(got.puts.flatMap((one) => one.along)));
  }
  for (const d of queue) if (has(d)) { done.add(named(d)); hand.delete(named(d)); }
  // The lines as they are counted once all of it is in.
  const all = every(texts);
  const lineOf = (one: Declared, value: string) => (all.find((at) => at.file === one.file && at.token === one.token && at.value === value && `${at.themes} ${at.asks}` === `${one.themes} ${one.asks}`) ?? one).line;
  for (const one of puts) {
    const [some, more] = [one.along.slice(0, 3).map((token) => `{${token}}`).join(", "), one.along.length - 3];
    const fresh = !one.value && one.mode === FIRST_MODE;
    lines.push(`${one.file}: ${fresh ? (apply ? "now has" : "add") : apply ? "now gives" : "give"} --${one.token}${one.mode === FIRST_MODE ? "" : ` (${one.mode})`} ${one.now}${fresh ? `, a token code ${apply ? "did" : "does"} not have` : one.value ? ` in place of ${one.value}` : " in a line of its own"} (line ${lineOf(one, one.now)})${some && `, and with it what is made of it: ${some}${more > 0 ? ` and ${more} more` : ""}`}`);
  }
  for (const [d, left] of others) h.still.push(`${named(d)} is declared once more (${left.map((one) => `${one.value}, ${one.file} line ${lineOf(one, one.value)}`).join("; ")}), and not changed there: no page the tool reads shows that in this theme. Where the same value is meant, change it by hand.`);
  if (apply) {
    for (const [name, text] of texts) {
      const full = path.join(h.config.root, name);
      // Counted in the text they were proved on: a file changed since is left alone.
      if (text === was.get(name) || readFileSync(full, "utf8") !== was.get(name)) continue;
      writeFileSync(full, text);
      changed = true;
    }
  }
  // Into Figma. A value the tool's own write moved in code, where Figma alone had changed it, is no change of the developer's (0482).
  const agreed = nextTokens(base, first.decisions);
  for (const d of first.decisions) if (d.result === "code" && !d.settled && worthOf(code, d) !== undefined) (agreed[d.token] ??= {})[d.mode] = worthOf(code, d)!;
  const now = decide(code, h.file, agreed).decisions;
  const target = (d: TokenDecision) => [d.mode, FIRST_MODE].map((mode) => now.find((one) => one.token === points.get(named(d)) && one.mode === mode)).find(Boolean);
  /** Whether Figma comes to code's value: it has it, takes a plain one, or takes it from the variable code's declaration names. */
  const goes = (d: TokenDecision): boolean => d.result === "match" || (d.result === "figma" && (d.alias === undefined || ((to) => to !== undefined && to.code === d.code && goes(to))(target(d))));
  const toFigma = now.filter((d) => d.result === "figma");
  for (const d of toFigma) if (!goes(d)) hand.set(named(d), `its variable takes its value from "${d.alias}"${points.has(named(d)) && !target(d) ? `, and code's from {${points.get(named(d))}}, which no variable here stands for` : ""}`);
  // All in one request. One that takes its value from the variable it is to have it from follows by itself.
  const sent = toFigma.filter((d) => goes(d) && (d.alias === undefined || target(d)!.token !== d.follows)).map((d) => (d.alias === undefined ? d : { ...d, to: target(d)!.variable }));
  if (h.write && apply && sent.length) {
    const got = await h.write(sent);
    file = got.file;
    for (const { at, why } of got.refused) hand.set(named(sent[at]!), `Figma refused it (${why})`);
  }
  for (const d of trying && h.write ? toFigma : []) if (!hand.has(named(d))) done.add(named(d));
  for (const d of sent.filter((one) => done.has(named(one)))) {
    const [at, name] = [d.mode === FIRST_MODE ? "" : ` in ${d.mode}`, `the variable "${d.variable.name}"`];
    lines.push(`Figma: ${d.to ? `${apply ? `${name} now takes` : `let ${name} take`} its value from "${d.to.name}"${at}, as code's does, in place of "${d.alias}"` : `${apply ? `${name} is now` : `give ${name}`} ${h.config.figma.fonts[d.code] ?? d.code}${at}${d.figma === undefined ? "" : ` in place of ${d.figma}`}`}`);
  }

  // A token the two had agreed on and code has no more: its variable stays, and one with a new name gets another. Said until no contract names it, and then not kept (0483).
  const gone = h.whole ? Object.keys(base).filter((token) => !own[FIRST_MODE]![token] && stand.has(token) && !all.some((one) => one.token === token)) : [], dropped = gone.filter((token) => apply && !h.used.has(token));
  for (const token of gone.slice(0, 5)) {
    const its = (id: string) => Object.entries(base[token]!).every(([mode, value]) => !own[mode] || worthOf(own, { token: id, mode }) === value);
    const [heir] = Object.keys(own[FIRST_MODE]!).filter((id) => !stand.has(id) && its(id)).sort((a, b) => kin(token, { token: b }) - kin(token, { token: a }));
    first.left.push(`{${token}}: code has no token of this name any more, and its variable "${stand.get(token)}" stays in Figma. ${dropped.includes(token) ? "From now on it is held against nothing."
      : `Where code has it by another name now${heir ? ` ({${heir}} has its value)` : ""}, give that variable the code syntax var(--${heir ?? "the-new-name"}) in Figma before dsc sync --apply. It then goes on as the token's variable, and no second one is made.`}`);
  }
  if (gone.length > 5) first.left.push(`${gone.length - 5} more tokens are gone from code the same way, and their variables stay in Figma.`);

  // Decided once more from what both sides then have: what agrees now is what is recorded.
  const after = apply ? decide(code, file, agreed).decisions : first.decisions;
  const next = format({ tokens: Object.fromEntries(Object.entries(nextTokens(agreed, after)).filter(([token]) => !dropped.includes(token))), first: { ...stood, ...Object.fromEntries(after.flatMap((d) => (d.mode === FIRST_MODE && d.result === "match" && d.variable.modes!.length > 1 ? [[d.variable.collection!, d.variable.modes![0]!.name]] : []))) } });
  const recorded = existsSync(fileOf(h.config)) ? readFileSync(fileOf(h.config), "utf8") : format({ tokens: {} });
  if (apply && next !== recorded) {
    mkdirSync(path.dirname(fileOf(h.config)), { recursive: true });
    writeFileSync(fileOf(h.config), next);
  }
  const said: string[] = [];
  for (const d of after.filter((d) => d.result !== "match")) {
    const [why, loose] = [hand.get(named(d)), h.used.get(d.token)?.size === 0];
    // One no contract names is in the comparison for this run alone: what waits on a person is said to the end of it (0482).
    if (loose && why === undefined && d.result !== "conflict") continue;
    const state = `${named(d)}: code has ${d.result === "figma" || worthOf(apply ? code : own, d) ? d.code : "no value there"}, Figma has ${d.figma ?? `no mode named ${d.mode}`}`;
    const next = d.result === "conflict"
      ? loose ? `Both changed (last agreed: ${d.base}), and no contract of this run names it, so nothing is written: give the two one value by hand`
        : d.base === undefined
        ? `They have not agreed on it before, so nothing is written. dsc sync --apply --prefer code or --prefer figma settles it`
        : `Conflict: both changed (last agreed: ${d.base}). dsc sync --apply --prefer code or --prefer figma settles it`
      : `${d.settled ? "Settled" : "Changed"} ${d.settled ? `for ${d.result === "code" ? "Figma" : "code"} by --prefer` : `in ${d.result === "code" ? "Figma" : "code"}`}${why !== undefined ? `. By hand, in ${d.result === "code" ? "code" : "Figma"}: ${why}` : done.has(named(d)) && !apply ? `; sync writes it to ${d.result === "code" ? "code" : "Figma"}` : ""}`;
    (loose ? h.still : said).push(`${state}. ${next}.`);
  }
  return { said, did: lines, left: first.left, held: [...new Set([...first.held, ...h.still])], open: said.length, changed, added, file };
}
