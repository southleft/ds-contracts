// What a token is worth on each side (0161): code's custom property and Figma's variable, mode by mode. The contract names tokens and
// holds no value, so a value has two sides and a last agreed copy of its own, kept beside the contracts' ones.
import { tokenOf, worth } from "./figma-look";
import type { FigmaSet } from "./figma";
import { canon, color, num, px } from "./look";
import type { FigmaFile, FigmaVariable, RawLayer, RawToken, Rgba, VariableWorth } from "./look";

/** The mode a look has at rest: code with no theme set, and the first mode of a variable's collection. */
export const FIRST_MODE = "default";
/** The last agreed value of each token, by its name and the mode. */
export type TokenBase = Record<string, Record<string, string>>;
/** What each token of code's is worth, by the mode and the token's name. */
export type CodeTokens = Record<string, Record<string, RawToken>>;

export interface TokenDecision {
  token: string;
  mode: string;
  /** The variable that stands for the token. */
  variable: FigmaVariable;
  /** What each side says it is worth. Figma has none where its collection has no such mode yet. */
  code: string;
  figma?: string;
  base?: string;
  /** "match", the side the value is to be written to, or "conflict": both changed, or the two never agreed. */
  result: "match" | "code" | "figma" | "conflict";
  /** --prefer named the side. */
  settled?: boolean;
  /** The value as the variable takes it, where it goes to Figma. */
  raw?: Rgba | number | string;
  /** The other variable it takes its value from in this mode, by its name, and the token of code's that one stands for (0482). */
  alias?: string;
  follows?: string;
  /** The variable it is to take its value from, where code's own declaration names that one's token (0482). */
  to?: FigmaVariable;
}

export interface TokenInput {
  /** The tokens the contracts of the run name, each with the fields it is named for. */
  used: Map<string, Set<string>>;
  code: CodeTokens;
  file: FigmaFile;
  base: TokenBase;
  /** The sets of the run: a variable one of their layers is bound to comes before another of the same name. */
  sets: FigmaSet[];
  /** The tool's own collection: a mode it lacks is added to it, and to no other. */
  collection?: string;
  /** The first mode each collection had when the two last agreed, by the collection's name (0480). */
  first?: Record<string, string>;
  /** Tokens whose variables this run made: code's value in every mode is theirs. `given`: tokens it wrote into code for a variable, which has them the other way round (0483). */
  made: Set<string>;
  given?: Set<string>;
  /** The switches under which code has another value for a token, or for one it is made of, and which code.modes does not name (0484). */
  unnamed?: Record<string, string[]>;
  prefer?: "code" | "figma";
}

/** The variables the layers of these sets are bound to. */
export function boundIn(sets: FigmaSet[]): Set<string> {
  const ids = new Set<string>();
  const walk = (layer: RawLayer | undefined): void => {
    for (const id of Object.values(layer?.bound ?? {})) if (typeof id === "string") ids.add(id);
    layer?.children.forEach(walk);
  };
  for (const set of sets) for (const variant of set.variants) walk(variant.layer);
  return ids;
}

/** What a variable is worth in one of its modes, in the words a contract has for a plain value. `percent`: it gives a layer its opacity, which counts to 100 in Figma. */
function figmaText(value: VariableWorth | undefined, type: RawToken["type"], percent: boolean): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value === "object") return type === "color" ? color({ r: value.r * 255, g: value.g * 255, b: value.b * 255, a: value.a }) : undefined;
  if (typeof value === "string") return type === "family" ? canon(value) : undefined;
  if (typeof value === "boolean") return undefined;
  return type === "length" ? px(value) : type === "number" ? num(percent ? value / 100 : value) : undefined;
}

/**
 * What is to be done about each token's value, in each mode code has. A side that changed since the last agreed value gives it to the
 * other. Where both changed, or nothing was ever agreed, nothing is decided until --prefer names the side: the first run in a file that
 * has variables already may meet another system's variable of the same name (0072). `left`: what cannot be compared, each once. `held`: what
 * waits on a person, since whatever is written there might be another theme's (0480).
 */
