// Two drawings are held against each other by what they draw (0425), not by how they are written.
import { describe, expect, it } from "vitest";
import { sameShapes } from "../src/look";

const PLAIN = '<svg viewBox="0 0 16 16"><path d="M2 8h12" fill="none" stroke="currentColor"/></svg>';
describe("whether two drawings draw the same", () => {
  it("passes over what is not drawn: names for a screen reader, blanks, comments and what a drawing program keeps for itself", () => {
    expect([
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" aria-hidden="true" role="img" t="1609" p-id="20"><title id="a">Dash</title><path d="M2 8h12" fill="none" stroke="currentColor" p-id="21"/></svg>',
      '<svg viewBox="0 0 16 16">\n  <!-- a dash -->\n  <path d="M2 8h12" fill="none" stroke="currentColor"></path>\n</svg>',
      '<svg viewBox="0 0 16 16" width="24" height="24"><path d="M2 8h12" fill="none" stroke="currentColor"/></svg>',
      "<svg viewBox='0 0 16 16'><path d='M2 8h12'\n  fill='none' stroke='currentColor'/></svg>",
      "<svg viewBox='0 0 16 16'><path d='M2 8h11' fill='none' stroke='currentColor'/></svg>",
    ].map((one) => sameShapes(PLAIN, one))).toEqual([true, true, true, true, false]);
  });
  it("reads a paint in one form, wherever it is said: on the svg element or on each shape, and not at all where it is what a shape has anyway", () => {
    expect([
      '<svg viewBox="0 0 16 16" fill="none"><path stroke="currentColor" d="M2 8h12"/></svg>',
      '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1"><path d="M2 8h12" stroke-linecap="butt"/></svg>',
    ].map((one) => sameShapes(PLAIN, one))).toEqual([true, true]);
    expect(sameShapes('<svg><path d="M0 0" fill="#FF0000" stroke-width="2px"/></svg>', '<svg><path d="M0 0" stroke-width="2" fill="rgb(255, 0, 0)"/></svg>')).toBe(true);
    // What a group hands down is another paint for the shapes in it.
    expect(sameShapes('<svg fill="red"><g fill="blue"><path d="M0 0"/></g></svg>', '<svg><g fill="blue"><path d="M0 0" fill="red"/></g></svg>')).toBe(false);
  });
  it("passes over whether the drawing's own element cuts off what stands outside it, and over no such word inside it (0592)", () => {
    const [marker, open] = ['<svg><marker><path d="M0 0"/></marker></svg>', (markup: string, name: string) => markup.replace(`<${name}`, `<${name} overflow="visible"`)];
    expect([sameShapes(PLAIN, open(PLAIN, "svg")), sameShapes(open(PLAIN, "svg"), PLAIN, [16, 16]), sameShapes(marker, open(marker, "marker"))]).toEqual([true, true, false]);
  });
  it("tells apart another shape, another paint and another view", () => {
    expect([PLAIN.replace("h12", "h11"), PLAIN.replace("currentColor", "#ff0000"), PLAIN.replace('fill="none" ', ""), PLAIN.replace("0 0 16 16", "0 0 20 20")].map((one) => sameShapes(PLAIN, one))).toEqual([false, false, false, false]);
  });
  it("reads a color in one form however it is written, a black fill as none said, and a list of lengths as its numbers", () => {
    const drawn = (paint: string) => `<svg><clipPath id="a"><rect width="16" height="16" fill="${paint}"/></clipPath><g clip-path="url(#a)"><path d="M8 8h8v8z" stroke="${paint}"/></g></svg>`;
    expect(["white", "#fff", "#FFFFFF", "White"].map((paint) => sameShapes(drawn(paint), drawn("rgb(255, 255, 255)")))).toEqual([true, true, true, true]);
    expect([sameShapes(drawn("white"), drawn("#fffffe")), sameShapes(drawn("url(#A)"), drawn("url(#a)"))]).toEqual([false, false]);
    const two = (first: string) => `<svg><path d="M0 0h8v8z"${first}/><path d="M8 8h8v8z" fill="#E11D48"/></svg>`;
    expect([' fill="black"', ' fill="#000"', ' fill="#000000"', ' fill="rgb(0, 0, 0)"', ' fill="gray"'].map((first) => sameShapes(two(""), two(first)))).toEqual([true, true, true, true, false]);
    const dashed = (list: string) => `<svg><path d="M0 0h8" stroke="red" ${list}/></svg>`;
    expect(['stroke-dasharray="4px, 2px"', 'stroke-dasharray="4,2" stroke-dashoffset="0px"', 'stroke-dasharray="4 3"', 'stroke-dasharray="none"'].map((list) => sameShapes(dashed('stroke-dasharray="4 2"'), dashed(list)))).toEqual([true, true, false, false]);
    expect(sameShapes(dashed('stroke-dasharray="none" stroke-dashoffset="0px"'), dashed(""))).toBe(true);
  });
  it("leaves out what a gradient's stop or a mask says anyway", () => {
    const grade = (first: string, last: string) => `<svg><linearGradient id="g"><stop ${first}/><stop offset="1" ${last}/></linearGradient><rect width="9" height="9" fill="url(#g)"/></svg>`;
    expect([
      ['offset="0" stop-color="#ff0000"', 'stop-color="black" stop-opacity="0"'], ['stop-color="red"', 'stop-opacity="0"'], ['offset="0" stop-color="#ff0000"', 'stop-color="black"'],
    ].map(([first, last]) => sameShapes(grade(first!, last!), grade('offset="0" stop-color="rgb(255, 0, 0)" stop-opacity="1"', 'stop-color="rgb(0, 0, 0)" stop-opacity="0"')))).toEqual([true, true, false]);
    // Figma writes on each mask which kind it is. One that works by its lightness is what any mask is, and the page says nothing of it.
    const masked = (own: string) => `<svg><mask id="m"${own}><path d="M0 0h9v9z" fill="white"/></mask><path d="M0 0h9v9z" mask="url(#m)"/></svg>`;
    expect(["mask-type:luminance", "mask-type: luminance;", "mask-type:alpha"].map((kind) => sameShapes(masked(""), masked(` style="${kind}"`)))).toEqual([true, true, false]);
  });
  it("gives a shape the paint of what is nearest around it, a drawing in the drawing, a mask and a symbol too, and words and what is used again as a shape", () => {
    const inner = (own: string) => `<svg fill="red"><svg fill="blue"><path d="M0 0h9v9z"${own}/></svg></svg>`;
    expect([sameShapes(inner(""), inner(' fill="red"')), sameShapes(inner(""), '<svg><svg><path d="M0 0h9v9z" fill="rgb(0, 0, 255)"/></svg></svg>')]).toEqual([false, true]);
    // As Figma writes a stroke inside a shape's edge, and as the page reads it.
    expect(sameShapes('<svg fill="none"><mask id="m" fill="white"><path d="M0 0h9v9z"/></mask><path d="M0 0h9v9z" stroke="#E11D48" mask="url(#m)"/></svg>',
      '<svg><mask id="dsc-1"><path d="M0 0h9v9z" fill="rgb(255, 255, 255)"/></mask><path d="M0 0h9v9z" fill="none" stroke="rgb(225, 29, 72)" mask="url(#dsc-1)"/></svg>')).toBe(true);
    // A group with a paint of its own hands it to the shapes in it, and the rest of what the svg element says as well.
    expect(sameShapes('<svg fill="none" stroke="red" stroke-width="2"><g stroke="blue"><path d="M0 0h9"/></g><path d="M0 9h9"/></svg>',
      '<svg><g><path d="M0 0h9" fill="none" stroke="rgb(0, 0, 255)" stroke-width="2px"/></g><path d="M0 9h9" fill="none" stroke="rgb(255, 0, 0)" stroke-width="2px"/></svg>')).toBe(true);
    const words = (top: string, own = "") => `<svg viewBox="0 0 16 16"${top}><text y="12"${own}><tspan x="1"${own}>A</tspan></text><use href="#b"${own}/></svg>`;
    expect([sameShapes(words(' fill="#ff0000"'), words("")), sameShapes(words(' fill="#ff0000"'), words("", ' fill="rgb(255, 0, 0)"'))]).toEqual([false, true]);
    // A group that is half there is no paint a shape has by itself.
    expect(sameShapes('<svg><g opacity="0.5"><path d="M0 0"/></g></svg>', '<svg><g><path d="M0 0" opacity="0.5"/></g></svg>')).toBe(false);
  });
  it("reads the words of a text as they are", () => {
    const text = (words: string) => `<svg><text y="9">${words}</text></svg>`;
    expect([sameShapes(text("Beta version 2"), text("Beta 2")), sameShapes(text("<tspan>A</tspan> <tspan>B</tspan>"), text("<tspan>A</tspan><tspan>B</tspan>")), sameShapes(text("A"), `<svg>\n  ${'<text y="9" role="img">A</text>'}\n</svg>`)]).toEqual([false, false, true]);
  });
  it("reads an id by where it is asked for", () => {
    const masked = (id: string, more = "") => `<svg><mask id="${id}"><path d="M0 0"/></mask><g mask="url(#${id})"${more}><path d="M1 1"/></g></svg>`;
    expect([sameShapes(masked("a"), masked("mask-7", ' id="layer"')), sameShapes(masked("a"), masked("a").replace("url(#a)", "url(#b)"))]).toEqual([true, false]);
  });
  it("reads a view of another shape than its box as the box's shape around it, where the box is known (0393)", () => {
    const wide = PLAIN.replace("0 0 16 16", "-4 0 24 16");
    expect([sameShapes(PLAIN, wide), sameShapes(PLAIN, wide, [24, 16]), sameShapes(PLAIN, wide, [16, 16])]).toEqual([false, true, false]);
    // One stretched to its box, or held to an end of it, is not drawn in the middle, and a place in percent moves with the view.
    const low = (view: string, more = "", at = "6") => `<svg viewBox="${view}"${more}><circle cx="12" cy="${at}" r="4"/></svg>`;
    expect([["", "6"], [' preserveAspectRatio="xMidYMid"', "6"], [' preserveAspectRatio="none"', "6"], [' preserveAspectRatio="xMidYMin"', "6"], [' preserveAspectRatio="xMidYMid slice"', "6"], ["", "50%"]].map(([more, at]) => sameShapes(low("0 0 24 12", more, at), low("0 -6 24 24", more, at), [24, 24]))).toEqual([true, true, false, false, false, false]);
    const faded = (view: string) => `<svg viewBox="${view}"><linearGradient id="g" x1="0%"><stop offset="50%"/></linearGradient><path d="M0 0h9v9z" fill="url(#g)"/></svg>`;
    expect(sameShapes(faded("0 0 24 12"), faded("0 -6 24 24"), [24, 24])).toBe(true);
  });
});
