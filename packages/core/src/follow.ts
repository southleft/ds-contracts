// The parts of a contract that exists follow code's elements (0472): one that was renamed, wrapped, added or taken out, or is shown by a prop now.
import { asked, differs, hasElement as own, place, proposeAnatomy, reader, spotsOf } from "./code-look";
import type { CodeComponent, CodeProp } from "./code";
import { isSwitch, optionsOf, slotOf, typeName } from "./contract";
import type { Contract, Prop } from "./contract";
import { addr } from "./facts";
import type { Facts } from "./facts";
import { REST, Z_ORDER, partsOf, sameShapes, sumOf } from "./look";
import type { FlatPart, Part, RawLook, RawNode } from "./look";
import { textOf, whether } from "./naming";
import type { Others } from "./nested";

/** What the last agreed copy keeps of code's elements. */
export interface Tree {
  /** Their tree, by its mark. */
  of: string;
  /** Each of them: the part it is in, a slash and the step that finds it. One that is not among these is new. */
  known?: string[];
  /** The parts that have no element any more. */
  gone?: string[];
  /** The parts that stand in another box of code's than their layer does in Figma, which has not followed yet. */
  moved?: string[];
  /** The parts that another prop shows, or that show another one, than their layer is tied to in Figma, which has not followed yet. */
  tied?: string[];
}
export interface Followed {
  contract: Contract;
  /** What the contract takes along, in words. */
  said: string[];
  /** The parts that stand in another box now, and those tied to another prop, or to none: their layers follow. */
  moved: string[];
  tied: string[];
  /** Said where a part has no element any more, and what became of it is a person's to say. */
  doubts: string[];
  tree: Tree;
}

/**
 * Code's elements by their tags, the components that made them and the text props they show, in every mount: another one says that an element came,
 * went or moved. No class counts, since a compiler makes a new name for each change of a style.
 */
export function treeOf(raw: RawLook, component: CodeComponent, others: Others | undefined): string {
  const words = asked(component);
  const told = (node: RawNode): string => `${node.tag}${words.has(node.text) ? `*${words.get(node.text)}` : ""}${node.made && others?.contracts.has(node.made.id) ? `!${node.made.id}` : `(${node.children.map(told).join(" ")})`}`;
  return sumOf([...new Set(raw.mounts.map((mount) => (mount.root ? told(mount.root) : "")))].sort().join("\n"));
}

/** What is in a part, whatever its element is called: words, drawings and other components. */
const leaves = (part: Part): Part[] => (part.text !== undefined || part.svg !== undefined || part.component !== undefined ? [part] : Object.values(part.parts ?? {}).flatMap(leaves));
/** A box with nothing in it but words of its own is those words (0537): whether they get a box is how they are laid out, and no other element. */
const bare = (part: Part): Part => ((all) => (part.text === undefined && all.length === 1 && all[0]!.text !== undefined && stepOf(all[0]!) === undefined ? all[0]! : part))(Object.values(part.parts ?? {}));
/** Whether two parts are the same thing: the same component, drawing or words. Two boxes are where both hold one, or neither holds any. */
const alike = (one: Part, other: Part): boolean => {
  const [a, b] = [bare(one), bare(other)];
  if (a.component !== undefined || b.component !== undefined) return a.component === b.component;
  if (a.svg !== undefined || b.svg !== undefined) return a.svg !== undefined && sameShapes(a.svg, b.svg);
  if (a.text !== undefined || b.text !== undefined) return JSON.stringify(a.text) === JSON.stringify(b.text);
  const [mine, theirs] = [leaves(a), leaves(b)];
  return mine.length ? mine.some((one) => theirs.some((other) => alike(one, other))) : !theirs.length;
};
const stepOf = (part: Part) => part.bindings?.code?.selector;
/** The props that say whether a text is given (0236), where the text is a true/false prop in code now: each is what that prop has become, by the prop's name in code (0478). */
export const became = (contract: Contract, component: CodeComponent): Map<string, string> =>
  new Map(contract.props.flatMap((prop) => ((of) => (component.props.some((now) => now.name === of && now.type === "boolean") ? [[prop.name, of!] as const] : []))(textOf(prop.bindings?.code?.prop ?? prop.name))));

