// Runs inside the frame that shows the component to a person. It is told the props and the state, and mounts the component with them in a
// box of the width its contract declares (0050): one at its own size in the middle, or every variant in the set's rows and columns. What
// is mounted is live: it takes the pointer and the keyboard, and a press that gives a new value is handed to the page.
import { force } from "./force";
import { ring } from "./ring";
import type { Tone } from "./ring";

export interface Told {
  items: { props: Record<string, unknown>; state: string }[];
  columns: number;
  /** The declared width, in pixels, and how large one is shown at most. */
  width: number;
  most: number;
  /** A callback, and the prop its value is for. */
  acts: Record<string, string>;
  /** What takes the focus, where there is one in the component: what the reader asks (0128). */
  focused: string;
  /** For a page that shows the set beside the frame (the docs site's gallery). The playground sends none, and nothing here changes for it. */
  like?: Like;
}
/**
 * The frame laid out as the set beside it is: the set's names around the variants, each variant in its row and column, on the set's ground
 * and at its inset. The page then says the zoom, which is the set's too (`zoom`), where a frame alone would fit itself to its window.
 */
export interface Like {
  /** The heads of the columns and the names of the rows as the set has them: none where there is one column, or one row in all. */
  heads: string[];
  names: string[];
  /** The row and the column each item stands in, from 0. */
  at: [number, number][];
  /** The names stand over their rows, where there is no room beside them. */
  over: boolean;
  /** The room around the grid: top, right, bottom, left. */
  inset: [number, number, number, number];
  /** As the page's stylesheet has them: the ground, a name and its size, the names of the variant pointed at, and the line around that variant. */
  ground: string;
  name: string;
  size: string;
  ink: string;
  line: string;
}
export interface Ringed {
  ring: string[][];
  tone: Tone;
}
/** What the gallery says after the first: the zoom, the variant pointed at on the set's side (`twin`), and how far its set is moved sideways. */
type Also = { zoom: number } | { twin: number | null } | { pan: number };

declare global {
  interface Window {
    /** Left by the component's bundle (bundle.ts): mounts it, or gives what is mounted other props. */
    show(at: Element, props: Record<string, unknown>): void;
  }
}
const grid = document.getElementById("grid")!;
const FORCED: Record<string, string[]> = { hover: ["hover"], active: ["hover", "active"], "focus-visible": ["focus", "focus-visible"] };
const PAD = 28;
let told: Told | undefined;
let said = 0;
let wide = 0;
/** The zoom the page told, and the one the size was last said at. */
let zoomed = 1;
let saidAt = 1;
let twin: number | null = null;
let watched = false;
/** Where the page last moved this frame to: a scroll that only arrives there is the page's own, and is not said back. */
let panned: number | undefined;
const say = (what: object) => parent.postMessage({ stage: true, ...what }, "*");
/** The boxes the items are mounted in. A name of the set (`like`) is marked, and is none of them. */
const boxes = () => [...grid.children].filter((one) => !one.hasAttribute("data-says")) as HTMLElement[];

