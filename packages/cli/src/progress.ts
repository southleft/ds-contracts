// What a run is doing while it says nothing else (0595): reading Figma or rendering a large set takes tens of seconds.
import type { Connect, FigmaLink, Render } from "./sync";

/** How long a step goes on before it is said again, in milliseconds. */
const STILL = 10_000;

/** The link and the browser, each saying what it is at. A step that follows one of the same words is not said twice; one that takes long is said again with its time. */
export function telling(connect: Connect, render: Render, note: (line: string) => void, still = STILL): { connect: Connect; render: Render } {
  let last = "";
  const during = async <T>(what: string, step: () => Promise<T>): Promise<T> => {
    if (what !== last) note(`${(last = what)} …`);
    const from = Date.now();
    const timer = setInterval(() => note(`${what}: ${Math.round((Date.now() - from) / 1000)} seconds so far`), still);
    try {
      return await step();
    } finally {
      clearInterval(timer);
    }
  };
  const sets = (n: number) => `${n} component ${n === 1 ? "set" : "sets"}`;
  return {
    render: (how, jobs) => during(`Rendering ${jobs.length === 1 ? "a component" : `${jobs.length} components`} in the browser`, () => render(how, jobs)),
    connect: async (fileKey) => {
      const link = await during("Waiting for the plugin in Figma", () => connect(fileKey));
      const { pictures } = link;
      return {
        ...link,
        read: (targets, fonts, page) => during(targets.length ? `Reading ${sets(targets.length)} from Figma` : "Looking for component sets in Figma", () => link.read(targets, fonts, page)),
        apply: (page, targets, names) => during(`Writing to ${sets(targets.length)} in Figma`, () => link.apply(page, targets, names)),
        ...(pictures ? { pictures: (nodeId: string, count: number) => during(`Comparing pictures of ${count} variants`, () => pictures(nodeId, count)) } : {}),
      } satisfies FigmaLink;
    },
  };
}
