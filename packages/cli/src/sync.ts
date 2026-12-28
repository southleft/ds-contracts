// Reads all three sides for each contract, decides, and (with apply) writes.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { statesMissed, FIRST_MODE, textOf, withNone, trueByDefault, RESTING, SHOWN_WIDTH, askedOf, atItsWidths, cover, asDrawn, emptyBase, evaluate, families, linesWanted, judged, addr, parts as parted, formatBase, formatContract, isSwitch, isToken, keptOn, leavable, slotOf, swapOnly, lookAddr, lookParts, nearOf, parseContract, partsOf, pictured, proves, reachFor, renderPlan, rested, rulesOf, shownWords, showsText, spaceOf, swapsWanted, tokenOf, tokensOf, withTokens, withWidths, wordless, withPaths, tokensIn, CUT, linesOf, sameShapes, subject } from "@dsc/core";
import type { LineWanted, Stood, ApplyItem, ApplyTarget, Base, CodeComponent, CodeEdit, CodeTokens, Contract, Evaluation, FigmaFile, FigmaPicture, FigmaSet, Names, Others, Part, RawLook, RawNode, ReadItem, ReadTarget, RenderJob, SetName, Side, TokenDecision, VariableWrite } from "@dsc/core";
import { shut, CONFIG_FILE, inside } from "./config";
import type { Config } from "./config";
import { loadProject, readComponent } from "./react/read-props";
import type { Project } from "./react/read-props";
import { SAME } from "./react/pictures";
import { plain, renderLooks } from "./react/render";
import { opLines } from "./report";
import { textsOf, wordPlaces, wordsFor, type Worded } from "./react/add-classes";
import { blocksFor, blocksOf, stylePlaces, type Styled } from "./react/add-styles";
import { OPEN, placesFor, shorter, waysFor, type Added, type Put, type Seen } from "./react/add-lines";
import { classesOf, DECLARED, escaped, ownScripts, placesIn, solely, type ScriptPlace } from "./react/script-places";
import { inUnit, named, ownSheets, placesOf, SHEET, withSwaps } from "./react/swap";
import type { Place } from "./react/swap";
import { apart, drawnAs, holdTokens, agreedTokens } from "./tokens";
import type { TokenReport } from "./tokens";
import { THERE, applyEdits, createComponent, phrase, placeOf, planned } from "./react/write-props";
import { cssValue, declarationsOf, lineFor, propertyOf, sheetText, tokenValue, piecesOf, written, type Declared } from "./react/write-styles";

/** The one way to reach Figma: the plugin, over the bridge. Tests put a stand-in here. */
export interface FigmaLink {
  fileName: string;
  /** Which build of the plugin answers, where it says (0595). */
  build?: string;
  /** `fonts`: the font families the answer should list the styles of. `page`: a page whose sets the answer should list. */
  read(targets: ReadTarget[], fonts: string[], page?: string): Promise<{ items: ReadItem[]; file: FigmaFile; sets?: SetName[]; pages?: string[] }>;
  /** `names`: the names the setup file declares. The plugin notes them on the sets it writes to. */
  apply(page: string, targets: ApplyTarget[], names?: Names): Promise<{ items: ApplyItem[]; file: FigmaFile }>;
  /** Each variant of a set as a picture (0162), of `count` to wait for. */
  pictures?(nodeId: string, count: number): Promise<FigmaPicture[]>;
  /** The files behind pictures, by their hash, as base64 (0206). */
  images?(hashes: string[]): Promise<Record<string, string>>;
  /** Gives variables new values (0161). */
  tokens?(writes: VariableWrite[]): Promise<{ refused: { at: number; why: string }[]; file: FigmaFile }>;
  close(): void;
}
export type Connect = (fileKey: string) => Promise<FigmaLink>;
/** The one way to see how components look in code: rendered in a browser. Tests may put a stand-in here. */
export type Render = typeof renderLooks;

/** What happened with one contract. */
export interface Item {
  name: string;
  /** The contract file, relative to the config folder. */
  path: string;
  /** Why nothing was compared or written for it. */
  blocked?: string;
  /** Things only the owner can settle. */
  notes: string[];
  /** The sides that were not read at all, and why. */
  unread: Partial<Record<Side, string>>;
  /** Figma has no component set for it yet; sync makes one. */
  create: boolean;
  evaluation?: Evaluation;
  /** Written in this run. */
  did: string[];
  /** Left for a person to do. `hand`: the facts of the interface whose edit in code the tool cannot make (0543). */
  todo: string[];
  hand?: Set<string>;
  /** What --apply would write. `behind`: nothing but the record of what the sides agree on. */
  would: string[];
  behind?: boolean;
  /** The facts whose conflict --prefer settled in this run, and for which side. */
  settled?: { side: Side; facts: Set<string> };
  /** The values of the look a token swap changes in code, where a render proved the swap. */
  swapped?: Set<string>;
  /** The font families its code names first that this machine does not have. */
  lacks?: string[];
  asked?: string[];
  fetched?: string[];
  beside?: boolean;
  /** What the setup file's names for the states miss in the set a new contract is made from (0594). */
  states?: string[];
  /** The text props that are no words by default without which more changes than they do (0108), and those a contract made again would have a property for (0539). */
  mute?: string[];
  again?: string[];
  /** How its variants look beside it, where the facts agree (0162): how many were held, and the combinations that look different. Or why none was. */
  pictures?: { held: number; off: string[]; lettered: boolean } | { why: string };
}
export interface Result {
  items: Item[];
  /** The Figma file's name when it was read, otherwise why it was not. Failed: it should have been read. */
  figma: { name?: string; reason?: string; failed?: boolean };
  /** The values of the tokens the contracts name (0161), where Figma and code were both read. */
  tokens?: TokenReport;
}
export interface Options {
  targets: string[];
  apply: boolean;
  allowDelete: boolean;
  /** True to read Figma; otherwise the reason this command does not. */
  figma: true | string;
  /** Contracts that are not on disk yet (generate). */
  fresh?: { path: string; contract: Contract }[];
  /** The side whose value settles a conflict (`--prefer`). */
  prefer?: Side;
  /** Figma is read and nothing is written to it (generate --from figma). */
  onlyRead?: boolean;
  /** This is `dsc sync`, the one command that writes code's files: token swaps are tried, and a new component is written for a contract that names none. */
  sync?: boolean;
}

interface Work extends Item {
  contract?: Contract;
  base: Base;
  code: CodeComponent | null;
  /** The component as the browser rendered it. Null when it was not; `noLook` then says why. */
  raw: RawLook | null;
  noLook?: string;
  /** React's own `children` is being tried for a new contract: the first render decides whether it stays (0064). */
  lent?: boolean;
  /** That reason is the component's own: it does not build, or throws on the page. Else the reader could not read (no browser, too many mounts). */
  unbuilt?: boolean;
  set: FigmaSet | null;
  dirty: boolean;
  /** A contract that is not on disk yet: the files this run makes for it, which it has still to write for the first time. */
  fresh?: Set<string>;
  /** The look addresses this run has written to Figma. */
  drawn: string[];
  /** How many of the set's layers got no part, as it was said when the parts were proposed from Figma in this run. */
  left?: string;
  /** Why the setup file's width is not declared for it (0050). Said to the end of the run that found it. */
  unfit?: string;
  /** What this run has already sent or tried, so that a second round does not do it again. */
  tried: string[];
  /** Figma did not take what this run sent for it. Nothing more is sent for it in this run. */
  halted?: boolean;
  /** Every contract of the folder, those this run was not asked for too (0167). */
  folder?: Work[];
  /** The project's stylesheets and scripts in the component's bundle, less the stylesheets the setup names for every component. */
  sheets?: string[];
  scripts?: string[];
  /** The tool wrote this component in this run. `sheet`: its stylesheet, still without declarations. `undo` takes both away again. `kept`: a contract that names the file is on disk. */
  /** `said`: every line this run made about the component, so that all of them go with it where it is taken away again. */
  written?: { file: string; sheet?: string; undo(): void; before: Contract; kept?: boolean; said: string[] };
  /** The token swaps a render proved, which are still to be written: the values they move, and what is left for a person once they are written. */
  swaps?: { places: ScriptPlace[]; moved: string[]; rest: CodeEdit[]; texts: Map<string, string> };
}

const SUFFIX = ".contract.json";
/** Paired with a set, but the contract does not say in which file. */
const unfiled = (work: Work) => work.set !== null && !work.contract!.bindings.figma?.fileKey;
const message = (error: unknown) => (error as Error).message;

/** Every contract file in the contracts folder, read as far as it can be. */
export function listContracts(config: Config): { path: string; contract?: Contract; problem?: string }[] {
  const dir = path.join(config.root, config.contracts);
  const names = existsSync(dir) ? readdirSync(dir).filter((name) => name.endsWith(SUFFIX)).sort() : [];
  return names.map((name) => {
    const rel = path.posix.join(config.contracts, name);
    try {
      return { path: rel, contract: parseContract(readFileSync(path.join(dir, name), "utf8"), rel) };
    } catch (error) {
      return { path: rel, problem: message(error).slice(rel.length + 1).trim().replace(/\n\s*/g, "; ") };
    }
  });
}

const baseRel = (config: Config, item: Item) => path.posix.join(config.contracts, ".base", `${path.basename(item.path, SUFFIX)}.json`);
const baseFile = (config: Config, item: Item) => path.join(config.root, baseRel(config, item));

function load(config: Config, options: Options): Work[] {
  const blank = (rel: string): Work => ({
    name: rel, path: rel, notes: [], unread: {}, did: [], todo: [], would: [],
    base: emptyBase(""), code: null, raw: null, set: null, create: false, dirty: false, drawn: [], tried: [],
  });
  const works = listContracts(config).map((found): Work => ({ ...blank(found.path), contract: found.contract, blocked: found.problem }));
  for (const fresh of options.fresh ?? []) works.push({ ...blank(fresh.path), contract: fresh.contract, dirty: true });
  for (const work of works) {
    if (!work.contract) continue;
    work.name = work.contract.name;
    work.base = emptyBase(work.contract.id);
    const file = baseFile(config, work);
    // A contract written for the first time starts from nothing, whatever an older last agreed copy says: one left behind by a contract
    // that was deleted is replaced. The contract's own file is new, and so is a copy that was not there: neither is written over a file.
    if (work.dirty) work.fresh = new Set([work.path, ...(existsSync(file) ? [] : [baseRel(config, work)])]);
    if (work.dirty || !existsSync(file)) continue;
    try {
      const base = JSON.parse(readFileSync(file, "utf8")) as Base;
      if (base.base !== 1 || typeof base.facts !== "object" || !base.figma?.props || !base.figma.variants) throw new Error("wrong shape");
      // A copy from before the setup file named a stand-in holds Figma at the stand-in. That is no change a designer made (0065).
      work.base = base.look ? { ...base, look: { ...base.look, figma: swap(base.look.figma, backOf(config)) } } : base;
      // What a part's styles leave out is at rest, where the last agreed copy holds it.
      work.contract = rested(work.contract, [base.look?.code, base.look?.figma]);
    } catch {
      work.blocked = `${path.relative(config.root, file)} is not a last-agreed file this tool wrote. Delete it to start from nothing.`;
    }
  }
  // Two files that claim one component, or one Figma set, would write over each other.
  const claims: [string, (work: Work) => string | undefined][] = [["id", (w) => w.contract?.id], ["Figma node", (w) => w.contract?.bindings.figma?.nodeId]];
  for (const [what, claim] of claims) {
    const first = new Map<string, Work>();
    for (const work of works) {
      const value = claim(work);
      const other = value === undefined ? undefined : first.get(value);
      if (value !== undefined && !other) first.set(value, work);
      if (!other) continue;
      for (const [a, b] of [[work, other], [other, work]] as const) a.blocked ??= `it has the same ${what} as ${b.path} (${value}). Give each contract its own.`;
    }
  }
  for (const work of works) work.folder = works;
  if (!options.targets.length) return works;
  const names = (work: Work) => [work.name, work.contract?.id, work.path, path.basename(work.path, SUFFIX), work.contract?.bindings.code?.file];
  const chosen = new Set<Work>();
  for (const target of options.targets) {
    const hits = works.filter((work) => names(work).some((name) => name?.toLowerCase() === target.toLowerCase()));
    if (!hits.length) throw new Error(`no contract matches "${target}"`);
    for (const hit of hits) chosen.add(hit);
  }
  return works.filter((work) => chosen.has(work));
}

const CONTENT = "children";
function readCode(config: Config, project: Project, work: Work): void {
  const binding = work.contract!.bindings.code;
  if (!binding) {
    work.unread.code = "the contract names no component in code";
    return;
  }
  if (!inside(config.root, binding.file)) {
    work.blocked = `${binding.file} (bindings.code in ${work.path}) is outside the folder of ${CONFIG_FILE}. A contract names a file inside it.`;
    return;
  }
  if (!existsSync(path.join(config.root, binding.file))) {
    work.blocked = `${binding.file} is missing (bindings.code in ${work.path} points to it). Restore the file, or correct the path in the contract.`;
    return;
  }
  try {
    // React's own content prop is read though it is declared outside the project, where the contract has it. A new contract tries it (0064).
    const has = work.contract!.props.some((prop) => (prop.bindings?.code?.prop ?? prop.name) === CONTENT);
    const read = (keep: string[]) => readComponent(project, binding.file, binding.export, [config.code.disabledProp, ...config.code.props, ...keep], config.code.attributes, slotsOf(config, work));
    work.code = read(has || work.fresh ? [CONTENT] : []);
    work.lent = !has && Boolean(work.fresh) && read([]).props.length < work.code.props.length;
    shownWords(work.code, work.contract!, config.naming);
    work.code.props.push(...askedOf(work.code, work.contract!));
    for (const prop of work.code.props) if (prop.slot !== undefined && work.contract!.props.some((one) => swapOnly(one) && (one.bindings?.code?.prop ?? one.name) === prop.name)) prop.always = true;
    const lost = work.code.props.find((prop) => prop.slot !== undefined && !work.folder?.some((one) => one !== work && one.contract?.id === prop.slot));
    if (lost) work.blocked = `${lost.name} is shown with "${lost.slot}" (code.slots, or its type in the contract), and no other contract in ${config.contracts} has that id. Make that one's contract first, or correct the id.`;
  } catch (error) {
    work.blocked = message(error);
  }
}

