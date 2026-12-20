// The starter (0400), the playground's own twenty components, each in every variant of its set: live, as React mounts it, beside the set as the stand-in for Figma draws
// it from the committed contract, and the contract itself. It is a page of the docs site; the playground's build makes it, as it runs the
// tool already. What it shows is the playground's: the stage (Stage.tsx) and the layers (Layer.tsx). It decides nothing.
//
// The two sides of a pair are one thing shown twice: one ground, the same names around the same rows and columns, one zoom, one place.
// The frame is told all of that (Told's `like`); the set is in the page as the build drew it, so it is what the zoom is fitted to.
import { textOf } from "@dsc/core";
import type { CodeProp, Contract, FigmaSet, RawLayer, Value } from "@dsc/core";
import { CaretRight } from "@phosphor-icons/react/dist/csr/CaretRight";
import { Copy } from "@phosphor-icons/react/dist/csr/Copy";
import { Fragment, memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { GITHUB } from "../shared/header.mjs";
import type { Told } from "../frame/stage";
import { Layer, Sets } from "../page/Layer";
import { Stage } from "../page/Stage";
import type { Grid } from "../page/grid";
import { inCode, instanceOf, ofVariant, valueOf } from "../page/shown";
import type { Shown } from "../page/shown";
import { LEVELS, LIBRARY } from "../page/library";
import { at, planOf } from "./plan";

export interface Piece {
  name: string;
  /** Its level in the playground's library, for a page that lists the components by level. */
  level?: string;
  /** The contract's file, from the starter's folder, and its text as it is committed. */
  file: string;
  text: string;
  /** The line of `dsc status` that counts its facts. */
  facts: string;
  /** The report's "Can't compare" and "Not carried" sections for it, as `dsc status` printed them, with an empty line between the two. */
  notes: string[];
  /** The props code has, as the tool read them. */
  props: CodeProp[];
}
export interface GalleryData {
  pieces: Piece[];
  /** The stand-in's sets, drawn by `dsc sync --apply` from the contracts. */
  sets: FigmaSet[];
  stages: Record<string, { js: string; css: string }>;
  /** The pictures the contracts name, by the hash the engine gives each. */
  pictures: Record<string, string>;
  /** What the reader asks the focus of, where there is one in the component (0128). */
  focused: string;
}
type Side = "code" | "figma";
/** The colors the frame is told, as the page's stylesheet has them. */
type Tones = Pick<NonNullable<Told["like"]>, "ground" | "name" | "ink" | "line">;

const slug = (name: string) => name.replace(/[a-z](?=[A-Z])/g, "$&-").toLowerCase();
/** The least a pair is zoomed to. Under it the words are too small to read, and the panel is moved sideways instead. */
const FLOOR = 0.75;
/** Where a set has no room for its names beside it, and one side of a pair is shown at a time. gallery.css has the same width. */
const PHONE = "(max-width: 40rem)";

/** The props a variant is mounted with. A text that may be left out (0236) is left out where its true/false prop is off. */
function codeOf(shown: Shown, contract: Contract, has: CodeProp[], also: Record<string, string> = {}): Record<string, unknown> {
  const { props } = inCode(shown, contract, has);
  for (const prop of contract.props) {
    const text = textOf(prop.bindings?.code?.prop ?? "");
    if (text !== undefined && valueOf(shown, prop) === false) delete props[text];
  }
  return { ...also, ...props };
}

/**
 * A set as it stands in the page, measured: the widths its heads and its columns' variants have at no zoom, the widest name where the names
 * stand over their rows, the room between its columns and everything else across (`rest`). `inset` is where its first variant stands in the
 * panel, `pad` the panel's own share of that across, `size` the size of its names: the frame is told those.
 */
interface Natural {
  heads: number[];
  cells: number[];
  name: number;
  gaps: number;
  rest: number;
  pad: number;
  inset: [number, number, number, number];
  size: string;
}
/** How wide the set is at a zoom. Only its variants are zoomed: the names keep their size, and a head can hold a column wider than its variants. */
const acrossAt = (set: Natural, zoom: number) => set.rest + Math.max(set.name, set.gaps + set.cells.reduce((sum, cell, i) => sum + Math.max(set.heads[i] ?? 0, cell * zoom), 0));
function measure(pair: HTMLElement, zoom: number, columns: number, over: boolean): Natural | undefined {
  const [ground, drawn, set] = [".gl-ground", ".gl-drawn", ".gl-set"].map((one) => pair.querySelector<HTMLElement>(one));
  if (!ground || !drawn || !set) return undefined;
  const wide = (one: Element) => one.getBoundingClientRect().width;
  const px = (value: string) => parseFloat(value) || 0;
  const cells = Array.from({ length: columns }, () => 0);
  set.querySelectorAll(".gl-cell").forEach((cell, i) => (cells[i % columns] = Math.max(cells[i % columns]!, wide(cell) / zoom)));
  const named = set.querySelector(".gl-above, .gl-across");
  const [around, own] = [getComputedStyle(ground), getComputedStyle(set)];
  const edge = (side: "Top" | "Right" | "Bottom" | "Left") => px(around[`padding${side}`]) + px(own[`border${side}Width`]) + px(own[`padding${side}`]);
  const natural: Natural = {
    heads: [...set.querySelectorAll(".gl-above")].map(wide), cells, name: over ? Math.max(0, ...[...set.querySelectorAll(".gl-across")].map(wide)) : 0, gaps: px(own.columnGap) * (columns - 1), rest: 0,
    pad: px(around.paddingLeft) + px(around.paddingRight), inset: [edge("Top"), edge("Right"), edge("Bottom"), edge("Left")], size: named ? getComputedStyle(named).fontSize : "11px",
  };
  natural.rest = wide(drawn) - acrossAt(natural, zoom);
  return natural;
}
/** As large as the panel has room for, and no larger than it is; never under the floor. */
function fitOf(set: Natural, room: number): number {
  if (acrossAt(set, 1) <= room) return 1;
  if (acrossAt(set, FLOOR) > room) return FLOOR;
  let [low, high] = [FLOOR, 1];
  for (let turn = 0; turn < 12; turn++) {
    const middle = (low + high) / 2;
    if (acrossAt(set, middle) <= room) low = middle;
    else high = middle;
  }
  return Math.floor(low * 1000) / 1000;
}

/** One variant of the set. What is pointed at changes nothing in it, so it is drawn once. */
const Variant = memo(function Variant({ layer, of, says, pictures }: { layer: RawLayer; of: string; says: Record<string, Value>; pictures: Record<string, string> }) {
  return <Layer layer={layer} of={of} says={says} pictures={pictures} />;
});

/**
 * The set as a canvas has it, held still: its name, the dashed line, and its variants in the same rows and columns as the stage. `first`: the
 * rows shown before "Show all"; the rest are in the page all the same, for who has no scripts. `lit`: the row and column of the variant pointed at.
 */
function Drawn({ set, grid, first, says, pictures, lit, onPoint }: { set: FigmaSet; grid: Grid; first: number; says: Map<string, Record<string, Value>>; pictures: Record<string, string>; lit: [number, number] | undefined; onPoint: (variant: string) => void }) {
  const [columns, named] = [grid.columns.length || 1, grid.rows.length > 1];
  return (
    // The zoom here is for a page that shows the set alone and smaller, as the home page does (site/build.mjs). Here the variants are zoomed, and the names are not.
    <div className="gl-drawn" style={{ zoom: 1 }}>
      <span className="gl-setname">{set.name}</span>
      <div className="gl-set" style={{ gridTemplateColumns: `${named ? "auto " : ""}repeat(${columns}, auto)`, "--gl-columns": columns } as CSSProperties}>
        {grid.columns.length > 0 && <>{named && <span className="gl-corner" />}{grid.columns.map((column, c) => <span key={column} className="gl-above" data-lit={lit?.[1] === c ? "" : undefined}>{column}</span>)}</>}
        {grid.rows.map((row, r) => {
          const late = r < first ? "" : " gl-late";
          return [
            named && <span key={`${row.name} name`} className={`gl-across${late}`} data-lit={lit?.[0] === r ? "" : undefined}>{row.name}</span>,
            ...row.variants.map((one, c) => (
              <div key={one?.nodeId ?? `${row.name} ${c}`} className={`gl-cell${late}`} data-twin={lit?.[0] === r && lit[1] === c ? "" : undefined} onPointerEnter={one && (() => onPoint(one.nodeId))}>
                {one?.layer && <Variant layer={one.layer} of={set.name} says={says.get(one.nodeId)!} pictures={pictures} />}
              </div>
            )),
          ];
        })}
      </div>
    </div>
  );
}

function Component({ piece, data, tones, live, phone, side, onSide, fonts }: { piece: Piece; data: GalleryData; tones: Tones | undefined; live: boolean; phone: boolean; side: Side; onSide: (side: Side) => void; fonts: number }) {
  const { name, file, text, facts, notes, props } = piece;
  const id = slug(name);
  const contract = useMemo(() => JSON.parse(text) as Contract, [text]);
  const set = data.sets.find((one) => one.name === name);
  // What it is and the words it is shown with are the playground's, so the two pages show one component alike.
  const { about, start, also } = LIBRARY[name] ?? UNKNOWN;
  const plan = useMemo(() => set && planOf(set, contract, data.sets), [set, contract, data.sets]);
  const [all, setAll] = useState(false);
  const [near, setNear] = useState(false);
  const [high, setHigh] = useState<number>();
  const [room, setRoom] = useState(0);
  const [more, setMore] = useState(0);
  const [natural, setNatural] = useState<Natural>();
  const [pointed, setPointed] = useState<string>();
  const [pan, setPan] = useState(0);
  const [problem, setProblem] = useState<string>();
  const [copied, setCopied] = useState<string>();
  const [section, pair, edge, ground] = [useRef<HTMLElement>(null), useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)];
  /** Where the frame last said it was moved to: the set follows, and does not say that back. */
  const heard = useRef<number>(undefined);
  const columns = plan?.grid.columns.length || 1;
  const cut = Boolean(plan && plan.first < plan.grid.rows.length);
  // The names stand over their rows where there is no room beside them.
  const over = phone && (plan?.grid.rows.length ?? 0) > 1;

  // The variants both sides show, each with its row and column, and what each side is told of them. The stage gets those of the rows shown.
  const { says, shown, told } = useMemo(() => {
    const rest: Shown = { props: start, state: "default" };
    const rows = plan?.grid.rows.slice(0, all ? undefined : plan.first) ?? [];
    const shown = rows.flatMap((row, r) => row.variants.flatMap((one, c) => (one ? [{ one, at: [r, c] as [number, number] }] : [])));
    const says = new Map(set?.variants.map((one) => [one.nodeId, instanceOf(ofVariant(rest, contract, one), contract)]));
    const told: Told | undefined = plan && natural && tones && {
      items: shown.map(({ one }) => { const as = ofVariant(rest, contract, one); return { props: codeOf(as, contract, props, also), state: as.state }; }),
      columns, width: at(contract), most: 1, acts: {}, focused: data.focused,
      like: { heads: plan.grid.columns, names: plan.grid.rows.length > 1 ? rows.map((row) => row.name) : [], at: shown.map((one) => one.at), over, inset: natural.inset, size: natural.size, ...tones },
    };
    return { says, shown, told };
  }, [plan, all, natural, tones, over, contract, set, props, start, also, columns, data.focused]);

  // One zoom for both sides. The set is in the page before any script, so it is what is measured; the frame is told, and where it is the wider of the two at that zoom, both make room for it.
  const zoom = useMemo(() => (natural && room ? fitOf(natural, room - more - 1) : 1), [natural, room, more]);
  const zoomed = useRef(zoom);
  zoomed.current = zoom;
  useLayoutEffect(() => setNatural(pair.current ? measure(pair.current, zoomed.current, columns, over) : undefined), [all, over, fonts, columns, plan]);
  useEffect(() => {
    // A line with no height stands for the panel's room: the zoom changes how tall the panel is, and never how wide.
    const seen = new ResizeObserver(([entry]) => setRoom(Math.round(entry!.contentRect.width * 100) / 100));
    seen.observe(edge.current!);
    return () => seen.disconnect();
  }, []);
  // A frame is made once its pair is near the window, and stays. Until then the set beside it, or under it, holds its height.
  useEffect(() => {
    const seen = new IntersectionObserver((entries) => entries.some((entry) => entry.isIntersecting) && (setNear(true), seen.disconnect()), { rootMargin: "150% 0px" });
    seen.observe(section.current!);
    return () => seen.disconnect();
  }, []);

  // Shown in part again, a pair is shorter by screens, in two steps: the set at once, the frame when it has drawn. The button stays
  // where it was pressed through both, with the pair over it.
  const held = useRef<{ button: HTMLElement; top: number; high: number | undefined; until: number }>(undefined);
  useLayoutEffect(() => {
    const now = held.current;
    if (!now || performance.now() > now.until) return void (held.current = undefined);
    const moved = now.button.getBoundingClientRect().top - now.top;
    if (Math.abs(moved) >= 1) scrollBy({ top: moved, behavior: "instant" });
    if (high !== now.high) held.current = undefined;
  }, [all, high]);

  const twin = pointed === undefined ? -1 : shown.findIndex(({ one }) => one.nodeId === pointed);
  const total = set?.variants.length ?? 0;
  const first = plan?.grid.rows.slice(0, plan.first).reduce((sum, row) => sum + row.variants.filter(Boolean).length, 0) ?? 0;
  const source = `${GITHUB}/blob/main/starter/src/${name}/${name}.tsx`;
  const contractAt = `${GITHUB}/blob/main/starter/${file}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied("Copied");
    } catch {
      const code = section.current?.querySelector(".code code");
      if (code) getSelection()?.selectAllChildren(code);
      setCopied("Not copied. The contract is selected instead.");
    }
    setTimeout(() => setCopied(undefined), 2500);
  };
  const showAll = ({ currentTarget: button }: { currentTarget: HTMLElement }) => {
    held.current = all ? { button, top: button.getBoundingClientRect().top, high, until: performance.now() + 2000 } : undefined;
    setAll(!all);
  };
  const status = <span className="gl-facts"><b>dsc status</b> {facts}</span>;
  return (
    <section className="gl-piece" id={id} aria-labelledby={`${id}-name`} ref={section}>
      <div className="gl-about">
        <div className="gl-head">
          <h3 id={`${id}-name`}>{name}</h3>
          {notes.length === 0 ? <p className="gl-status">{status}</p> : (
            // What `dsc status` prints under the count, as it prints it: each line knows how far in it begins (the site's "It prints").
            <details className="gl-status">
              <summary>{status}<CaretRight className="icon" aria-hidden="true" /></summary>
              <figure className="printed">
                <figcaption>Output</figcaption>
                <pre><code>{notes.map((line, i) => <span key={i} style={{ "--in": `${/^ */.exec(line)![0].length + 2}ch` } as CSSProperties}>{line || " "}</span>)}</code></pre>
              </figure>
            </details>
          )}
        </div>
        <p className="gl-what">{about}</p>
      </div>
      {live && phone && (
        <div className="gl-switch" role="group" aria-label={`${name}: the side shown`}>
          <button type="button" className="gl-code" aria-pressed={side === "code"} onClick={() => onSide("code")}>React</button>
          <button type="button" className="gl-figma" aria-pressed={side === "figma"} onClick={() => onSide("figma")}>Figma set</button>
        </div>
      )}
      <div className={`gl-pair${plan?.wide ? " gl-wide" : ""}`} id={`${id}-pair`} ref={pair} data-all={all ? "" : undefined} data-side={live && phone ? side : undefined} style={{ "--gl-zoom": zoom } as CSSProperties}>
        <figure className="gl-side gl-code" inert={live && phone && side === "figma"}>
          <figcaption>{`React, live: ${cut && !all ? `${first} of ${total}` : total} ${total === 1 ? "variant" : "variants"}`}</figcaption>
          <div className="gl-frame" style={high ? { minHeight: `${high}px` } : undefined}>
            {near && told && data.stages[name] && (
              <Stage
                name={name} title={`${name}: React, live`} bundle={data.stages[name]} told={told} ringed={undefined} onAct={() => {}} onProblem={setProblem} zoom={zoom} twin={twin < 0 ? null : twin} pan={pan}
                onTwin={(item) => shown[item] && setPointed(shown[item].one.nodeId)}
                onPan={(left) => ground.current && ((heard.current = left), (ground.current.scrollLeft = left))}
                onHigh={(tall, wide, at) => {
                  setHigh(tall);
                  if (!natural || wide === undefined || at !== zoomed.current) return;
                  // Wider than its set at the same zoom: both then make room for it. Held unless it moves by more than the rounding of the two.
                  const wider = Math.max(0, wide - Math.ceil(acrossAt(natural, at) + natural.pad));
                  setMore((was) => (wider > was || wider < was - 1 ? wider : was));
                }}
              />
            )}
          </div>
          {problem && <p className="gl-problem">{problem}</p>}
        </figure>
        <figure className="gl-side gl-figma" inert={live && phone && side === "code"}>
          <figcaption>The Figma set, drawn by a stand-in for Figma</figcaption>
          <div
            className="gl-ground" ref={ground}
            onScroll={({ currentTarget: { scrollLeft } }) => {
              if (heard.current !== undefined && Math.abs(scrollLeft - heard.current) <= 1) return;
              heard.current = undefined;
              setPan(scrollLeft);
            }}
          >
            <div className="gl-edge" ref={edge} />
            {set && plan && <Drawn set={set} grid={plan.grid} first={plan.first} says={says} pictures={data.pictures} lit={twin < 0 ? undefined : shown[twin]!.at} onPoint={setPointed} />}
          </div>
        </figure>
      </div>
      {cut && <p className="gl-more"><button type="button" aria-expanded={all} aria-controls={`${id}-pair`} onClick={showAll}>{all ? (first === 1 ? "Show the first variant" : `Show the first ${first} variants`) : total === 2 ? "Show both variants" : `Show all ${total} variants`}</button></p>}
      <div className="gl-foot">
        <details className="gl-contract">
          <summary><CaretRight className="icon" aria-hidden="true" /><span className="gl-file">{file.split("/").at(-1)}</span><span className="gl-lines">{`${text.split("\n").length - 1} lines`}</span></summary>
          <figure className="code">
            <figcaption>
              <a className="code-name" href={contractAt}>{file}</a>
              <button type="button" className="tool gl-copy" hidden={!live} onClick={copy}><Copy className="icon" aria-hidden="true" /><span aria-live="polite">{copied ?? "Copy"}</span></button>
            </figcaption>
            <pre tabIndex={0}><code className="language-json">{text}</code></pre>
          </figure>
        </details>
        <p className="gl-files"><a href={source}>{`src/${name}/${name}.tsx`}</a><a href={contractAt}>{file}</a></p>
      </div>
    </section>
  );
}

/** By level, as the playground has them, and in its order within one; a component a person added comes last. */
const levelOf = (name: string) => LIBRARY[name]?.level ?? "Yours";
const rank = (name: string) => (name in LIBRARY ? Object.keys(LIBRARY).indexOf(name) : Infinity);
/** A component the library does not have: no words of its own. */
const UNKNOWN: { about: string; start: Shown["props"]; also?: Record<string, string> } = { about: "", start: {} };

export function Gallery({ data }: { data: GalleryData }) {
  const pieces = useMemo(() => [...data.pieces].sort((a, b) => rank(a.name) - rank(b.name) || a.name.localeCompare(b.name)), [data]);
  const contracts = useMemo(() => new Map(data.pieces.map((piece) => { const contract = JSON.parse(piece.text) as Contract; return [contract.name, contract]; })), [data]);
  const sets = useMemo(() => ({ sets: data.sets, contractOf: (one: string) => contracts.get(one) }), [data, contracts]);
  const levels = [...LEVELS, "Yours"].map((level) => [level, pieces.filter(({ name }) => levelOf(name) === level)] as const).filter(([, some]) => some.length);
  // What only a browser knows: that the scripts are here, how wide the window is, the page's colors, and when a font has arrived.
  const [live, setLive] = useState(false);
  const [phone, setPhone] = useState(false);
  const [side, setSide] = useState<Side>("code");
  const [tones, setTones] = useState<Tones>();
  const [fonts, setFonts] = useState(0);
  const landing = useRef("");
  useEffect(() => {
    const said = getComputedStyle(document.getElementById("gallery") ?? document.documentElement);
    const [ground, name, ink, line] = ["--ground", "--gl-name", "--text", "--act"].map((token) => said.getPropertyValue(token).trim());
    setTones({ ground: ground!, name: name!, ink: ink!, line: line! });
    setLive(true);
    const narrow = matchMedia(PHONE);
    const turn = () => setPhone(narrow.matches);
    // One side of each pair is about to give way to the other: a page opened at a component is brought back to it.
    if (narrow.matches) landing.current = decodeURIComponent(location.hash.slice(1));
    turn();
    narrow.addEventListener("change", turn);
    const arrived = () => setFonts((count) => count + 1);
    void document.fonts.ready.then(arrived);
    document.fonts.addEventListener("loadingdone", arrived);
    return () => (narrow.removeEventListener("change", turn), document.fonts.removeEventListener("loadingdone", arrived));
  }, []);
  useEffect(() => {
    const to = phone && landing.current ? document.getElementById(landing.current) : null;
    if (phone) landing.current = "";
    if (!to) return;
    const timer = setTimeout(() => to.scrollIntoView(), 150);
    return () => clearTimeout(timer);
  }, [phone]);
  return (
    <Sets.Provider value={sets}>
      <ul className="gl-legend">
        <li className="gl-code">React, live. Hover over a variant, press it, or tab to it.</li>
        <li className="gl-figma">The Figma set, drawn from the contract by a stand-in for Figma (the simulator that the tool's tests use). It is not a screenshot of Figma.</li>
        <li className="gl-counts"><span><b>dsc status</b> <a href="../format/#13-facts-what-is-compared">{"differ, match, can't compare"}</a>{'. "0 differ" does not mean the set looks right. It means both sides agree on everything the tool reads.'}</span></li>
      </ul>
      <nav className="gl-pieces" aria-label="The components">
        <ul>
          {levels.map(([level, some]) => (
            <li key={level}><a className="gl-level" href={`#${slug(level)}`}>{level}</a><ul>{some.map(({ name }) => <li key={name}><a href={`#${slug(name)}`}>{name}</a></li>)}</ul></li>
          ))}
        </ul>
      </nav>
      {levels.map(([level, some]) => (
        <Fragment key={level}>
          <h2 className="gl-level-name" id={slug(level)}>{level}</h2>
          {some.map((piece) => <Component key={piece.name} piece={piece} data={data} tones={tones} live={live} phone={phone} side={side} onSide={setSide} fonts={fonts} />)}
        </Fragment>
      ))}
    </Sets.Provider>
  );
}