/**
 * The props that code has under another name now (0475): the contract's name for each, with the new one in code. One went and one came, of one kind,
 * and the new one does what the old one did: it has the same options, its words stand where the old one's stood, it brings what the old one brought,
 * or it changes the parts the old one changed. Where the class that would tell has another name too, they have to be the only two of their kind.
 */
export function renames(contract: Contract, component: CodeComponent, raw: RawLook | null, agreed: Facts, disabledProp: string): Map<string, string> {
  const nameOf = (prop: Prop) => prop.bindings?.code?.prop ?? prop.name, there = new Set(component.props.map((prop) => prop.name)), named = new Set(contract.props.map(nameOf));
  const gone = contract.props.filter((prop) => !there.has(nameOf(prop)) && textOf(nameOf(prop)) === undefined && agreed.get(addr("props", prop.name, "code", "prop")) === nameOf(prop));
  const came = component.props.filter((prop) => !named.has(prop.name) && prop.name !== disabledProp && textOf(prop.name) === undefined);
  const out = new Map<string, string>();
  if (!raw || !gone.length || !came.length) return out;
  const flat = partsOf(contract.anatomy, "code"), spots = spotsOf(flat, raw), words = asked(component), read = reader(raw);
  const mounts = raw.mounts.filter((mount) => mount.root && mount.state === REST && (mount.flip === undefined || came.some((prop) => prop.name === mount.flip)));
  const placed = new Map(mounts.map((mount) => [mount, place(flat, mount.root!, spots)]));
  const nodeOf = (mount: RawLook["mounts"][number], part: FlatPart) => ((it) => (it && "value" in it && it.value.styles["display"] !== "none" ? it.value : undefined))(placed.get(mount)!.get(part.name));
  /** Each mount with the prop on beside the one without. */
  const pairs = (flip: string) => mounts.flatMap((on) => (on.flip === flip ? mounts.filter((rest) => rest.flip === undefined && rest.width === on.width && Object.entries(rest.values).every(([name, value]) => on.values[name] === value)).map((rest) => [rest, on] as const) : []));
  const does = (old: Prop, now: CodeProp): boolean => {
    if (typeName(old.type) !== now.type || slotOf(old) !== now.slot) return false;
    if (now.type === "enum") return JSON.stringify([...optionsOf(old)].sort()) === JSON.stringify([...(now.options ?? [])].sort());
    const [only, both] = [(list: { type: Prop["type"] | string }[]) => list.filter((one) => typeName(one.type as Prop["type"]) === now.type).length === 1, pairs(now.name)];
    const theirs = flat.filter(({ part }) => (now.type === "text" ? [part.text, ...Object.values(part.texts ?? {})].some((text) => typeof text === "object" && text.prop === old.name) : part.visible?.prop === old.name || part.slot === old.name));
    if (theirs.length && theirs.every((part) => mounts.every((mount) => !nodeOf(mount, part)))) return only(gone) && only(came);
    if (now.type === "text") return theirs.some((part) => mounts.some((mount) => ((node) => node !== undefined && [node.text, ...Object.values(node.made?.props ?? {}).map(String)].some((text) => words.get(text) === now.name))(nodeOf(mount, part))));
    if (theirs.length) return both.length > 0 && theirs.some((part) => both.every(([rest, on]) => !nodeOf(rest, part) !== !nodeOf(on, part)));
    const changed = new Set((contract.when ?? []).flatMap((rule) => (old.name in rule.if ? Object.keys(rule.set) : [])));
    return changed.size > 0 && old.default === (now.default ?? false) && flat.every((part) => !changed.has(part.name) || both.some(([rest, on]) => ((a, b) => (a && b ? differs(a, b, read, undefined, () => []) : a !== b))(nodeOf(rest, part), nodeOf(on, part))));
  };
  const could = gone.map((old) => [old, came.filter((now) => does(old, now))] as const);
  for (const [old, [now, ...more]] of could) if (now && !more.length && could.filter(([, list]) => list.includes(now)).length === 1) out.set(old.name, now.name);
  // Whether a text is given goes by the text's name (0236).
  for (const [old, now] of [...out]) for (const prop of contract.props) if (textOf(nameOf(prop)) === nameOf(contract.props.find((one) => one.name === old)!) && there.has(whether(now))) out.set(prop.name, whether(now));
  return out;
}