/** The props that take a component (0168), each with the id of the contract it is shown with: the contract's, then the setup file's for this file, then its for every one. */
function slotsOf(config: Config, work: Work, at = work.contract!): Record<string, string> {
  const file = work.contract!.bindings.code!.file;
  const named = Object.entries(config.code.slots).flatMap(([name, id]): [string, string][] => (name.startsWith(`${file}:`) ? [[name.slice(file.length + 1), id]] : name.includes(":") ? [] : [[name, id]]));
  return { ...Object.fromEntries(named.sort((a, b) => Number(`${file}:${a[0]}` in config.code.slots) - Number(`${file}:${b[0]}` in config.code.slots))), ...Object.fromEntries(at.props.flatMap((prop) => (slotOf(prop) ? [[prop.bindings?.code?.prop ?? prop.name, slotOf(prop)!]] : []))) };
}
const switchesOf = (work: Pick<Work, "contract">) => work.contract!.props.filter(isSwitch).map((prop) => prop.bindings?.code?.prop ?? prop.name);
/** The mounts of one component, before any is given a width: with the true/false props `at` draws as variants, as far as it reaches, around the rest it has (0056). Throws where its props give no plan. */
// An option the contract has for the prop left out is put back first (0263): it is mounted without the prop.
const planOf = (config: Config, work: Work, at = work.contract!) => renderPlan(withNone(work.code!, at), config.code.disabledProp, switchesOf({ contract: at }), nearOf(at));
/** The components of the folder's other contracts that do not want an edit too: what their props are made of is not changed for this one (0543). */
const others = (work: Work) => (edit: CodeEdit) => (work.folder ?? []).flatMap((one) => ((code) => (code && one !== work && !one.evaluation?.edits.some((its) => JSON.stringify(its) === JSON.stringify(edit)) ? [code] : []))(one.contract?.bindings.code));
/** The other contracts of the folder, as this run leaves them so far (0167), with the set each goes with by now. */
const othersOf = (config: Config, work: Work): Others => ({
  contracts: new Map((work.folder ?? []).flatMap((one) => (one === work || !one.contract ? [] : [[one.contract.id, one.evaluation && !one.evaluation.errors.length ? { ...one.evaluation.contract, bindings: one.contract.bindings } : one.contract] as const]))),
  naming: config.naming, disabledProp: config.code.disabledProp,
});
/** Components that are in others of these come before them: what an instance is, and how large, is told from its own contract and its own set. */
function nestedFirst(works: Work[], at = (work: Work) => work.contract!): Work[] {
  const [byId, out] = [new Map(works.map((work) => [at(work).id, work])), new Set<Work>()];
  const made = (node: RawNode | null): string[] => (node ? [...(node.made ? [node.made.id] : []), ...node.children.flatMap(made)] : []);
  const add = (work: Work, above: Work[] = []): void => {
    if (above.includes(work) || out.has(work)) return;
    const rules = rulesOf(at(work));
    // What it has in it, and what those have in their slots (0201).
    const parts = [...partsOf(at(work).anatomy).flatMap(({ part }) => part.component ?? []), ...[rules.styles, ...rules.when.map((rule) => rule.set)].flatMap((set) => Object.values(set).flatMap((fields) => Object.entries(fields).flatMap(([field, value]) => (field.startsWith("prop:") && value ? [value] : []))))];
    for (const id of parts.length || at(work).anatomy ? parts : (work.raw?.mounts ?? []).flatMap((mount) => made(mount.root))) if (byId.has(id)) add(byId.get(id)!, [...above, work]);
    out.add(work);
  };
  for (const work of works) add(work);
  return [...out];
}
/** What the browser is asked to render for one component, each mount's box at the width `at` gives it (0050): the contract's, or the one a look leaves. */
function jobOf(config: Config, work: Work, at = work.contract!): RenderJob {
  // A contract this run has not written yet is new, whatever parts a reading in this run gave it so far (0280).
  const anew = !at.anatomy || !!work.fresh?.has(work.path);
  const parts = partsOf(at.anatomy), stepOf = (name?: string) => parts.find((one) => one.name === name)?.part.bindings?.code?.selector;
  // A field's value is its own text: a text with no element of its own, in a field or in the component's own element.
  const words = anew || parts.some((one) => stepOf(one.name) === "::placeholder" || (one.part.text !== undefined && stepOf(one.name) === undefined && /^(root|input|select)/.test(stepOf(one.parent) ?? one.parent ?? "")));
  // Asked for a new contract, and for one that has a component as a part. A component names itself to the page, so only what the folder's contracts name is asked for.
  const named = [...othersOf(config, work).contracts.values()].flatMap(({ id, bindings: { code } }) => (code ? [{ id, file: code.file, exportName: code.export }] : []));
  // What a slot is shown with (0168) is given what its own contract rests at, so one that needs a prop has it.
  const contracts = othersOf(config, work).contracts;
  const slots = Object.fromEntries(work.code!.props.flatMap((prop) => ((other) => (other?.bindings.code ? [[prop.name, { id: other.id, props: Object.fromEntries(other.props.flatMap((one) => (typeof one.default === "string" && one.default !== "" && keptOn(one) !== "figma" ? [[one.bindings?.code?.prop ?? one.name, one.default]] : []))), ...(prop.bare ? { bare: true as const } : {}) }]] : []))(contracts.get(prop.slot ?? ""))));
  const others = named.length && (anew || Object.keys(slots).length || parts.some((one) => one.part.component !== undefined)) ? { others: named, ...(Object.keys(slots).length ? { slots } : {}) } : {};
  const from = work.contract!.bindings.code!.file;
  const given = work.code!.notCarried.flatMap(({ name }) => [`${from}:${name}`, name].filter((key) => key in config.code.samples).slice(0, 1).map((key) => [name, config.code.samples[key]!] as const));
  const parent = config.code.parents[from];
  // A box of the reader's around an item is told by the item's class: its own selector has it, or that of the part in it (0439).
  const boxes = parts.filter((one) => /^(margin|areas)([:.]|$)/.test(stepOf(one.name) ?? "")), itemsOf = (some: typeof boxes) => some.flatMap((one) => ((found) => (found.startsWith("areas") ? [] : [/^margin\.([^.:]+)/.exec(found)?.[1] ?? stepOf(parts.find((other) => other.parent === one.name)?.name)?.replace(/:.*$/, "").split(".").filter(Boolean).at(-1)]))(stepOf(one.name)!)), inBoxes = itemsOf(boxes);
  // The room between items is in their boxes where the box around them has no gap (0531). A name that also stands in a box with one tells nothing.
  const rules = rulesOf(at), says = (name: string | undefined, fields: RegExp) => [rules.styles, ...rules.when.map((rule) => rule.set)].some((set) => Object.entries(set[name ?? ""] ?? {}).some(([field, value]) => fields.test(field) && value !== null && value !== "0px"));
  const spaced = itemsOf(boxes.filter((one) => says(one.name, /^padding/) && !says(one.parent, /gap$/))).filter((name) => name !== undefined && !parts.some((one) => says(one.parent, /gap$/) && stepOf(one.name)?.split(/[.:]/).includes(name)));
  const steps = parts.flatMap((one) => (stepOf(one.name) === "::picture" && one.part.svg !== undefined && /^(svg|input)\b/.test(stepOf(one.parent) ?? "") ? [stepOf(one.parent)!] : []));
  return { key: work.contract!.id, file: work.contract!.bindings.code!.file, exportName: work.code!.exportName, cases: withWidths(planOf(config, work, at), at), ...(given.length ? { given: Object.fromEntries(given) } : {}), ...(parent ? { parent } : {}), boxed: anew || (boxes.length > 0 && (inBoxes.includes(undefined) || (inBoxes as string[]))), ...(spaced.length && !anew ? { spaced: spaced as string[] } : {}), words, texts: work.code!.props.flatMap((one) => (one.type === "text" ? [one.name] : [])), cuts: anew || parts.some((one) => one.part.svg?.includes(" data-cut=")), rings: anew || (steps.length > 0 && steps), clips: anew || parts.some((one) => stepOf(one.name)?.startsWith("::picture")), ...others };
}
const renderOptions = ({ root, code }: Config) => ({ root, styles: code.styles, built: code.built, define: code.define, states: code.states, serve: code.serve, modes: code.modes, ...(code.svg ? { svg: code.svg } : {}), ...(code.browser === undefined ? {} : { browser: code.browser }), ...(code.wrapper ? { wrapper: code.wrapper } : {}), ...(code.plugins ? { plugins: code.plugins } : {}) });

/** Holds each component whose facts agree beside its set, variant by variant, as pictures (0162). Nothing is written or decided from it. */
async function holdSets(config: Config, link: FigmaLink, render: Render, works: Work[]): Promise<void> {
  for (const work of works) {
    const e = work.evaluation;
    if (!link.pictures || !work.raw || !work.set || !e?.nodes.size || (work.would.length && !work.behind) || e.ops.length || e.decisions.some((d) => d.result === "differs")) continue;
    const lettered = !!work.lacks?.length || fontsOf([work]).some((family) => family in config.figma.fonts);
    try {
      const [drawn, job] = [new Map((await link.pictures(work.set.nodeId, work.set.variants.length)).map((one) => [one.nodeId, one])), jobOf(config, work)];
      const pairs = pictured(job.cases, work.contract!, work.code!, config.code.disabledProp, e.nodes).filter((one) => drawn.has(one.nodeId));
      const got = (await render(renderOptions(config), [{ ...job, cases: pairs.map((one) => one.mount), pictures: pairs.map((one) => ({ ...drawn.get(one.nodeId)!, stood: (e.stood.get(one.cell) ?? []).map(([slot, side, size]): Stood => [work.contract!.props.find((prop) => prop.name === slot)?.bindings?.code?.prop ?? slot, side, size]) })), lettered }])).get(job.key)!;
      const far = "look" in got ? pairs.map((one, index) => ({ cell: one.cell, by: got.look.far![index]! })).filter((one) => one.by > SAME).sort((a, b) => b.by - a.by) : [];
      work.pictures = "look" in got ? { held: pairs.length, off: far.map((one) => one.cell), lettered } : { why: got.error };
    } catch (error) {
      work.pictures = { why: message(error) };
    }
  }
}


/** The props code requires and the tool does not give, which can stop a render (0284). */
function needed(config: Config, work: Work): string {
  const { samples } = config.code, list = (work.code?.notCarried ?? []).filter((item) => item.required && !(item.name in samples || `${work.contract!.bindings.code!.file}:${item.name}` in samples));
  return list.length ? ` Code requires props the tool does not give it: ${list.map((item) => `${item.name} (${item.reason})`).join(", ")}. code.samples in the setup file can.` : "";
}

/** Renders every component that was read, in one browser, and keeps what comes back for the look. `decided`: at the widths its last look leaves it with. */
async function readLooks(config: Config, render: Render, works: Work[], decided = false): Promise<void> {
  const jobs: RenderJob[] = [];
  for (const work of works) {
    [work.raw, work.noLook, work.sheets, work.unbuilt] = [null, undefined, undefined, false];
    if (!work.code || !work.contract!.bindings.code) continue;
    // A contract this run is about to write for the first time says how far it reaches, where its mounts would pass the limit (0056).
    const reach = work.fresh && work.contract!.reach === undefined ? reachFor(work.code, config.code.disabledProp, switchesOf(work)) : undefined;
    if (reach !== undefined) work.contract = { ...work.contract!, reach };
    try {
      jobs.push(jobOf(config, work, decided ? work.evaluation!.contract : work.contract!));
    } catch (error) {
      work.noLook = message(error);
    }
  }
  const rendered = jobs.length ? await render(renderOptions(config), jobs) : new Map();
  for (const work of works) {
    const got = rendered.get(work.contract!.id);
    if (got && "look" in got) [work.raw, work.sheets, work.scripts, work.lacks, work.mute, work.asked, work.fetched, work.beside] = [got.look, got.sheets, got.scripts, got.look.missing, wordless(got.look, work.code!), got.look.asked, got.look.fetched, got.look.beside];
    else if (got) [work.noLook, work.unbuilt] = [got.error, got.own === true];
    // One that shows nothing the way it is mounted has no look to agree on (0411): said like one that does not render, and no contract is made of it. Nor has
    // one that only a true/false prop brings which is no variant (0541): every variant of a dialog that is closed at rest was an empty frame.
    const drawn = switchesOf(work), by = (flip = "") => flip.split(",").filter((name) => name && !drawn.includes(name));
    if (work.raw && !work.raw.mounts.some((mount) => mount.root && !by(mount.flip).length)) {
      const threw = work.raw.mounts.find((mount) => mount.error !== undefined)?.error, shown = work.raw.mounts.flatMap((mount) => (mount.root ? by(mount.flip) : []));
      const opens = work.code!.props.flatMap(({ name, default: at }) => (shown.includes(name) && textOf(name) === undefined ? [{ name, to: at !== true }] : []));
      const how = opens.length ? `It shows with ${opens.map(({ name, to }) => `${name} ${to ? "on" : "off"}`).join(" or ")}: give it that under "code" in the setup file, "samples": { "${work.contract!.bindings.code!.file}:${opens[0]!.name}": ${opens[0]!.to} }${work.contract!.anatomy && !Object.keys(work.contract!.anatomy.root).length ? ". Its contract was made while it showed nothing: delete it, its copy in contracts/.base and the set in Figma, and run dsc generate again" : ""}`
        : "A component that is closed until something opens it needs what opens it (code.samples in the setup file), or the component it is a part of around it (code.parents)";
      [work.raw, work.noLook, work.unbuilt] = [null, threw === undefined ? `it shows nothing the way it is mounted. ${how}` : `${work.code!.exportName} could not be rendered: ${plain(threw)}`, true];
    }
  }
  // A new contract keeps the children React gives only where a render shows the text (0064). Where none does, it is rendered again without it.
  const mute = works.filter((work) => work.lent && !(work.raw && showsText(work.raw, CONTENT)));
  for (const work of works) work.lent = false;
  for (const work of mute) work.code = { ...work.code!, props: work.code!.props.filter((prop) => prop.name !== CONTENT), inherited: work.code!.inherited + 1 };
  if (mute.length) await readLooks(config, render, mute, decided);
  // So is a new one that leaves an element out without a text: with the true/false prop that says whether the text is given (0236). And one that
  // exists, for a text that is new to its contract (0476).
  const free = works.filter((work) => !mute.includes(work) && (work.contract!.anatomy ? !work.written : work.fresh) && work.raw && work.code).filter((work) => {
    const known = work.contract!.anatomy ? work.contract!.props.map((prop) => prop.bindings?.code?.prop ?? prop.name) : [];
    const [all, own] = [leavable(work.raw!, work.code!, config.code.disabledProp, switchesOf(work), work.contract!.reach), ({ name }: { name: string }) => known.includes(textOf(name)!)];
    const more = all.filter((one) => !own(one));
    work.again = all.filter(own).map(({ name }) => textOf(name)!);
    work.code!.props.push(...more);
    return more.length > 0;
  });
  if (free.length) await readLooks(config, render, free, decided);
  // So is one with a true/false prop that is true by default where code does not say so (0279).
  const on = works.filter((work) => !mute.includes(work) && !free.includes(work) && work.raw && work.code).filter((work) => {
    const [names, not] = [true, false].map((is) => trueByDefault(work.raw!, work.code!, is)) as [string[], string[]];
    work.code = { ...work.code!, props: work.code!.props.map(({ absent, ...prop }) => (names.includes(prop.name) ? { ...prop, default: true } : { ...prop, ...(absent ? { absent } : {}), ...(not.includes(prop.name) ? { default: false } : {}) })) };
    return names.length > 0;
  });
  if (on.length) await readLooks(config, render, on, decided);
  for (const work of works.filter((one) => !mute.includes(one) && !free.includes(one) && !on.includes(one))) {
    // A mount that threw reads can't compare. That is not agreement: someone has to look.
    const failed = work.raw?.mounts.filter((mount) => mount.error !== undefined) ?? [];
    const part = failed.length ? `How it looks in code was read only in part: ${failed.length} of its ${work.raw!.mounts.length} mounts did not render (${plain(failed[0]!.error!)}).` : undefined;
    const read = work.noLook !== undefined ? `How it looks in code was not read: ${work.noLook}.` : part, note = read && `${read}${work.unbuilt || part ? needed(config, work) : ""}`;
    if (note !== undefined && !work.notes.includes(note)) work.notes.push(note);
    if (note !== undefined) work.written?.said.push(note);
  }
}

