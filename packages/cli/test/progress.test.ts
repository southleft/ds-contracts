// What a run says while it works (0595): apart from its report, once for a step, and again where the step takes long.
import { describe, expect, it } from "vitest";
import { telling } from "../src/progress";

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
describe("what a run is at", () => {
  it("says each step once, a long one again with its time, and passes on what the step gives or throws", async () => {
    const lines: string[] = [];
    let closed = false;
    const link = { fileName: "Demo", read: async () => (await wait(120), { items: [], file: { variables: [], fonts: {} } }), apply: async () => Promise.reject(new Error("gone")), close: () => void (closed = true) };
    const { connect, render } = telling(async () => link, async () => new Map(), (line) => lines.push(line), 50);
    const open = await connect("KEY");
    expect(await open.read([{ key: "a", name: "A" }], [])).toEqual({ items: [], file: { variables: [], fonts: {} } });
    await expect(open.apply("Page", [], undefined)).rejects.toThrow("gone");
    await render({} as never, [{} as never]);
    await render({} as never, [{} as never]);
    const said = lines.length;
    await wait(120);
    open.close();
    expect([open.fileName, closed, open.pictures, lines.length]).toEqual(["Demo", true, undefined, said]);
    expect(lines.filter((line) => line.endsWith("…"))).toEqual(["Waiting for the plugin in Figma …", "Reading 1 component set from Figma …", "Writing to 0 component sets in Figma …", "Rendering a component in the browser …"]);
    expect(lines).toContain("Reading 1 component set from Figma: 0 seconds so far");
  });
});