export function tokenDecisions(input: TokenInput): { decisions: TokenDecision[]; left: string[]; held: string[] } {
  const { code, file, base } = input;
  const [rest, bound, lacking, waiting, decisions] = [code[FIRST_MODE] ?? {}, boundIn(input.sets), new Map<string, string[]>(), new Map<string, string[]>(), [] as TokenDecision[]];
  const say = (into: Map<string, string[]>, why: string, token: string) => into.set(why, [...(into.get(why) ?? []), token]);
  const byId = new Map(file.variables.map((one) => [one.id, one]));
  const own = (variable: FigmaVariable) => input.collection !== undefined && variable.collection === input.collection;
  const further = Object.keys(code).filter((mode) => mode !== FIRST_MODE);
  /** The variable a token of code's stands for, of the kind its value is (0152). */
  const variableOf = (token: string): FigmaVariable | undefined => {
    const type = worth(rest[token])?.type;
    const named = type === undefined ? [] : file.variables.filter((one) => one.type === type && one.modes?.length && tokenOf(one) === token);
    return named.find((one) => bound.has(one.id)) ?? named.find(own) ?? named[0];
  };
  const tokens = new Map([...input.used].flatMap(([token, fields]) => (variableOf(token) ? [[token, fields] as const] : [])));
  const add = (variable: FigmaVariable | undefined) => {
    const token = variable && tokenOf(variable);
    if (token !== undefined && !tokens.has(token) && variableOf(token) === variable) tokens.set(token, new Set());
  };
  // What a variable takes its value from is compared too, where code has a token for it: the change is made there, and the alias follows.
  for (const token of tokens.keys()) for (const mode of variableOf(token)!.modes!) if (mode.alias !== undefined) add(byId.get(mode.alias));
  // A mode its own collection had when the two last agreed was renamed or taken out, and one it has but for the case is meant: a column more beside it
  // would take what the designer changes there from then on (0480).
  const had = new Set(file.variables.flatMap((one) => ((token) => (base[token] && own(one) && !input.made.has(token) && variableOf(token) === one ? Object.keys(base[token]) : []))(tokenOf(one))));
  const adds = (one: FigmaVariable, mode: string) => own(one) && (input.prefer === "code" || !(had.has(mode) || one.modes!.some((at) => same(at.name, mode))));
  // A mode that is added gives every variable of the collection a value in it. So every one code has a token for gets code's.
  const bare = file.variables.filter((one) => one.modes?.length && further.some((mode) => !one.modes!.some((at) => at.name === mode) && adds(one, mode)));
  if (bare.length) bare.forEach(add);

  for (const [token, fields] of [...tokens].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const [variable, kind] = [variableOf(token)!, rest[token]!];
    const [its, names, stood] = [`the collection "${variable.collection}"`, variable.modes!.map((one) => one.name), input.first?.[variable.collection ?? ""]];
    // A layer shows its collection's first mode at rest. Where code.modes names that one, or another stood there when the two last agreed, it holds another theme: written either way, one of the two is gone.
    const named = further.some((mode) => same(mode, names[0]!));
    if (named || (stood !== undefined && stood !== names[0] && names.includes(stood) && input.prefer !== "figma")) {
      say(waiting, named ? `: ${its} has "${names[0]}" as its first mode, which its layers show at rest, and code.modes names it as a further one. In Figma, make the look at rest the first mode.`
        : `: the first mode of ${its}, which its layers show at rest, is "${names[0]}" and was "${stood}" when the two last agreed. Put "${stood}" first again, or take the new one as the look at rest with dsc sync --apply --prefer figma.`, token);
      continue;
    }
    // A token no contract of the run names says no field: a number that is a hundred times code's is an opacity.
    const first = variable.modes![0]!.value;
    const percent = fields.has("opacity") || (!fields.size && kind.type === "number" && typeof first === "number" && num(first / 100) === num(Number(worth(kind)?.raw)));
    let told: unknown;
    for (const mode of [FIRST_MODE, ...further]) {
      // Where a mode's page has no value for it (light is said for light alone) it counts as what it is at rest, as a variable that was given no other there
      // does. One the run gives code (`due`) is to have a value on every page, or what names it shows nothing on this one (0483).
      const has = code[mode]![token], due = !has && input.given?.has(token);
      const there = variable.modes!.find((one, n) => (mode === FIRST_MODE ? !n : one.name === mode)) ?? (due ? variable.modes![0] : undefined), mine = worth(has ?? (there && kind));
      if (!mine || mine.type !== variable.type) continue;
      if (!there && !adds(variable, mode)) {
        const why = ` in ${mode}: ${its} has no mode of that name, only ${names.join(", ")}`;
        // One worth the same there as at rest is compared at rest.
        if (canon(mine.text) !== canon(worth(kind)!.text)) told = say(own(variable) ? waiting : lacking, own(variable) ? `${why}. Where one of these is it, give code.modes its name. dsc sync --apply --prefer code adds "${mode}" beside them.` : why, token);
        continue;
      }
      const [said, theirs, agreed] = [canon(mine.text), figmaText(there?.value, kind.type, percent), base[token]?.[mode]];
      // A value of another kind than code's (a variable that holds a word) has no comparison.
      if (there && theirs === undefined) continue;
      const result: TokenDecision["result"] = said === theirs && !due ? "match"
        : theirs === undefined || input.made.has(token) ? "figma"
        : input.given?.has(token) ? "code"
        : input.prefer !== undefined && said !== agreed && theirs !== agreed ? (input.prefer === "code" ? "figma" : "code")
        : agreed === theirs ? "figma" : agreed === said ? "code" : "conflict";
      decisions.push({
        token, mode, variable, code: said, result, ...(theirs === undefined ? {} : { figma: theirs }), ...(agreed === undefined ? {} : { base: agreed }),
        ...(result !== "match" && theirs !== undefined && !input.made.has(token) && !input.given?.has(token) && said !== agreed && theirs !== agreed && input.prefer !== undefined ? { settled: true } : {}),
        ...(result === "figma" ? { raw: typeof mine.raw === "number" && percent ? Number(num(mine.raw * 100)) : mine.raw } : {}),
        ...(there?.alias === undefined ? {} : ((from) => ({ alias: from?.name ?? "a variable of another file", ...(from && tokenOf(from) !== token && tokenOf(from) in rest ? { follows: tokenOf(from) } : {}) }))(byId.get(there.alias))),
      });
    }
    // What either side has for it in a theme the setup does not name is held against nothing, and said (0484). A line for a mode Figma lacks lists the ones it has.
    const hows = input.unnamed?.[token] ?? [];
    for (const { name, value } of told ? [] : variable.modes!.slice(1)) if (!further.some((mode) => same(mode, name)) && figmaText(value, kind.type, percent) !== figmaText(first, kind.type, percent)) say(lacking, ` in ${name}, a mode of ${its} that code.modes does not name. Where code has it, name it there with what switches code to it, as in { "Dark": ".dark" }`, token);
    if (hows.length) say(lacking, ` under ${hows.slice(0, 3).join(", ")}${hows.length > 3 ? ` and ${hows.length - 3} more` : ""}, where code has another value and which code.modes does not name. Where it is a theme, name it there with its mode in Figma, as in { "Dark": ".dark" }`, token);
  }
  const [left, held] = [lacking, waiting].map((from) => [...from].sort().map(([why, names]) => `${names.length} ${names.length === 1 ? "token" : "tokens"} (${names.slice(0, 6).join(", ")}${names.length > 6 ? ` and ${names.length - 6} more` : ""}) ${names.length === 1 ? "is" : "are"} not compared${why}`)) as [string[], string[]];
  return { decisions, left, held };
}
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** The last agreed values, moved forward by what matches now. */
export function nextTokens(base: TokenBase, decisions: TokenDecision[]): TokenBase {
  const next: TokenBase = JSON.parse(JSON.stringify(base));
  for (const d of decisions) if (d.result === "match") (next[d.token] ??= {})[d.mode] = d.code;
  return next;
}