const swapLine = (place: Added, done = false) => place.from && !place.to ? `${place.file}: ${done ? "no longer has" : "take out"} ${place.was} (line ${place.line})` : place.rule !== undefined ? `${place.file}: ${done ? "now has" : "add"} ${place.after ? `a rule ${place.rule} { ${place.now} } after the rule on line ${place.line}` : `${place.now} in ${place.rule} (line ${place.line})`}` : `${place.file}: ${done ? "now uses" : "use"} ${place.now} in place of ${place.was} (line ${place.line})`;

/**
 * A new component for a contract that names none (0039). Without `write` it is only said, and it waits on `dsc sync --apply`. With it the React
 * writer makes the file and keeps it only if it reads back as the contract's interface; the contract then names the file, and where each part is found in it.
 */
/**
 * The tokens that the contracts of components about to be written name and no stylesheet of the setup has, written once into the stylesheet
 * the setup names for them, each with what its variable in Figma is worth (0077). The file is one of the page's stylesheets from then on. Hands back the names of what it wrote.
 */
function tokensNew(config: Config, works: Work[], looks: Evaluation[], write: boolean): string[] {
  const file = config.code.create?.tokens;
  if (file === undefined) return [];
  const [at, lines] = [path.join(config.root, file), new Map<string, string>()];
  // By their plain names: which signs have a backslash before them is up to who wrote the stylesheet (0550).
  const there = config.code.styles.map((sheet) => (existsSync(path.join(config.root, sheet)) ? readFileSync(path.join(config.root, sheet), "utf8") : "")).join("\n").replace(/\\(.)/g, "$1");
  works.forEach((work, n) => {
    const fresh = Object.entries(looks[n]!.errors.length ? {} : looks[n]!.worth).filter(([id, [field, worth]]) => {
      const css = propertyOf(id) && !lines.has(id) && !new RegExp(`(?<![\\w-])--${id.replace(/[^\w-]/g, "\\$&")}\\s*:`).test(there) ? tokenValue(field, worth) : undefined;
      return css !== undefined && lines.set(id, css);
    });
    const names = fresh.map(([id]) => id).sort().join(", ");
    if (fresh.length) (write ? work.did : work.would).push(`${write ? "wrote" : "write"} ${file}: ${fresh.length} ${fresh.length === 1 ? "token" : "tokens"} code ${write ? "did" : "does"} not have, with what the variables in Figma are worth (${names})`);
  });
  if (!write || !lines.size) return [];
  const before = existsSync(at) ? `${readFileSync(at, "utf8").replace(/\n*$/, "")}\n\n` : "/* Tokens written by dsc from the variables of the Figma file, each once, with what the variable was worth then. They are yours from here on. */\n";
  mkdirSync(path.dirname(at), { recursive: true });
  writeFileSync(at, `${before}:root {\n${[...lines].sort(([a], [b]) => (a < b ? -1 : 1)).map(([id, css]) => `  ${propertyOf(id)}: ${css};\n`).join("")}}\n`);
  if (!config.code.styles.includes(file)) config.code.styles.unshift(file);
  return [...lines.keys()];
}
/** The kinds of picture a browser shows and Figma keeps, by how their bytes begin. */
const KINDS: [end: string, starts: RegExp][] = [["png", /^89504e47/], ["jpg", /^ffd8ff/], ["gif", /^47494638/], ["webp", /^52494646.{8}57454250/]];
/** The pictures a new component shows (0206), asked of Figma by their hash: each goes beside the component, named after the part that shows it, and the contract names its file. */
async function picturesNew(config: Config, link: FigmaLink | undefined, e: Evaluation): Promise<[file: string, bytes: Buffer][]> {
  const place = e.errors.length || !e.contract.anatomy ? "" : placeOf(config.code.create!, e.contract, config.code.disabledProp, config.root);
  if (typeof place === "string" || place.there || !link?.images) return [];
  const shown = new Map<string, string>();
  for (const set of [rulesOf(e.contract).styles, ...rulesOf(e.contract).when.map((rule) => rule.set)]) {
    for (const [part, fields] of Object.entries(set)) for (const [, hash] of String(fields["background-image"]).matchAll(/url\(#([0-9a-f]{40})\)/g)) if (!shown.has(hash!)) shown.set(hash!, part);
  }
  const got = shown.size ? await link.images([...shown.keys()]).catch(() => ({}) as Record<string, string>) : {};
  const [files, paths]: [[string, Buffer][], Record<string, { path: string }>] = [[], {}];
  for (const [hash, part] of shown) {
    const bytes = Buffer.from(got[hash] ?? "", "base64");
    const kind = KINDS.find(([, starts]) => starts.test(bytes.subarray(0, 12).toString("hex")))?.[0];
    if (!kind || createHash("sha1").update(bytes).digest("hex") !== hash) continue;
    const named = (n: number) => `${path.posix.dirname(place.file)}/${part === "root" ? place.name : part}${n > 1 ? `-${n}` : ""}.${kind}`;
    const there = (file: string) => existsSync(path.join(config.root, file));
    let n = 1;
    while (files.some(([file]) => file === named(n)) || (there(named(n)) && !readFileSync(path.join(config.root, named(n))).equals(bytes))) n++;
    if (!there(named(n))) files.push([named(n), bytes]);
    paths[hash] = { path: named(n) };
  }
  e.contract = withPaths(e.contract, paths);
  return files;
}
function newComponent(config: Config, project: Project, work: Work, e: Evaluation, write: boolean, pictures: [file: string, bytes: Buffer][]): Project {
  const how = config.code.create!;
  // It is made from the contract as this run leaves it (0048): `e` is the first look, with what the merge takes from Figma. A merge that
  // would not be valid is said where every look is, and nothing is made from it.
  if (e.errors.length) return project;
  const from = e.contract;
  // A contract that says nothing of its parts gives one empty element. Its parts come from its set in Figma, which that look has taken in.
  if (!from.anatomy) return work.notes.push("No component is written for it: the contract says nothing of its parts, and this run read no set in Figma to take them from. Write its parts into the contract first."), project;
  const place = placeOf(how, from, config.code.disabledProp, config.root);
  if (typeof place === "string") return work.notes.push(`No component is written for it: ${place}.`), project;
  if (place.there) return work.notes.push(THERE(place.file, place.name)), project;
  // Said before anything is written, while a person can still name a picture's file in the contract.
  const lost = new Set<string>();
  if (how.styles !== undefined) declarationsOf(from, config.code.disabledProp, { root: config.root, sheet: how.styles, lost, coming: new Set(pictures.map(([file]) => file)) }, othersOf(config, work).contracts);
  // What --apply would write is among what the run would write: the closing line counts it.
  const beside = (verb: string) => pictures.map(([file]) => `${verb} ${file}: a picture it shows, from Figma`);
  if (!write) work.would.push(`write ${place.file}: a new component, from ${how.template}`, ...beside("write"));
  if (!write) return work.notes.push(`Code has no component for it yet. dsc sync --apply writes ${place.file} from ${how.template}.`, ...lost), project;
  const made = createComponent(project, how, from, config.code.disabledProp, othersOf(config, work).contracts, pictures);
  if ("problem" in made) return work.notes.push(made.problem.includes("is there already") ? made.problem : `No component is written for it: ${made.problem}.`), project;
  const contract: Contract = JSON.parse(JSON.stringify(from));
  contract.bindings = { ...contract.bindings, code: { file: made.file, export: made.exportName } };
  const bind = (parts: Record<string, Part> = {}) => {
    for (const [name, part] of Object.entries(parts)) {
      if (made.selectors.has(name)) part.bindings = { ...part.bindings, code: { selector: made.selectors.get(name)! } };
      bind(part.parts);
    }
  };
  bind(contract.anatomy?.root.parts);
  const wrote = `wrote ${made.file}: a new component, from ${how.template}. Its boxes are <${how.box}> and its texts <${how.text}>, as the setup file says. Where another element fits (a button, a link), change the tag by hand.`;
  [work.contract, work.dirty, work.written] = [contract, true, { file: made.file, ...(made.sheet === undefined ? {} : { sheet: made.sheet }), undo: made.undo, before: work.contract!, said: [wrote, ...beside("wrote"), ...made.left, ...lost] }];
  // What the contract took in that look is taken as in any round: noted as passed on, with what the look said of the set's layers.
  [work.base, work.left] = [{ ...work.base, relayed: { ...work.base.relayed, ...e.relays } }, e.left ?? work.left];
  delete work.unread.code;
  work.did.push(wrote, ...beside("wrote"));
  work.notes.push(...made.left, ...lost);
  return made.project;
}

/**
 * The stylesheet of a component the tool has just written (0040). Every declaration the contract gives is tried in memory: the component is
 * rendered with them, and a declaration is kept only if the reader reads back exactly the contract's value in every combination and state
 * where that rule gives the value. What went may have held something up, so the rest is rendered again, until a round takes nothing away.
 * Only then is the file written, with every declaration a render proved. Hands back the project, which changes when the component cannot
 * stand with its stylesheet and both files go again.
 */
/** Takes a component the tool has just written away again, with its stylesheet and its binding, and says why. Hands back the project without it. */
function unwrite(config: Config, work: Work, why: string): Project {
  const { said } = work.written!;
  work.written!.undo();
  [work.contract, work.written, work.dirty, work.code, work.raw, work.noLook] = [work.written!.before, undefined, false, null, null, undefined];
  // Every line the run made about the component goes with it, but for the one that says why. They were kept apart for this, not found by their words.
  work.did = work.did.filter((line) => !said.includes(line));
  work.notes = [...work.notes.filter((note) => !said.includes(note)), `No component is written for it: ${why}.`];
  // The contract names no component again, and code is read as that: the report then counts as a run that writes nothing does.
  const project = loadProject(config.root, config.code.tsconfig);
  readCode(config, project, work);
  return project;
}
/**
 * A new component is written only in a run that read its look: its stylesheet is written in that run and no other, so a component whose
 * look did not come back could never be finished. Where no rendering came back, nothing of it stays, and the report gives the true reason:
 * the component's own (it does not build, or throws on the page: the template), or the reader's (no browser, or none that answers in time, too many mounts).
 */
function unrendered(work: Work): string | undefined {
  if (work.raw) return undefined;
  const sheet = work.written!.sheet;
  if (work.unbuilt && !/did not answer within/.test(work.noLook ?? "")) return sheet === undefined ? `it does not render (${work.noLook})` : `it does not render with its stylesheet (${work.noLook}). The template has to import ${sheet} as \`styles\``;
  return `how it looks in code was not read (${work.noLook}), and a new component is written only in a run that reads its look. A run that can read it writes the component`;
}
async function styleNew(config: Config, project: Project, render: Render, work: Work, again: (raw: RawLook | null) => Evaluation): Promise<Project> {
  const { sheet } = work.written!;
  const fail = (why: string): Project => unwrite(config, work, why);
  // A trial stands in for the stylesheet by its path. Where the component does not load that file, no trial would be rendered at all.
  if (!work.sheets?.includes(sheet!)) return fail(`its stylesheet, ${sheet}, is not among the stylesheets it loads (${work.sheets?.join(", ") || "none"}), so nothing could be tried. The template has to import ${sheet} as \`styles\``);
  // The proof is made against the one contract the component was written from: the contract as this run leaves it (0048).
  const [contract, name] = [work.contract!, work.contract!.bindings.code!.export];
  const [space, job] = [spaceOf(contract), jobOf(config, work)];
  /** Why a trial could not be rendered. Then nothing was proved, and nothing is written from it. */
  let broke: string | undefined;
  /** What code reads and what the contract says, for every value of the look, with one rendering: the decisions also hold the states, which are no value written. What the contract
   * leaves unsaid (`open`) is at rest, where its field has such a value: nothing else had a say in a component that is written from it (0454). Where code hides a part it is no side (0419, 0551). */
  const facts = (raw: RawLook | null) => new Map(again(raw).decisions.flatMap(({ address, values: { code, contract: its }, cant }) => ((at) => (at && (code ?? cant.code) !== undefined ? [[address, [code, its ?? (code === undefined ? undefined : RESTING[at.field]), its === undefined] as const] as const] : []))(lookParts(address))));
  const read = async (kept: Declared[]) => {
    const got = (await render({ ...renderOptions(config), sheets: { [job.key]: { [sheet!]: sheetText(name, kept) } } }, [job])).get(job.key);
    if (!got || !("look" in got)) broke ??= got?.error ?? "the reader gave no answer";
    return facts(got && "look" in got ? got.look : null);
  };
  const wrong = (readings: ReturnType<typeof facts>) => [...readings].filter(([, [code, said]]) => said !== undefined && code !== said);
  // The bare component is the one that was just read: its stylesheet has no declarations yet. No browser is started for it again.
  const bare = facts(work.raw);
  const make = (firm: Set<string>, loud: Set<string>) => declarationsOf(contract, config.code.disabledProp, { root: config.root, sheet: sheet! }, othersOf(config, work).contracts, firm, loud);
  let said = [new Set<string>(), new Set<string>()] as [Set<string>, Set<string>];
  let kept = make(...said);
  let now = await read(kept);
  // A size that did not come out is said once more so that nothing around the part moves it (0423). What is at rest in the contract and a rule of the project's
  // own gives the part is said as at rest (0454): `:focus { outline: … }` reaches any element. Each is kept where it leaves less wrong.
  for (const more of [() => [wrong(now).filter(([address]) => /^(width|height)$/.test(lookParts(address)!.field)), []], () => [[], wrong(now).filter(([address, [code, its]]) => code !== undefined && its === RESTING[lookParts(address)!.field])]]) {
    const next = more().map((some, i) => new Set([...said[i]!, ...some.map(([address]) => ((at) => `${at.part} ${at.field}`)(lookParts(address)!))])) as typeof said;
    const held = broke === undefined && next.some((one, i) => one.size > said[i]!.size) ? make(...next) : kept;
    if (sheetText(name, held) !== sheetText(name, kept)) ((after) => broke === undefined && wrong(after).length < wrong(now).length && ([kept, now, said] = [held, after, next]))(await read(held));
  }
  // A declaration that gives the contract's value in no combination proves nothing, and is not kept. One that gives it in some is: the others are By hand lines.
  // How an outline is drawn goes with how wide it is: by itself it is one as wide as the browser likes (0555).
  const right = (cell: Declared["cells"][number], part: string, field: string): boolean => (([code, said]: readonly unknown[]) => code !== undefined && code === said && (!/^outline-(style|color)$/.test(field) || right(cell, part, "outline-width")))(now.get(lookAddr(cell, part, field)) ?? []);
  for (let round = 0; broke === undefined && round < MOST_ROUNDS; round++) {
    const next = kept.filter((one) => one.rule === -2 || one.cells.some((cell) => one.says.some(([part, field]) => right(cell, part, field))));
    if (next.length === kept.length) break;
    [kept, now] = [next, await read(next)];
  }
  // A trial that could not be rendered is said as that, never as values that did not read back. The stylesheet stays without declarations.
  if (broke !== undefined) return work.notes.push(`${sheet}: a trial of it could not be rendered (${broke}), so no declaration was written. The component's whole look is left By hand.`), project;
  // What the stylesheet changed: a value that agreed in the bare component and does not with it. It is a By hand line like any other,
  // and named apart here, once, so that nobody takes it for something code had before.
  const changed = new Map<string, string[]>();
  for (const [address, [code, said, open]] of bare) {
    const [after, at] = [now.get(address)?.[0], lookParts(address)!];
    // One nothing is said of any more is of a part the stylesheet hides, as the contract does (0419).
    if (open || code === undefined || code !== said || after === said || !now.has(address)) continue;
    const what = `${at.field} of ${at.part}: without the stylesheet it read ${code}, as the contract says, and with it it reads ${after ?? "something the tool cannot compare"}`;
    changed.set(what, [...(changed.get(what) ?? []), at.cell]);
  }
  const harmed = [...changed.values()].flat().length;
  const wrote = [...now].filter(([address, [code, said, open]]) => !open && code === said && bare.get(address)?.[0] !== said).length, off = wrong(now).filter(([, [code]]) => code !== undefined);
  // What the contract leaves unsaid and the component shows all the same is no By hand line: the contract takes it from code. So it is named here (0454).
  const more = off.filter(([, [, , open]]) => open), named = [...new Set(more.map(([address]) => ((at) => `${at.field} of ${at.part}`)(lookParts(address)!)))].join(", ");
  const taken = more.length ? `. The component also shows ${more.length === 1 ? "1 value that the contract does not ask for, and the contract takes it" : `${more.length} values that the contract does not ask for, and the contract takes them`} from code: ${named}` : "";
  writeFileSync(path.join(config.root, sheet!), sheetText(name, kept));
  const lines = [`wrote ${sheet}: ${wrote} ${wrote === 1 ? "value" : "values"} of the look written from the contract, each read back from a render; ${off.length - more.length} left By hand${harmed ? `, ${harmed} of them changed by the stylesheet itself` : ""}${taken}`, ...[...changed].map(([what, where]) => `${sheet} changed ${what} (${cover(where, space)}). It is left By hand, like the rest.`)];
  work.did.push(lines[0]!);
  work.notes.push(...lines.slice(1));
  work.written!.said.push(...lines);
  return project;
}

/** The files that a set of swaps changes, as they then read: the files themselves, and the stylesheets with what the project's build has yet to make (0173). */
const textsWith = (texts: Map<string, string>, places: ScriptPlace[]): Record<string, string> => {
  const all = places.flatMap((place) => [place, ...(place.rules ?? [])]);
  return Object.fromEntries([...texts].flatMap(([file, text]) => ((here) => (here.length ? [[file, withSwaps(text, here)] as const] : []))(all.filter((place) => place.file === file))));
};

/** How many places one component's swaps are tried at in one run. Each trial renders the whole component once more. */
const MOST_TRIALS = 8;
/** How many words are tried in the place of one class (0173). */
const MOST_CHOICES = 5;
/** How many changes may say again what another change moved, and how many mounts the ways to say a line may render at once, where that is more than MOST_TRIALS of them (0529). */
const [MOST_AGAIN, MOST_MOUNTS] = [3, 3000];
/** How many times a new stylesheet is rendered again after declarations went. */
const MOST_ROUNDS = 7;

/**
 * The token swaps code is asked for, where a render proves them (0037). Each place where a stylesheet of the component's own uses the old
 * token is tried by itself: the stylesheet with that one token changed, in memory, and the whole component rendered again. The places that
 * pass are tried together. Nothing is written here. `again`: the evaluation as it comes out with another rendering, held against the contract as
 * this run leaves it (0048): where code says a look in two words (0211), the one it is asked for counts (0489).
 * A place that could not be judged is named in the work's notes: one whose trial moved nothing that is rendered, and all of them where there
 * are too many to try. A place whose trial moved something unasked is left without a word: it is not the place that was meant.
 */
/** The tokens a value names that the component's page has not. */
const lacks = (work: Work, value: string) => tokensIn(value).filter((id) => !(id in work.raw!.tokens));
/** What a person is to do about a token that is declared for part of the page alone, where core says that it is to be added first (0483). */
const byHand = (config: Config, work: Work, text: string) => text.replace(/Code has no token \{([^}]+)\}( \(.*? in Figma\))?: add it first/g, (said, id: string, worth = "") => ((at) => (at ? `{${id}} is no token of the page: it is declared for part of it alone (${at}). Declare it at the page's root in place of that line${worth}, or give its variable another name in Figma` : said))(apart(config, work.sheets ?? [], id)));
/** What an element hands down to what is in it. */
const HANDED = /^(color|font-|line-height|letter-spacing|text-align|text-transform)/;
type Said = Put | Worded | Styled;
type Ask = { one: LineWanted; ways: Said[][]; at: string[] };
async function provenSwaps(config: Config, project: Project, render: Render, work: Work, ahead: Record<string, string>, again: (raw: RawLook) => Evaluation): Promise<Work["swaps"]> {
  if (!linesWanted(work.evaluation!).asked.length || !work.code || !work.sheets || !work.raw) return undefined;
  // Both values as a stylesheet says them (0088). One that no stylesheet can say for all the fields it is asked on is not tried, nor one that names a token code has not (0483).
  const [before, read] = [again(work.raw), (file: string) => ahead[file] ?? readFileSync(path.join(config.root, file), "utf8")];
  const swaps = swapsWanted(before).filter(({ to }) => !lacks(work, to).length), said = ({ from, to, fields }: (typeof swaps)[number]) => ((has, wins) => (has === undefined || wins === undefined ? [] : [{ from: has, to: wins, fields }]))(written(fields, from), written(fields, to));
  const pairs = swaps.flatMap(said);
  const { asked: every, has, was } = linesWanted(before);
  const asked = every.filter(([, value]) => !lacks(work, value).length);
  if (!(pairs.length || asked.length)) return undefined;
  const { own: ours, others } = ownSheets(project, work.sheets, work.contract!.bindings.code!.file, work.contract!.bindings.code!.export, config.code.sheet);
  const own = ours.filter((file) => ((why) => !why || !others.set(file, `it ${why}, so its source is to be changed`))(shut(config, file, read(file))));
  const texts = new Map(own.map((file) => [file, read(file)]));
  // A script's places are the component's own too (0173): a value in it, or a class of the page's stylesheets. What a class can become comes in an order, and each is tried after the ones before it failed.
  const parts = ownScripts(project, work.scripts ?? [], work.contract!.bindings.code!.file, work.contract!.bindings.code!.export);
  const page = new Map([...config.code.styles, ...work.sheets].map((file) => [file, read(file)]));
  const classes = [...page].reduce((all, [file, text]) => classesOf(file, text, all), classesOf("", ""));
  const [agreed, idOf] = [agreedTokens(config).tokens, (token: string) => token.slice(2).replace(/\\(.)/g, "$1")];
  const worth = (token: string) => work.raw?.tokens[idOf(token)]?.resolved ?? ((then) => then && (cssValue("color", then) ?? then))(agreed[idOf(token)]?.[FIRST_MODE]);
  for (const file of [...parts.keys(), ...page.keys()]) texts.set(file, page.get(file) ?? readFileSync(path.join(config.root, file), "utf8"));
  const choices = new Map<string, ScriptPlace[]>();
  const spot = (place: ScriptPlace) => `${place.file} ${place.word ?? place.at}`;
  /** The places for some values where none was found before, each with the first of what can stand there. */
  const find = (some: typeof pairs): ScriptPlace[] => {
    const known = new Set(choices.keys());
    const all = [...own.flatMap((file) => some.flatMap((pair) => placesOf(file, texts.get(file)!, pair.from, pair.to, pair.fields))), ...[...parts].flatMap(([file, within]) => some.flatMap((pair) => placesIn(file, texts.get(file)!, within, pair, classes, worth, config.code.classes)))];
    for (const place of all) if (!known.has(spot(place))) choices.set(spot(place), [...(choices.get(spot(place)) ?? []), place]);
    return [...choices].flatMap(([at, [first]]) => (known.has(at) ? [] : [first!]));
  };
  const places = find(pairs);
  // Of shadows and gradients it is the colors and the lengths that are changed (0587). Several in one declaration give what is asked only together.
  const pieces = find(swaps.flatMap((one) => (said(one).length ? [] : piecesOf(one.from, one.to).map((pair) => ({ ...pair, fields: one.fields })))));
  const [start, lists] = [({ file, at }: ScriptPlace) => `${file} ${Math.max(...["{", ";", "}"].map((end) => texts.get(file)!.lastIndexOf(end, at - 1)))}`, [] as ScriptPlace[][]];
  if (places.length + pieces.length <= MOST_TRIALS) places.push(...pieces), lists.push(...[...new Set(pieces.map(start))].map((key) => pieces.filter((place) => start(place) === key)).filter((all) => all.length > 1));
  // A gap, and the room in a box made for a margin, can be what margins give (0486). They are tried where the other places leave room for them, and those that are alike together as well.
  const margins = find(pairs.flatMap((pair) => (pair.fields.some((field) => /gap$|^padding/.test(field)) ? [{ ...pair, fields: ["margin"] }] : [])));
  if (!places.length || places.length + margins.length <= MOST_TRIALS) places.push(...margins);
  const note = (line: string) => void (work.notes.includes(line) || work.notes.push(line));
  // A stylesheet that is not this component's alone styles something the trial does not render. Nothing is tried there, and the report says why.
  // More than three files for one value, or values in one file, are one line (0261): a library's resting values and token files.
  const hits = pairs.flatMap(({ from, fields }) => [...others].flatMap(([file, why]) => ((lines) => (lines.length ? [{ from: named(from), file, why, lines }] : []))(placesOf(file, read(file), from, from, fields).map((place) => place.line)))).filter((one, at, all) => all.findIndex((other) => other.from === one.from && other.file === one.file) === at);
  const wide = (from: string) => hits.filter((one) => one.from === from).length > 3;
  for (const { from, file, why, lines } of hits) {
    const [files, values] = [hits.filter((one) => one.from === from), hits.filter((one) => one.file === file && !wide(one.from))];
    if (wide(from)) note(`${from} is in ${files.length} stylesheets that are not this component's alone, among them ${files.slice(0, 3).map((one) => one.file).join(", ")}. Nothing was tried there.`);
    else if (values.length > 3) note(`${file} uses ${values.length} of the values asked for, among them ${values.slice(0, 3).map((one) => one.from).join(", ")}, and it is not this component's alone: ${why}. Nothing was tried there.`);
    else note(`${file} uses ${from} on ${lines.length === 1 ? "line" : "lines"} ${lines.join(", ")}, and it is not this component's alone: ${why}. Nothing was tried there.`);
  }
  // Said at the end, where a line of its own (0241) did not do without them.
  const crowded: string[] = [];
  if (places.length > MOST_TRIALS) {
    for (const file of parts.keys()) if (places.some((place) => place.file === file)) crowded.push(`${file} has ${places.filter((place) => place.file === file).length} places where a value asked for could stand, more than the ${MOST_TRIALS} the tool tries for one component in one run, so none was tried.`);
    for (const [file] of texts) for (const { from } of pairs) {
      const lines = places.filter((place) => place.file === file && place.was === inUnit(place.was, named(from), named(from))).map((place) => place.line);
      if (lines.length) crowded.push(`${file} still uses ${named(from)} on ${lines.length === 1 ? "line" : "lines"} ${lines.join(", ")}: with ${places.length} places to try, more than the ${MOST_TRIALS} the tool tries for one component in one run, none was tried.`);
    }
  }
  if (places.length > MOST_TRIALS) places.length = 0;
  const line = (e: Evaluation, at: ReturnType<typeof lookParts>) => at && e.seen?.get(at.cell)?.parts.get(at.part)?.styles[CUT + at.field];
  // A trial is rendered at the widths the look it is held against was rendered at (0050).
  const job = jobOf(config, work, before.contract);
  const trial = async (sets: ScriptPlace[][]): Promise<(Evaluation | undefined)[]> => {
    // A build leaves out a token that no class of the page takes any more, and brings it back with one that does (0534): here at its last agreed value.
    for (const rule of sets.flat().flatMap((place) => place.rules ?? [])) for (const token of rule.to.match(/(?<=var\()--(?:[\w-]|\\.)+(?=\))/g) ?? [])
      if (!work.raw?.tokens[idOf(token)] && worth(token) !== undefined && !rule.to.includes(`:root{${token}:`)) rule.to += `:root{${token}:${worth(token)}}`;
    const jobs = sets.map((_, n) => ({ ...job, key: `${job.key}#${n}` }));
    const sheets = Object.fromEntries(sets.map((set, n) => [jobs[n]!.key, textsWith(texts, set)]));
    const rendered = await render({ ...renderOptions(config), sheets }, jobs);
    return jobs.map(({ key }) => {
      const got = rendered.get(key);
      const e = got && "look" in got ? again(got.look) : undefined;
      // A line that states another width than it did, and was not asked to, has moved, though a browser cuts both to one (0489).
      return e && { ...e, decisions: e.decisions.map((d) => ((at) => ((now) => (now && ![line(before, at), has(d.address)].includes(now) ? { ...d, values: { ...d.values, code: now } } : d))(line(e, at)))(lookParts(d.address))) };
    });
  };
  const sets = [...places.map((place) => [place]), ...(places.length ? lists : []), ...(margins.length > 1 && places.includes(margins[0]!) ? [margins] : [])];
  const alone = sets.length ? await trial(sets) : [];
  const moves = (after: Evaluation | undefined) => (after && proves(before, after)) || undefined;
  for (let turn = 1; turn < MOST_CHOICES; turn++) {
    const next = sets.flatMap((set, n) => ((some) => (some.some((one, k) => one !== set[k]) && !moves(alone[n])?.length ? [{ n, some }] : []))(set.map((place) => choices.get(spot(place))?.[turn] ?? place)));
    const after = next.length ? await trial(next.map(({ some }) => some)) : [];
    next.forEach(({ n, some }, k) => moves(after[k])?.length && ([sets[n], alone[n]] = [some, after[k]]));
  }
  const passed = sets.flatMap((set, n) => (moves(alone[n])?.length ? [{ set, after: alone[n]! }] : []));
  const whole = [...new Map(passed.flatMap(({ set }) => set).map((place) => [spot(place), place])).values()];
  const all = passed.length > 1 ? (await trial([whole]))[0] : undefined;
  // Where the places that pass by themselves do not pass together, only the first is taken.
  let [taken, after] = moves(all)?.length ? [whole, all!] : passed.length ? [passed[0]!.set, passed[0]!.after] : [[], undefined];
  /** Where a margin gives room that is asked for as a gap or a padding, by what its trial moved (0531): there a line of its own is that margin, on the part that has it. */
  const rooms = sets.flatMap(([place], n) => (margins.includes(place!) && alone[n] ? ((hit) => [...hit.moved, ...hit.astray.flatMap((one) => (one.asked ? [one.at] : []))])(judged(before, alone[n]!)) : []).map((at) => ({ place: place!, ...lookParts(at)! })));
  const roomsFor = (one: LineWanted, field: string) => [...new Map(rooms.filter((room) => room.part === one.part && room.field === field).map((room) => [room.place, room])).values()];
  /** A margin's declaration with one length changed for another, or what its class says. None: it stands in an object of a script. */
  const marginAt = (place: ScriptPlace, from: string, to: string): [string, string][] => {
    if (classes.has(place.from)) return (solely(classes.get(place.from)!, worth) ?? "").split(" ").filter(Boolean).map((name) => [name, to]);
    const hit = [...texts.get(place.file)!.matchAll(DECLARED)].find((one) => one.index <= place.at && place.at < one.index + one[0].length), text = `${hit?.[0]};`;
    return placesOf(place.file, text, from, to, ["margin"]).filter((one) => one.at === place.at - hit!.index).slice(0, 1).map((one) => [hit![1]!, withSwaps(text, [one]).slice(hit![1]!.length + hit![2]!.length, -1).trim()]);
  };
  // What no value changed for another gives is tried as a line of its own (0241): all of it in one trial, then each change by itself, each way it can be said.
  const done = new Set(after ? moves(after) : []);
  const sheets = new Map(own.map((file) => [file, texts.get(file)!]));
  const words = textsOf(parts, texts, classes);
  const blocks = blocksOf(parts, texts);
  /** What stands in rem where a value asked for could: a line of its own says it so as well (0486). */
  const rems = [...choices.values()].flat().flatMap(({ from }) => from.match(/calc\([^()]*rem[^()]*\)|-?[\d.]+rem/g) ?? []);
  const marks = Object.fromEntries(Object.entries(config.code.states).map(([state, names]) => [state, `[${names.trim().split(/[\s,]+/)[0]}]`]));
  const left = linesOf(asked.filter(([at]) => !done.has(at)));
  const addrOf = (cell: string, part: string, field: string) => addr("look", ...parted(cell), part, field);
  /** One field as declarations, with what else they take on this element (0533): a part that is shown has the word it is displayed by elsewhere, a size counts in the padding and the border as the contract's does, and along its box a part stops growing, or grows. */
  const saidOf = (one: LineWanted, field: string): [string, string][] => {
    const [value, parts, lines] = [one.set[field]!, elements.get(one.cells[0]!)?.parts, lineFor(field, one.set[field]!, (one.at[field] ?? []).every((at) => [undefined, RESTING[field]].includes(was(at) as string | undefined)))];
    if (field === "display" && value === RESTING.display) return [...elements.values()].map((other) => other.parts.get(one.part)?.styles.display).filter((word) => word && word !== "none").slice(0, 1).map((word) => ["display", word!]);
    // Held to the middle it is half of its box in and half of its own size back, as a new stylesheet says it. From there both go, also where a wider rule brought them (0529).
    const its = (side: string, cell = one.cells[0]!) => [has, was].map((of) => of(addrOf(cell, one.part, side)));
    const mids = ["left", "top"].filter((side) => one.set[side] !== undefined && (its(side).includes("center") || (its(side)[0] === its(side)[1] && [...elements.keys()].some((cell) => its(side, cell)[0] === "center"))));
    const back = ["left", "top"].map((side) => (its(side)[0] === "center" ? "-50%" : "0")).join(" ");
    if (mids.includes(field) && (value === "center" || lines.length)) return [[field, value === "center" ? "50%" : lines[0]![1]], ...(field !== mids[0] ? [] : [(back !== "0 0" ? ["translate", back] : [its(field)[1] === "center" && (parts?.get(one.part)?.styles.translate ?? "none") === "none" ? "transform" : "translate", "none"]) as [string, string]])];
    const [node, sides] = [parts?.get(one.part), field === "width" ? ["left", "right"] : field === "height" ? ["top", "bottom"] : []];
    if (!node || !sides.length || !lines.length) return lines;
    const box = holder(parts!, node)?.styles, flex = /flex$/.test(box?.display ?? ""), along = flex && /^row/.test(box!["flex-direction"]!) === (field === "width");
    if (flex && value === "fill") return along ? [["flex", "1"]] : [["align-self", "stretch"], [field, "auto"]];
    const inside = node.styles["box-sizing"] === "content-box" && sides.some((side) => [`padding-${side}`, `border-${side}-width`].some((name) => !/^0(px)?$/.test(one.set[name] ?? node.styles[name]!)));
    return [...lines, ...(along && Number(node.styles["flex-grow"]) > 0 ? [["flex", "none"] as [string, string]] : flex && !along && value === "hug" && node.styles["align-self"] === "stretch" ? [["align-self", "auto"] as [string, string]] : []), ...(inside && value !== "hug" ? [["box-sizing", "border-box"] as [string, string]] : [])];
  };
  /** The elements of each combination. What a stylesheet puts into one is met on that one, as its end (0532): also where it shows nowhere, and no reading has it. */
  const elements = before.seen ?? new Map() as NonNullable<Evaluation["seen"]>;
  const holder = (parts: Map<string, RawNode>, at: RawNode): RawNode | undefined => ((up) => (up?.tag === "margin" ? holder(parts, up) : up))([...parts.values()].find((one) => one.children.includes(at)));
  const END = /^::(before|after|placeholder)$/, ends = partsOf(before.contract.anatomy, "code").filter(({ name, part }) => END.test(part.bindings?.code?.selector ?? "") && ![...elements.values()].some(({ parts }) => parts.has(name)));
  const seen: Seen = new Map([...elements].map(([cell, one]) => [cell, { ...one, parts: new Map([...ends.flatMap(({ name, part, parent }) => ((at) => (at ? [[name, { ...at, end: part.bindings!.code!.selector! }] as const] : []))(one.parts.get(parent ?? "root"))), ...[...one.parts].map(([name, at]) => [name, END.test(at.tag) ? { ...(holder(one.parts, at) ?? at), end: at.tag } : at] as const)]) }]));
  /** `alone`: in no other combination, also where the value is the same there. */
  const waysTo = (one: LineWanted, alone = false): Ask => {
    const lines = Object.keys(one.set).map((field) => [field, saidOf(one, field)] as const).filter(([, said]) => said.length);
    const set = lines.length ? Object.fromEntries(lines.map(([field]) => [field, one.set[field]!])) : one.set;
    const inRem = (field: string, value: string) => ((from) => rems.flatMap((word) => inUnit(word, `${from}`, value) ?? []))(was(one.at[field]?.[0] ?? ""))[0] ?? value;
    const [plain, said] = [(_: string, value: string) => value, inRem].map((unit) => shorter([...lines.flatMap(([field, some]) => some.map(([name, value]): [string, string] => [name, unit(field, value)]))])) as [[string, string][], [string, string][]];
    const waysAt = (part: string, room?: [string, string][], of?: Place): Said[][] => {
      const [at, its]: [LineWanted, (cell: string, part: string, field: string) => string | undefined] = [{ ...one, set, part }, (cell, _, field) => (alone && !one.cells.includes(cell) ? "" : has(addrOf(cell, one.part, field)))];
      return (room ? [room] : [said, ...(said.some(([, value], n) => value !== plain[n]![1]) ? [plain] : [])]).flatMap((some) => [...(sheets.size ? waysFor(at, some, sheets, seen, its, marks, of) : []), ...(words.length ? wordsFor(at, some, words, classes, seen, its, worth, config.code.classes, of) : []), ...(some.length && !of ? blocksFor(at, some, blocks, seen) : [])]);
    };
    const [field] = Object.keys(set), css = [was(one.at[field!]?.[0] ?? ""), set[field!]].map((value) => (typeof value === "string" ? written([field!], value) : undefined)), mine = (node: RawNode | undefined, at: RawNode | undefined) => node && at?.children.includes(node), beside = () => [...new Set([...elements.values()].flatMap(({ parts }) => ((it) => [...parts].flatMap(([name, node]) => (mine(node, it) || [...parts.values()].some((up) => mine(it, up) && mine(node, up)) ? [name] : [])))(parts.get(one.part))))];
    // Each margin that gives it, on a part in this one or beside it, and all of them together first.
    const spaced = css.every((value) => value !== undefined) ? roomsFor(one, field!).map(({ place }) => ((lines) => (lines.length ? beside().flatMap((part) => waysAt(part, lines, place)) : []))(marginAt(place, css[0]!, css[1]!))).filter((ways) => ways.length) : [];
    // Words with no class of their own take what is handed down to them from the component's own element. A new option's do first where its siblings' rules say it there (0487).
    const alike = (way: Said[]) => way.some((put) => "like" in put && put.like);
    const ways = [...(spaced.length > 1 ? [spaced.flatMap(([first]) => first!)] : []), ...spaced.flat(), ...waysAt(one.part), ...(one.part !== "root" && Object.keys(set).every((field) => HANDED.test(field)) ? waysAt("root") : [])].sort((a, b) => Number(alike(b)) - Number(alike(a)));
    return { one, ways, at: Object.keys(set).flatMap((field) => one.at[field] ?? []) };
  };
  // What no line has to say (hug, a part that is shown again) is asked for by itself: there a rule can stop saying the other (0530). So is each room that a margin gives (0531), and what there are no words for.
  const kind = (one: LineWanted, field: string) => (roomsFor(one, field).length || OPEN.test(one.set[field]!) || !saidOf(one, field).length ? field : "said");
  const asks = left.flatMap((one) => [...new Set(Object.keys(one.set).map((field) => kind(one, field)))].map((by) => waysTo({ ...one, set: Object.fromEntries(Object.entries(one.set).filter(([field]) => kind(one, field) === by)) })));
  const meet = (one: Place, other: Place) => one.file === other.file && one.at < other.at + other.from.length && other.at < one.at + one.from.length;
  const placed = (puts: Said[]) => [...placesFor(puts.filter((put): put is Put => "lines" in put)), ...wordPlaces(puts.filter((put): put is Worded => "text" in put)), ...stylePlaces(puts.filter((put): put is Styled => "block" in put))];
  /** What each trial gave. None is rendered twice, and of many the first are. */
  const given = new Map<string, Evaluation | undefined>();
  const tries = async (sets: { puts: Said[]; at: string[] }[]) => {
    const some = sets.map(({ puts, at }) => ((places) => ({ at, places, key: JSON.stringify(places), clear: !places.some((place) => taken.some((other) => meet(place, other))) }))(placed(puts)));
    const news = [...new Map(some.flatMap(({ key, places, clear }) => (clear && !given.has(key) ? [[key, places] as const] : [])))].slice(0, Math.max(MOST_TRIALS, Math.floor(MOST_MOUNTS / (before.seen?.size || 1))));
    (news.length ? await trial(news.map(([, places]) => [...taken, ...places])) : []).forEach((after, n) => given.set(news[n]![0], after));
    return some.map(({ places, at, key }) => ({ places, tried: given.has(key), after: given.get(key), right: ((moved) => moved !== undefined && at.every((one) => moved.includes(one)))(moves(given.get(key))) }));
  };
  const both = (some: { puts: Said[]; at: string[] }[]) => ({ puts: some.flatMap((one) => one.puts), at: some.flatMap((one) => one.at) });
  /** What a trial moved that it should not have, and what it was asked to move and left standing. */
  const offIn = (ask: number, after: Evaluation | undefined): ReturnType<typeof judged>["astray"] => {
    const { moved, astray } = after ? judged(before, after) : { moved: asks[ask]!.at, astray: [] };
    return [...astray, ...asks[ask]!.at.filter((at) => !moved.includes(at) && !astray.some((one) => one.at === at)).map((at) => ((had) => ({ at, asked: true, was: had, now: had }))(was(at) as string | undefined))];
  };
  const nameOf = (ask: number) => `${[...new Set(shorter(Object.entries(asks[ask]!.one.set)).map(([field]) => field))].join(", ")} of ${asks[ask]!.one.part}`;
  /** What is left says what stood in its way. */
  const why = (ask: number, off?: ReturnType<typeof judged>["astray"][number]) => {
    const [{ one }, name, it] = [asks[ask]!, nameOf(ask), off && lookParts(off.at)];
    const odd = Object.values(one.set).flatMap(tokensIn).find((id) => !propertyOf(id));
    if (odd !== undefined) return note(`${name} was not written: the token's name, ${odd}, has a blank, a quote, a semicolon or a backslash in it, and the tool writes no such name into a stylesheet. Give its variable another one under figma.variables in dsc.config.json.`);
    for (const { place } of roomsFor(one, Object.keys(one.set)[0]!)) note(`${place.file} gives the ${name} with a margin on line ${place.line}.`);
    if (!Object.keys(one.set).some((field) => saidOf(one, field).length) && !off) return note(`${name} was not written: ${one.set.display ? "no rule and no class of the component's own hides it there, so its script may leave it out" : /url\(/.test(Object.values(one.set)[0]!) ? "sync writes no picture into styles that exist" : "sync does not write this field in styles that exist"}. Change it by hand.`);
    if (!off || (!off.asked && it?.part === one.part && it.field in one.set)) return note(`${name} was not written: no rule, no class and no block of styles in the component's own files can say it for just these combinations.`);
    note(`${name} was tried in the component's own files and not written: ${off.asked ? `it comes out as ${off.now ?? "nothing that can be read"}` : `it would also change ${it ? `${it.field} of ${it.part}` : subject(off.at)} from ${off.was ?? "what it is"} to ${off.now ?? "nothing that can be read"}`}.`);
  };
  if (left.length && !sheets.size && !words.length && !blocks.length && !others.size) note("it has no stylesheet and no class of its own that a new line could go into.");
  const can = asks.flatMap(({ ways, at }, ask) => (ways.length ? [{ ask, ways, at }] : []));
  // A part that hugs or fills again can come of itself with what else is asked (0528): then it needs no line. The fewest lines that do it are taken.
  const loose = can.filter(({ ask }) => /^(hug|fill)$/.test(Object.values(asks[ask]!.one.set)[0]!));
  const lots = [can, can.filter((one) => !loose.includes(one)), ...(loose.length > 1 ? loose : []).map((one) => can.filter((other) => other !== one))].filter((some, n) => some.length && (!n || some.length < can.length));
  const firsts = await tries(lots.map((some) => ({ puts: some.flatMap(({ ways }) => ways[0]!), at: can.flatMap(({ at }) => at) })));
  let added = firsts.filter(({ right }) => right).sort((a, b) => a.places.length - b.places.length)[0] ?? firsts[0];
  if (added && !added.right) {
    // The first way of each before the second of any.
    const each = can.flatMap(({ ask, ways, at }) => ways.map((puts, n) => ({ puts, at, ask, n })).slice(can.length > 1 ? 0 : 1)).sort((a, b) => a.n - b.n);
    const got = [...(can.length > 1 ? [] : [{ ...added, puts: can[0]!.ways[0]!, at: can[0]!.at, ask: can[0]!.ask }]), ...(await tries(each)).map((one, n) => ({ ...one, ...each[n]! }))];
    // Once more (0244): what moved along with it on the same part is said as it was. Where it came out another way it is said for those alone, and where a rule for more
    // combinations moved it, what they are to have is said again there (0529). The trial that moved the least else comes first.
    const held = can.flatMap(({ ask }) => {
      const [one, mine, sets] = [asks[ask]!.one, got.filter((other) => other.ask === ask), [] as { puts: Said[]; at: string[]; ask: number; n: number }[]];
      const own = (part: string, cell: string) => part === one.part && one.cells.includes(cell);
      const offs = mine.some(({ right }) => right) ? [] : mine.filter(({ after }) => after).map((tried) => ({ tried, off: offIn(ask, tried.after).flatMap((it) => ((at) => (at ? [{ ...at, ...it }] : []))(lookParts(it.at))) })).filter(({ off }) => off.length && asks[ask]!.at.some((at) => off.every((it) => it.at !== at)));
      const wrongs = ({ off }: (typeof offs)[number]) => off.filter(({ part, cell }) => !own(part, cell)).length * 1000 + off.filter(({ asked }) => asked).length;
      for (const { tried, off } of offs.sort((a, b) => wrongs(a) - wrongs(b))) {
        const along = [...new Set(off.filter(({ asked, part, cell }) => !asked && own(part, cell)).map(({ field }) => field))].map((field) => [field, one.cells.map((cell) => was(addrOf(cell, one.part, field)) ?? RESTING[field])] as const);
        const others = off.flatMap(({ at, asked, part, cell }) => (asked || !own(part, cell) ? [[at, has(at)] as const] : []));
        // What else moves somewhere else is not held (0244): a part that gets narrower keeps the share it says.
        if (along.some(([, all]) => typeof all[0] !== "string" || all.some((value) => value !== all[0])) || others.some(([, value]) => value === undefined) || off.some((at) => !own(at.part, at.cell) && !(at.field in one.set || along.some(([field]) => field === at.field)))) continue;
        const first = along.length ? waysTo({ ...one, set: { ...one.set, ...Object.fromEntries(along.map(([field, all]) => [field, all[0] as string])) } }).ways.slice(0, 4) : [tried.puts];
        const again = linesOf(others as [string, string][]).map((more) => waysTo(more, more.cells.every((cell) => own(more.part, cell))).ways);
        if (!first.length || again.length > MOST_AGAIN || again.some((ways) => !ways.length)) continue;
        // One rule that says it for several of them comes first: what a part hands down is said once.
        const serves = (way: Said[]) => again.filter((ways) => ways.some((other) => JSON.stringify(placed(other)) === JSON.stringify(placed(way)))).length;
        const best = again.length > 1 ? again.map((ways) => [...ways].sort((a, b) => serves(b) - serves(a))) : again;
        sets.push(...first.flatMap((puts, k) => [0, ...(best.some((ways) => ways.length > 1) ? [1] : [])].map((n) => ({ puts: [...puts, ...best.flatMap((ways) => ways[n] ?? ways[0]!)], at: asks[ask]!.at, ask, n: sets.length + k * 2 + n }))));
      }
      return sets;
    }).sort((a, b) => a.n - b.n);
    got.push(...(await tries(held)).map((one, n) => ({ ...one, ...held[n]! })));
    const right = can.flatMap(({ ask }) => got.filter((one) => one.ask === ask && one.right).slice(0, 1));
    added = right.length > 1 ? (await tries([both(right)]))[0]! : right[0];
    if (right.length > 1 && !added!.right) {
      // Where they do not pass all together, each joins those before it that do. The one that moved the most comes first, and with it what came by it: a part shown again brings its margin (0528).
      const much = (one: { after?: Evaluation | undefined }) => moves(one.after) ?? [];
      const [first, ...others] = right.sort((a, b) => much(b).length - much(a).length), kept = [(added = first!)];
      for (const one of others) if (!one.at.every((at) => much(added!).includes(at))) ((next) => next.right && (kept.push(one), (added = next)))((await tries([both([...kept, one])]))[0]!);
    }
    // Of what was tried, the one that came nearest is told.
    for (const { ask } of can) if (!got.some((one) => one.ask === ask && one.tried)) note(`${nameOf(ask)} was not tried: the other changes asked for took every trial of this run. It is tried once they are settled.`);
    else if (!right.some((one) => one.ask === ask)) why(ask, got.filter((other) => other.ask === ask && other.after).map(({ after }) => offIn(ask, after)).sort((a, b) => a.length - b.length)[0]?.sort((a, b) => Number(a.asked) - Number(b.asked))[0]);
  }
  if (added?.right) [taken, after] = [[...taken, ...added.places], added.after];
  // A trial that moved nothing proves nothing: the place may stand under a media query, in a state that is not forced, or in a rule that never wins. One that is
  // changed with something else after all is not left.
  places.forEach((place, n) => {
    const why = !alone[n] ? "the component did not render with it changed" : moves(alone[n])?.length === 0 ? `changing it alone changed nothing the tool renders (it may stand under a media query, in a state that is not forced, or in a rule that never wins)` : undefined;
    if (why && !classes.has(place.was) && !passed.some(({ set }) => set.includes(place)) && !taken.some((other) => meet(place, other))) note(`${place.file} still uses ${place.was} on line ${place.line}: ${why}, so it was not judged and is left as it is.`);
  });
  // One with no way can have come by itself with another.
  const came = new Set(after && moves(after));
  if (sheets.size || words.length || blocks.length) asks.forEach(({ ways, at }, ask) => ways.length || at.every((one) => came.has(one)) || why(ask));
  const rest = (after ?? before).edits.filter((edit) => edit.kind === "manual");
  if (rest.length) crowded.forEach(note);
  if (rest.length && !sheets.size && !words.length) [...others].forEach(([file, why]) => note(`${file} is not this component's alone: ${why}. No line was added there.`));
  if (rest.length && words.length && !config.code.classes && [...classes.keys()].some((name) => name.includes("["))) note("it is styled with classes, and the setup file does not say how a class says a value of one's own (code.classes, such as \"{name}-[{value}]\" for Tailwind), so no new class was tried.");
  if (rest.length && words.length && config.code.classes && !config.code.classes.includes("{property}")) note("code.classes in the setup file has no form for a class that says a property by its own name (\"[{property}:{value}]\" for Tailwind), so a word such as center, and a property the project has no class for, were not tried as a class.");
  return after || !asked.length ? { places: taken, moved: (after && moves(after)) ?? [], rest, texts } : undefined;
}

/** The font families the looks name outright, in code and in the contracts. Figma is asked which styles it has for them. */
/**
 * `figma.fonts` (0065): the family Figma draws for one of code's that it does not have. It is applied here alone, to what is sent to the
 * plugin (`asFigma`: a layer's family, and the variable made for a family's token) and to what comes back (`asCode`); core never sees the table.
 */
function swap<T>(data: T, table: Record<string, string>): T {
  // A token can be named as the property is (0306): what is not words under such a key is walked as any other.
  const one = (value: unknown): unknown => (typeof value === "string" ? (table[value] ?? value) : walk(value));
  const walk = (at: unknown): unknown => {
    if (Array.isArray(at)) return at.map(walk);
    if (typeof at !== "object" || at === null || Object.getPrototypeOf(at) !== Object.prototype) return at;
    const make = (at as { make?: { type?: string; value?: unknown } }).make;
    return Object.fromEntries(Object.entries(at).map(([key, value]) => [key, key === "fontFamily" || key === "font-family" ? one(value) : key === "make" && make?.type === "STRING" ? { ...make, value: one(make.value) } : walk(value)]));
  };
  return Object.keys(table).length ? (walk(data) as T) : data;
}
const asFigma = <T>(config: Config, data: T): T => swap(data, config.figma.fonts);
const backOf = (config: Config) => Object.fromEntries(Object.entries(config.figma.fonts).map(([from, to]) => [to, from]));
/** Read from Figma, the stand-in is the family it stands for, and that family has the stand-in's styles. */
function asCode<T extends { file: FigmaFile }>(config: Config, reply: T): T {
  const back = backOf(config);
  // Every family drawn as another has that one's styles: turned round, the table keeps one family for each stand-in (0402).
  const fonts = Object.fromEntries(Object.entries(config.figma.fonts).flatMap(([from, to]) => (reply.file.fonts[to] ? [[from, reply.file.fonts[to]]] : [])));
  // A family Figma is to draw as another, read from a variable, is no value code has (0268).
  const read = (value: string) => back[value] ?? (config.figma.fonts[value] && config.figma.fonts[value] !== value ? drawnAs(value, config.figma.fonts[value]) : value);
  const variables = reply.file.variables.map((one) => (one.modes && Object.keys(back).length ? { ...one, modes: one.modes.map((mode) => ({ ...mode, value: typeof mode.value === "string" ? read(mode.value) : mode.value })) } : one));
  return { ...swap(reply, back), file: { ...reply.file, variables, fonts: { ...reply.file.fonts, ...fonts } } };
}

function fontsOf(works: Work[]): string[] {
  const fonts = new Set<string>();
  for (const work of works) {
    for (const family of work.raw ? families(work.raw) : []) fonts.add(family);
    const rules = rulesOf(work.contract!);
    for (const sets of [rules.styles, ...rules.when.map((rule) => rule.set)]) {
      for (const family of Object.values(sets).map((fields) => fields["font-family"])) if (family && !isToken(family)) fonts.add(family);
    }
  }
  return [...fonts].sort();
}

/** Writes down which set, in which file, a contract goes with. */
function bind(config: Config, work: Work, nodeId: string): void {
  const bound = { ...work.contract!.bindings.figma, fileKey: config.figma.fileKey, nodeId };
  [work.contract, work.dirty] = [{ ...work.contract!, bindings: { ...work.contract!.bindings, figma: bound } }, true];
}

async function readFigma(config: Config, link: FigmaLink, works: Work[]): Promise<FigmaFile | undefined> {
  const key = config.figma.fileKey;
  for (const work of works) {
    const bound = work.contract!.bindings.figma?.fileKey;
    if (bound && bound !== key) work.blocked = `it is bound to another Figma file (${bound}) than figma.file in dsc.config.json (${key}).`;
  }
  const live = works.filter((work) => !work.blocked);
  if (!live.length) return undefined;
  const ask = (work: Work) => ({ key: work.contract!.id, name: work.name, nodeId: work.contract!.bindings.figma?.nodeId });
  const { items, file: raw } = asCode(config, await link.read(live.map(ask), fontsOf(live).map((family) => config.figma.fonts[family] ?? family)));
  const file = withTokens(raw, config.figma.variables);
  // A set a person took apart leaves the component by itself (0490): of the variants that were last agreed on, the one that is still there.
  for (const item of items.filter((one) => one.gone)) {
    const known = Object.keys(live.find((work) => work.contract!.id === item.key)!.base.figma.variants);
    const left = new Map(known.length ? asCode(config, await link.read(known.map((nodeId) => ({ key: nodeId, name: "", nodeId })), [])).items.flatMap(({ set }) => (set ? [[set.nodeId, set]] : [])) : []);
    if (left.size === 1) Object.assign(item, { gone: undefined, set: [...left.values()][0] });
  }
  /** Where a contract goes with a component or a set of this file, that one's node. */
  const here = (one: Work) => ((at) => ((at?.fileKey ?? key) === key ? at?.nodeId : undefined))(one.contract?.bindings.figma);
  // A component in one of these that this run was not asked for may stand in a set by now, and its instances are of that one (0490). Its contract says so for this run, and is not written.
  const inner = (works[0]!.folder ?? []).filter((one) => !works.includes(one) && here(one) !== undefined && live.some((work) => partsOf(work.contract!.anatomy).some(({ part }) => part.component === one.contract!.id)));
  const text = inner.length ? JSON.stringify(items) : "", moved = inner.filter((one) => !text.includes(`"of":"${here(one)}"`));
  for (const { key, set } of moved.length ? (await link.read(moved.map(ask), [])).items : []) if (set) bind(config, moved.find((one) => one.contract!.id === key)!, set.nodeId);
  for (const work of live) {
    const item = items.find((candidate) => candidate.key === work.contract!.id);
    const nodeId = work.contract!.bindings.figma?.nodeId;
    const other = item?.candidates?.[0];
    if (!item || item.error) {
      work.unread.figma = item?.error ?? "the plugin gave no answer for it";
      work.notes.push(`Figma could not read it: ${work.unread.figma}.`);
    } else if (item.gone) {
      work.blocked = `its Figma component set (node ${nodeId}) is gone. Bring it back in Figma, or take "nodeId" out of bindings.figma in ${work.path} to have a new one made.`;
    } else if (item.set) {
      if (work.fresh) work.states = statesMissed(item.set, config.naming);
      work.set = item.set;
      // The component the contract names stands in a set now, which a person made around it or put it into (0491). The contract goes with that set, unless the component of another one is in it too: then neither does.
      const [own, ids] = [item.set.nodeId === nodeId, [item.set, ...item.set.variants].map((one) => one.nodeId)];
      const theirs = work.folder?.find((one) => one !== work && ids.includes(here(one) ?? "") && !(own && here(one) === nodeId));
      if (theirs) work.blocked = `the set "${item.set.name}" in Figma (node ${item.set.nodeId}) has the components of this contract and of ${theirs.path} in it. Take the one that does not belong there out of it, or have one contract for both.`;
      else if (!own) bind(config, work, item.set.nodeId);
    } else if (other) {
      work.unread.figma = "a set with this name is in Figma, but it is not paired with this contract";
      work.notes.push(
        `Figma already has a set named "${work.name}" (page "${other.page}", node ${other.nodeId}). To pair with it, add "nodeId": "${other.nodeId}" under bindings.figma in ${work.path}. Until then nothing is written to Figma for it.`,
      );
    } else [work.create, work.unread.figma] = [true, "there is no component set in Figma yet"];
  }
  return file;
}

/**
 * Writes a contract or its last agreed copy. The first write for a new contract fails where a file is there, whatever the case of its
 * name: a contract is never made again over one a person has. Hands back whether it wrote.
 */
function put(config: Config, work: Work, rel: string, text: string): boolean {
  const file = path.join(config.root, rel);
  mkdirSync(path.dirname(file), { recursive: true });
  try {
    writeFileSync(file, text, work.fresh?.delete(rel) ? { flag: "wx" } : {});
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    work.blocked = `${rel} is there already, and a new contract never writes over a file. It was left as it is. Move it away, or give it the contract by hand.`;
    return false;
  }
}

export async function run(config: Config, options: Options, connect: Connect, render: Render = renderLooks): Promise<Result> {
  const works = load(config, options);
  const result = await pass(config, options, connect, render, works).catch((error: unknown) => (error instanceof Error ? error : new Error(String(error))));
  // A new component is kept only with a contract that names it. Where the contract was not written after all (it came to be blocked, or
  // the run threw), the files go again: nothing is left on disk that no contract names.
  for (const work of works.filter((one) => one.written && !one.written.kept)) {
    work.written!.undo();
    // With the files go the lines about them: what the run said of the component, and every edit it made in the two files.
    const about = [work.written!.file, work.written!.sheet].flatMap((file) => (file === undefined ? [] : [`${file}:`]));
    [work.did, work.notes] = [work.did, work.notes].map((lines) => lines.filter((line) => !work.written!.said.includes(line) && !about.some((file) => line.startsWith(file))));
    if (work.blocked) work.blocked += ` ${work.written!.file} was written before that was found, and is taken away again: nothing would name it.`;
  }
  if (!(result instanceof Error)) return result;
  // A run never ends without saying what it changed: what was written before it threw goes with the error, whatever threw.
  // What was decided and not written is not on that list: a conflict --prefer settled is said there only as the writes that followed from it.
  throw Object.assign(result, { wrote: works.flatMap((work) => work.did.filter((line) => !line.startsWith("settled ")).map((line) => `${work.name}: ${line}`)) });
}

async function pass(config: Config, options: Options, connect: Connect, reader: Render, works: Work[]): Promise<Result> {
  // What the project's build has yet to make of the classes this run wrote, by stylesheet (0173). Every look after that is read with it.
  // Places are counted in the text they were proved on. What several components have for one text goes into it together, not one's into what the last one's left (0485).
  const [ahead, placed]: [Record<string, string>, Map<string, Place[]>] = [{}, new Map()];
  const among = (file: string, text: string): Place[] => placed.get(file + text) ?? placed.set(file + text, []).get(file + text)!;
  const render: Render = (how, jobs) => reader(Object.keys(ahead).length ? { ...how, texts: ahead } : how, jobs);
  if (!works.length) return { items: [], figma: {} };
  const ready = () => works.filter((work) => !work.blocked && work.contract);
  let project = loadProject(config.root, config.code.tsconfig);
  for (const work of ready()) readCode(config, project, work);
  await readLooks(config, render, ready());
  // A new contract for a component that does not render would have no look, no state and no reach, and would never be made again (0075).
  // With the props that multiply its mounts, so that a person can pick the ones to cut (0110).
  const many = (work: Work) => (work.code?.props ?? []).flatMap((prop) => (prop.type === "enum" ? [`${prop.name} (${prop.options!.length})`] : prop.type === "boolean" ? [prop.name] : [])).join(", ");
  const unbuilt = (list: Work[]) => list.forEach((work) => work.fresh && work.unbuilt && !work.written && (work.blocked = `no contract is written for it: ${work.noLook}.${needed(config, work)} Put that right and run dsc generate again.${/mounts to read/.test(work.noLook ?? "") ? ` Its props with options, and its true/false props: ${many(work)}.` : ""}`));
  unbuilt(ready());

  const figma: Result["figma"] = {};
  let link: FigmaLink | undefined;
  if (options.figma !== true) figma.reason = options.figma;
  else if (!config.figma.fileKey) figma.reason = "figma.file in dsc.config.json is empty";
  else {
    try {
      link = await connect(config.figma.fileKey);
      figma.name = link.fileName;
    } catch (error) {
      [figma.reason, figma.failed] = [message(error), true];
    }
  }
  try {
    let file: FigmaFile | undefined;
    try {
      if (link) file = await readFigma(config, link, ready());
    } catch (error) {
      // It connected and then gave no reading: Figma is not read, and nothing is written to it.
      link!.close();
      [link, figma.name, figma.reason, figma.failed] = [undefined, undefined, message(error), true];
    }
    if (!link) for (const work of works) work.unread.figma = figma.reason;
    // A contract made from Figma alone (generate --from figma) is written only from a set that was read.
    if (options.onlyRead) for (const work of ready()) if (!work.set) work.blocked = `Figma was not read (${work.unread.figma ?? figma.reason}), so no contract is written from it.`;

    // The values of the tokens, before anything is decided from a look that was made of them (0161). What this changes is read again: code
    // in the browser, and the sets in Figma, whose layers stand at what their variables are worth.
    const [made, given, still, mode] = [new Set<string>(), new Set<string>(), [] as string[], options.sync ? (options.apply ? "apply" : "sync") : "status"] as const;
    const tokens = async (lacking: Record<string, [field: string, plain: string]> = {}, last = !options.apply): Promise<Awaited<ReturnType<typeof holdTokens>> | undefined> => {
      const seen = ready().filter((work) => work.raw);
      if (!link || !file || !seen.length) return undefined;
      const [used, code] = [new Map<string, Set<string>>(), {} as CodeTokens];
      for (const work of ready()) for (const [token, fields] of tokensOf(work.contract!)) used.set(token, new Set([...(used.get(token) ?? []), ...fields]));
      const pageOf = (raw: RawLook): CodeTokens => ({ [FIRST_MODE]: raw.tokens, ...raw.modes });
      for (const work of [...seen].reverse()) for (const [mode, found] of Object.entries(pageOf(work.raw!))) code[mode] = { ...code[mode], ...found };
      // One that only a class this run wrote brings back stands at its agreed value there, and is held against Figma's once the project's build has made it (0534).
      for (const [, token] of [...placed.values()].flat().flatMap((rule) => [...rule.to.matchAll(/:root\{--((?:[\w-]|\\.)+):/g)])) for (const its of Object.values(code)) delete its[token!.replace(/\\(.)/g, "$1")];
      const [own, from] = [link, file];
      const got = await holdTokens({
        config, used, code, file, sets: ready().flatMap((work) => work.set ?? []), made, given, lacking, still: options.apply ? still : [], mode, whole: last && !options.targets.length && !options.fresh && works.every((work) => work.raw || (work.contract && !work.contract.bindings.code)), ...(options.prefer ? { prefer: options.prefer } : {}),
        retry: async (token, texts, themes) => {
          const work = seen.find((one) => token in one.raw!.tokens) ?? seen[0]!;
          const job = jobOf(config, work);
          const there = (await render({ ...renderOptions(config), modes: { ...config.code.modes, ...themes }, sheets: { [job.key]: texts } }, [{ ...job, cases: job.cases.slice(0, 1) }])).get(job.key);
          return there && "look" in there ? pageOf(there.look) : undefined;
        },
        ...(own.tokens && !options.onlyRead ? { write: async (writes: TokenDecision[]) => {
          const values = writes.map((d): VariableWrite => ({ id: d.variable.id, ...(d.mode === FIRST_MODE ? {} : { mode: d.mode }), value: typeof d.raw === "string" ? (config.figma.fonts[d.raw] ?? d.raw) : d.raw!, ...(d.to ? { alias: d.to.id } : {}) }));
          const reply = asCode(config, await own.tokens!(values));
          return { ...reply, file: withTokens({ ...reply.file, fonts: { ...from.fonts, ...reply.file.fonts } }, config.figma.variables) };
        } } : {}),
      });
      file = got.file;
      return got;
    };
    let values = await tokens();
    /** Writes the tokens that Figma has code name and code has not, before what names them is tried (0483). A run that writes nothing goes on as if they were there. Hands back the components that were read again with them. */
    const furnish = async (some: Work[], asked: (work: Work) => string[], worth: (work: Work) => Evaluation["worth"]): Promise<Work[]> => {
      const poor = some.map((work) => [work, work.raw ? asked(work).filter((id) => !(id in work.raw!.tokens) && worth(work)[id] && !apart(config, work.sheets ?? [], id)) : []] as const).filter(([, ids]) => ids.length);
      const got = poor.length ? await tokens(Object.fromEntries(poor.flatMap(([work, ids]) => ids.map((id) => [id, worth(work)[id]!])))) : undefined;
      if (got) values = { ...got, did: [...((options.apply && values?.did) || []), ...got.did] };
      if (!options.apply) Object.assign(ahead, got?.added);
      const again = Object.keys(got?.added ?? {}).length ? poor.map(([work]) => work) : [];
      await readLooks(config, render, again);
      return again;
    };
    if (values?.changed) await readLooks(config, render, ready());
    /** The sets as Figma has them after a write that changed more of them than it names. */
    const reread = async (works = ready()) => {
      const drawn = works.filter((work) => work.set);
      const { items } = asCode(config, await link!.read(drawn.map((work) => ({ key: work.contract!.id, name: work.name, nodeId: work.set!.nodeId })), []));
      for (const work of drawn) work.set = items.find((item) => item.key === work.contract!.id)?.set ?? work.set;
    };
    if (values && mode === "apply" && values.did.length) await reread();

    /** The three sides of one component, decided: as code renders now, or as it would with another rendering. */
    const decide = (work: Work, raw: RawLook | null = work.raw) =>
      evaluate({
        contract: work.contract!, base: work.base, naming: config.naming, disabledProp: config.code.disabledProp,
        code: work.code, figma: work.set, createFigma: work.create, unread: work.unread, allowDelete: options.allowDelete,
        raw, drawn: work.drawn, ...(options.prefer ? { prefer: options.prefer } : {}), ...(work.written ? { written: true } : {}),
        ...(work.noLook === undefined ? {} : { noLook: work.noLook }),
        // The setup file's width is tried once. Where the component was not that wide, the rest of the run reads it with none.
        ...(config.code.width === undefined || work.unfit !== undefined ? {} : { first: config.code.width }),
        ...(file === undefined ? {} : { file }), others: othersOf(config, work),
        ...(config.figma.collection === undefined ? {} : { collection: config.figma.collection }),
      });
    /**
     * What --prefer settled in a merge is kept, and said once among what was written, so it does not pass for a plain change. Every merge the
     * run takes a contract from comes through here: the look of each round, and the first merge a new component is made from (0048).
     */
    const settle = (work: Work, e: Evaluation): Evaluation => {
      const settled = e.decisions.filter((d) => d.settled).length;
      if (options.prefer && settled) work.settled = { side: options.prefer, facts: new Set([...(work.settled?.facts ?? []), ...e.decisions.flatMap((d) => (d.settled ? [d.address] : []))]) };
      const side = { contract: "the contract", code: "code", figma: "Figma" }[options.prefer ?? "code"];
      if (options.apply && settled && !work.blocked && !e.errors.length && !work.did.some((line) => line.startsWith("settled "))) work.did.push(`settled ${settled === 1 ? "1 conflict" : `conflicts over ${settled} values`} for ${side} (--prefer ${options.prefer})`);
      return e;
    };
    /**
     * The classes with a value of one's own on a part whose look changed in code, that no stylesheet of the page has a rule for (0527): the project's build has not made them, or makes none.
     * Read as it stands, what they were to say would pass for taken out of code, and go from the contract and from Figma too. What a script of the project's makes as it is bundled is not asked.
     */
    const unmade = (work: Work, e: Evaluation): string[] => {
      const forms = (config.code.plugins || !work.raw ? "" : (config.code.classes ?? "")).split(" ").filter(Boolean).map((form) => new RegExp(`(^|:)${form.replace(/[^\w{}]/g, "\\$&").replace(/\{(name|property)\}/, "-?[a-z][\\w-]*").replace("{value}", "\\S+")}$`));
      const names = [...new Set((forms.length ? e.decisions : []).flatMap((d) => ((at) => (at && d.from.includes("code") && d.values.contract !== undefined ? (e.seen?.get(at.cell)?.parts.get(at.part)?.classes ?? []) : []))(lookParts(d.address))))];
      const own = names.filter((name) => forms.some((form) => form.test(name)));
      const page = own.length ? [...config.code.styles, ...(work.sheets ?? [])].map((file) => ahead[file] ?? readFileSync(path.join(config.root, file), "utf8")).join("\n") : "";
      const has = (name: string) => page.includes(`.${escaped(name)}`) || page.includes(`.\\3${name[0]} ${escaped(name.slice(1))}`);
      // One made with a token the page no longer has says nothing either (0534).
      const agreed = own.some((name) => name.includes("var(")) ? agreedTokens(config).tokens : {};
      return names.some(has) ? own.filter((name) => !has(name) || [...name.matchAll(/var\(--([\w-]+)\)/g)].some(([, token]) => agreed[token!] && !work.raw!.tokens[token!])) : [];
    };
    const look = (work: Work) => {
      let e = decide(work);
      const lost = unmade(work, e);
      if (lost.length) {
        [work.raw, work.noLook] = [null, `no stylesheet of the page has a rule for ${lost.join(", ")}${lost.some((name) => name.includes("var(")) ? ", or a token named there" : ""}. Build your styles and run again. Where your build makes no rule for ${lost.length === 1 ? "that class, it says" : "those classes, they say"} nothing: write it another way`];
        if (!work.notes.some((line) => line.includes(work.noLook!))) work.notes.push(`How it looks in code was not read: ${work.noLook}.`);
        e = decide(work);
      }
      // How much of a set did not come across is said when its parts are proposed, and stays said to the end of that run.
      if (e.left) work.left = e.left;
      else if (work.left) e.notCarried.figma.unshift(work.left);
      if (e.unfit) work.unfit = e.unfit;
      else if (work.unfit) e.notCarried.code.unshift(work.unfit);
      work.evaluation = e;
      if (e.errors.length) work.blocked = `the contract would not be valid after the merge: ${e.errors.join("; ")}`;
      // As one for a component that does not render (0075): it would never be made again, and what the names say would be left to a person.
      else if (e.unnamed && options.onlyRead) work.blocked = `no contract is written for it yet. ${e.hands.join(" ")}`;
      else if (e.tooMany) work.blocked = `its look is not compared, and nothing is written for it: ${e.tooMany}.`;
      return settle(work, e);
    };
    /**
     * The look of each, decided. A look counts only where code was rendered with every mount at the width the contract it leaves gives it (0050):
     * where it was not, code is rendered again at those widths and decided again, also in a run that writes nothing. So a width another side
     * gives the contract is checked in the run that says it. One that still does not hold after three turns is said, and nothing is written for it.
     */
    const looks = async (batch: Work[]) => {
      for (let [turn, off] = [0, nestedFirst(batch)]; ; turn++) {
        for (const work of off) {
          // A new contract whose mounts pass the limit only now, with the true/false props this look drew as variants or the word for a prop left out (0263), gets its reach here, or a shorter one (0056).
          const e = look(work);
          const reach = work.fresh && work.code && !work.blocked ? reachFor(withNone({ ...work.code }, e.contract), config.code.disabledProp, switchesOf({ contract: e.contract })) : undefined;
          if (reach !== undefined && reach < (e.contract.reach ?? Infinity)) look(Object.assign(work, { contract: { ...work.contract!, reach } }));
        }
        // A plan the planner refuses (the contract this run wrote asks for too many mounts) is not rendered again, and nothing is decided without
        // the look: the run keeps the look the contract was written from, records that, and says why it could not read it again.
        // A text that a variant gives from now on is one the mounts rest without (0539).
        const rendered = (work: Work, was = work.code!.props) => {
          // Nor does one where a slot was given another component than the contract now shows it with (0552).
          const slots = slotsOf(config, work, work.evaluation!.contract), other = work.code!.props.filter((prop) => prop.slot !== undefined && slots[prop.name] !== undefined && prop.slot !== slots[prop.name]);
          for (const prop of other) prop.slot = slots[prop.name]!;
          try { return !other.length && atItsWidths(work.raw!, planOf(config, work, work.evaluation!.contract), work.evaluation!.contract) && was.every((prop, n) => prop.default === work.code!.props[n]!.default); } catch (error) {
            const line = `How it looks in code cannot be read again with the contract as this run wrote it: ${message(error)}.`;
            return work.notes.includes(line) || work.notes.push(line) > 0;
          }
        };
        off = off.filter((work) => !work.blocked && work.raw && !rendered(work));
        if (!off.length) return;
        if (turn === 3) return off.forEach((work) => void (work.blocked = `root reads differently at each width it is mounted at, so the width it is shown at (${SHOWN_WIDTH}) could not be checked`));
        await readLooks(config, render, off, true);
        unbuilt(off);
      }
    };
    // A contract that names no component in code gets one, where the setup file says how. It comes from the contract as this run leaves it
    // (0048): Figma is read and the first look decided before any code file is made. Then code is read again, as it now is.
    // Its files are written once, so not before the names of its set are given (0491).
    const first = new Map((config.code.create ? ready().filter((one) => !one.contract!.bindings.code) : []).map((work) => [work, settle(work, decide(work))] as const).filter(([work, e]) => !e.unnamed || !work.notes.push("Code gets a component for it once its set has those names: its files are written once.")));
    const [fresh, apply] = [[...first.keys()], Boolean(options.sync && options.apply)];
    // What a further mode has for them is written once the look is read (0483).
    for (const id of tokensNew(config, fresh, [...first.values()], apply)) given.add(id);
    for (const work of nestedFirst(fresh, (one) => first.get(one)!.contract)) project = newComponent(config, project, work, first.get(work)!, apply, await picturesNew(config, link, first.get(work)!));
    for (const work of fresh.filter((one) => one.written)) readCode(config, project, work);
    await readLooks(config, render, fresh.filter((one) => one.written && !one.blocked));
    // A drawing the component was just written with is held as code shows it (0082), which is how a contract made from code holds one.
    for (const work of fresh.filter((one) => one.written && one.raw && !one.blocked)) {
      const drawings = (contract: Contract) => new Map(partsOf(contract.anatomy).map(({ name, part }) => [name, [part.svg, ...(contract.when ?? []).map((rule) => rule.set[name]?.["drawing"])]]));
      const was = drawings(work.contract!), now = drawings(work.contract = asDrawn(work.contract!, decide(work).seen ?? new Map()));
      // What it draws is not what the design has, as where a rule of the project's own paints every drawing (0417). Nothing here compares the two afterwards: the contract has code's.
      for (const [name, all] of now) if (all.some((one, i) => ((had) => one && had && !sameShapes(one, had))(was.get(name)![i]))) work.notes.push(`${name}: the new component does not draw it as the contract had it, and the contract now has it as code draws it. A rule of this project's own for drawings can do that. Look at the two side by side`);
    }
    // A component the tool has just written gets its stylesheet, where the setup file names one. Then it is read again, as it now is.
    for (const work of ready().filter((one) => one.written)) {
      const why = unrendered(work);
      if (why !== undefined) project = unwrite(config, work, why);
    }
    const styled = ready().filter((work) => work.written?.sheet !== undefined);
    await furnish(styled, (work) => Object.keys(first.get(work)!.worth), (work) => first.get(work)!.worth);
    for (const work of nestedFirst(styled)) project = await styleNew(config, project, render, work, (raw) => decide(work, raw));
    if (styled.length) for (const work of styled) readCode(config, project, work);
    if (styled.length) await readLooks(config, render, styled.filter((work) => !work.blocked));
    /** Variables already said to be made in this run. Each is made once for the whole file. */
    const listed = new Set<string>();
    await looks(ready());
    // A token swap is tried before anything is written, and a trial writes nothing: a run without --apply says what would be swapped.
    const prove = async (work: Work) => {
      if (options.sync && !work.blocked) work.swaps = await provenSwaps(config, project, render, work, ahead, (raw) => decide({ ...work, contract: work.evaluation!.contract }, raw));
      if (work.swaps) work.swapped = new Set([...(work.swapped ?? []), ...work.swaps.moved]);
    };
    if (options.sync) await looks(await furnish(ready(), (work) => linesWanted(work.evaluation!).asked.flatMap(([, value]) => tokensIn(value)), (work) => work.evaluation!.worth));
    for (const work of ready()) {
      const e = work.evaluation!;
      const source = work.contract!.bindings.code?.file;
      await prove(work);
      if (work.blocked || options.apply) continue;
      if (e.contract !== work.contract || work.dirty || unfiled(work)) work.would.push(`write ${work.path}`);
      for (const op of e.ops) work.would.push(...opLines(op).map((line) => `Figma: ${line}`));
      if (e.draws) work.would.push("Figma: then draw the look of the new variants");
      // A family the file cannot use is said before the set is made (0117): the look is planned only once its variants are there.
      for (const family of e.draws && file ? fontsOf([work]).filter((one) => !file!.fonts[config.figma.fonts[one] ?? one]?.length) : []) work.would.push(`Figma: "${family}" is not a font this Figma file can use, so its text would not be drawn as code has it. Name the family Figma draws in its place in the setup file (figma.fonts)`);
      for (const { id, value } of e.variables.filter((variable) => !listed.has(variable.id))) work.would.push(`Figma: create variable ${listed.add(id) && id} = ${value}`);
      for (const place of work.swaps?.places ?? []) work.would.push(swapLine(place));
      // A line for a person is not something --apply writes. With the swaps written, fewer are left.
      for (const edit of [...e.edits.filter((one) => one.kind !== "manual"), ...(work.swaps?.rest ?? e.edits.filter((one) => one.kind === "manual"))]) {
        if (edit.kind === "manual") work.todo.push(`${source}: ${byHand(config, work, edit.text)}`);
        if (edit.kind === "manual" || !work.contract!.bindings.code) continue;
        // An edit the write could not make is said as the write would say it (0260), and its fact is a person's (0543).
        const { file: into, why } = planned(project, work.contract!.bindings.code, [config.code.disabledProp], edit, others(work)(edit));
        (why ? work.todo : work.would).push(`${into}: ${phrase(edit)}${why ? `. Not done for you: ${why}.` : ""}`);
        const { name = edit.prop } = [...e.contract.props, ...work.contract!.props].find((one) => (one.bindings?.code?.prop ?? one.name) === edit.prop) ?? {};
        if (why) work.hand = new Set([...(work.hand ?? []), "option" in edit ? addr("props", name, "options", edit.option) : addr("props", name, edit.kind === "setDefault" ? "default" : "type"), ...(edit.prop === config.code.disabledProp ? [addr("states", "disabled")] : [])]);
      }
      // Agreement reached by hand counts only once it is recorded: a later change is compared with the record.
      const recorded = existsSync(baseFile(config, work)) ? readFileSync(baseFile(config, work), "utf8") : formatBase(emptyBase(e.base.id));
      // Fields the tool learned since, with nothing there on either side, are no news (0184), in a rule neither. Nor is what a hidden part had (0419).
      const bare = (copy: Base): string => {
        const its: Base = JSON.parse(JSON.stringify(copy));
        // Nor is which layers had no part, which variable they have, or what code's elements are, where the copy is of a tool that did not write that down (0471, 0472, 0482).
        for (const key of ["extra", "tied", "tree"] as const) if (!(JSON.parse(recorded) as Base).look?.[key]) delete its.look?.[key];
        // Nor is which component a slot is shown with (0552).
        for (const at of Object.keys(its.facts)) if (parted(at)[2] === "slot" && !(at in (JSON.parse(recorded) as Base).facts)) delete its.facts[at];
        for (const look of [its.look?.code, its.look?.figma]) {
          for (const bag of look ? [look.styles, ...look.when.map((rule) => rule.set)] : []) for (const [part, field] of e.learned ?? []) if (delete bag[part]?.[field] && !Object.keys(bag[part] ?? { field }).length) delete bag[part];
          if (look) look.when = look.when.filter((rule) => Object.keys(rule.set).length);
        }
        return formatBase(its);
      };
      if ([e.base, e.older ?? e.base].some((copy) => bare(copy) === bare(JSON.parse(recorded)))) continue;
      // Said on its own only when nothing else would send the owner to sync --apply.
      if ((work.behind = !work.would.length)) work.notes.push("What the sides agree on now is not recorded yet. Run dsc sync --apply to record it.");
      work.would.push(`record what the sides agree on (${baseRel(config, work)})`);
    }
    if (!options.apply && link) await holdSets(config, link, render, ready());
    if (!options.apply) return { items: works, figma, ...(values ? { tokens: values } : {}) };

    const untried = (work: Work, what: unknown) => !work.tried.includes(JSON.stringify(what));
    const edits = (work: Work): CodeEdit[] => work.evaluation!.edits.filter((edit) => edit.kind !== "manual" && untried(work, edit));
    const ops = (work: Work) => (link && !options.onlyRead && !work.halted && work.evaluation!.ops.length && untried(work, work.evaluation!.ops) ? work.evaluation!.ops : []);
    const busy = (work: Work) => work.evaluation!.contract !== work.contract || work.dirty || unfiled(work) || ops(work).length > 0 || edits(work).length > 0 || work.swaps !== undefined;
    // Figma gets its properties and variants in the first round and their look in the second. A third is for a change that waits on both (0478).
    for (let round = 0; round < 3; round++) {
      const batch = nestedFirst(ready().filter(busy));
      if (!batch.length) break;
      const [edited, grown] = [[] as Work[], new Set<Work>()];
      for (const work of batch) {
        const e = work.evaluation!;
        const binding = work.contract!.bindings.code;
        if (e.contract !== work.contract) [work.contract, work.dirty] = [e.contract, true];
        // What the contract takes from another side stays that side's change, also on the next run.
        work.base = { ...work.base, relayed: { ...work.base.relayed, ...e.relays } };
        // And the parts it followed to where code has them stand there from now on: a layer that did not go along yet is still to be taken (0472).
        if (work.base.look && e.base.look?.tree) work.base = { ...work.base, look: { ...work.base.look, tree: e.base.look.tree } };
        // A conflict --prefer settled against code leaves code behind for the rest of this run too. Else, once the other side is put back,
        // what code has would pass for a change code alone made, and win.
        if (e.decisions.some((d) => d.settled && d.to.includes("code")) && e.base.look) work.base = { ...work.base, look: { ...(work.base.look ?? e.base.look), code: e.base.look.code } };
        // A set paired by hand: with the file written down, its node id is never looked up in another file.
        if (unfiled(work)) bind(config, work, work.set!.nodeId);
        // The token swaps a render proved: the token's name changes in the stylesheet, and nothing else in it.
        // Where another write of this run has changed the file since, or two of them meet, nothing is written from them, and what is still asked is proved once more.
        const [swaps, went] = [work.swaps?.places ?? [], [] as NonNullable<Work["swaps"]>["places"]];
        const proved = (file: string) => work.swaps!.texts.get(file)!;
        for (const sheet of new Set(swaps.map((place) => place.file))) {
          const [target, there, mine] = [path.join(config.root, sheet), among(sheet, proved(sheet)), swaps.filter((place) => place.file === sheet)];
          if (readFileSync(target, "utf8") !== withSwaps(proved(sheet), there) || mine.some((one) => there.some((other) => one.at === other.at || (one.at < other.at + other.from.length && other.at < one.at + one.from.length)))) continue;
          // Each file's lines are said as it is written, so that a throw at the next file leaves nothing written and unsaid.
          there.push(...mine), went.push(...mine);
          writeFileSync(target, withSwaps(proved(sheet), there));
          work.did.push(...mine.map((place) => swapLine(place, true)));
        }
        // Until the project's build has made the new classes, this run reads the stylesheets as they will be. An edit of a prop is made in the script as it now is.
        const yet = new Set(went.flatMap((place) => place.rules ?? []).map((rule) => (among(rule.file, proved(rule.file)).push(rule), rule.file)));
        for (const file of yet) ahead[file] = withSwaps(proved(file), among(file, proved(file)));
        if (yet.size) work.notes.push(`${[...yet].join(" and ")} has no rule yet for ${[...new Set(went.filter((place) => place.rules?.length).map((place) => place.now))].join(", ")}. Build your styles before the next run.`);
        if (went.some((place) => !SHEET.test(place.file))) project = loadProject(config.root, config.code.tsconfig);
        if (went.length < swaps.length) grown.add(work);
        work.swaps = undefined;
        const list = edits(work);
        if (binding && list.length) {
          work.tried.push(...list.map((edit) => JSON.stringify(edit)));
          // What an edit wrote goes on the list as it is written: a throw at a later edit leaves nothing unsaid.
          const had = work.did.length;
          const done = applyEdits(project, binding.file, binding.export, [config.code.disabledProp], list, work.did, work.contract, others(work));
          project = done.project;
          work.todo.push(...done.todo);
          if (work.did.length > had) grown.add(work);
        }
        if (swaps.length || grown.has(work)) edited.push(work);
      }
      const sent = batch.filter((work) => ops(work).length);
      // What has one in it whose properties change is read and decided again after that: its instance is of the set that one stands in by then, and has the properties that one has (0490).
      const altered = sent.filter((work) => work.evaluation!.ops.some(({ op }) => op !== "create" && op !== "look")).map((work) => work.contract!.id);
      const around = new Set(ready().filter((work) => partsOf(work.contract!.anatomy).some(({ part }) => altered.includes(part.component ?? ""))));
      if (link && sent.length) {
        const targets = sent.map((work): ApplyTarget => ({ key: work.contract!.id, nodeId: work.set?.nodeId, ops: work.evaluation!.ops, ...(work.set ? { has: Object.fromEntries(work.set.properties.flatMap((one) => (one.options ? [[one.name, one.options.length]] : []))) } : {}) }));
        const had = new Set((file?.variables ?? []).map(tokenOf));
        // If the plugin goes away here, code and the contract are already changed. Say so, and finish the rest.
        let lost: string | undefined;
        const reply = await link.apply(config.figma.page, asFigma(config, targets), { naming: config.naming, disabledProp: config.code.disabledProp }).then((got) => asCode(config, got), (error) => void (lost = message(error)));
        // The answer to a change lists the fonts of its own layers only, so the fonts asked about before are kept.
        if (reply) file = withTokens({ ...reply.file, fonts: { ...file?.fonts, ...reply.file.fonts } }, config.figma.variables);
        const fresh = new Set((reply ? file!.variables : []).map(tokenOf).filter((id) => !had.has(id)));
        for (const id of fresh) made.add(id);
        for (const work of sent) {
          const e = work.evaluation!;
          work.tried.push(JSON.stringify(e.ops));
          const item = reply?.items.find((candidate: ApplyItem) => candidate.key === work.contract!.id);
          // After a failure the plugin still says how the set reads. If that is not how it read before, part was done.
          const some = item?.error && item.set && JSON.stringify(item.set) !== JSON.stringify(work.set);
          if (!item?.set || item.error) {
            work.notes.push(`Figma ${some ? "took only some of" : "did not take"} the changes: ${item?.error ?? lost ?? "the plugin gave no answer"}.`);
            work.halted = true;
          } else {
            work.did.push(...e.variables.filter((variable) => fresh.delete(variable.id)).map(({ id, value }) => `Figma: created variable ${id} = ${value}`), ...e.ops.flatMap((op) => opLines(op).map((line) => `Figma: ${line}`)));
            work.drawn = e.drawn;
          }
          if (!item?.set) continue;
          if (item.set.nodeId !== work.set?.nodeId) {
            bind(config, work, item.set.nodeId);
            // The set was made from the contract, or around the component it had (0490), so what was agreed before it existed still stands.
            work.base = { ...work.base, figma: { ...work.base.figma, nodeId: item.set.nodeId } };
          }
          [work.set, work.create] = [item.set, false];
          delete work.unread.figma;
        }
        // Where the plugin goes away here, what it has written is recorded all the same.
        if (reply && around.size) await reread([...around]).catch((error: unknown) => (around.clear(), sent.forEach((work) => work.notes.push(`Figma could not be read again after the change: ${message(error)}.`))));
      }
      const save = (work: Work) => {
        if (!work.dirty || !put(config, work, work.path, formatContract(work.contract!))) return;
        work.dirty = false;
        if (work.written) work.written.kept = true;
        if (!work.did.includes(`wrote ${work.path}`)) work.did.unshift(`wrote ${work.path}`);
      };
      batch.forEach(save);
      // Read again what was changed, and look once more: only what all sides now agree on moves the last agreed copy.
      for (const work of edited) readCode(config, project, work);
      await readLooks(config, render, edited.filter((work) => !work.blocked));
      await looks([...new Set([...batch, ...around])].filter((work) => !work.blocked));
      // An option that code has only now can get a rule of its own (0487): the next round writes it.
      if (!round) for (const work of grown) await prove(work);
      // A drawn layer has a value in every field, also where code could state none and the contract says nothing: no border, or a place
      // of its own (Figma holds a layer that is out of the layout to a side, at 0). The contract takes those in the run that draws, and
      // is decided once more: else the last agreed copy would hold them, the contract would read "at rest" there (0019), and differ for good.
      for (const work of batch.filter((one) => !one.blocked && one.drawn.length && one.evaluation!.contract !== one.contract)) {
        [work.contract, work.dirty] = [work.evaluation!.contract, true];
        save(work);
        look(work);
      }
    }
    for (const work of ready()) {
      const e = work.evaluation!;
      const source = work.contract!.bindings.code?.file;
      work.todo.push(...e.edits.flatMap((edit) => (edit.kind === "manual" ? [`${source}: ${byHand(config, work, edit.text)}`] : [])));
      const text = formatBase(e.base);
      const target = baseFile(config, work);
      if (!work.fresh?.has(baseRel(config, work)) && existsSync(target) && readFileSync(target, "utf8") === text) continue;
      if (put(config, work, baseRel(config, work), text)) work.did.push(`recorded what the sides agree on (${baseRel(config, work)})`);
    }
    // Once more at the end: a variable this run made gets its value in every further mode, and what agrees now is recorded.
    const ended = await tokens({}, true);
    if (link) await holdSets(config, link, render, ready());
    return { items: works, figma, ...(ended ? { tokens: { ...ended, did: [...(values?.did ?? []), ...ended.did] } } : {}) };
  } finally {
    link?.close();
  }
}
