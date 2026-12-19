// How a pair of the gallery is laid out, decided from the set alone: the page the build draws and the page a browser makes of it then
// agree, and nothing moves when the scripts arrive. It decides nothing of the tool's: what stands beside what here, and how much of it at first.
import type { Contract, FigmaSet, RawLayer } from "@dsc/core";
import { bestFor, gridOf } from "../page/grid";
import type { Grid } from "../page/grid";

export interface Plan {
  grid: Grid;
  /** The two sides stand one under the other, each as wide as the page's column: the set is wider than half of one, or too tall for it. */
  wide: boolean;
  /** The rows shown at first. Where the grid has more, the rest wait for "Show all". */
  first: number;
}

/** The room of half a column and of a whole one, what a set's names take beside it at most, and how tall a panel is before its rows are cut. */
const [HALF, WHOLE, NAMES, TALL] = [560, 1160, 150, 1040];
/** What stands around a set's rows (gallery.css): the ground's padding with the set's line and its own, the row of heads, and the room between rows and columns. */
const [AROUND, HEADS, DOWN, ACROSS] = [106, 41, 28, 24];

/** The width a component is shown at where it fills (0050). */
export const at = (contract: Contract) => parseFloat(String(contract.anatomy?.root?.styles?.["shown-width"])) || 320;
const num = (value: unknown) => (typeof value === "number" ? value : 0);

/** About how tall Layer.tsx draws a layer. Enough to say how many rows a panel holds; no fact of the tool's. */
function tall(layer: RawLayer, sets: FigmaSet[]): number {
  const v = layer.values;
  if (v.display === "none" || ["top", "right", "bottom", "left"].some((side) => v[side] !== undefined && v[side] !== "auto")) return 0;
  if (typeof v.height === "number") return v.height;
  if (layer.instance) {
    const { of, properties } = layer.instance;
    const set = sets.find((one) => one.nodeId === of);
    const variant = set?.variants.find((one) => Object.entries(one.values).every(([name, value]) => properties[name] === undefined || properties[name] === value)) ?? set?.variants[0];
    return variant?.layer ? tall(variant.layer, sets) : 0;
  }
  if (layer.type === "text") return num(v.lineHeight) || 1.2 * num(v.fontSize);
  if (layer.type !== "frame") return 16;
  const inner = layer.children.map((child) => tall(child, sets)).filter(Boolean);
  const around = num(v.paddingTop) + num(v.paddingBottom) + (v.stroke ? num(v.strokeTopWeight) + num(v.strokeBottomWeight) : 0);
  return around + (v.direction === "column" ? inner.reduce((sum, one) => sum + one, 0) + num(v.gap) * Math.max(0, inner.length - 1) : Math.max(0, ...inner));
}

export function planOf(set: FigmaSet, contract: Contract, sets: FigmaSet[]): Plan {
  const fill = contract.anatomy?.root?.styles?.width === "fill";
  // What one variant takes across: the width it is shown at where it fills, else the widest its own layer says.
  const across = fill ? at(contract) : Math.max(0, ...set.variants.map((one) => num(one.layer?.values.width))) || 150;
  const rowsOf = (grid: Grid) => grid.rows.map((row) => Math.max(0, ...row.variants.map((one) => (one?.layer ? tall(one.layer, sets) : 0))));
  const panel = (grid: Grid, rows: number[]) => AROUND + (grid.columns.length ? HEADS : 0) + rows.reduce((sum, one) => sum + one, 0) + DOWN * (rows.length - 1);
  // Half a column across, as tall as a large set needs: the plan the gallery has always had.
  const halfBy = bestFor(set, fill ? { w: at(contract), h: 96 } : { w: 150, h: 48 }, { w: HALF, h: Math.max(800, 40 * set.variants.length) });
  const half = gridOf(set, halfBy);
  // The whole column: the options of one property side by side at full size, as many as there is room for.
  const many = set.properties.filter((one) => (one.options?.length ?? 0) > 1);
  const most = many.filter((one) => one.options!.length * (across + ACROSS) - ACROSS <= WHOLE - NAMES).reduce<(typeof many)[number] | undefined>((best, one) => (best && best.options!.length >= one.options!.length ? best : one), undefined);
  const whole = gridOf(set, most?.name);
  const wide = (half.columns.length || 1) * (across + ACROSS) > HALF || (panel(half, rowsOf(half)) > TALL && whole.columns.length > half.columns.length);
  const grid = wide ? whole : half;
  const [rows, room] = [rowsOf(grid), wide ? TALL / 2 : TALL];
  let first = rows.length;
  if (panel(grid, rows) > room) {
    first = 1;
    while (first < rows.length && panel(grid, rows.slice(0, first + 1)) <= room) first++;
    // Where a whole turn of the last property's options fits, the cut ends where a turn does: a size in all its states, not four of five.
    const lead = many.filter((one) => one.name !== (wide ? most?.name : halfBy)).slice(0, -1);
    const turnOf = (row: Grid["rows"][number]) => JSON.stringify(lead.map(({ name }) => row.variants.find(Boolean)?.values[name]));
    const turn = grid.rows.findIndex((row) => turnOf(row) !== turnOf(grid.rows[0]!));
    if (turn > 0 && first >= turn) first -= first % turn;
  }
  return { grid, wide, first };
}
