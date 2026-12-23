// The stand-in for Figma, where it has to say what the plugin says.
import type { FigmaSet, RawLayer } from "@dsc/core";
import { expect, it } from "vitest";
import { emptyFigma, linkTo } from "../src/standin";

it("says of an instance, and of a component, which set they are of once one is made around the component (0490)", async () => {
  const figma = emptyFigma(), link = linkTo(figma);
  const make = async (name: string): Promise<FigmaSet> => (await link.apply("Components", [{ key: name, ops: [{ op: "create", name, axes: [], props: [] }] }])).items[0]!.set!;
  const [tag, card] = [await make("Tag"), await make("Card")];
  const layer = (name: string, type: RawLayer["type"], children: RawLayer[], rest: Partial<RawLayer> = {}): RawLayer => ({ name, type, values: {}, cant: {}, bound: {}, extra: [], children, ...rest });
  figma.sets.find((set) => set.nodeId === card.nodeId)!.variants[0]!.layer = layer("Card", "frame", [layer("Tag", "other", [], { instance: { of: tag.nodeId, properties: {} } })]);
  const { nodeId } = (await link.apply("Components", [{ key: "Tag", nodeId: tag.nodeId, ops: [{ op: "addAxis", property: "Tone", options: ["Neutral", "Danger"], default: "Neutral", around: "Tag" }] }])).items[0]!.set!;
  const { items } = await link.read([{ key: "Card", name: "Card", nodeId: card.nodeId }, { key: "Tag", name: "Tag", nodeId: tag.nodeId }], []);
  expect([nodeId === tag.nodeId, items[0]!.set!.variants[0]!.layer!.children[0]!.instance, items[1]!.set!.nodeId]).toEqual([false, { of: nodeId, properties: { Tone: "Neutral" } }, nodeId]);
});
