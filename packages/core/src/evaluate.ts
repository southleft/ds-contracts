// One component, all three sides: what differs, and what each side should be given.
import { emptyBase, nextBase } from "./base";
import type { Base } from "./base";
import { planCode, readCode } from "./code";
import type { CodeComponent, CodeEdit, CodeReading } from "./code";
import { codeLook, proposeAnatomy, restyling, seenDefaults, stateChanges, type CodeLook } from "./code-look";
import type { Near } from "./code-look";
import { DEFAULT_NAMES, countsOf, isSwitch, keptOn, rested, rulesOf, slotOf, spaceOf, typeName, validateContract, withPaths, withRules } from "./contract";
import type { Contract, Names, Naming, Prop, Value } from "./contract";
import { addr, applyFacts, contractFacts, loosen, defaultFor, parts, sidesFor } from "./facts";
import type { Facts, Side } from "./facts";
import { own, planFigma, readFigma, switchOf, withStates } from "./figma";
import type { FigmaNames, FigmaReading, FigmaSet, Op } from "./figma";
import { PAINT, figmaLook, planLook, proposeFromFigma, tiesOf, tokenOf, unaliased } from "./figma-look";
import type { FigmaLook } from "./figma-look";
import { became, follow, renames, treeOf } from "./follow";
import type { Followed } from "./follow";
import { backgroundsOf, COMBINATION_LIMIT, HAIR, LAID, LAID_STEP, REST, RESTING, SHOWN_WIDTH, SIZE_WORDS, CONTENT, UNDERLINE, Z_ORDER, WIDTHS, samePrint, sameShapes, cellKey, cells, OWN, STATE, isToken, lookAddr, lookParts, markOf, partsOf, px, pxOf, restCell, shows, tokenId, variantKey, awayOf, shadowsOf, color, colorOf, tokensIn, cssColor, SIDE_COLORS } from "./look";
import type { Also, Anatomy, Gauge, Cell, Part, FigmaFile, RawLook, RawMount, RawToken, RenderCase, Rgba, Rules, Space, Stood, RawLayer } from "./look";
import { mergeLook } from "./look-merge";
import { lentTexts, partOfInstance, restsIn, swapLabel, wordsFor } from "./nested";
import type { Others } from "./nested";
import type { Spoke } from "./look-merge";
import { textOf, toLabel } from "./naming";
import { UNWRITTEN } from "./protocol";
import { merge } from "./merge";
import type { Decision, Relay } from "./merge";
import { cover, foldSides, prune, settle, unfold, valueAt } from "./rules";
import { seen } from "./says";
import type { Seen } from "./says";
import { boundIn } from "./tokens";

/** What Figma starts a text in. */
const START = { color: "#000000", "font-family": "Inter", "font-size": "12px", "font-weight": "400", "line-height": "normal" };
export interface Input {
  contract: Contract;
  base: Base;
  naming: Naming;
  disabledProp: string;
  /** The component as read from code. Null when it was not read; `unread.code` says why. */
  code: CodeComponent | null;
  /** The set as Figma has it. Null when Figma was not read, or has no set for this contract. */
  figma: FigmaSet | null;
  /** Figma was read and has no set for this contract, so one is planned from the contract. */
  createFigma?: boolean;
  unread?: Partial<Record<Side, string>>;
  allowDelete?: boolean;
  /** The side whose value settles a conflict (`--prefer`). Left out: a conflict writes nothing. */
  prefer?: Side;
  /** The component as a browser rendered it. Null or left out when it was not rendered; `noLook` says why. */
  raw?: RawLook | null;
  noLook?: string;
  /** What Figma said about the file as a whole: its variables and fonts. */
  file?: FigmaFile;
  /** The variable collection new variables go into. Left out: none are made. */
  collection?: string;
  /** The look addresses this run has already written to Figma (`drawn` of the evaluation before this one). */
  drawn?: string[];
  /** What tokens are worth where no code was rendered to say it: Paste takes it from the file's variables. */
  tokens?: Record<string, RawToken>;
  /** The component was written by the tool in this run, from the contract. How it looks is where code stands, not something code says. */
  written?: boolean;
  /** The width the setup file gives a component that fills (0050), in the contract's form. It is the first value, where this evaluation proposes the parts from code. */
  first?: string;
  /** The other contracts of the folder: what a part that is another component (0167) is told from. */
  others?: Others;
}

export interface Evaluation {
  decisions: Decision[];
  /** The contract after the changes it takes. The same object when it takes none. */
  contract: Contract;
  /** Why the merged contract would not be valid. When there are any, nothing is planned. */
  errors: string[];
  /** What Figma is asked to do now. Its properties and variants come first; the look is drawn in a round of its own. */
  ops: Op[];
  /** What Figma cannot be made to do. With one about its properties `ops` is empty; one about the look only says what was left out. */
  problems: string[];
  /** What a designer did to the layers of the set that a person carries over to code (0470, 0471), each with where. */
  hands: string[];
  /** What the parts of the contract follow in code, in words (0472). */
  followed?: string[];
  /** Something in the set still has the name Figma gave it (0491). `hands` says what: nothing is made from such a set for the first time. */
  unnamed?: true;
  edits: CodeEdit[];
  notCarried: { code: string[]; figma: string[] };
  /** The last agreed copy, moved forward for every fact the sides agree on now. */
  base: Base;
  /** Fields the tool learned after the contract was made, at rest on every side (0184): the part and the field. `base` holds them, and a copy without them is as good. */
  learned?: (readonly [part: string, field: string])[];
  /** `base` as it was written before the tool kept what a hidden part had (0419): a copy that is this one is as good. */
  older?: Base;
  /** What the contract takes from other sides. Once it is written, add these to `base.relayed` for the next look. */
  relays: Record<string, Relay>;
  /** What each token a variable of Figma's gives is worth on a layer that uses it, with the field it was read for (0077). */
  worth: Record<string, [field: string, plain: string]>;
  /** Variables the drawing makes in Figma: the token and its value. */
  variables: { id: string; value: string }[];
  /** Figma gets variants in this round that are drawn in the next one. */
  draws: boolean;
  /** The combinations the look was compared over. Null when there is no look yet. */
  space: Space | null;
  /** The variant of the set for each of them that has one, by its node id. */
  nodes: Map<string, string>;
  /** By combination: the size of what stands in a slot in Figma and hugs nothing (0225). */
  stood: Map<string, Stood[]>;
  /** By combination: the element of each part in code (0241). */
  seen?: CodeLook["seen"];
  /** The look addresses the operation in `ops` writes. Pass them on as `drawn` once it is done. */
  drawn: string[];
  /** Said in the run that proposes the parts from Figma: how many of the set's layers got no part, and which. */
  left?: string;
  /** Said where the look has more combinations than are laid out: how many, of which props. Nothing of the look is decided then. */
  tooMany?: string;
  /** Said where the setup file's width was tried and the component was not that wide in a box that wide (0050): no width is declared, and why. */
  unfit?: string;
}

/** Names that have to be one of a kind on their side, and are not. Each side finds things by name. */
function clashes(facts: Facts, disabledProp: string): string[] {
  const errors: string[] = [];
  const seen = new Map<string, string>();
  const claim = (what: string, scope: string, name: Value, who: string) => {
    const other = seen.get(`${scope}\n${name}`);
    if (other !== undefined) errors.push(`${who} and ${other} have the same ${what}: "${name}"${scope === "figma" && `${who}${other}`.split("props.").length === 3 ? ". Name one of the two under code.attributes in the setup file, or give it a label of its own in its contract" : ""}`);
    else seen.set(`${scope}\n${name}`, who);
  };
  for (const [address, name] of facts) {
    const [root, a = "", b, c, d] = parts(address);
    if (root === "props" && b === "code") {
      if (name === disabledProp) errors.push(`props.${a}: its code prop "${name}" is the one that carries the disabled state; list "disabled" under states instead`);
      claim("code prop", "code", name, `props.${a}`);
    } else if (root === "props" && b === "figma") {
      if (c === "label") claim("Figma label", "figma", name, `props.${a}`);
      else claim("Figma label", `figma ${a}`, name, `option "${d}" of props.${a}`);
    } else if (root === "states" && a === "figma") {
      if (b === "label") claim("Figma label", "figma", name, "the state property");
      else claim("Figma label", "figma @state", name, b === "default" ? "the resting state" : `state ${c}`);
    }
  }
  return errors;
}