/**
 * A contract as code's elements are now. Each of its parts is found again: where it was and what it was, else by what it is in its own box, else
 * anywhere, else by where it was, else as the one thing of its kind left in its box. An element that is none of them becomes a part where it was not
 * there when the sides last agreed (`was`). Where nobody wrote that down yet, only what is lost is found again, and nothing is added. `had`: the
 * parts that had an element then. Any other is a person's to bind.
 */
export function follow(contract: Contract, all_: CodeComponent, raw: RawLook, names: Map<string, string>, others: Others | undefined, was: Tree | undefined, had: Set<string>): Followed {
  // A prop the component does nothing with yet (0477) shows nothing, whatever words of its own code has where a designer tied a layer to it.
  const [component, idle] = [{ ...all_, props: all_.props.filter((prop) => !prop.unused) }, new Set(all_.props.flatMap((prop) => (prop.unused ? [prop.name] : [])))];
  const roots = raw.mounts.flatMap((mount) => mount.root ?? []);
  type Nodes = (RawNode | undefined)[];
  const seenIn = (list: FlatPart[]): Map<string, Nodes> => {
    const spots = spotsOf(list, raw, was?.gone), all = roots.map((root) => place(list, root, spots));
    return new Map(list.map(({ name }) => [name, all.map((placed) => ((it) => (it && "value" in it ? it.value : undefined))(placed.get(name)))]));
  };
  const of = treeOf(raw, component, others), ours = partsOf(contract.anatomy, "code"), mine = seenIn(ours);
  const lost = (part: FlatPart) => mine.get(part.name)!.every((node) => node === undefined);
  if (!roots.length || (was?.of === of && !ours.some((part) => lost(part) && had.has(part.name) && !was.gone?.includes(part.name)))) return { contract, said: [], moved: [], tied: [], doubts: [], tree: { ...was, of } };

  const theirs = partsOf(proposeAnatomy(raw, component, names, others, new Set(contract.props.filter(isSwitch).map(({ name }) => name)))), its = seenIn(theirs);
  const hits = (one: Nodes, other: Nodes): number => one.filter((node, n) => node !== undefined && node === other[n]).length;
  // Words with no step of their own are in their box's element: such a part meets only another one of those.
  const meets = (p: FlatPart, q: FlatPart): number => (own(p) === own(q) ? hits(its.get(q.name)!, mine.get(p.name)!) : 0);
  const pair = new Map<FlatPart, { p: FlatPart; way: number }>([[theirs[0]!, { p: ours[0]!, way: 0 }]]);
  const boxOf = (q: FlatPart) => pair.get(theirs.find((one) => one.name === q.parent)!)?.p.name;
  // Another component in its place is no other look of the first: that is one gone and one new.
  const kin = (p: FlatPart, q: FlatPart) => p.kind === q.kind && (p.kind !== "instance" || alike(p.part, q.part));
  const ways: [fits: (p: FlatPart, q: FlatPart) => boolean, lone: boolean][] = [
    [(p, q) => meets(p, q) > 0 && alike(p.part, q.part), false],
    [(p, q) => p.parent === boxOf(q) && alike(p.part, q.part), true],
    [(p, q) => leaves(p.part).length > 0 && alike(p.part, q.part), true],
    [(p, q) => meets(p, q) > 0 && kin(p, q), false],
    [(p, q) => p.parent === boxOf(q) && kin(p, q), true],
  ];
  for (let way = 0; way < ways.length; ) {
    const [[fits, lone], size] = [ways[way]!, pair.size];
    const could = (p: FlatPart, q: FlatPart) => !pair.has(q) && (way === 0 || had.has(p.name)) && ![...pair.values()].some((one) => one.p === p) && fits(p, q);
    for (const q of theirs) {
      const some = ours.filter((p) => could(p, q));
      if (some.length && (!lone || (some.length === 1 && theirs.filter((other) => could(some[0]!, other)).length === 1))) pair.set(q, { p: some.sort((a, b) => meets(b, q) - meets(a, q))[0]!, way });
    }
    way = pair.size > size ? 0 : way + 1;
  }
  // A step that finds another part's element in some mount now is found again too: `span`, where an icon in a span came before the words.
  const strays = (p: FlatPart, q: FlatPart) => had.has(p.name) && mine.get(p.name)!.some((node, n) => node !== undefined && node !== its.get(q.name)![n] && theirs.some((other) => other !== q && own(other) && its.get(other.name)![n] === node));
  for (const [q, one] of pair) if (!one.way && own(q) && q.parent !== undefined && strays(one.p, q)) one.way = ways.length;

  const next = JSON.parse(JSON.stringify(contract)) as Contract, said: string[] = [], [known, loose, moved, tied]: string[][] = [[], [], [], []];
  const all = new Map(partsOf(next.anatomy).map((one) => [one.name, one]));
  const propOf = (name: string) => next.props.find((prop) => prop.name === name);
  /** The order a contract gives a box's parts names each of them once: one that comes or goes does so there too. */
  const relist = (box: string, change: (list: string[]) => string[]) => {
    for (const bag of [all.get(box)!.part.styles, ...(next.when ?? []).map((rule) => rule.set[box])]) if (bag?.[Z_ORDER] && bag[Z_ORDER] !== "auto") bag[Z_ORDER] = change(bag[Z_ORDER].split(" ")).join(" ");
  };
  const put = (box: string, one: FlatPart, after?: string) => {
    const home = all.get(box)!.part, entries = Object.entries(home.parts ?? {}), n = after === undefined ? 0 : entries.findIndex(([name]) => name === after) + 1;
    home.parts = Object.fromEntries([...entries.slice(0, n), [one.name, one.part], ...entries.slice(n)]);
    all.set(one.name, { ...one, parent: box });
    relist(box, (list) => ((i) => [...list.slice(0, i), one.name, ...list.slice(i)])(after === undefined ? 0 : list.indexOf(after) + 1));
  };
  // Code's elements changed since they were written down, so one that is not among those is new. A box that a part stands in now is always taken.
  const turned = was !== undefined && was.of !== of, needed = new Set<string>(), above = (q: FlatPart) => theirs.find((one) => one.name === q.parent);
  for (const [q, { way }] of pair) for (let up = way ? above(q) : undefined; up; up = above(up)) needed.add(up.name);
  const called = new Map<string, string>([["root", "root"]]);
  for (const q of theirs.slice(1)) {
    const [{ p, way } = { p: undefined, way: 0 }, box, step] = [pair.get(q), called.get(q.parent!), stepOf(q.part)];
    const before = theirs.slice(0, theirs.indexOf(q)).filter((one) => one.parent === q.parent && all.get(called.get(one.name) ?? "")?.parent === box).at(-1);
    const after = before && called.get(before.name), key = `${box ?? q.parent}/${step ?? q.name}`;
    known!.push(key);
    if (p) {
      called.set(q.name, p.name);
      const { part } = all.get(p.name)!, from = stepOf(part);
      // Where the contract's own steps find it, they stay as they were written.
      if (way && box !== undefined && (step !== from || p.parent !== box)) {
        const { selector: _, ...code } = part.bindings?.code ?? {};
        part.bindings = { ...part.bindings, code: { ...code, ...(step !== undefined && { selector: step }) } };
        if (p.parent !== box) {
          delete all.get(p.parent!)!.part.parts![p.name];
          relist(p.parent!, (list) => list.filter((one) => one !== p.name));
          put(box, all.get(p.name)!, after);
          moved!.push(p.name);
        }
        const at = (step: string | undefined, parent: string) => (step === undefined ? `in ${parent}'s own element` : p.parent === box ? step : `${step} in ${parent}`);
        said.push(`${p.name}: in code it is ${at(step, box)} now, and was ${at(from, p.parent!)}`);
      }
      if (!turned && !way) continue;
      const [shown, link] = [q.part.visible?.prop, q.part.text];
      const flag = part.visible && ((name) => (name !== undefined && idle.has(name) ? undefined : name))(names.get(part.visible.prop));
      const bare = flag === undefined ? [] : raw.mounts.filter((mount) => mount.root).flatMap((mount, n) => ((mount.flip ?? "").split(",").includes(flag) || (above(q) && !its.get(q.parent!)![n]) ? [] : [its.get(q.name)![n]]));
      if (shown !== undefined ? part.visible?.prop !== shown && propOf(shown) && !isSwitch(propOf(shown)!) : flag !== undefined && !isSwitch(propOf(part.visible!.prop)!) && bare.length > 0 && bare.every((node) => node !== undefined)) {
        said.push(`${p.name}: code shows it ${shown === undefined ? "always" : `by ${shown}`} now${part.visible ? `, and did by ${part.visible.prop}` : ""}`);
        if (shown === undefined) delete part.visible;
        else part.visible = { prop: shown };
        tied!.push(p.name);
      }
      const words = (text: Part["text"]) => (typeof text === "object" ? `shows ${text.prop}` : `says "${text}"`);
      if (link !== undefined && part.text !== undefined && way && JSON.stringify(part.text) !== JSON.stringify(link) && (typeof link === "object" || (typeof part.text === "object" && !idle.has(names.get(part.text.prop) ?? "")))) {
        said.push(`${p.name}: in code it ${words(link)} now, and in the contract it ${words(part.text)}`);
        part.text = link;
        tied!.push(p.name);
      }
    } else if (box !== undefined && all.get(box)!.kind === "box") {
      // Two texts can take turns at one step (0539): an element is among those that were there where more of them were than the contract has parts for.
      const seen = () => was!.known?.filter((one) => one === key).length! > [...pair.keys()].filter((one) => one.parent === q.parent && stepOf(one.part) === step).length;
      if (!needed.has(q.name) && (!turned || seen())) { loose!.push(key); continue; }
      let name = q.name;
      if (all.has(name) && step !== undefined) name = step.split(/[.:]/)[0]!;
      for (let n = 2, first = name; all.has(name); n++) name = `${first}-${n}`;
      const { parts, ...bare } = q.part;
      put(box, { ...q, name, part: { ...bare, ...(parts && { parts: {} }) } }, after);
      called.set(q.name, name);
      said.push(`${name}: it is new in code (${step ?? "words"} in ${box})`);
    }
  }
  // A part whose element is nowhere, or is another part's now, is not there any more. What is in it goes with it. One the contract displays nowhere need not have been (0558).
  const dark = ({ name, part }: FlatPart) => part.styles?.display === "none" && !contract.when?.some(({ set }) => (set[name]?.display ?? "none") !== "none");
  const taken = new Set([...pair.values()].map((one) => one.p)), nodes = [...pair.keys()].map((q) => its.get(q.name)!);
  const away = ours.filter((p) => p.parent !== undefined && (had.has(p.name) || dark(p)) && own(p) && !taken.has(p) && mine.get(p.name)!.every((node, n) => node === undefined || nodes.some((seen) => seen[n] === node)));
  const gone = away.filter((p) => !away.some((one) => one.name === p.parent)).map((p) => p.name), news = gone.filter((name) => !was?.gone?.includes(name));
  // With nothing left in it, or with something beside it that nobody knows, a component is not shown without the part in Figma: a person says what became of it.
  const strange = (name: string) => theirs.length < 2 || (!turned && loose!.some((key) => key.startsWith(`${ours.find((one) => one.name === name)!.parent}/`)));
  const doubts = news.filter(strange).map((name) => `Nothing in code is ${name} any more (it was ${stepOf(all.get(name)!.part) ?? "told by the component that makes it"})${loose!.length ? `, and no part is ${loose!.map((key) => key.slice(key.indexOf("/") + 1)).join(", ")}` : ""}. Where it has another name now, write that as its selector in the contract. Where it was taken out, take the part out of the contract too.`);
  const kept = gone.filter((name) => !news.includes(name) || !strange(name));
  return { contract: said.length ? next : contract, said, moved: moved!, tied: tied!, doubts, tree: { of, known, ...(kept.length && { gone: kept }) } };
}