/** As large as there is room for. One that is tall gets a scrollbar before its words get too small to read. */
function place() {
  if (!told) return;
  if (told.like) {
    // Beside its set the frame fits nothing: it says the room its variants take at the zoom it was told, and the page gives it that.
    const [{ width, height }, [top, right, bottom, left]] = [grid.getBoundingClientRect(), told.like.inset];
    const [high, across] = [Math.ceil(height + top + bottom), Math.ceil(width + left + right)];
    if (high !== said || across !== wide || zoomed !== saidAt) say({ high: (said = high), wide: (wide = across), zoom: (saidAt = zoomed) });
    return;
  }
  const alone = told.items.length === 1;
  grid.style.zoom = "1";
  const [across, down] = [(innerWidth - 2 * PAD) / grid.offsetWidth, (innerHeight - 2 * PAD) / grid.offsetHeight];
  // The height every variant needs at the zoom its width allows, for a page that gives the frame as much as that (the gallery).
  const high = Math.ceil(grid.offsetHeight * Math.min(1, across) + 2 * PAD);
  if (high !== said) say({ high: (said = high) });
  grid.style.zoom = String(Math.min(alone ? told.most : 1, across, Math.max(down, alone ? 0.62 : 0.4)));
}
/** The line around the variant that is pointed at, here or on its set, and its row's and its column's names. It stays until another is. */
function mark(item: number | null) {
  twin = item;
  const [row, column] = (item === null ? undefined : told?.like?.at[item]) ?? [-1, -1];
  boxes().forEach((box, i) => box.toggleAttribute("data-twin", i === item));
  grid.querySelectorAll('[data-says="name"]').forEach((one, i) => one.toggleAttribute("data-lit", i === row));
  grid.querySelectorAll('[data-says="head"]').forEach((one, i) => one.toggleAttribute("data-lit", i === column));
}
/** The set's names, each where the set has it: the heads in a row of their own, a row's name before it or over it. */
function label({ heads, names, over }: Like) {
  const put = (says: string, text: string, row: number, column: string) => {
    const one = grid.appendChild(document.createElement("span"));
    one.dataset.says = says;
    one.textContent = text;
    one.style.gridRow = String(row);
    one.style.gridColumn = column;
  };
  const [head, beside] = [heads.length ? 1 : 0, names.length && !over ? 1 : 0];
  heads.forEach((text, i) => put("head", text, 1, String(i + 1 + beside)));
  names.forEach((text, i) => (over ? put("name", text, head + 2 * i + 1, "1 / -1") : put("name", text, head + i + 1, "1")));
  // Where an item stands among them, as a grid says it.
  return (row: number, column: number) => `;grid-area:${head + (over ? 2 * row + 2 : row + 1)} / ${column + 1 + beside}`;
}
function mount({ items, columns, width, acts, focused, like }: Told) {
  for (const one of grid.querySelectorAll(":scope > [data-says]")) one.remove();
  const all = boxes();
  while (all.length > items.length) all.pop()!.remove();
  while (all.length < items.length) all.push(grid.appendChild(document.createElement("div")));
  grid.style.zoom = "1";
  grid.style.gridTemplateColumns = `${like?.names.length && !like.over ? "auto " : ""}repeat(${columns}, auto)`;
  const where = like && label(like);
  const does = items.length > 1 ? {} : Object.fromEntries(Object.entries(acts).map(([name, prop]) => [name, (value: unknown) => say({ act: [prop, value] })]));
  let empty = false;
  items.forEach(({ props, state }, i) => {
    const box = all[i]!;
    const stands = like && where ? where(...like.at[i]!) : "";
    box.style.cssText = `width:${width}px${stands}`;
    window.show(box, { ...props, ...does });
    const root = box.firstElementChild;
    if (!root) return void (empty = true);
    const states = FORCED[state] ?? [];
    const field = state === "focus-visible" ? root.querySelector(focused) : null;
    for (const at of box.querySelectorAll("[data-dsc-forced]")) if (at !== root && at !== field) force(at, [], true);
    force(root, field ? ["focus-within"] : states, true);
    if (field) force(field, states, true);
    // One that is as wide as its words takes no more room than that, also once its font is there. Held against its box, which a zoom scales with it.
    if (root.getBoundingClientRect().width < box.getBoundingClientRect().width - 0.5) box.style.cssText = `display:flex;width:max-content;max-width:${width}px${stands}`;
  });
  if (like) mark(twin !== null && twin < items.length ? twin : null);
  return empty;
}
/** The set's ground and inset, and the frame's own word on its size from now on, whatever changes it: a font that arrives, a state, the zoom. */
function dress({ ground, name, size, ink, line, inset, over }: Like) {
  const root = document.documentElement;
  for (const [key, value] of Object.entries({ ground, name, size, ink, line, left: `${inset[3]}px` })) root.style.setProperty(`--dsc-stage-${key}`, value);
  root.toggleAttribute("data-over", over);
  document.body.style.padding = inset.map((one) => `${one}px`).join(" ");
  if (watched) return;
  watched = true;
  new ResizeObserver(place).observe(grid);
  // Pointed at, or reached with the keyboard: the page rings its twin in the set.
  const point = ({ target }: Event) => {
    const item = target instanceof Element ? boxes().indexOf(target.closest("#grid > div") as HTMLElement) : -1;
    if (item < 0 || item === twin) return;
    mark(item);
    say({ twin: item });
  };
  grid.addEventListener("pointerover", point);
  grid.addEventListener("focusin", point);
  addEventListener("scroll", () => {
    if (panned !== undefined && Math.abs(scrollX - panned) <= 1) return;
    panned = undefined;
    say({ pan: scrollX });
  }, { passive: true });
}
addEventListener("error", ({ message }) => say({ problem: message }));
addEventListener("resize", place);
document.fonts.addEventListener("loadingdone", place);
addEventListener("message", ({ source, data }: MessageEvent<Told | Ringed | Also>) => {
  if (source !== parent || !data) return;
  // Each step of a part's way is a selector under the last one. A pseudo-element has no box to ask for, so what it is in stands for it.
  if ("ring" in data) {
    const root = told?.items.length === 1 ? grid.firstElementChild?.firstElementChild : null;
    return root ? ring(document.body, data.ring.map((way) => way.reduce<Element | null>((at, step) => (step.startsWith("::") ? at : (at?.querySelector(`:scope > ${step}`) ?? null)), root)), data.tone) : undefined;
  }
  if ("zoom" in data) return void (document.documentElement.style.setProperty("--dsc-stage-zoom", String((zoomed = data.zoom))), place());
  if ("twin" in data) return mark(data.twin);
  if ("pan" in data) return void ((panned = data.pan), Math.abs(scrollX - data.pan) > 1 && scrollTo(data.pan, 0));
  if (!data.items) return;
  told = data;
  try {
    if (data.like) dress(data.like);
    const empty = mount(data);
    place();
    say({ problem: empty ? "The component rendered nothing." : undefined });
  } catch (error) {
    say({ problem: String((error as Error).message) });
  }
});
say({ ready: true });