export function evaluate(input: Input): Evaluation {
  const { contract, base, naming, disabledProp } = input;
  const facts = contractFacts(contract, naming);
  // What is drawn as an option of the state property and is no state is a true/false prop (0198).
  input = { ...input, figma: input.figma && withStates(input.figma, facts, base, naming) };
  // A set this contract was never paired with took no part in what was agreed, so for
  // everything Figma can show, the comparison with it starts from nothing. One made around the component it was paired with is that one, and so is what is left of one (0490).
  const stranger = input.figma !== null && ![input.figma, ...input.figma.variants].some((one) => one.nodeId === base.figma.nodeId || own(base.figma.variants, one.nodeId) !== undefined);
  const agreed: Facts = new Map(Object.entries(base.facts).filter(([address]) => !stranger || !sidesFor(address, contract.props).includes("figma")));
  const why = noLook(input);
  const raw = why === undefined ? input.raw! : null;
  // From here on the component has the defaults the look shows where code writes none (0055).
  input = { ...input, code: input.code && seenDefaults(input.code, raw, restOf(contract)) };
  // What the contract keeps in code (0054) is not looked for in Figma: a property with such a prop's name is another prop's, or a new one.
  const shown = (all: Iterable<[string, Value]>) => [...all].filter(([address]) => sidesFor(address, contract.props).includes("figma"));
  const seen = raw ? stateChanges(raw) : {}, turning = input.code ? became(contract, input.code) : new Map<string, string>();
  const renamed = input.code ? new Map([...renames(contract, input.code, raw, agreed, disabledProp), ...(input.allowDelete ? turning : [])]) : undefined;
  const codeOf = (quiet: string[]) => (input.code ? readCode(input.code, facts, agreed, disabledProp, raw ? { ...seen, ...Object.fromEntries(quiet.map((state) => [state, true])) } : why, renamed) : null);
  const figma = input.figma ? readFigma(input.figma, new Map(shown(facts)), { ...base, facts: Object.fromEntries(shown(Object.entries(base.facts))) }, naming, disabledProp, new Map(shown(codeOf([])?.facts ?? []))) : null;
  // A state that looks as rest does by the contract does so in code where nothing changes in it: the two agree (0428), but where Figma was read and has the
  // state no more: code has nothing to take out. A press is made with the pointer over the component, so one that looks as hover does changes nothing there either.
  const whole = spaceOf(contract), asked = raw && contract.anatomy && countsOf(whole).count() <= COMBINATION_LIMIT;
  const still = contract.states.filter((state) => asked && state !== "disabled" && !seen[state] && figma?.facts.has(addr("states", state)) !== false);
  const theirs = still.length ? unfold(rulesOf(contract), whole) : new Map<string, string>(), says = (cell: Cell, part: string, field: string) => theirs.get(lookAddr(cell, part, field)) ?? RESTING[field];
  const alike = (state: string, other: string, all = partsOf(contract.anatomy, "code")) => cells(whole).every((cell) => cell.state !== state || !shows(whole, "code", cell) || ((like: Cell) => all.every(({ name, fields }) => fields.every((field) => says(cell, name, field) === says(like, name, field))))({ ...cell, state: other }));
  const quiet = still.filter((state) => alike(state, REST) || (state === "active" && contract.states.includes("hover") && alike(state, "hover")));
  const code = codeOf(quiet);
  // And a prop it keeps in Figma is none of code's, also where code has one of that name.
  for (const prop of contract.props) if (keptOn(prop) === "figma") code?.names.delete(prop.name);
  // Which component a slot is shown with is Figma's to say too (0168, 0552): the one whose instance stands in the layer that has its swap.
  const within = (layer: RawLayer): RawLayer[] => [layer, ...(layer.children ?? []).flatMap(within)], stands = new Map<string, Pick<Part, "component" | "texts" | "styles">>();
  const layers = figma && contract.props.some(slotOf) ? input.figma!.variants.flatMap((variant) => (variant.layer && !variant.pending ? within(variant.layer) : [])) : [];
  for (const prop of figma ? contract.props.filter(slotOf) : []) {
    const [at, label] = [addr("props", prop.name, "slot"), swapLabel(prop, naming)], layer = layers.find((one) => one.instance && one.swapProperty === label);
    const its = layer && partOfInstance(layer.instance!, input.others);
    if (its) figma!.facts.set(at, its.component!), stands.set(prop.name, its);
    else figma!.cant.set(at, layer ? `the component "${layer.name}" shows has no contract in the folder` : `no layer of the set has the swap "${label}"`);
    if (layer && !its && agreed.has(at)) figma!.hands.push(`Figma shows another component by default in "${layer.name}" than ${input.others?.contracts.get(slotOf(prop)!)?.name ?? slotOf(prop)}, and no contract in the folder is for it. Make one and sync takes it, or put the other back.`);
  }
  const unread = { ...input.unread, ...(input.createFigma ? { figma: "there is no component set in Figma yet" } : {}) };
  const decisions = merge(agreed, { contract: { facts, cant: new Map() }, code, figma }, { allowDelete: input.allowDelete, unread, relayed: base.relayed, props: contract.props, ...(input.prefer ? { prefer: input.prefer } : {}) });
  const writes = (side: Side) => decisions.filter((d) => d.action === "write" && d.to.includes(side));

  // How a variant with no name of its own looks is no news yet (0491): from here on the set is the component's own variants.
  if (figma?.names.left) input = { ...input, figma: { ...input.figma!, variants: input.figma!.variants.filter((one) => figma.names.left!.every(([label, option]) => one.values[label] === option)) } };
  const none: FigmaNames = { axes: new Map(), props: new Map() };
  const set = figma ? input.figma : input.createFigma ? null : undefined;
  const names = figma ? figma.names : input.createFigma ? none : undefined;
  const result: Evaluation = {
    decisions,
    contract,
    errors: [],
    ops: [],
    problems: [],
    hands: figma?.hands ?? [],
    ...(figma?.names.waits ? { unnamed: true as const } : {}),
    edits: [],
    notCarried: { code: code?.notCarried ?? [], figma: figma?.notCarried ?? [] },
    base: nextBase({ ...base, facts: Object.fromEntries(agreed) }, decisions, set, names),
    relays: {},
    worth: {},
    variables: [],
    nodes: new Map(),
    stood: new Map(),
    draws: false,
    space: null,
    drawn: [],
  };
  // Said once (0054): what the contract keeps on one side, the other side is not given. For a text that only an instance shows, Figma has the instance's own property (0167).
  const elsewhere = contract.anatomy ? lentTexts(contract.anatomy.root, contract.props) : [];
  for (const prop of contract.props.filter(({ name }) => !elsewhere.includes(name))) {
    for (const [kept, other] of [["code", "figma"], ["figma", "code"]] as const) {
      const options = typeof prop.only === "object" ? (prop.only[kept] ?? []) : [];
      const what = prop.only === kept ? "this prop" : options.length === 1 ? `the option "${options[0]}"` : options.length ? `${options.length} of its options` : undefined;
      const word = (side: Spoke) => (side === "code" ? "code" : "Figma");
      if (what) result.notCarried[other].push(`${prop.name}: the contract keeps ${what} in ${word(kept)} alone, so ${word(other)} is not given ${options.length > 1 ? "them" : "it"}`);
    }
  }

  const changes = writes("contract").map((d) => ({ address: d.address, value: d.winner }));
  let next = changes.length ? applyFacts(contract, changes, naming) : contract;
  if (changes.length) {
    // The part of a slot that another component is shown in now is that one's: with its words, and its options, which the look gives a value.
    for (const { name, part } of partsOf(next.anatomy)) {
      const its = part.slot !== undefined && changes.some((one) => one.address === addr("props", part.slot!, "slot")) ? stands.get(part.slot) : undefined;
      for (const bag of its ? [(part.styles ??= {}), ...(next.when ?? []).map((rule) => rule.set[name] ?? {})] : []) for (const field of Object.keys(bag)) if (field.startsWith("prop:") || (field === "color" && !("color" in its!.styles!))) delete bag[field];
      if (its) Object.assign(part, { texts: undefined, ...its, styles: { ...its.styles, ...part.styles } });
    }
    // Rules about a prop, an option or a state that just went away go with it.
    const rules = rulesOf(next);
    const kept = prune(rules, spaceOf(next), partsOf(next.anatomy));
    if (JSON.stringify(kept) !== JSON.stringify(rules)) next = withRules(next, kept);
  }
  // Proposed once, with the parts: a true/false prop whose switch changes how what is there looks is drawn in Figma as a variant. So is one that is new
  // to a contract that exists (0476), where the set can have every combination that leaves.
  const late = (prop: Contract["props"][number]) => typeName(prop.type) === "boolean" && (!next.anatomy || !contract.props.some((one) => one.name === prop.name));
  const turned = raw && input.code && code && !input.written && next.props.some(late) ? new Set(restyling(raw, input.code, disabledProp)) : new Set<string>();
  const turns = { ...next, props: next.props.map((prop) => (late(prop) && turned.has(code?.names.get(prop.name) ?? "") ? { ...prop, bindings: { ...prop.bindings, figma: { ...prop.bindings?.figma, kind: "VARIANT" as const } } } : prop)) };
  if (turned.size && (!next.anatomy || (next.reach === undefined && ((space) => space.props.reduce((n, prop) => n * prop.options.length, 1 + space.states.length))(spaceOf(turns)) <= COMBINATION_LIMIT))) next = turns;
  // A prop the setup file calls a slot (0168): code's type does not say it, so it is true or false until here.
  const slots = new Map((input.code?.props ?? []).flatMap((prop) => (prop.slot === undefined ? [] : [[prop.name, prop.slot]])));
  const slot = (prop: Contract["props"][number]) => (prop.type === "boolean" ? slots.get(code?.names.get(prop.name) ?? "") : undefined);
  if (next.props.some(slot)) next = { ...next, props: next.props.map((prop) => ((id) => (id === undefined ? prop : { ...prop, type: { slot: id } }))(slot(prop))) };
  // A text that only a component in this one shows (0167) is kept in code: no property of a set reaches into an instance, whose own stands in the panel.
  const lent = !next.anatomy && raw && input.code && code && input.others ? lentTexts(proposeAnatomy(raw, input.code, code.names, input.others).root, input.code.props, (name) => [...code.names].find(([, one]) => one === name)?.[0] ?? name) : [];
  if (lent.length) next = { ...next, props: next.props.map((prop) => (lent.includes(prop.name) && prop.only === undefined ? { ...prop, default: wordsFor(next, prop.name, naming), only: "code" } : prop)) };
  // The parts follow code's elements (0472). What the tool has just written has the ones the contract says.
  const went = next.anatomy && raw && input.code && code && contract.bindings.code ? follow(next, input.code, raw, code.names, input.others, base.look?.tree, new Set([base.look?.code.styles ?? {}, ...(base.look?.code.when ?? []).map((rule) => rule.set)].flatMap((set) => Object.keys(set)))) : undefined;
  if (went && !input.written) {
    next = went.contract;
    result.followed = went.said;
    result.hands.push(...went.doubts);
  }
  next = loosen(next, contract, naming);
  // And they follow a designer who tied a layer to a property (0477): the words it says, or whether it is shown. Where Figma has not followed code yet, code's word stands.
  const waiting = new Set([...(base.look?.tree?.tied ?? []), ...(went?.tied ?? [])]);
  const ties = next.anatomy && figma && input.figma && !stranger && !input.written ? [...tiesOf(input.figma, figma.names, partsOf(next.anatomy, "figma"))].filter(([name]) => name !== "root" && !waiting.has(name)) : [];
  const plain = (name: string | undefined, type: "text" | "boolean") => next.props.some((prop) => prop.name === name && typeName(prop.type) === type && !isSwitch(prop));
  for (const [name, { text, visible }] of ties) {
    const { part } = partsOf(next.anatomy).find((one) => one.name === name)!;
    const [says, shows] = [plain(text, "text") && part.text !== undefined && (typeof part.text === "string" || part.text.prop !== text), plain(visible, "boolean") && part.visible?.prop !== visible];
    if ((says && typeof part.text === "object") || (shows && part.visible)) result.hands.push(`Figma ${says ? `gives ${name} the words of "${text}"` : `shows ${name} by "${visible}"`}, and the contract and code ${says ? `those of "${(part.text as { prop: string }).prop}"` : `by "${part.visible!.prop}"`}. Change it in code, or put the layer back.`);
    else if (says || shows) {
      const turn = (one: Part, at: string): Part => (at === name ? { ...(shows && { visible: { prop: visible! } }), ...one, ...(says && { text: { prop: text! } }) } : { ...one, ...(one.parts && { parts: Object.fromEntries(Object.entries(one.parts).map(([key, inner]) => [key, turn(inner, key)])) }) });
      next = { ...next, anatomy: { ...next.anatomy!, root: turn(next.anatomy!.root, "root") } };
      (result.followed ??= []).push(`${name}: Figma ${says ? `gives it the words of "${text}"` : `shows it by "${visible}"`} now`);
      waiting.add(name);
    }
  }
  if (waiting.size && next.anatomy) next = withRules(next, prune(rulesOf(next), spaceOf(next), partsOf(next.anatomy)));
  // What a new part of another component is given has no value yet: the look gives it one.
  result.errors = validateContract(next.anatomy && (went?.said.length || stands.size) ? { ...next, anatomy: JSON.parse(JSON.stringify(next.anatomy, (_, value) => value ?? undefined)) } : next);
  if (result.errors.length && turning.size && !input.allowDelete) result.errors = [...turning].map(([name, of]) => `${of} is a true/false prop in code now, and a text here. dsc sync --apply --allow-delete takes the text out, and ${name} stands for the prop from then on`);
  if (result.errors.length) return result;
  const after = contractFacts(next, naming);
  result.errors = clashes(after, disabledProp);
  if (result.errors.length) return result;
  result.contract = next;
  result.relays = Object.fromEntries(writes("contract").map((d) => [d.address, { value: after.get(d.address) ?? null, from: d.from }]));
  // What only the contract asks of the other sides has to still be in it after its own changes.
  for (const d of decisions) {
    const alone = d.action === "write" && d.from.length === 1 && d.from[0] === "contract" && d.winner !== undefined;
    if (alone && after.get(d.address) !== d.winner) [d.action, d.to] = ["none", []];
  }
  for (const [name, now] of renamed ?? []) (result.followed ??= []).push(`prop ${name}: in code it is ${now} now, and was ${contract.props.find((prop) => prop.name === name)!.bindings?.code?.prop ?? name}`);

  let want: Facts | null = null;
  if (figma) {
    want = new Map(figma.facts);
    for (const d of writes("figma")) {
      if (d.winner === undefined) want.delete(d.address);
      else want.set(d.address, d.winner);
    }
    // How a prop that comes new is drawn is the look's to say, and no fact of code's: a set that is there gets it as a variant in the same write (0476).
    for (const [address, value] of after) if (value === "VARIANT" && address.endsWith("/figma/kind") && !facts.has(address)) want.set(address, value);
  } else if (input.createFigma) {
    want = new Map([...after].filter(([address]) => sidesFor(address, next.props).includes("figma")));
  }
  if (want) {
    const { late, ...plan } = planFigma(input.figma, figma?.names ?? null, want, naming, next.name);
    Object.assign(result, plan);
    if (late) result.hands.push(late);
  }
  // Another component in a slot is a new default of the set's own property (0552).
  for (const prop of figma && !result.problems.length ? next.props.filter(slotOf) : []) {
    const now = writes("figma").find((d) => d.address === addr("props", prop.name, "slot"))?.winner, other = input.others?.contracts.get(String(now)), id = other?.bindings.figma?.nodeId;
    if (now !== undefined && (id === undefined || prop.bindings?.figma?.open)) result.problems.push(`${prop.name} is to be shown with ${other?.name ?? now}${id === undefined ? ", which has no set in Figma" : ": put an instance of it in that slot of the set by hand"}`);
    else if (now !== undefined) result.ops.push({ op: "setDefault", name: swapLabel(prop, naming), kind: "INSTANCE_SWAP", default: id!, of: other!.name });
  }
  // With no property for Figma to hold, a look is still something to draw: an icon, which others show as an instance (0170).
  if (input.createFigma && next.anatomy && !result.ops.length && !result.problems.length) result.ops = [{ op: "create", name: next.name, axes: [], props: [] }];
  if (code) result.edits = planCode(decisions, code, after, disabledProp).map((edit) => (edit.kind === "addProp" && next.props.some((prop) => slotOf(prop) && (prop.bindings?.code?.prop ?? prop.name) === edit.prop) ? { ...edit, slot: true as const } : edit));
  // A prop that a part goes by, and that code takes and does nothing with (0477), is a person's to use.
  for (const { name: prop, unused } of input.code?.props ?? []) for (const { name, part } of unused && !input.written ? partsOf(next.anatomy, "code") : []) {
    const by = (key: string | undefined) => key !== undefined && code?.names.get(key) === prop;
    if (by(part.visible?.prop)) result.edits.push({ kind: "manual", text: `show ${name} only where ${prop} is given: the component takes it and does not use it yet` });
    for (const [its, said] of Object.entries({ words: part.text, ...part.texts })) if (typeof said === "object" && by(said.prop)) result.edits.push({ kind: "manual", text: `show ${prop} as the ${its} of ${name}: the component takes it and does not use it yet` });
  }
  decideLook({ input, next, facts, raw, why: code ? (why ?? "") : (unread.code ?? "not read"), code, figma, stranger, unread, ...(went && { went: input.written ? { ...went, moved: [], tied: [] } : went }) }, result);
  return result;
}

/**
 * The mounts with the width each one's box is given (0050): what the contract's rules give the root as its shown width in the combination the
 * mount is of, where the root fills there; also in one with an option the contract does not have yet. A contract with no parts yet gives none.
 */
export function withWidths(cases: RenderCase[], contract: Contract): RenderCase[] {
  const [props, rules] = [spaceOf(contract).props, contract.anatomy ? rulesOf(contract) : undefined];
  const inCode = (name: string) => contract.props.find((prop) => prop.name === name)?.bindings?.code?.prop ?? name;
  return cases.map((c) => {
    // A prop code does not have stands at rest there.
    const cell = { values: Object.fromEntries(props.map((prop) => [prop.name, String(((asked) => (asked === undefined ? c.props[inCode(prop.name)] : asked in c.props))(textOf(inCode(prop.name))) ?? prop.default ?? prop.options[0])])), state: c.state };
    const width = rules && valueAt(rules, cell, "root", "width") === "fill" ? valueAt(rules, cell, "root", SHOWN_WIDTH) : null;
    return !width || width === "none" ? c : { ...c, width };
  });
}
/**
 * Whether a look was rendered with every mount's box at the width this contract gives it (0050). An evaluation counts only where its look was
 * rendered so for the contract it leaves. `cases` is the plan as it is now: the one the look was rendered from, but after a run that gave the
 * contract switches or another rest. Then the mounts are not the plan's, and the look does not count: code is rendered again.
 */
export function atItsWidths(raw: RawLook, cases: RenderCase[], contract: Contract): boolean {
  const mounts = [...raw.mounts, ...(raw.bare ?? [])];
  // The mounts also have to be the ones the contract now asks for: around the rest it has (0056), and with the true/false props it draws as variants.
  const same = (c: RenderCase, mount?: RawMount) => mount !== undefined && variantKey(c.values) === variantKey(mount.values) && c.state === mount.state && c.flip === mount.flip;
  return withWidths(cases, contract).every((c, i) => c.width === mounts[i]?.width && same(c, mounts[i]));
}
/** How far a contract has its mounts go (0056), for renderPlan: its reach, and the option each option prop rests at, by the prop's name in code. */
const restOf = (contract: Contract): Record<string, string> => Object.fromEntries(contract.props.flatMap((prop) => (typeof prop.default === "string" ? [[prop.bindings?.code?.prop ?? prop.name, prop.default]] : [])));
export const nearOf = (contract: Contract): Near | undefined => (contract.reach === undefined ? undefined : { reach: contract.reach, rest: restOf(contract) });

/** Gives each text prop of code's the words the contract has for it, where they are someone's own (0099): not the tool's, as a page gives them back, and no other prop's. */
export function shownWords(component: CodeComponent, contract: Contract, naming: Naming): void {
  const own = contract.props.filter((prop) => prop.type === "text" && typeof prop.default === "string" && /^\S+( \S+)*$/.test(prop.default) && prop.default !== defaultFor(prop.name, "text", [], naming));
  for (const prop of own.filter((prop) => own.every((other) => other === prop || other.default !== prop.default)))
    for (const mine of component.props) if (mine.type === "text" && mine.name === (prop.bindings?.code?.prop ?? prop.name)) mine.shown = prop.default as string;
}

/** Why there is no rendered look to read. Undefined when there is one. */
function noLook(input: Input): string | undefined {
  if (!input.raw) return input.noLook ?? "the look was not read";
  if (input.raw.mounts.some((mount) => mount.root)) return undefined;
  const error = input.raw.mounts.find((mount) => mount.error !== undefined)?.error;
  return error === undefined ? "the component rendered nothing" : `the component did not render: ${error}`;
}

interface LookSides {
  input: Input;
  /** The contract after the changes to its props and states. */
  next: Contract;
  /** The facts of the contract as it came in. */
  facts: Facts;
  raw: RawLook | null;
  /** Why code's look was not read, when it was not. */
  why: string;
  code: CodeReading | null;
  figma: FigmaReading | null;
  stranger: boolean;
  unread: Partial<Record<Side, string>>;
  /** What the parts of the contract followed in code (0472). */
  went?: Followed;
}

/**
 * The look: every field of every part in every combination. Decides it with the contract in the
 * middle, puts what the contract takes into its rules, plans the drawing in Figma, leaves code its
 * changes as lines to do by hand, and moves each side's last agreed copy. Adds all of it to `result`.
 */
function decideLook({ input, next, facts, raw, why, code, figma, stranger, unread, went }: LookSides, result: Evaluation): void {
  const { base, contract } = input;
  // A contract with no parts yet gets them proposed: from code where it names a component there, else from the layers of its set in Figma.
  const fromCode = !next.anatomy && raw && code && input.code ? proposeAnatomy(raw, input.code, code.names, input.others, new Set(next.props.filter((prop) => prop.type === "boolean" && prop.bindings?.figma?.kind === "VARIANT").map((prop) => prop.name))) : undefined;
  const drawn = !next.anatomy && !contract.bindings.code && input.figma && figma ? proposeFromFigma(input.figma, figma.names, input.others) : undefined;
  const proposed = fromCode ?? drawn?.anatomy;
  const anatomy = next.anatomy ?? proposed;
  if (!anatomy) return;
  // In a set a designer drew, an instance with a swap on it is in the slot of the property that shows it (0168).
  const swaps = drawn?.swaps ?? new Map<string, { slot: string; swap: string; open?: true }>();
  const filled = next.props.map((prop) => ((one) => (one && prop.type === "boolean" ? { ...prop, type: { slot: one.slot }, bindings: { ...prop.bindings, figma: { ...prop.bindings?.figma, ...(one.open && { open: true as const }), ...(one.swap === swapLabel({ ...prop, bindings: { figma: { ...(one.open && { open: true }) } } }, input.naming) ? {} : { swap: one.swap }) } } } : prop))(swaps.get(prop.name)));
  // One that no property shows is a prop of its own, always given (0196).
  const given = [...swaps].filter(([name]) => !next.props.some((prop) => prop.name === name)).map(([name, { slot, swap, open }]): Prop => ({ name, type: { slot }, default: true, bindings: { figma: { kind: "INSTANCE_SWAP", swap, ...(open && { open }) }, code: { prop: name } } }));
  const start: Contract = proposed ? { ...next, props: [...filled, ...given, ...(drawn?.lent ?? [])], anatomy: proposed } : next;
  // The instance swap of a slot is carried with its part.
  const known = new Set(start.props.flatMap((prop) => (slotOf(prop) ? [`${swapLabel(prop, input.naming)}: ${prop.bindings?.figma?.open ? "a slot" : "an instance-swap"} property`] : [])));
  result.notCarried.figma = result.notCarried.figma.filter((line) => !known.has(line));
  // Every combination is laid out below, so more than the limit are not. It is said, with what multiplies.
  const space = spaceOf(start), { split, per, times, count: counted } = countsOf(space), [reach, count] = [space.reach ?? Infinity, counted()];
  const factors = (side: Spoke) => per(side).filter(([, options]) => !split || options > 1).map(([name, options]) => `${name} ${options}`).join(" × ");
  const within = `at most ${reach} ${reach === 1 ? "prop" : "props"} away from rest`;
  const inStates = (space.states.length ? `, each at rest and in ${space.states.length} ${space.states.length === 1 ? "state" : "states"}` : "") + (space.reach === undefined ? "" : `, with ${within}`);
  if (count > COMBINATION_LIMIT) return void (result.tooMany = `it has ${count} combinations of options and states (${split ? `in code ${factors("code")}, in Figma ${factors("figma")}` : factors("code")}${inStates}), and the limit is ${COMBINATION_LIMIT}`);
  const flat = partsOf(anatomy);
  const names = flat.map((part) => part.name);
  const all = cells(space);
  // What lies beyond a contract's reach (0056) is in none of this: said once, with how many it holds.
  if (count < counted(Infinity)) result.notCarried.code.push(`the contract holds ${count} of its ${counted(Infinity)} combinations of options and states: those with ${within} ("reach": ${reach})`);
  // A part that a true/false prop shows is read with that prop on, which is one more prop away where the combination has it off. In the
  // combinations at the edge of the reach it is therefore not held: no side has a word on it there, and it is said once.
  const rest = restCell(space).values;
  const edge = new Map(all.filter((cell) => awayOf(space, cell.values) === reach).map((cell) => [cellKey(cell), cell.values]));
  /** Each such part, with the prop that shows it or a part above it. */
  const brought = new Map<string, string>();
  for (const { name, parent, part } of flat) {
    const by = start.props.find((prop) => prop.name === part.visible?.prop);
    const prop = by && by.default !== true && !isSwitch(by) ? by.name : brought.get(parent ?? "");
    if (prop !== undefined) brought.set(name, prop);
  }
  const out = (part: string, values?: Record<string, string>) => ((by) => by !== undefined && values !== undefined && values[by] === rest[by])(brought.get(part));
  // Not held there: such a part, and the order of the parts of the box it is in, which is not told without it.
  const beyond = (at: string) => ((p) => p !== undefined && (out(p.part, edge.get(p.cell)) || (p.field === Z_ORDER && flat.some((one) => one.parent === p.part && out(one.name, edge.get(p.cell))))))(lookParts(at));
  if (edge.size && brought.size) result.notCarried.code.push(`${brought.size} ${brought.size === 1 ? "part that a true/false prop shows is" : "parts that a true/false prop shows are"} held only where at most ${reach - 1} other ${reach === 2 ? "prop is" : "props are"} away from rest (${[...brought.keys()].slice(0, 3).join(", ")}${brought.size > 3 ? ", …" : ""}): the prop that shows ${brought.size === 1 ? "it" : "them"}, switched, is one more`);
  // A part the contract keeps on one side (0057), with the parts in it: the other side has no word on it and is not given it. Said once a part.
  const apart = new Map<string, Spoke>();
  for (const { name, parent, part } of flat) {
    const side = part.only ?? apart.get(parent ?? "");
    if (side) apart.set(name, side);
    if (part.only) result.notCarried[part.only === "code" ? "figma" : "code"].push(`${name}: the contract keeps this part in ${part.only === "code" ? "code alone, so Figma" : "Figma alone, so code"} is not given it`);
  }
  const lacks = (side: Spoke, at: string) => ((kept) => kept !== undefined && kept !== side)(apart.get(lookParts(at)?.part ?? ""));
  // The combinations a side does not show (0054). It has no word on them, and none is missed.
  const [offCode, offFigma] = (["code", "figma"] as const).map((side) => new Set(split ? all.filter((cell) => !shows(space, side, cell)).map(cellKey) : []));
  const off = (side: Set<string>, at: string): boolean => side.size > 0 && side.has(lookParts(at)!.cell);
  const addresses = all.flatMap((cell) => flat.flatMap((part) => part.fields.map((field) => lookAddr(cell, part.name, field))));
  const rules = rulesOf(start);
  const said = unfold(rules, space);
  // A component in this one may have got a prop since its part was made (0490): each side is asked for that too.
  const asked: Anatomy = JSON.parse(JSON.stringify(anatomy));
  for (const { part } of partsOf(asked)) for (const [field, rest] of restsIn(part, input.others)) (part.styles ??= {})[field] ??= rest;
  const k = raw && code && input.code ? codeLook(raw, asked, space, input.code, code.names, input.disabledProp, input.others, went?.tree.gone) : null;
  if (k) result.seen = k.seen;
  // What each side last agreed to, also on a prop of a component in this one that the contract does not say yet (0490). A set this contract was
  // never paired with agreed to nothing. A part that had a layer then, and has none in any variant now, is one a designer took out (0469).
  const nothing = (): Rules => ({ styles: {}, when: [] });
  const wasCode = unfold(prune(base.look?.code ?? nothing(), space, partsOf(asked)), space);
  const wasFigma = stranger ? new Map<string, string>() : unfold(prune(base.look?.figma ?? nothing(), space, partsOf(asked)), space);
  // Where Figma's border takes no room, it is an outline, or lines that are inner shadows (0191, 0554): in every combination of a part that has no look yet, or that has such somewhere and
  // a border nowhere, and else in each that has such and no border. That is told by what was agreed with Figma, else by the contract, else by code: a border that came since is not Figma's.
  const partKey = (cell: Cell, part: string) => addr(variantKey(cell.values), cell.state, part);
  const ringed = new Set(flat.flatMap(({ name }) => {
    const words = (cell: Cell, field: string) => ((at) => [wasFigma, said, k?.facts].flatMap((one) => one?.get(at) ?? []))(lookAddr(cell, name, field));
    const bare = all.filter((cell) => WIDTHS.every((field) => (words(cell, field)[0] ?? "0px") === "0px")), lined = bare.filter((cell) => words(cell, "outline-width").some((one) => one !== "0px") || words(cell, "box-shadow").some((one) => one.includes("inset")));
    return (bare.length === all.length && (lined.length || (!k && ![rules.styles, ...rules.when.map((rule) => rule.set)].some((set) => Object.keys(set[name] ?? {}).length))) ? all : lined).map((cell) => partKey(cell, name));
  }));
  // Where a look can be said in two ways, the contract's word stands if it is one of them (0211), and else what was last agreed: a side that still
  // has that has not moved, also where the contract has (0245). Where the contract says nothing yet, so does the word the other side has.
  const told = (was: Map<string, string>, theirs?: Map<string, string>) => (at: string, now: string | undefined, other: string) => said.get(at) !== now && [said.get(at), was.get(at), said.has(at) ? undefined : theirs?.get(at)].includes(other);
  const f = figma && input.figma ? figmaLook(input.figma, figma.names, asked, space, input.file ?? { variables: [], fonts: {} }, input.others, ringed, new Set([...wasFigma.keys()].map((at) => lookParts(at)!.part)), stranger ? {} : base.figma.variants, new Set([...(stranger ? [] : (base.look?.tree?.moved ?? [])), ...(went?.moved ?? [])]), new Set([...(stranger ? [] : (base.look?.tree?.tied ?? [])), ...(went?.tied ?? [])]), told(wasFigma, k?.facts), (name) => ((prop) => (prop?.only === "code" && typeof prop.default === "string" && prop.default !== defaultFor(name, "text", [], input.naming) ? prop.default : undefined))(start.props.find((prop) => prop.name === name))) : null;
  if (f) [result.nodes, result.stood] = [new Map(f.nodes), f.stood];
  // A layer someone adds to a set after the contract was held against it is said until the contract has a part for it. Those there were before are not (0471).
  const extra = stranger ? undefined : base.look?.extra, sees = (line: string, at: string[]) => void result.hands.push(line.replace("\n", `${((where) => (where === "every combination" ? "" : ` (${where})`))(cover(at, space))}. `));
  for (const [line, at] of f?.told ?? []) sees(line, at);
  for (const [key, at] of f?.extra ?? []) if (extra && !extra.includes(key)) sees(`Figma has a new layer in ${key.split("/")[0]}, "${key.slice(key.indexOf("/") + 1)}", and code has no element for it\nAdd one in code and a part for it in the contract, or, where code need not have it, a part with "only": "figma" alone.`, at);
  // A color is worth what its variable says, which a layer may not show: a text's paint stays at full opacity whatever the variable's is (0431).
  // Of the variables with the token's name it is one this set is bound to, in the first mode whose red, green and blue the layer shows.
  const used = boundIn(input.figma ? [input.figma] : []), solid = (one: Rgba) => color({ ...one, a: 1 });
  const tint = (token: string, plain: Rgba): string => color((input.file?.variables ?? []).filter((one) => used.has(one.id) && tokenOf(one) === token)
    .flatMap((one) => (one.modes ?? []).flatMap(({ value }) => (typeof value === "object" ? [{ r: value.r * 255, g: value.g * 255, b: value.b * 255, a: value.a }] : []))).find((one) => solid(one) === solid(plain)) ?? plain);
  for (const [at, plain] of f ? f.worth : []) {
    const [value, field] = [f!.facts.get(at)!, lookParts(at)!.field];
    if (isToken(value)) result.worth[tokenId(value)] ??= [field, ((shows) => (shows ? tint(tokenId(value), shows) : plain))(colorOf(plain))];
    const [ours, shown] = [value, plain].map((one) => (isToken(value) ? [] : (backgroundsOf(one) ?? []).flatMap((back) => ("stops" in back ? back.stops : []))));
    for (const [n, { token }] of ours!.entries()) if (token !== undefined) result.worth[token] ??= ["color", tint(token, shown![n]!.color)];
    for (const [n, { token, sized }] of isToken(value) ? [] : (shadowsOf(value) ?? []).entries()) {
      if (token !== undefined) result.worth[token] ??= ["color", tint(token, shadowsOf(plain)![n]!.color)];
      for (const [gauge, id] of Object.entries(sized ?? {})) result.worth[id] ??= ["outline-width", px(shadowsOf(plain)![n]![gauge as Gauge])];
    }
  }
  // A part whose layer a variant does not have is not displayed there (0078). Where the contract, or else code, says the same, that is
  // agreement: Figma has no word on the rest of the part there, and no layer is made for it. Said once.
  // So is what is in such a part (0469): it has no layer to stand in, and the contract says nothing of it there.
  const gone = new Set<string>();
  for (const cell of f ? all : []) {
    for (const { name, parent } of flat) {
      const at = lookAddr(cell, name, "display");
      if (f!.undrawn.has(partKey(cell, name)) && (gone.has(`${cellKey(cell)}\0${parent}`) || (f!.facts.get(at) === "none" && (said.get(at) ?? k?.facts.get(at)) === "none"))) gone.add(`${cellKey(cell)}\0${name}`) && f!.undrawn.delete(partKey(cell, name));
    }
  }
  const absent = (at: string) => ((p) => p !== undefined && p.field !== "display" && gone.has(`${p.cell}\0${p.part}`))(lookParts(at));
  const lone = [...new Set([...gone].map((key) => key.slice(key.indexOf("\0") + 1)))].sort();
  if (gone.size) result.notCarried.figma.push(`${lone.length} ${lone.length === 1 ? "part has" : "parts have"} no layer in the variants where ${lone.length === 1 ? "it is" : "they are"} not displayed (${lone.join(", ")}): none is made there`);
  // A variable code has no token for is compared by what it is worth on its layer, where that is what the contract says (0061). Said once.
  const worth = [...(raw && f ? f.worth : [])].filter(([at, plain]) => tokensIn(f!.facts.get(at)!).some((id) => !(id in raw!.tokens)) && (said.get(at) ?? k?.facts.get(at)) === plain);
  if (worth.length) result.notCarried.figma.push(`${worth.length} ${worth.length === 1 ? "value" : "values"} that Figma holds as a variable code has no token for (${[...new Set(worth.flatMap(([at]) => tokensIn(f!.facts.get(at)!).filter((id) => !(id in raw!.tokens))))].sort().join(", ")}) are compared by what the variable is worth there`);
  for (const [at, plain] of worth) f!.facts.set(at, plain);
  // A variant's own frame is the variant, and Figma cannot hide it (0070). Where the component is not displayed, by the contract or, where that
  // does not say, by code, Figma's variant stands for it and no difference is counted. Said once.
  const top = flat.find((one) => one.parent === undefined)?.name ?? "";
  const hidden = f ? all.map((cell) => lookAddr(cell, top, "display")).filter((at) => f.facts.get(at) === "shown" && (said.get(at) ?? k?.facts.get(at)) === "none") : [];
  if (hidden.length) result.notCarried.figma.push(`${hidden.length} ${hidden.length === 1 ? "combination where the component is not displayed is" : "combinations where the component is not displayed are"} drawn shown: a variant's own frame cannot be hidden in Figma`);
  // Nor is it held as a picture there: the browser has nothing to show beside it (0228).
  for (const at of hidden) f!.facts.set(at, "none"), result.nodes.delete(lookParts(at)!.cell);

  // Until the contract says it, the part stands at what was last agreed, else at that component's own default. Where no copy has a word on it, both are from before the prop, and each side
  // stood there too: it has changed what it has now, or is behind a contract that says another. While Figma has no such property and code is at rest, nothing is said.
  const [later, stands] = [[] as (readonly [string, string])[], new Map<string, [now: string, rest: string]>()];
  for (const { name, part, fields } of flat) for (const [field, rest] of restsIn(part, input.others)) {
    const [at, its] = [all.map((cell) => lookAddr(cell, name, field)), fields.includes(field)];
    const had = at.flatMap((one) => wasCode.get(one) ?? wasFigma.get(one) ?? [])[0], was = had ?? rest;
    if (!its && f && at.every((one) => !f.facts.has(one) && (k?.facts.get(one) ?? was) === was)) continue;
    for (const one of at) if (!said.has(one)) stands.set(one, [was, rest]);
    if (!its) at.forEach((one) => said.set(one, was)), (fields as string[]).push(field), addresses.push(...at), ((rules.styles[name] ??= {})[field] = was), later.push([name, field]);
    if (had === undefined) for (const [copy, side] of [[base.look?.code, wasCode], [stranger ? undefined : base.look?.figma, wasFigma]] as const) if (copy?.styles[name]) for (const one of at) if (!its || said.get(one) !== rest) side.set(one, rest);
  }
  // A length code was laid out at a hair off what the contract says, or else what was last agreed, is that one (0192). Zero is nothing, not little.
  // So is one within a pixel that this machine could only measure in another font (0218).
  const near = (one: string, other: string | undefined, by = HAIR) => ((a, b) => !!a && !!b && Math.abs(a - b) <= by + 1e-9)(pxOf(one), pxOf(other ?? ""));
  for (const [at, value] of k?.facts ?? []) {
    const [field, agreed] = [lookParts(at)?.field ?? "", [said.get(at), wasCode.get(at)]];
    const same = LAID.has(field) || k!.rough.has(at) ? agreed.find((one) => near(value, one, k!.rough.has(at) ? 1 : HAIR)) : undefined;
    if (same !== undefined) k!.facts.set(at, same);
  }
  // How an underline is drawn is asked of a side only where its text has one (0433).
  const unlined = (side: { facts: Map<string, string> } | null, at: string) => ((p) => p !== undefined && (UNDERLINE as readonly string[]).includes(p.field) && side?.facts.get(at.slice(0, -p.field.length) + "text-decoration-line") !== "underline")(lookParts(at));
  // Where Figma has come to one of code's two words, code says that one, and nothing is asked of it (0533).
  const words = (also: Also | undefined) => [...(also ?? [])].flatMap(([at, said]) => [said].flat().map((one) => [at, one] as const));
  const news = (at: string) => (wasFigma.has(at) && ![f?.facts.get(at), f?.also.get(at)].flat().includes(wasFigma.get(at)) ? f?.facts.get(at) : undefined);
  for (const [at, other] of words(k?.also)) if (news(at) === other || (news(at) !== k!.facts.get(at) && told(wasCode)(at, k!.facts.get(at), other))) k!.facts.set(at, other);
  for (const [at, other] of words(f?.also)) if (told(wasFigma, k?.facts)(at, f!.facts.get(at), other)) f!.facts.set(at, other);
  for (const side of [k, f]) for (const at of [...(side?.facts.keys() ?? [])]) if (unlined(side, at)) side!.facts.delete(at);
  /** A length in pixels, a token's too where code knows the token. */
  const long = (value: string): number | undefined => pxOf(isToken(value) ? (raw?.tokens[tokenId(value)]?.resolved ?? "") : value);
  // Figma binds no variable to how thick an underline is and how far off. One worth what the contract's token is, with no note that it was written for it, is given that (0433).
  for (const [at, value] of f?.facts ?? []) if (/\/text-(decoration-thickness|underline-offset)$/.test(at)) ((ours) => isToken(ours) && long(ours) !== undefined && long(ours) === pxOf(value) && f!.facts.delete(at) && f!.cant.set(at, UNWRITTEN))(said.get(at) ?? "");
  // One drawing can be written in many ways. A side whose drawing draws what the contract's does has the contract's (0425).
  for (const { name, part } of flat.filter((one) => one.kind === "icon")) for (const cell of all) {
    const at = lookAddr(cell, name, "drawing"), [ours, markup] = [said.get(at) ?? "auto", (word: string) => (word === "auto" ? part.svg : word)];
    const box = ["width", "height"].map((field) => long(said.get(lookAddr(cell, name, field)) ?? k?.facts.get(lookAddr(cell, name, field)) ?? "") ?? 0) as [number, number];
    for (const facts of [k?.facts, f?.facts, wasCode, wasFigma]) ((its) => its !== undefined && its !== ours && sameShapes(markup(its), markup(ours), box[0] && box[1] ? box : undefined) && facts!.set(at, ours))(facts?.get(at));
  }
  // A designer's drawing is the one it was agreed to be, for as long as its shapes are what they were (0461). Of one that was never agreed on, nothing
  // here reads a path, and the same shapes can be written in many ways: it is the contract's where the two change in the same combinations (0417), and
  // the one at the first of the others stands for the part's own. One the tool made and a person changed is another drawing.
  const pens = f?.sketched.size ? flat.filter((one) => one.kind === "icon") : [], penned = stranger ? {} : (base.look?.drawn ?? {});
  const markIn = (part: Part) => (word: string) => markOf(word === "auto" ? part.svg : word);
  for (const { name, part } of pens) {
    const mark = markIn(part), places = all.map((cell) => lookAddr(cell, name, "drawing")).filter((at) => f!.sketched.has(at)), known = penned[name] ?? {};
    const words = [...new Set(places.flatMap((at) => [said.get(at) ?? "auto", wasFigma.get(at) ?? "auto"]))].map((word) => [word, known[mark(word)]] as const);
    // One drawing exported from several variants can be written another way in each: the first of them stands for all.
    for (const [i, at] of places.entries()) ((print) => ((as) => as !== undefined && f!.facts.set(at, f!.facts.get(as)!))(print && places.slice(0, i).find((one) => ((its) => its !== undefined && samePrint(its, print))(f!.sketched.get(one)!.print))))(f!.sketched.get(at)!.print);
    const held = places.flatMap((at) => {
      const [{ print, edited }, mine] = [f!.sketched.get(at)!, said.get(at) ?? "auto"];
      const was = print === undefined ? undefined : words.filter(([, of]) => of !== undefined && samePrint(of, print)).map(([word]) => word);
      if (was?.length) f!.facts.set(at, was.includes(mine) ? mine : was[0]!);
      // Where the sides agreed on a drawing here and no print of one is known, the one that stood here was the tool's, and a person has put another in its place.
      return was?.length || edited || (print !== undefined && (known[mark(mine)] !== undefined || (wasFigma.has(at) && base.look?.tree !== undefined))) ? [] : [[at, f!.facts.get(at)!, mine] as const];
    });
    const [theirs, ours] = [new Map<string, Set<string>>(), new Map<string, Set<string>>()];
    for (const [, its, mine] of held) theirs.set(its, (theirs.get(its) ?? new Set()).add(mine)), ours.set(mine, (ours.get(mine) ?? new Set()).add(its));
    const first = held.find(([, , mine]) => mine === "auto")?.[1];
    for (const [at, its, mine] of held) f!.facts.set(at, theirs.get(its)!.size === 1 && ours.get(mine)!.size === 1 ? mine : its === first ? "auto" : its);
  }
  // A variable that is another's alias says that one's token too (0252): where that is what the contract says, or was agreed, it stands, and the last
  // agreed copy keeps the layer's own word. A layer bound to such a variable since then is a change in Figma like any other (0482).
  const [alias, kept, folded] = [unaliased(input.file ?? { variables: [], fonts: {} }), stranger ? undefined : base.look?.tied, new Set<string>()];
  const tied = unfold(prune(kept ?? nothing(), space, flat), space);
  for (const [at, value] of [...(f?.facts ?? []), ...words(f?.also)]) {
    const to = said.get(at) === f!.facts.get(at) ? undefined : [said.get(at), wasFigma.get(at)].find((one) => alias(value, one));
    if (to !== undefined && (!kept || !wasFigma.has(at) || tied.get(at) === value)) f!.facts.set(at, to), tied.set(at, value), folded.add(`${value} for ${to}`);
    else if (value === said.get(at)) tied.delete(at);
  }
  if (folded.size) result.notCarried.figma.push(`the contract's token is kept where a layer has a variable that takes its value from that token's (${[...folded].sort().join(", ")}): in another mode the two can differ`);
  // An order says how what shows stands: cut to the parts a side has (0251) and displays (0424), one that says there what the contract's says is the
  // contract's, and the parts' own order is `auto`.
  for (const [side, of] of [[k, "code"], [f, "figma"]] as const) for (const box of side ? new Set(flat.map((one) => one.parent)) : []) {
    // One that Figma paints on its parent's frame (0256) has no layer to stand in an order.
    const mine = partsOf(anatomy, of).filter((one) => box !== undefined && one.parent === box && !(of === "figma" && one.part.bindings?.figma?.layer === ".")).map((one) => one.name);
    for (const cell of mine.length ? all : []) {
      const [at, there] = [lookAddr(cell, box!, Z_ORDER), mine.filter((name) => side!.facts.get(lookAddr(cell, name, "display")) !== "none")];
      const cut = (order: string) => (order === "auto" ? there : order.split(" ").filter((name) => there.includes(name))).join();
      const [has, stands] = [side!.facts.get(at), [said.get(at), "auto"]];
      const same = has === undefined ? undefined : stands.find((one) => one !== undefined && cut(one) === cut(has));
      if (same !== undefined) side!.facts.set(at, same);
    }
  }
  // The width a root that fills is shown at (0050) has two sides, the contract and Figma. Code is mounted in a box of that width and has no word
  // on it. Whether the root is as wide as `want` in the mount of that combination: undefined where its box was not given that width, else true,
  // or how it is not. This is the one place a laid-out width is held against a declared one, a token's length too.
  const fits = (shown: string, want: string): string | true | undefined => {
    const at = k?.widths.get(shown);
    if (!at || at.told !== want) return undefined;
    const wide = long(want);
    if (wide === undefined) return "the token gives no length";
    return (at.laid !== undefined && Math.abs(at.laid - wide) <= LAID_STEP) || `the component is ${at.laid === undefined ? "of no width the browser gives" : px(at.laid)} wide in a box that wide`;
  };
  // Where the contract has no word on it yet, it starts at none: code has none to give.
  const unsaid = addresses.filter((at) => !said.has(at) && lookParts(at)?.field === SHOWN_WIDTH);
  for (const at of unsaid) said.set(at, "none");
  // The setup file's width is the first value, where the parts are proposed from code and code's root fills, or where code's root begins to (0563).
  // A look rendered at another width takes it for now. One rendered at it keeps it where the component is that wide in every combination. Else none
  // is declared, and that is said.
  const begins = (at: string) => said.has(at) && said.get(at) !== "fill" && wasCode.has(at) && wasCode.get(at) !== "fill";
  const firsts = input.first === undefined ? [] : all.flatMap((cell) => ((wide, at) => (k?.facts.get(wide) === "fill" && (fromCode || (begins(wide) && said.get(at) === "none")) ? [at] : []))(lookAddr(cell, "root", "width"), lookAddr(cell, "root", SHOWN_WIDTH)));
  const unfit = firsts.map((at) => fits(at, input.first!)).find((how) => typeof how === "string");
  if (unfit !== undefined) result.unfit = `root: the setup file gives a width of ${input.first} (code.width), and ${unfit}, so no width is declared for it`;
  else for (const at of firsts) said.set(at, input.first!);
  // A variant's own frame has nothing to fill in Figma. Where the contract says the root fills (or, while it says nothing, code does), any plain
  // size Figma has there agrees: hug or a number (0008). Where the contract's root has stopped filling, the last agreed copy still says fill:
  // that stood for whatever Figma had, so Figma has not moved from it, and is behind. So for the height. The width has the rules of 0050,
  // which the table in evaluate-look.test.ts holds.
  let bare = false;
  for (const cell of all) {
    const [high, wide, shown] = [lookAddr(cell, "root", "height"), lookAddr(cell, "root", "width"), lookAddr(cell, "root", SHOWN_WIDTH)];
    const fills = (at: string) => (said.get(at) ?? k?.facts.get(at)) === "fill";
    // 1. The width a root is shown at says something only where the root fills. A contract that has it elsewhere is refused before it comes here.
    // 2. What was agreed as the root's own width, before the root filled again, is no width a designer gave it: Figma is behind there. That is a
    // number or a token, never a size word: a frame Figma reads as filling its set agrees with the stand-in word, and says nothing of a width.
    if (fills(wide) && f?.facts.get(wide) !== undefined && !SIZE_WORDS.width!.includes(f.facts.get(wide)!) && wasFigma.get(wide) === f.facts.get(wide)) wasFigma.set(shown, f.facts.get(wide)!);
    const [declared, agreed] = [said.get(shown) ?? "none", wasFigma.get(shown) ?? "none"];
    // With none declared, each side shows the root at a width of its own: said where code's root fills too.
    bare ||= k?.facts.get(wide) === "fill" && fills(wide) && declared === "none";
    for (const at of f && !offFigma!.has(cellKey(cell)) ? [high, wide] : []) {
      const now = f!.facts.get(at);
      // 6. A root that stops filling: a size, or the token that was agreed as its shown width, stood for the last agreed fill. Figma is behind.
      if (!fills(at) && now !== undefined && wasFigma.get(at) === "fill" && (!isToken(now) || (at === wide && now === agreed))) wasFigma.set(at, now);
      if (!fills(at) || (at === high && (now === undefined || isToken(now)))) continue;
      // 2. Figma's word for the shown width is the width of the variant's own frame: a token always, a number where a width is declared or was
      // agreed. A size word says nothing of a width: a frame that hugs, or fills its set, is not drawn at its width yet, which is never a change.
      if (at === wide && now === undefined) f!.facts.delete(shown), f!.cant.set(shown, f!.cant.get(at) ?? "Figma gave no width");
      else if (at === wide && SIZE_WORDS.width!.includes(now!)) wasFigma.set(shown, "none");
      else if (at === wide && (isToken(now!) || declared !== "none" || agreed !== "none")) f!.facts.set(shown, now!);
      if (now !== undefined) f!.facts.set(at, "fill");
    }
  }
  // An option the contract has and the last agreed copy does not: what code first shows for it is where
  // code stands, not a change code made. Else the look of a bare new option would win over the contract's.
  // Until code has shown it, the option is kept in `unseen`, however many runs that takes.
  const unseen: string[] = [];
  for (const prop of space.props) {
    if (base.facts[addr("props", prop.name, "type")] === undefined) continue;
    for (const option of prop.sides?.code ?? prop.options) {
      const name = addr("props", prop.name, "options", option);
      if (!base.look?.unseen?.includes(name) && (base.facts[name] !== undefined || facts.get(name) !== true)) continue;
      const here = all.filter((cell) => cell.values[prop.name] === option).flatMap((cell) => flat.flatMap((part) => part.fields.map((field) => lookAddr(cell, part.name, field))));
      const shown = here.filter((at) => k?.facts.has(at));
      for (const at of shown) wasCode.set(at, k!.facts.get(at)!);
      if (!shown.length) unseen.push(name);
    }
  }
  // So it is with a state the last agreed copy says nothing of (0536), where code has no look of its own for it, or has the part of a designer's that this
  // run has written: pressed, a component shows what hover does, and the pointer is over it.
  const added = (state: string, name = addr("states", state)) => state !== REST && base.facts[name] === undefined && base.look?.code.when.every((rule) => rule.if.state !== state) && (!code?.facts.has(name) || base.relayed?.[name]?.from.join() === "figma");
  for (const cell of all.filter((one) => added(one.state))) for (const { name, fields } of flat) for (const field of fields) ((at) => k?.facts.has(at) && wasCode.set(at, k.facts.get(at)!))(lookAddr(cell, name, field));
  // What nobody sees has no look (0419): a side that does not display a part, or a box it is in, says nothing of it there but that. A designer changes
  // what shows, and the hidden copies in the other variants stay as they were.
  const parentOf = new Map(flat.map((one) => [one.name, one.parent]));
  const hiddenIn = (shown: (at: string) => string | undefined): Set<string> => {
    const out = new Set<string>();
    // A box comes before what is in it.
    for (const cell of all) for (const name of names) if (out.has(`${cellKey(cell)}\n${parentOf.get(name)}`) || shown(lookAddr(cell, name, "display")) === "none") out.add(`${cellKey(cell)}\n${name}`);
    return out;
  };
  const darkHere = hiddenIn((at) => said.get(at));
  const dark = (hidden: Set<string>, at: string) => hidden.size > 0 && ((p) => !!p && hidden.has(`${p.cell}\n${p.part}`) && (p.field !== "display" || hidden.has(`${p.cell}\n${parentOf.get(p.part)}`)))(lookParts(at));
  // A component the tool has just written has no look of its own yet: what it shows is where code stands, and the contract's look is still to come.
  // Else the browser's own look of a bare new component would stand against the contract's as a conflict.
  if (input.written) for (const at of addresses) if (k?.facts.has(at) && !dark(darkHere, at)) wasCode.set(at, k.facts.get(at)!);
  // What this run drew is where Figma stands, also where it could not take the contract's value as it is.
  for (const at of input.drawn ?? []) if (f?.facts.has(at)) wasFigma.set(at, f.facts.get(at)!);

  const [darkCode, darkFigma] = [k, f].map((side) => (side ? hiddenIn((at) => side.facts.get(at)) : new Set<string>())) as [Set<string>, Set<string>];
  // What it has there all the same is kept for its last agreed copy alone.
  const under = [k, f].map((side, i) => new Map([...(side?.facts ?? [])].filter(([at]) => dark([darkCode, darkFigma][i]!, at) && lookParts(at)!.field !== "display")));
  for (const [i, side] of [k, f].entries()) for (const at of under[i]!.keys()) side!.facts.delete(at);

  // Nothing of it shows, so no side has a word on it (0420): the text color at a drawing that has colors of its own alone, and the gap of a box that
  // shares out its room between its items in Figma too.
  const idle = new Set<string>();
  for (const cell of all) for (const { name, part } of flat) {
    const [which, along] = [lookAddr(cell, name, "drawing"), lookAddr(cell, name, "justify-content")];
    const drawing = [said, k?.facts, f?.facts].flatMap((side) => side?.get(which) ?? [])[0] ?? "auto";
    if (part.svg !== undefined && !(drawing === "auto" ? part.svg : drawing).includes("currentColor")) idle.add(lookAddr(cell, name, "color"));
    if (f?.cant.has(lookAddr(cell, name, "gap")) && [said.get(along) ?? f.facts.get(along), f.facts.get(along)].every((one) => one?.startsWith("space-"))) idle.add(lookAddr(cell, name, "gap"));
  }

  // A field the tool learned after the contract was made (0184): where every side that was read is at rest with it, so is the contract, and its silence says so.
  const copies = [base.look?.code, base.look?.figma].flatMap((rules) => (rules ? [rules.styles, ...rules.when.map((rule) => rule.set)] : []));
  const learned = flat.flatMap(({ name, fields }) => {
    const held = new Set(copies.flatMap((set) => Object.keys(set[name] ?? {})));
    return fields.filter((field) => {
      const [rest, at] = [RESTING[field], all.map((cell) => lookAddr(cell, name, field))];
      if (!held.size || rest === undefined || held.has(field) || at.some((one) => said.has(one))) return false;
      const shown = at.flatMap((one) => [k, f].flatMap((side) => side?.facts.get(one) ?? []));
      // In a set the tool made before it knew the field, what stands at rest is nobody's word (0438): it is given what code has.
      if (shown.some((value) => value !== rest) && input.figma?.made && f) for (const one of at) if ([f.facts.get(one), f.also.get(one)].flat().includes(rest)) f.facts.delete(one), f.cant.set(one, UNWRITTEN);
      if (!shown.length || shown.some((value) => value !== rest)) return false;
      for (const one of at) said.set(one, rest);
      return true;
    }).map((field) => [name, field] as const);
  });

  if (learned.length + later.length) result.learned = [...learned, ...later];
  // How a text looks where neither code nor the contract can say is drawn as in the nearest combination that has a word on it, and is nobody's word until a
  // person changes it (0540). Nor is the style Figma starts a text in, which it was drawn in before and the contract took.
  const beside = (cell: Cell, name: string, field: string, from: Map<string, string>): string | undefined => ((rest) => !from.has(lookAddr(rest, name, field)) ? undefined :
    [...space.props.map((prop) => ({ ...cell, values: { ...cell.values, [prop.name]: rest.values[prop.name]! } })), { ...rest, state: cell.state }, rest].map((one) => from.get(lookAddr(one, name, field))).find((value) => value !== undefined))(restCell(space));
  const quiet = new Set<string>();
  for (const cell of f && input.figma!.made ? all : []) for (const { name, kind, fields } of flat) if (kind === "text") {
    const [at, starts, has] = [(field: string) => lookAddr(cell, name, field), Object.entries(START), f!.facts];
    const begun = starts.every(([field, value]) => said.get(at(field)) === value && has.get(at(field)) === value && !wasCode.has(at(field))) && starts.some(([field, value]) => ![undefined, value].includes(beside(cell, name, field, said)));
    for (const field of fields) ((one, now) => now !== undefined && now !== k?.facts.get(one) && !wasCode.has(one) && (begun ? said.get(one) === now : !said.has(one) && wasFigma.get(one) === now && beside(cell, name, field, said) !== undefined)
      && (said.delete(one), has.delete(one), k?.facts.has(one) ? f!.cant.set(one, UNWRITTEN) : quiet.add(one)))(at(field), has.get(at(field)));
  }
  const decisions = mergeLook(addresses, said, {
    code: { reading: k ?? why, base: wasCode, never: (at) => lookParts(at)?.field === SHOWN_WIDTH || off(offCode!, at) || beyond(at) || lacks("code", at) || dark(darkCode, at) || unlined(k, at) || (idle.has(at) && lookParts(at)?.field === "color") },
    figma: { reading: f ?? unread.figma ?? "not read", base: wasFigma, never: (at) => absent(at) || off(offFigma!, at) || beyond(at) || lacks("figma", at) || dark(darkFigma, at) || unlined(f, at) || idle.has(at) || quiet.has(at) || ((p) => p !== undefined && (p.field === "drawing" ? !!f && !f.facts.has(at) && !f.cant.has(at) : !PAINT.includes(p.field) && flat.find((one) => one.name === p.part)?.part.bindings?.figma?.layer === "."))(lookParts(at)) },
  }, input.prefer);
  const to = (side: Side) => decisions.filter((d) => d.action === "write" && d.to.includes(side));
  // What the contract takes, in the order of the addresses: what a side gives it, and the width it starts at where it had no word on it.
  const starts = new Set([...unsaid, ...firsts]);
  const wanted = new Map(decisions.flatMap((d): [string, string][] => (d.action === "write" && d.to.includes("contract") ? [[d.address, String(d.winner)]] : starts.has(d.address) ? [[d.address, said.get(d.address)!]] : [])));
  // Where the sides are in conflict over one of those, or it is not that component's default any more, the contract says it: unsaid, it would pass for one at rest, and one side would win it (0490).
  for (const { address, action } of decisions) ((one) => one && !wanted.has(address) && (action === "conflict" || one[0] !== one[1]) && wanted.set(address, one[0]))(stands.get(address));
  // A combination only one side shows (0054), on which nobody has a word yet, starts as the one with that side's own props at rest: what the
  // rules give it anyway where the look was there before the prop. Else the first look from code would leave it rules that say "nothing here".
  for (const cell of split ? all : []) {
    const side = offCode!.has(cellKey(cell)) ? "code" : offFigma!.has(cellKey(cell)) ? "figma" : undefined;
    const twin = { ...cell, values: Object.fromEntries(space.props.map((prop) => [prop.name, side && prop.sides?.[side].includes(cell.values[prop.name]!) === false ? (prop.default ?? prop.options[0]!) : cell.values[prop.name]!])) };
    for (const part of side ? flat : []) {
      for (const field of part.fields) {
        const [at, start] = [lookAddr(cell, part.name, field), wanted.get(lookAddr(twin, part.name, field)) ?? said.get(lookAddr(twin, part.name, field))];
        if (!said.has(at) && !wanted.has(at) && start !== undefined) wanted.set(at, start);
      }
    }
  }
  // No stale state: the step whose own merge moves the root off fill takes the width it was shown at out of the contract with it, and one that leaves it as it was takes none.
  for (const cell of all) {
    const [wide, shown] = [lookAddr(cell, "root", "width"), lookAddr(cell, "root", SHOWN_WIDTH)];
    if (said.has(wide) && (wanted.get(wide) ?? said.get(wide)) !== "fill" && said.get(shown) !== "none") wanted.set(shown, "none");
  }
  // A picture is written under the path code has for it now.
  // Where the contract this leaves does not display a part, what its rules give it there is nobody's word, and the shortest way to say the rest decides it.
  const darkNext = hiddenIn((at) => wanted.get(at) ?? said.get(at));
  for (const at of [...wanted.keys()]) if (dark(darkNext, at)) wanted.delete(at);
  // Nobody has a word on a combination that the set does not draw and code does not show (0551): what its options say elsewhere holds there. Where an option
  // has just come (`came`), what the rules said there before is no word either, but the look another option or a state gives it: code has that, and nobody drew it otherwise.
  const had = new Map(spaceOf(contract).props.map((prop) => [prop.name, prop.options]));
  const came = new Set(all.filter(({ values }) => Object.entries(values).some(([prop, option]) => !(had.get(prop) ?? [rest[prop]]).includes(option))).map(cellKey));
  // Nor on one of an option only Figma has beside one only code has (0491): every variant of a designer's new option is then drawn alike.
  const wants = (facts: Facts, { values }: Cell) => Object.entries(values).some(([prop, option]) => option !== rest[prop] && facts.get(addr("props", prop, "type")) !== "boolean" && !facts.has(addr("props", prop, "options", option)));
  const nobodys = new Set(f && figma && code ? all.filter((cell) => wants(code.facts, cell) && wants(figma.facts, cell)).map(cellKey) : []);
  const open = (at: string) => dark(darkNext, at) || nobodys.has(lookParts(at)!.cell) || (!wanted.has(at) && !k?.facts.has(at) && ((cell) => f?.nodes.has(cell) === false && (said.has(at) ? came.has(cell) : !k?.cant.has(at)) && "along")(lookParts(at)!.cell));
  // In a state that changed nothing there until now, such an option looks as it does at rest.
  for (const cell of said.size ? all : []) for (const { name, fields } of cell.state === REST && came.has(cellKey(cell)) ? flat : []) for (const field of fields)
    ((at) => wanted.has(at) && said.has(at) && space.states.forEach((state) => ((to) => said.get(to) === said.get(at) && open(to) === "along" && wanted.set(to, wanted.get(at)!))(lookAddr({ ...cell, state }, name, field))))(lookAddr(cell, name, field));
  const settled = wanted.size ? withRules(start, settle(rules, wanted, space, darkNext.size || nobodys.size || (f && f.nodes.size < all.length) ? open : undefined)) : start;
  const styled = raw ? withPaths(settled, raw.pictures ?? {}) : settled;
  if (styled !== next) {
    const errors = validateContract(styled);
    if (errors.length) return void (result.errors = errors);
  }
  result.contract = styled;
  result.space = space;
  // One at a time: a list handed over as arguments ends the run where it is long (134,160 decisions were seen for 780 variants).
  // What no side but the contract has a word on (the width a root is shown at, where Figma does not show the combination) is no comparison.
  // Nor is what can't be read of a part that no side displays there (0235): a field a component hides and draws another for.
  const looks = [k, f].flatMap((side) => side ?? []);
  const nowhere = new Set(looks.length ? all.flatMap((cell) => names.filter((part) => looks.every((side) => side.facts.get(lookAddr(cell, part, "display")) === "none")).map((part) => `${cellKey(cell)}\n${part}`)) : []);
  const moot = ({ action, cant, address }: Decision) => action === "none" && ((k && cant.code) || (f && cant.figma)) && ((at) => nowhere.has(`${at?.cell}\n${at?.part}`))(lookParts(address));
  for (const d of decisions) if ((d.sides.length > 1 || Object.keys(d.cant).length) && !moot(d)) result.decisions.push(d);
  const after = unfold(rulesOf(styled), space);
  // The check (0050), outside the merge: where the contract this leaves declares a width for a root that fills, and the root was mounted in a box
  // of that width, the root is that wide. Where it is not, that is a fault with a name, for a person: nothing here can write it away.
  const faults = new Map<string, string[]>();
  for (const cell of all) {
    const [shown, want] = [lookAddr(cell, "root", SHOWN_WIDTH), after.get(lookAddr(cell, "root", SHOWN_WIDTH)) ?? "none"];
    const how = want !== "none" && after.get(lookAddr(cell, "root", "width")) === "fill" ? fits(shown, want) : undefined;
    const fault = `root is declared ${want} wide (${SHOWN_WIDTH}), and ${how}`;
    if (typeof how === "string") faults.set(fault, [...(faults.get(fault) ?? []), cellKey(cell)]);
  }
  for (const [fault, where] of faults) result.edits.push({ kind: "manual", text: `${fault} (${cover(where, space)})` });
  if (start.props.some((prop) => prop.name === "state" && typeName(prop.type) === "enum")) result.notCarried.code.push('state: takes no part in the look, because rules use "state" for the state');
  result.notCarried.code.push(...(result.unfit === undefined ? [] : [result.unfit]), ...(k?.notCarried ?? []));
  // What a part shows in a further mode where its look does not come to that there (0484): a rule of the component's own for the mode, or a value worked out from a
  // token. A set changes with a mode only what a variable says. What the look has from elsewhere (a text in its box's element, a gap made of margins, one of two gaps)
  // is not held against it where tokens make the change. Nor is the color of a component in this one, which its own contract says.
  const themed = new Map<string, { part: string; field: string; mode: string; cells: string[] }>(), keyOf = (one: { part: string; mode: string }, field: string) => JSON.stringify([one.part, one.mode, field]);
  const moves = new Set(Object.entries(raw?.modes ?? {}).flatMap(([mode, tokens]) => Object.entries(tokens).map(([id, one]) => JSON.stringify([mode, raw!.tokens[id]?.resolved, one.resolved]))));
  for (const [key, { state, values, parts: found }] of k?.seen ?? []) for (const [part, node] of found) for (const [mode, set] of apart.has(part) || !shows(space, "figma", { state, values }) ? [] : Object.entries(node.themed ?? {})) for (const name of Object.keys(set)) {
    const [side, [was, then]] = [(SIDE_COLORS as readonly string[]).includes(name), set[name]!], says = (field: string) => k!.facts.get(lookAddr({ state, values }, part, field)), field = side ? "border-color" : name;
    const [fact, made] = [side && says(name) === "auto" ? says(field) : says(name), (one: string, to = "") => moves.has(JSON.stringify([mode, one, to]))], named = tokensIn(fact ?? "").filter((id) => raw!.tokens[id]);
    if (fact === undefined || fact === OWN || then === named.reduce((text, id) => text.replaceAll(raw!.tokens[id]!.resolved, (raw!.modes![mode]![id] ?? raw!.tokens[id]!).resolved), was)) continue;
    const own = [was, pxOf(was) === undefined ? "" : px(pxOf(was)!), cssColor(was) ? color(cssColor(was)!) : ""].includes(isToken(fact) && named.length ? raw!.tokens[named[0]!]!.resolved : fact);
    if (!own && (made(was, then) || was.split(" ").every((one, n) => made(one, then.split(" ")[n])))) continue;
    const line = { part, field, mode, cells: [] }, at = keyOf(line, field);
    (themed.get(at) ?? themed.set(at, line).get(at)!).cells.push(key);
  }
  foldSides(themed, keyOf);
  for (const { part, field, mode, cells } of themed.values()) result.notCarried.code.push(`${part}: in ${mode} code shows another ${field} than the set, which is not carried (${cover(cells, space)})`);
  if (bare) result.notCarried.code.push(`root: it is as wide as what holds it, and no width is declared for it (${SHOWN_WIDTH}), so code shows it as wide as the page, and Figma as wide as what is in it or as a designer made it`);
  result.notCarried.figma.push(...(f?.notCarried ?? []).map((line) => line.replace(/^Figma: /, "")));
  // Said once, when the parts are proposed from Figma: how much of the set did not come across.
  const lefts = [drawn?.count ? `${drawn.count} of the ${drawn.total} layers of its default variant got no part: ${drawn.left.join(", ")}` : "", drawn?.more.length ? `${drawn.more.length === 1 ? "a layer" : "layers"} only other variants have got no part: ${drawn.more.join(", ")}` : "",
    ((none) => (drawn && none.length ? `the set does not draw ${cover(none.map(cellKey), space)}: there the component looks as its options do elsewhere` : ""))(all.filter((cell) => !f?.nodes.has(cellKey(cell))))];
  if (lefts.some((line) => line)) result.left = lefts.filter((line) => line).join("; ");
  if (result.left) result.notCarried.figma.unshift(result.left);

  // Code is never edited for its styles: each change is a line for a person, said once for all the combinations it holds in.
  const lines = new Map<string, { part: string; field: string; from: Value; winner: Value; cells: string[] }>();
  for (const d of to("code")) {
    const at = lookParts(d.address)!;
    const key = JSON.stringify([at.part, at.field, d.values.code, d.winner]);
    const line = lines.get(key) ?? { part: at.part, field: at.field, from: d.values.code!, winner: d.winner!, cells: [] };
    lines.set(key, line);
    line.cells.push(at.cell);
  }
  foldSides(lines, (line, field) => JSON.stringify([line.part, field, line.from, line.winner]));
  // A picture's line names its file, where the contract does.
  const files = new Map([...JSON.stringify(styled).matchAll(/url\(([^#"]+)#([0-9a-f]{40})\)/g)].map((hit) => [hit[2]!, hit[1]!]));
  const named = (value: Value) => String(value).replace(/url\(#([0-9a-f]{40})\)/g, (all, hash: string) => (files.has(hash) ? `url(${files.get(hash)}#${hash})` : all));
  // Which option another component is given is in this component's own code, as a value, a table or a condition (0167).
  const lineOf = ({ part, field }: { part: string; field: string }) => ((id) => (id !== undefined && (field === STATE || field.startsWith("prop:")) ? `give ${input.others?.contracts.get(id)?.name ?? id} (${part}) another ${field.replace("prop:", "")}:` : `change ${field} of ${part}`))(flat.find((one) => one.name === part)?.part.component);
  const wordy = (line: { part: string; field: string }, value: Value) => (line.field === CONTENT && value === "auto" ? JSON.stringify(flat.find((one) => one.name === line.part)!.part.text) : named(value));
  // A token code has not would give nothing there: it is to be added first (0483).
  const poor = (value: Value) => (raw ? tokensIn(String(value)).filter((id) => !(id in raw.tokens)).map((id) => `. Code has no token {${id}}${result.worth[id] ? ` (${result.worth[id][1]} in Figma)` : ""}: add it first`).join("") : "");
  for (const line of lines.values()) result.edits.push({ kind: "manual", text: `${lineOf(line)} from ${wordy(line, line.from)} to ${wordy(line, line.winner)} (${cover(line.cells, space)})${poor(line.winner)}${line.field === CONTENT && wordy(line, line.winner).includes("\\n") ? ". A browser shows a line break (\\n) as a <br />, or in a text with white-space: pre-line" : ""}` });

  // Figma: its properties and variants first. The look is drawn once they are there, so in a round of its own.
  const draw = (set: FigmaSet, look: FigmaLook) => {
    // A part whose layer is gone, and which the contract this leaves does not display there, gets no layer either (0078), nor does what is in it: a
    // designer took it out.
    const out = new Set<string>(), hidden = (cell: Cell, part: string) => look.undrawn.has(partKey(cell, part)) && [look.facts, after].every((side) => side.get(lookAddr(cell, part, "display")) === "none");
    for (const cell of all) for (const { name, parent } of flat) if (out.has(partKey(cell, parent ?? "")) || hidden(cell, name)) out.add(partKey(cell, name)), look.undrawn.delete(partKey(cell, name));
    const words = new Map(after);
    for (const cell of all) for (const { name, kind, fields } of flat) for (const field of kind === "text" && look.undrawn.has(partKey(cell, name)) ? fields : []) ((at, value) => !after.has(at) && value !== undefined && words.set(at, value))(lookAddr(cell, name, field), beside(cell, name, field, after));
    return planLook({
      anatomy: asked, space, set, look, contract: words, write: new Set(to("figma").map((d) => d.address)),
      file: input.file ?? { variables: [], fonts: {} }, tokens: raw?.tokens ?? input.tokens ?? {}, pictures: raw?.pictures ?? {}, labels: new Map([...(figma?.names.props ?? [])].map(([key, prop]) => [key, prop.label])),
      ...(input.collection === undefined ? {} : { collection: input.collection }),
      ...(input.others ? { others: input.others, words: (prop) => wordsFor(styled, prop, input.naming), swaps: new Map(start.props.flatMap((prop) => (slotOf(prop) ? [[prop.name, [swapLabel(prop, input.naming), prop.bindings?.figma?.open]]] : []))) } : {}),
    });
  };
  const grows = result.ops.some((op) => op.op === "create" || op.op === "addAxis" || op.op === "addOption");
  // The plugin makes variants a whole property at a time, so a set has every combination of what Figma has. Where the contract does not
  // reach them all (0056), the tool makes none: a set with variants nobody can draw is worse than no set.
  const [whole, held] = [times("figma", Infinity), times("figma", reach)];
  if (grows && held < whole) [result.ops, result.problems] = [[], [`a set has every combination of its properties, ${whole} here, and the contract reaches ${held} of them ("reach": ${reach}). Keep in code what Figma need not have: "only": "code" on the prop in the contract, or its name in the setup file (code.attributes), which leaves it out of every contract`]];
  if (result.problems.length) {
    // Figma's properties cannot follow, so nothing is drawn either.
  } else if (grows) {
    // Said up front: the variables the drawing will make, planned as if every missing variant were there and waiting.
    const missing = all.filter((cell) => !f?.nodes.has(cellKey(cell)) && !offFigma!.has(cellKey(cell)));
    const ghost = (cell: Cell) => `new:${cellKey(cell)}`;
    const later = draw(
      { ...(input.figma ?? { nodeId: "", name: next.name, type: "COMPONENT_SET", properties: [] }), variants: [...(input.figma?.variants ?? []), ...missing.map((cell) => ({ nodeId: ghost(cell), values: {}, pending: true }))] },
      {
        facts: f?.facts ?? new Map(), cant: f?.cant ?? new Map(), notCarried: [], clips: f?.clips ?? new Map(), worth: new Map(), stood: new Map(), own: f?.own ?? new Map(), also: new Map(), sketched: new Map(), had: f?.had ?? new Set(), told: new Map(), extra: new Map(), take: f?.take ?? new Set(), strays: new Set(), untied: f?.untied ?? new Set(),
        nodes: new Map([...(f?.nodes ?? []), ...missing.map((cell): [string, string] => [cellKey(cell), ghost(cell)])]),
        undrawn: new Set([...(f?.undrawn ?? []), ...missing.flatMap((cell) => names.map((part) => partKey(cell, part)))]),
      },
    );
    [result.draws, result.variables] = [true, later.variables];
  } else if (f && input.figma) {
    const plan = draw(input.figma, f);
    result.variables = plan.variables;
    if (result.ops.length) result.draws = plan.op !== null;
    else result.problems = plan.problems;
    if (!result.ops.length && plan.op) {
      result.ops = [plan.op];
      const whole = all.flatMap((cell) => flat.flatMap((part) => (f.undrawn.has(partKey(cell, part.name)) ? part.fields.map((field) => lookAddr(cell, part.name, field)) : [])));
      result.drawn = [...new Set([...to("figma").map((d) => d.address), ...whole])];
    }
  }

  // A conflict that was settled against code leaves code behind, not in conflict again: what code has now is where it stands, until a person changes it.
  for (const d of decisions) if (d.settled && d.to.includes("code") && d.values.code !== undefined) wasCode.set(d.address, String(d.values.code));
  // Each side's last agreed copy: the contract as it came in, except where the side does not have its value.
  const before = prune(rulesOf(contract), space, flat);
  for (const [name, field] of learned) (before.styles[name] ??= {})[field] = RESTING[field]!;
  const saidBefore = unfold(before, space);
  // Code is no side of the shown width, so its copy holds the contract's there: nothing is kept apart that code never said.
  for (const at of addresses) if (lookParts(at)?.field === SHOWN_WIDTH) saidBefore.has(at) ? wasCode.set(at, saidBefore.get(at)!) : wasCode.delete(at);
  const agreedWith = (now: Map<string, string> | undefined, was: Map<string, string>, away: Set<string>, unseen: Set<string>, kept: Map<string, string>, other: Map<string, string>, older = false): Rules => {
    const patch = new Map<string, string | null>();
    let any = false;
    for (const at of addresses) {
      if (off(away, at)) continue;
      const mine = saidBefore.get(at);
      // Hidden on this side (0419): where the contract hides it too, whoever shows it first says what it is. Where the contract shows it, this side
      // is behind, and stands at what it has.
      // One the contract says nothing of is at rest from now on where the other side's copy holds it (0019).
      const rests = mine ?? (other.has(at) ? RESTING[lookParts(at)!.field as keyof typeof RESTING] : undefined);
      const hid = !older && dark(unseen, at) ? (dark(darkHere, at) ? rests : (kept.get(at) ?? was.get(at))) : undefined;
      if (hid !== undefined) was.set(at, hid);
      const same = mine !== undefined && now?.get(at) === mine;
      if (same || was.has(at)) any = true;
      if (!same && (was.get(at) ?? null) !== (mine ?? null)) patch.set(at, was.get(at) ?? null);
    }
    return !any ? nothing() : patch.size ? settle(before, patch, space) : before;
  };
  const noted = { ...(f ? {} : base.look?.drawn) };
  for (const { name, part } of pens) {
    const its = { ...penned[name] };
    for (const at of all.map((cell) => lookAddr(cell, name, "drawing"))) ((print) => print !== undefined && (saidBefore.get(at) ?? "auto") === f!.facts.get(at) && (its[markIn(part)(f!.facts.get(at)!)] = print))(f!.sketched.get(at)?.print);
    if (Object.keys(its).length) noted[name] = its;
  }
  // As a copy was written before 0419 too: one that says no more than that is no news.
  // A part whose layer has not gone after its element yet stays noted (0472).
  const waits = (key: "moved" | "tied", left?: Set<string>) => ((all) => all.length ? { [key]: all } : {})([...new Set([...(base.look?.tree?.[key] ?? []), ...(went?.[key] ?? [])])].filter((name) => names.includes(name) && (!left || left.has(name))));
  const tree = went?.tree ?? (fromCode ? { of: treeOf(raw!, input.code!, input.others) } : base.look?.tree);
  const [older, copy] = [true, false].map((older): Base => ({ ...result.base, look: { code: agreedWith(k?.facts, wasCode, offCode!, darkCode, under[0]!, wasFigma, older), figma: agreedWith(f?.facts, wasFigma, offFigma!, darkFigma, under[1]!, wasCode, older), ...(unseen.length ? { unseen } : {}), ...(Object.keys(noted).length ? { drawn: noted } : {}), ...(tree && { tree: { of: tree.of, ...(tree.known?.length && { known: tree.known }), ...(tree.gone?.length && { gone: tree.gone }), ...waits("moved", f?.strays), ...waits("tied", f?.untied) } }), ...((known) => known && { extra: known })(!f ? base.look?.extra : extra ? extra.filter((key) => f.extra.has(key)) : [...f.extra.keys()].sort()), ...((known) => known && { tied: known })(f ? settle(nothing(), tied, space) : base.look?.tied) } }));
  [result.older, result.base] = [older!, copy!];
}

/** The values of the look that code is asked to change, by address. */
const askedOfCode = (e: Evaluation) => new Map(e.decisions.flatMap((d): [string, Value | undefined][] => (d.action === "write" && d.to.includes("code") && lookParts(d.address) ? [[d.address, d.winner]] : [])));

/** The values code is asked to change for another (0037, 0088): each pair once, from the value code has to the one that won, with the fields it is asked on. */
export function swapsWanted(e: Evaluation): { from: string; to: string; fields: string[] }[] {
  const [pairs, asked] = [new Map<string, { from: string; to: string; fields: string[] }>(), askedOfCode(e)];
  for (const d of e.decisions) {
    const [has, wins, field] = [d.values.code, asked.get(d.address), lookParts(d.address)?.field];
    if (typeof has !== "string" || typeof wins !== "string" || has === wins || !field || field === STATE || field.startsWith("prop:") || [has, wins].includes(OWN)) continue;
    const pair = pairs.get(`${has} ${wins}`) ?? { from: has, to: wins, fields: [] };
    if (!pair.fields.includes(field)) pairs.set(`${has} ${wins}`, { ...pair, fields: [...pair.fields, field] });
  }
  return [...pairs.values()];
}

/** Values code is asked to have on one part in the same combinations (0241), each field with its value; `at`: their addresses. */
export interface LineWanted {
  part: string;
  cells: string[];
  set: Record<string, string>;
  at: Record<string, string[]>;
}
/** The values of the look code is asked to have (`asked`). `has`: what code has at an address once all of it is done. */
export function linesWanted(e: Evaluation): { asked: [address: string, value: string][]; has: (address: string) => string | undefined; was: (address: string) => Value | undefined } {
  const [all, was] = [askedOfCode(e), new Map(e.decisions.map((d) => [d.address, d.values.code]))];
  const has = new Map(e.decisions.flatMap(({ address }): [string, string][] => {
    const [it, value] = [lookParts(address), all.has(address) ? all.get(address) : was.get(address)];
    const said = typeof value === "string" ? value : it && RESTING[it.field];
    return it && said !== undefined ? [[address, said]] : [];
  }));
  return { asked: [...has].filter(([address]) => all.has(address)), has: (address) => has.get(address), was: (address) => was.get(address) };
}
/** Values that are to be said, by the part and the combinations they are the same in. */
export function linesOf(all: (readonly [address: string, value: string])[]): LineWanted[] {
  const [fields, wanted] = [new Map<string, { part: string; field: string; value: string; cells: string[]; at: string[] }>(), new Map<string, LineWanted>()];
  for (const [address, value] of all) {
    const { cell, part, field } = lookParts(address)!, key = JSON.stringify([part, field, value]), one = fields.get(key) ?? { part, field, value, cells: [], at: [] };
    fields.set(key, { ...one, cells: [...one.cells, cell], at: [...one.at, address] });
  }
  for (const { part, field, value, cells, at } of fields.values()) {
    const key = JSON.stringify([part, cells]), one = wanted.get(key) ?? { part, cells, set: {}, at: {} };
    wanted.set(key, { ...one, set: { ...one.set, [field]: value }, at: { ...one.at, [field]: at } });
  }
  return [...wanted.values()];
}

/**
 * What a trial shows about a change of code's styles: the component as it stood (`before`) and as it renders with the change (`after`).
 * The addresses of the values that moved come back, where each is a value code was asked to change and is now exactly what was asked.
 * With at least one, the trial proves the change. With none, nothing that is rendered moved, and nothing is proved: the change cannot be judged.
 * One thing that moved without being asked, anywhere in the component: undefined.
 */
export function proves(before: Evaluation, after: Evaluation): string[] | undefined {
  const { moved, astray } = judged(before, after);
  return after.errors.length || astray.length ? undefined : moved;
}
/** The same, with what moved that should not have (0244): what nobody asked for, and what was asked and came out another way. */
export function judged(before: Evaluation, after: Evaluation): { moved: string[]; astray: { at: string; asked: boolean; was?: string; now?: string }[] } {
  const code = (e: Evaluation) => new Map(e.decisions.map((d) => [d.address, [d.values.code, d.cant.code] as const]));
  const [was, now, asked] = [code(before), code(after), askedOfCode(before)];
  const result: ReturnType<typeof judged> = { moved: [], astray: [] };
  const said = (of: readonly unknown[] | undefined) => (typeof of?.[0] === "string" ? of[0] : undefined);
  // What goes by a value that is held itself is not held a second time (0528). Code has no word, and no reason for it, on the fields of a part it does not display
  // (0468) or on how an underline is drawn where there is none, and a state is one it has where it looks another way there. And which of a box's parts makes its size
  // and which one fills it changes with any of them, and with the box: in a combination where something asked for came, "hug" and "fill" can change places. So can a gap
  // and none where a part was to be hidden or shown: with one part left there is no room between two.
  const came = [...asked].flatMap(([address, wins]) => (now.get(address)?.[0] === wins ? [lookParts(address)!] : [])), [done, hid] = [came, came.filter(({ field }) => field === "display")].map((some) => new Set(some.map(({ cell }) => cell))) as [Set<string>, Set<string>];
  const mute = (of?: readonly unknown[]) => of?.[0] === undefined && of?.[1] === undefined;
  for (const address of new Set([...was.keys(), ...now.keys()])) {
    const [a, b, at] = [was.get(address), now.get(address), lookParts(address)];
    if (JSON.stringify(a) === JSON.stringify(b)) continue;
    if (!asked.has(address) && (at ? mute(a) || mute(b) || (done.has(at.cell) && [said(a), said(b)].sort().join() === "fill,hug") || (hid.has(at.cell) && /gap$/.test(at.field) && [said(a), said(b)].includes("0px")) : address.startsWith("states/"))) continue;
    if (asked.has(address) && JSON.stringify(b) === JSON.stringify([asked.get(address), undefined])) result.moved.push(address);
    else result.astray.push({ at: address, asked: asked.has(address), was: said(a), now: said(b) });
  }
  return result;
}

const NO_CODE = { code: "the contract names no component in code" };

/**
 * The contract a set gives by itself, with no code: its properties, its parts proposed from its layers, and its look as Figma has it.
 * It is what `generate --from figma` writes and what Copy in the plugin puts on the clipboard. `seen`: what the contract could not take.
 */
export function contractOf(set: FigmaSet, file: FigmaFile, naming: Naming, about: { id: string; fileKey: string; disabledProp: string }): { contract: Contract; errors: string[]; seen: Seen } {
  let contract: Contract = { contract: 1, id: about.id, name: set.name, bindings: { figma: { fileKey: about.fileKey, nodeId: set.nodeId } }, props: [], states: [] };
  let [base, left]: [Base, string | undefined] = [emptyBase(about.id), undefined];
  // The first look takes in what Figma has. A second one says whether that was all, and what the contract could not take.
  for (let round = 0; ; round++) {
    const e = evaluate({ contract, base, naming, disabledProp: about.disabledProp, code: null, figma: set, unread: NO_CODE, file });
    // How many layers got no part is said in the look that proposes the parts, and stays said, as in the CLI's run.
    left ??= e.left;
    const [stays, last] = [e.errors.length > 0 || e.contract === contract, round === 2];
    const figma = [...(left === undefined || e.left !== undefined ? [] : [left]), ...e.notCarried.figma];
    if (stays || last) return { contract: stays ? contract : e.contract, errors: e.errors, seen: seen({ ...e, notCarried: { code: e.notCarried.code, figma } }, NO_CODE) };
    [contract, base] = [e.contract, { ...e.base, relayed: { ...base.relayed, ...e.relays } }];
  }
}

/** Every value a contract's look gives, with its field. */
function valuesOf(contract: Contract): [string, string][] {
  const rules = rulesOf(contract);
  return [rules.styles, ...rules.when.map((rule) => rule.set)].flatMap((sets) => Object.values(sets).flatMap((fields) => Object.entries(fields).flatMap(([field, value]): [string, string][] => (value ? [[field, value]] : []))));
}
/** The tokens a contract's look names, each with the fields it is used for. */
export function tokensOf(contract: Contract): Map<string, Set<string>> {
  const found = new Map<string, Set<string>>();
  // In a shadow a token is its color or one of its lengths (0243, 0249), and in a gradient a color (0587).
  for (const [field, value] of valuesOf(contract)) for (const id of tokensIn(value)) found.set(id, (found.get(id) ?? new Set()).add(isToken(value) ? field : (shadowsOf(value)?.some((one) => one.token === id) ?? true) ? "color" : "outline-width"));
  return found;
}
/** The pictures a contract's look shows, by the hash of their bytes. A contract names a picture, with the path code has for it, and does not carry it. */
export const picturesOf = (contract: Contract): string[] => [...new Set(valuesOf(contract).flatMap(([, value]) => [...value.matchAll(/url\([^#"]*#([0-9a-f]{40})\)/g)].map((hit) => hit[1]!)))].sort();

/** What a set has that the contract has no name for, under these names: a property, or an option of a property it does know. */
function unknownTo(contract: Contract, drawn: FigmaSet, naming: Naming): string[] {
  const set = withStates(drawn, contractFacts(contract, naming), null, naming);
  const known = new Map<string, { label?: Value; options: Value[] }>();
  for (const [address, value] of contractFacts(contract, naming)) {
    const p = parts(address);
    const [owner, what, rest] = p[0] === "states" ? ["states", p[1], p[2]] : [`props/${p[1]}`, p[2], p[3]];
    if (what !== "figma") continue;
    const entry = known.get(owner) ?? known.set(owner, { options: [] }).get(owner)!;
    if (rest === "label") entry.label = value;
    // A true/false prop drawn as a variant has the two options of a switch.
    else entry.options.push(...(rest === "kind" ? ["false", "true"].map((option) => toLabel(option, naming.labelCase)) : [value]));
  }
  return set.properties.flatMap((property) => {
    const mine = [...known.values()].find((entry) => entry.label === property.name);
    const named = (option: string) => mine!.options.some((one) => one === option || (switchOf(one) !== undefined && switchOf(one) === switchOf(option)));
    if (!mine) return [((at) => (at < 0 ? `the property "${property.name}"` : `the option "${property.name.slice(at + 1)}" of "${property.name.slice(0, at)}"`))(property.name.indexOf("="))];
    return (property.kind === "VARIANT" ? (property.options ?? []) : []).filter((option) => !named(option)).map((option) => `the option "${option}" of "${property.name}"`);
  });
}

/**
 * What Paste may do with a contract in a file, one round at a time: nothing, with why, or the operations that bring the set in line.
 * It draws only where every token the contract names has a variable in the file, and every picture it shows is in the file:
 * a set drawn half would read back as values nobody chose.
 * `tokens`: what those variables are worth. `set`: the set the contract goes with in this file, or null when one is to be made.
 * `drawn`: what the round before handed back under that name. `pictures`: of the pictures the contract shows, those the file has.
 * Where the set differs from the contract, the contract is what counts.
 * Names cross as the set was last written under. `names` in the answer: the names to note on the set with this write, where they are known.
 */
export function pasteRound(value: unknown, set: FigmaSet | null, file: FigmaFile, tokens: Record<string, RawToken>, drawn: string[] = [], pictures: string[] = []): { refused: string[] } | { ops: Op[]; problems: string[]; drawn: string[]; names?: Names; seen: Seen } {
  const errors = validateContract(value);
  if (errors.length) return { refused: ["This is not a contract the tool can draw:", ...errors.slice(0, 5), ...(errors.length > 5 ? [`and ${errors.length - 5} more`] : [])] };
  // A contract leaves out what is at rest, and here no last agreed copy says which fields it holds. It holds them all: this is the whole of it.
  const every: Rules = { styles: Object.fromEntries(partsOf((value as Contract).anatomy).map(({ name, fields }) => [name, Object.fromEntries(fields.map((field) => [field, ""]))])), when: [] };
  const contract = rested(value as Contract, [every]);
  const missing = [...tokensOf(contract).keys()].filter((id) => !file.variables.some((variable) => tokenOf(variable) === id)).sort();
  const lost = picturesOf(contract).filter((hash) => !pictures.includes(hash));
  const lacks = [
    ...(missing.length ? [`${missing.length === 1 ? "A token the contract names has" : `${missing.length} tokens the contract names have`} no variable in this file: ${missing.join(", ")}.`] : []),
    ...(lost.length ? [`${lost.length === 1 ? "A picture the contract shows is" : `${lost.length} pictures the contract shows are`} not in this file, and a contract names a picture without carrying it: ${lost.join(", ")}.`] : []),
  ];
  if (lacks.length) return { refused: [`Nothing was drawn. ${lacks[0]}`, ...lacks.slice(1)] };
  const { naming, disabledProp } = set?.names ?? DEFAULT_NAMES;
  const e = evaluate({ contract, base: emptyBase(contract.id), naming, disabledProp, code: null, figma: set, createFigma: set === null, unread: NO_CODE, file, tokens, drawn, prefer: "contract" });
  if (e.errors.length) return { refused: ["This contract cannot be drawn:", ...e.errors] };
  // The same named gap as in sync: with no property to hold, no component is made.
  if (set === null && !e.ops.length) return { refused: ["Nothing was drawn. The contract has no props or states that Figma can show, and it says nothing of a look."] };
  // A set nothing was written to: the names it was drawn under are not known. Under the wrong names its options read as other options, and the contract's would be added beside them.
  if (set && !set.names && e.ops.some((op) => op.op !== "look")) {
    return { refused: [`Nothing was drawn. No sync has written to "${set.name}", so the names it was drawn under are not known here. Under the tool's default names the contract would change its properties or options, and that may only be the names. Use dsc sync for this set; after that, Paste knows its names.`] };
  }
  // A property or an option is added only where the contract knows everything the set has. Else what it would add may be something
  // the set has under a new name: a designer's rename, which only the last agreed copy can tell from a new one, and Paste has none.
  const adds = e.ops.flatMap((op) => (op.op === "addAxis" ? [`the property "${op.property}"`] : op.op === "addProperty" ? [`the property "${op.name}"`] : op.op === "addOption" ? [`the option "${op.option}" of "${op.property}"`] : []));
  const odd = set && adds.length ? unknownTo(contract, set, naming) : [];
  if (set && odd.length) {
    return { refused: [`Nothing was drawn. "${set.name}" has ${odd.join(", ")} in Figma, which the contract does not know, and lacks ${adds.join(", ")}, which the contract has. They may be the same under a new name. Paste cannot tell: it has no record of what the two last agreed on. dsc sync has; use it for this set.`] };
  }
  return { ops: e.ops, problems: e.problems, drawn: e.drawn, ...(set && !set.names ? {} : { names: set?.names ?? DEFAULT_NAMES }), seen: seen(e, NO_CODE) };
}
