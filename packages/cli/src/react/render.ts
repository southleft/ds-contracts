// The React look reader: renders components in the installed Chrome and hands back raw computed styles.
// Nothing is judged here. Core turns what comes back into facts.
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import type { Readable, Writable } from "node:stream";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import type { BuildFailure, Plugin } from "esbuild";
import { BASED, BEYOND, BOX_FIELDS, CSS_PROPS, FILLED, ICON_FIELDS, LINED, LINES, MARKER, OVER, PICTURE_LIMIT, PIECES, SPUN, STATED, TEXT_FIELDS, textOf, CUT, WIDTHS } from "@dsc/core";
import type { RawLook, RawMount, RawNode, RenderCase, RenderJob } from "@dsc/core";
import { exported } from "../config";
import { holdPictures } from "./pictures";
import { SHEET } from "./swap";

export interface RenderOptions {
  /** The folder of dsc.config.json. Imports resolve from here. */
  root: string;
  /** Global stylesheets (for example the tokens), relative to root. */
  styles: string[];
  /** Those of `styles` a build made (0073). A component with a script changed after one of them is not rendered. */
  built?: string[];
  /** Names the project's build puts a value in place of (0074), each with its value as JSON text. */
  define?: Record<string, string>;
  /** The attributes a script sets on an element in place of a state (0144), by the state. They are set where the state is forced. */
  states?: Record<string, string>;
  /** The start of an address a script asks for, to the folder whose files the app serves there (0368). */
  serve?: Record<string, string>;
  /** How code shows each further mode of Figma's (0161), by its name: a class, an attribute, or the media query for a dark screen. */
  modes?: Record<string, string>;
  /** "component": an .svg file a script imports is a component (0076). */
  svg?: "component";
  /** Path of the browser. Left out: the usual places of Chrome, Chromium and Edge. */
  browser?: string;
  /** By job key: stylesheets to render with other text than their files have (path from root, to the text). For a trial; nothing is written. */
  sheets?: Record<string, Record<string, string>>;
  /** The same for every job: what the project's build has yet to make of what this run wrote (0173). */
  texts?: Record<string, string>;
  /** The component every component is mounted inside (0053): a theme or a provider the system needs around its page. Left out: mounted bare. */
  wrapper?: { file: string; exportName: string };
  /** The project's script whose default export is the build steps of its own, as plugins of the bundler (0093). They run before the reader's. */
  plugins?: string;
  /** How long a job gets before its mounts are counted in, in milliseconds. For tests; left out, 30 seconds. */
  jobMs?: number;
}
/**
 * `sheets`: the CSS Modules in the component's bundle, by their path from root. `own`: the error is the component's own (it does not
 * build, or throws when it is put on the page), not the reader's (no browser, a browser that stopped).
 */
export type Rendered = { look: RawLook; sheets?: string[]; scripts?: string[] } | { error: string; own?: true };

/** What has a length that a scale changes (0459). */
const SCALES = CSS_PROPS.filter((prop) => /^(font-size|line-height|letter-spacing|word-spacing|text-indent|padding-.*|margin-.*|border-.*(width|radius)|(min-|max-)?(width|height)|top|right|bottom|left|column-gap|row-gap|box-shadow|outline-(width|offset)|flex-basis)$/.test(prop));

const NO_BROWSER = "no Chrome, Chromium or Edge was found (set code.browser in dsc.config.json to its path)";
/** How long one job gets before the browser counts as stuck. */
const JOB_MS = 30_000;
/** What each mount adds to the time its job gets. A stylesheet of 800 KB was seen to take 18 ms a mount: 3,120 mounts in 56 seconds. */
const MOUNT_MS = 50;
/** And for each picture held against a mount: one that looks different is held in every way there is, which took 0.6 seconds where one that looks the same took 0.1 (0238). */
const PICTURE_MS = 3_000;
export const waitFor = (job: RenderJob, ms = JOB_MS): number => ms + job.cases.length * MOUNT_MS + (job.pictures?.length ?? 0) * PICTURE_MS;
/** How long a page's fonts are waited for. */
const FONT_MS = 3_000;
// On a Mac, Chrome copies its own app at every start and removes the copy when it closes. Several that start and
// close at once trip over each other's copies, and one of them then ends before it answers. No copy, no trip.
// A screen with two pixels to a CSS pixel (0186): a browser rounds a border down to whole ones, and half a pixel is a width designers use.
// Told only to the page, it comes too late.
const FLAGS = [
  "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--disable-component-update", "--disable-background-networking",
  "--disable-features=MacAppCodeSignClone", "--force-color-profile=srgb", "--force-device-scale-factor=2", "--hide-scrollbars", "--mute-audio", "about:blank",
];
/** The files a stylesheet or a component can show as a picture. They are bundled into the page, so the page shows them and the reader has their bytes. */
const PICTURES = [".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg"];
/** The font files a stylesheet can name. They are bundled into the page too, so its words are drawn with the fonts the project ships, on any machine. */
const FONTS = [".woff2", ".woff", ".ttf", ".otf", ".eot"];
/** The fonts of what a stylesheet shows as one letter of Unicode's private use area, where icon fonts keep their glyphs (0312): for each family, its
 * TrueType outlines, read from a file its @font-face names (a .woff2, or outlines in CFF, are not read). */
const GLYPHS = String.raw`(async () => {
  const want = new Set(), named = (family) => family.split(",")[0].trim().replace(/^["']|["']$/g, "").toLowerCase();
  for (const el of document.querySelectorAll("[data-dsc] *")) for (const end of ["::before", "::after"]) if (/^"[-]"$/.test(getComputedStyle(el, end).content)) want.add(named(getComputedStyle(el, end).fontFamily));
  const read = async (buf) => {
    const v = new DataView(buf), tag = v.getUint32(0), t = {}, name = (at) => String.fromCharCode(...new Uint8Array(buf, at, 4));
    if (tag === 0x774f4646) for (let i = 0; i < v.getUint16(12); i++) {
      const at = 44 + 20 * i, [off, comp, orig] = [4, 8, 12].map((k) => v.getUint32(at + k)), part = buf.slice(off, off + comp);
      t[name(at)] = new DataView(comp < orig ? await new Response(new Blob([part]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer() : part);
    }
    else if (tag === 0x10000 || tag === 0x74727565) for (let i = 0; i < v.getUint16(4); i++) t[name(12 + 16 * i)] = new DataView(buf, v.getUint32(20 + 16 * i), v.getUint32(24 + 16 * i));
    const { head, hhea, hmtx, cmap, loca, glyf } = t;
    if (!head || !hhea || !hmtx || !cmap || !loca || !glyf) return undefined;
    const subs = [...Array(cmap.getUint16(2)).keys()].map((i) => cmap.getUint32(8 + 8 * i)).map((at) => [cmap.getUint16(at), at]);
    const id = (code) => {
      for (const [format, at] of subs) {
        if (format === 12) for (let g = 0; g < cmap.getUint32(at + 12); g++) { const p = at + 16 + 12 * g; if (code >= cmap.getUint32(p) && code <= cmap.getUint32(p + 4)) return cmap.getUint32(p + 8) + code - cmap.getUint32(p); }
        if (format !== 4) continue;
        const n = cmap.getUint16(at + 6), ends = at + 14, starts = ends + n + 2, deltas = starts + n, ranges = deltas + n;
        for (let i = 0; i < n / 2; i++) {
          if (cmap.getUint16(ends + 2 * i) < code) continue;
          const start = cmap.getUint16(starts + 2 * i), range = cmap.getUint16(ranges + 2 * i);
          if (start > code) break;
          const g = range ? cmap.getUint16(ranges + 2 * i + range + 2 * (code - start)) : code;
          return g && (g + cmap.getInt16(deltas + 2 * i)) & 0xffff;
        }
      }
      return 0;
    };
    const glyph = (code) => {
      const g = id(code), [from, to] = [g, g + 1].map((n) => (head.getInt16(50) ? loca.getUint32(4 * n) : 2 * loca.getUint16(2 * n)));
      if (!g || to <= from) return undefined;
      const d = new DataView(glyf.buffer, glyf.byteOffset + from, to - from), contours = d.getInt16(0);
      // A glyph made of other glyphs is not read.
      if (contours < 0) return undefined;
      const ends = [...Array(contours).keys()].map((i) => d.getUint16(10 + 2 * i)), flags = [];
      let p = 12 + 2 * contours + d.getUint16(10 + 2 * contours);
      while (flags.length < (contours ? ends[contours - 1] + 1 : 0)) { const f = d.getUint8(p++); flags.push(f); for (let r = f & 8 ? d.getUint8(p++) : 0; r > 0; r--) flags.push(f); }
      const axis = (short, same) => { let at = 0; return flags.map((f) => (at += f & short ? (f & same ? 1 : -1) * d.getUint8(p++) : f & same ? 0 : (p += 2, d.getInt16(p - 2)))); };
      const [xs, ys] = [axis(2, 16), axis(4, 32)], points = flags.map((f, i) => [xs[i], ys[i], f & 1]);
      return { advance: hmtx.getUint16(4 * Math.min(g, hhea.getUint16(34) - 1)), contours: ends.map((end, i) => points.slice(i ? ends[i - 1] + 1 : 0, end + 1)) };
    };
    return { upm: head.getUint16(18), asc: hhea.getInt16(4), desc: -hhea.getInt16(6), gap: hhea.getInt16(8), glyph };
  };
  window.dscGlyphs = new Map();
  for (const sheet of document.styleSheets) for (const rule of (() => { try { return [...sheet.cssRules]; } catch { return []; } })()) {
    const family = rule instanceof CSSFontFaceRule ? named(rule.style.getPropertyValue("font-family")) : "";
    if (!want.has(family)) continue;
    for (const [, url] of rule.style.getPropertyValue("src").matchAll(/url\("?([^")]*)"?\)/g)) {
      const font = window.dscGlyphs.has(family) ? undefined : await fetch(url).then((one) => one.arrayBuffer()).then(read).catch(() => undefined);
      if (font) window.dscGlyphs.set(family, font);
    }
  }
})()`;

/** A layer of a background or a mask that is a gradient clear all along draws nothing (0380): the page's code for it, used where pictures are loaded and read. */
const DRAWS_ONLY = `  const layersOf = (said) => { const all = []; let depth = 0, from = 0; [...said].forEach((c, i) => { depth += c === "(" ? 1 : c === ")" ? -1 : 0; if (c === "," && !depth) all.push(said.slice(from, i).trim()), (from = i + 1); }); return [...all, said.slice(from).trim()]; };
  const clearOf = (one) => /^(repeating-)?(linear|radial|conic)-gradient\\(/.test(one) && !/#|hsla?\\(|okl|lab\\(|lch\\(|color\\(/.test(one) && ((tints) => tints.length > 0 && tints.every((tint) => /^rgba\\(\\d+, \\d+, \\d+, 0\\)$/.test(tint)))(one.match(/rgba?\\([^)]*\\)/g) ?? []);
  const drawsOnly = (said) => ((kept) => (kept.length ? kept.join(", ") : "none"))(layersOf(said).filter((one) => !clearOf(one)));`;

/** The pseudo-classes that put an element in a state. Any other state is not forced: "disabled" is a prop. */
const FORCED = new Map([["hover", ["hover"]], ["active", ["hover", "active"]], ["focus-visible", ["focus", "focus-visible"]]]);
export const FOCUSED = `input:enabled:not([type="hidden"]), select:enabled, textarea:enabled, [contenteditable], ${["switch", "checkbox", "radio", "slider", "combobox", "textbox", "spinbutton"].map((role) => `[role="${role}"]:not(:disabled)`).join(", ")}`;
/** Nothing moves, so a value read right after a change is the final one: an animation takes no time, and one that fills forwards rests where it ends (0264). */
/**
 * A line whose dashes an animation changes, and that does not rest where the animation ends, takes the dashes of its frame nearest the middle (0319):
 * without the animation a spinner's dashed circle is a whole ring, which no browser shows. Only the dashes: a turn or an opacity reads as 0264 has it.
 */
const MIDWAY = `(() => {
  const frames = new Map();
  for (const sheet of document.styleSheets) { let rules; try { rules = sheet.cssRules; } catch { continue; } for (const rule of rules) if (rule instanceof CSSKeyframesRule) frames.set(rule.name, rule); }
  for (const el of document.querySelectorAll("[data-dsc] svg *")) {
    const s = getComputedStyle(el);
    if (s.animationName === "none" || /forwards|both/.test(s.animationFillMode)) continue;
    for (const name of s.animationName.split(", ")) {
      const all = [...(frames.get(name)?.cssRules ?? [])].flatMap((one) => one.keyText.split(",").map((at) => [Math.abs(({ from: 0, to: 100 }[at.trim()] ?? parseFloat(at)) - 50), one]));
      const near = all.sort((a, b) => a[0] - b[0])[0]?.[1];
      for (const prop of ["stroke-dasharray", "stroke-dashoffset"]) if (near?.style.getPropertyValue(prop)) el.style.setProperty(prop, near.style.getPropertyValue(prop), "important");
    }
  }
  // An element clear at rest that an animation never makes clear stands at its last frame (0388): a loader's dots fade and are never gone.
  for (const el of document.querySelectorAll("[data-dsc] *")) {
    const s = getComputedStyle(el);
    if (s.animationName === "none" || /forwards|both/.test(s.animationFillMode) || s.opacity !== "0") continue;
    const all = s.animationName.split(", ").flatMap((name) => [...(frames.get(name)?.cssRules ?? [])]).filter((one) => one.style.getPropertyValue("opacity"));
    const last = all.find((one) => one.keyText.split(",").some((at) => at.trim() === "100%"));
    if (last && all.every((one) => parseFloat(one.style.getPropertyValue("opacity")) > 0)) el.style.setProperty("opacity", last.style.getPropertyValue("opacity"), "important");
  }
})()`;
const STILL = "*,*::before,*::after{transition:none!important;animation-duration:0s!important;animation-delay:0s!important;animation-iteration-count:1!important}";

/** The end of every bundle's entry. It leaves one function in the page: put the component in a host, and say what it threw. */
/** `Wrapper` is the setup file's wrapper where it names one. The box the reader finds a mount by is then drawn inside it, so what is read is the component. */
const MOUNT = `import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
// In one document one radio button of a name is checked, and one details of a name is open: each mount's are a group of their own (0495). \`late\`: what came
// after its mount may have been unchecked by another's.
window.dscApart = (at, late) => {
  const key = "dsc-" + at.dataset.dscAt;
  for (const one of at.querySelectorAll('input[type="radio"]')) if (!one.form) {
    if (!document.getElementById(key)) document.body.append(Object.assign(document.createElement("form"), { id: key, hidden: true }));
    one.setAttribute("form", key);
    if (late && one.defaultChecked) one.checked = true;
  }
  for (const one of at.querySelectorAll("details[name]")) if (!one.getAttribute("name").endsWith(" " + key)) one.setAttribute("name", one.getAttribute("name") + " " + key);
};
window.mount = (index, props) => {
  let threw = null;
  const caught = (error) => (threw ??= String(error?.message || error));
  try {
    // A prop that takes a component (0168) is given one where it is on, under a key that says which prop it came through, and is left out where it is off.
    const fill = (name, [One, given, bare]) => ((made) => (bare ? made : made()))((more) => createElement(One, { ...given, ...more, key: "dsc-slot-" + name }));
    const filled = Object.entries({ ...window.dscGiven, ...props }).flatMap(([name, value]) => (!window.dscSlots[name] ? [[name, value]] : value ? [[name, fill(name, window.dscSlots[name])]] : []));
    const [at, shown] = [document.querySelector('[data-dsc-at="' + index + '"]'), createElement(Component, Object.fromEntries(filled))];
    flushSync(() => createRoot(at, { onUncaughtError: caught }).render(Wrapper ? createElement(Wrapper, null, createElement("div", { "data-dsc": index }, shown)) : shown));
    window.dscApart(at);
    // A wrapper may add the same global styles for every mount (0292): the last copy of a style element stays, so the page does not grow with
    // the mounts, and what wins in the cascade is what won before. One filled by insertRule, or with layers or imports, is left.
    const texts = (window.dscTexts ??= new Map());
    for (const one of document.querySelectorAll("style:not([data-dsc-seen])")) {
      one.setAttribute("data-dsc-seen", "");
      const text = one.textContent, was = texts.get(text);
      if (!text || /@(layer|import)\\b/.test(text)) continue;
      was?.[0].remove();
      texts.set(text, [one, [...(was?.[1] ?? []), ...(one.closest("svg") ? [index] : [])]]);
    }
  } catch (error) {
    caught(error);
  }
  return threw;
};
window.dscOwn = Component;
// What a component draws elsewhere in the page (a portal: a dialog on the page's body) is put into its own box (0412), where that box is empty.
// It is told by React's own tree, and only what the component made counts. Of several elements the first that holds something is it.
window.dscHome = () => {
  let left = 0;
  // The rules a drawing brings are for the mounts that have it (0429): of two icons with one class name, the last in the page would paint both.
  const drawn = [...(window.dscTexts ?? [])].filter(([text, [, mounts]]) => mounts.length && !/@(font-face|keyframes|property)\\b/.test(text));
  if (drawn.length > 1) for (const [text, [one, mounts]] of drawn) one.textContent = "@scope (" + mounts.map((at) => '[data-dsc="' + at + '"]').join(", ") + ") {" + text + "}";
  for (const at of document.querySelectorAll("[data-dsc-at]")) {
    const box = at.hasAttribute("data-dsc") ? at : at.querySelector("[data-dsc]");
    if (!box) continue;
    const under = (fiber, own, inside, found) => {
      for (let one = fiber; one; one = one.sibling) {
        const mine = own || one.elementType === Component || one.type === Component;
        // An element's own content is its own, but for a portal in it (React's tags: 5 is an element, 4 a portal).
        if (mine && !inside && one.tag === 5) found.push(one.stateNode);
        under(one.child, mine, one.tag === 5 || (inside && one.tag !== 4), found);
      }
      return found;
    };
    const made = under(at[Object.keys(at).find((key) => key.startsWith("__reactContainer$"))]?.stateNode.current.child, false, false, []);
    // Beside what it shows in place, what stands elsewhere is not read, and the report says so. What is kept for a screen reader is nothing to see.
    if (box.firstElementChild) {
      if (made.some((el) => !box.contains(el) && el.offsetWidth > 1 && el.offsetHeight > 1)) window.dscBeside = true;
      continue;
    }
    const one = made.find((el) => el.childNodes.length) ?? made[0];
    if (one) box.appendChild(one);
    else left++;
  }
  return left;
};`;

/** The tokens the page has now: every custom property that holds at a mount's box a color, a length, a number or a font family, with a marker of its kind. */
const TOKENS = `() => {
  const style = getComputedStyle(document.querySelector("[data-dsc]") ?? document.documentElement);
  // The probe is not drawn, so a length comes back as written, and nothing in the page's own styles outranks it. A length is tried as a
  // margin, which takes one under zero (a tighter letter-spacing) where a width does not.
  const probe = document.body.appendChild(document.createElement("div"));
  const computed = (prop, text) => {
    probe.style.cssText = "display:none!important";
    probe.style.setProperty(prop, text, "important");
    return getComputedStyle(probe).getPropertyValue(prop);
  };
  const tokens = {};
  const markers = [];
  [...style].filter((name) => name.startsWith("--")).sort().forEach((name, n) => {
    const value = style.getPropertyValue(name).trim();
    const takes = (prop) => CSS.supports(prop, value);
    const [type, prop, marker] =
      takes("color") ? ["color", "color", "rgb(" + (1 + (n >> 14)) + ", " + (128 + ((n >> 7) & 127)) + ", " + (128 + (n & 127)) + ")"]
      : takes("font-weight") ? ["number", "font-weight", String(100 + n)]
      : takes("margin-left") ? ["length", "margin-left", 2000 + n + "px"]
      : takes("opacity") && !value.endsWith("%") ? ["number", "opacity", String((n + 1) / 4096)]
      : takes("font-family") && !takes("box-shadow") ? ["family", "font-family", "dsc-token-" + n]
      : [];
    // A marker the property does not take (a weight over 1000) cannot stand in for the token.
    if (!type || !CSS.supports(prop, marker)) return;
    tokens[name.slice(2)] = { type, marker: computed(prop, marker), resolved: computed(prop, value) };
    markers.push([name, marker]);
  });
  probe.remove();
  return { tokens, markers };
}`;
/**
 * What each element, its ::before and its ::after show, field by field as the page computes them (0484): once at rest, and once with each further mode
 * on, which leaves on the element what is another then, and what is not though a token worth it is. A size is as the styles state it. "" where there is
 * no telling: not displayed, or no line drawn.
 */
const SHOWN = `(mode, tokens) => {
  const [fields, stated, same] = [${JSON.stringify([...new Set([...BOX_FIELDS, ...TEXT_FIELDS, ...ICON_FIELDS])].filter((one) => !/^(border-color|row-gap)$/.test(one)))}, ${JSON.stringify(STATED)}, new Map()];
  if (mode === undefined) window.dscRest = tokens;
  const moved = new Set(Object.entries(window.dscRest).flatMap(([id, { resolved }]) => (tokens[id] && tokens[id].resolved !== resolved ? [resolved] : [])));
  // A shape painted in the color around it is painted so in every mode, whatever that color is: "=" says so.
  const paint = (s) => [s.fill, s.stroke].map((said) => said + (said === s.color ? "=" : "")).concat(s.opacity, s.display);
  const alike = (a, b) => a === b || ((then) => a.split(";").every((one, n) => one.replace("=", "") === then[n]?.replace("=", "") || (/=$/.test(one) && /=$/.test(then[n]))))(b.split(";"));
  for (const el of document.querySelectorAll("[data-dsc] :not(svg *)")) for (const which of ["", "::before", "::after"]) {
    const s = getComputedStyle(el, which || null), shows = el.checkVisibility() && (!which || s.content !== "none");
    const moot = (field) => !shows || (/^border-(\\w+-)?(color|style)$/.test(field) && s.getPropertyValue(field.replace(/(color|style)$/, "width")) === "0px") || (/^outline-(color|offset)$/.test(field) && s.outlineStyle === "none") || (/^text-(decoration-[^l]|underline)/.test(field) && s.textDecorationLine === "none");
    const now = fields.map((field) => (field === "display" ? (which && s.content === "none" ? "none" : s.display) : moot(field) ? "" : field === "drawing" ? (el instanceof SVGSVGElement && !which ? [el, ...el.querySelectorAll("*")].flatMap((one) => paint(getComputedStyle(one))).join(";") : "")
      : stated.includes(field) ? (which ? "" : String(el.computedStyleMap().get(field) ?? "")) : ((said) => (said.length > 999 ? said.length + said.slice(-99) : said))(s.getPropertyValue(field))));
    // One text for all that show the same: a page has some ten thousand elements.
    if (mode === undefined) (el.dscShown ??= {})[which] = ((text) => same.get(text) ?? same.set(text, now).get(text))(now.join("\\n"));
    else if (el.dscShown?.[which]) ((el.dscThemed ??= {})[which] ??= {})[mode] = Object.fromEntries(((was) => fields.flatMap((field, n) => (was[n] && now[n] && (!alike(was[n], now[n]) || moved.has(was[n])) ? [[field, [was[n], now[n]]]] : [])))(el.dscShown[which]));
  }
}`;
/**
 * Runs in the page once the states are forced. It reads every element under each mounted root, gives every
 * custom property that holds at a mount's box a marker of its kind, and reads again. A token's kind is the first of color,
 * font-weight, width, opacity and font-family that takes its value; a token of no kind keeps its value and is not handed back.
 */
const LOOK = `(() => {
  // A browser tells a place on the page in 24 bits: a hundred thousand pixels down, two of them are a hair closer together or further apart than they
  // are (0467). On a page that tall the window is taken to a mount for the time it is measured, and every place is told as it is from the page's top.
  if (document.documentElement.scrollHeight > 1e5) {
    const [rect, placed] = [Element.prototype.getBoundingClientRect, new WeakMap()], to = (top) => window.scrollTo({ top, behavior: "instant" });
    let [moved, last] = [0, undefined];
    // What is placed against the window goes along with it.
    const stays = (mount) => placed.get(mount) ?? placed.set(mount, [...mount.querySelectorAll("*")].filter((el) => getComputedStyle(el).position === "fixed" && el.offsetParent === null)).get(mount);
    const near = (own, many) => function () {
      const at = this.startContainer ?? this, mount = (at.nodeType === 1 ? at : at.parentElement)?.closest("[data-dsc-at]");
      const top = mount && mount !== last ? rect.call((last = mount)).top : 0;
      if (Math.abs(top) > 5e4) {
        if (!moved) queueMicrotask(() => (to(0), ([moved, last] = [0, undefined])));
        to(window.scrollY + Math.round(top));
        moved = -window.scrollY;
      }
      const off = moved && mount && !stays(mount).some((one) => one.contains(at)) ? moved : 0, told = (r) => new DOMRect(r.x, r.y - off, r.width, r.height);
      return many ? [...own.call(this)].map(told) : told(own.call(this));
    };
    for (const { prototype: one } of [Element, Range]) [one.getBoundingClientRect, one.getClientRects] = [near(one.getBoundingClientRect), near(one.getClientRects, true)];
  }
  const line = (el) => getComputedStyle(el).getPropertyValue("text-decoration-line");
  const pen = document.createElement("canvas").getContext("2d");
  /**
   * Two empty elements that cut an element's line to the height of its capitals (0098): before and after the words, each display: table with a
   * margin under zero toward them, where the line less the two margins is as high as a capital in the font drawn, to a tenth of the font size.
   */
  const cropped = new Map();
  const capped = (el) => {
    // Asked once for each element, before every transform is switched off to measure the layout: a crop's shift is part of the crop (0338).
    if (cropped.has(el)) return cropped.get(el);
    const [style, ends] = [getComputedStyle(el), [getComputedStyle(el, "::before"), getComputedStyle(el, "::after")]];
    const is = ends.every((end) => end.content === '""' && (end.display === "table" || (end.display === "block" && parseFloat(end.height) === 0))) && blocked(el, style, ends);
    cropped.set(el, is);
    return is;
  };
  /**
   * Or two empty blocks 0 high with margins under zero, a pixel of padding and a shift (0338): where the box, as laid out, runs from the top of a capital
   * of the words to their baseline, as they are drawn, each to a tenth of the font size. "tabled": the form of 0098, whose own test is above.
   */
  const blocked = (el, style, ends) => {
    if (ends.every((end) => end.display === "table")) return tabled(el, style, ends);
    if (![...ends.flatMap((end) => [end.marginTop, end.marginBottom])].some((m) => parseFloat(m) < 0)) return false;
    // The words are in one block of their own, whose top is their line's.
    const words = [...el.querySelectorAll("*")].filter((one) => one.children.length === 0 && one.textContent.trim());
    if (words.length !== 1 || getComputedStyle(words[0]).display !== "block" || [...el.childNodes].some((node) => node.nodeType === 3 && node.data.trim())) return false;
    const [word, box, shift] = [getComputedStyle(words[0]), el.getBoundingClientRect(), new DOMMatrix(style.transform === "none" ? undefined : style.transform).m42];
    pen.font = [word.fontStyle, word.fontWeight, word.fontSize, word.fontFamily].join(" ");
    const [metrics, cap, line, top] = [pen.measureText("H"), pen.measureText("H").actualBoundingBoxAscent, parseFloat(word.lineHeight), words[0].getBoundingClientRect().top];
    const baseline = top + (line - metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent) / 2 + metrics.fontBoundingBoxAscent, near = parseFloat(word.fontSize) / 10;
    return Math.abs(box.top - shift - (baseline - cap)) <= near && Math.abs(box.bottom - shift - baseline) <= near;
  };
  const framed = (el, style = getComputedStyle(el), ends = [getComputedStyle(el, "::before"), getComputedStyle(el, "::after")]) => {
    if (el.textContent.trim() || !ends.every((end) => end.content === '""' && (end.display === "table" || (end.display === "block" && parseFloat(end.height) === 0)))) return false;
    if (!ends.flatMap((end) => [end.marginTop, end.marginBottom]).some((m) => parseFloat(m) < 0)) return false;
    const drawings = el.querySelectorAll("svg"), drawing = drawings[0];
    if (drawings.length !== 1 || [...el.querySelectorAll("*")].some((one) => one !== drawing && !drawing.contains(one) && one.children.length === 0)) return false;
    const d = getComputedStyle(drawing);
    if (!SIDES.every((side) => parseFloat(d.getPropertyValue("margin-" + side)) < 0)) return false;
    const [box, own, shift, near] = [el.getBoundingClientRect(), drawing.getBoundingClientRect(), new DOMMatrix(style.transform === "none" ? undefined : style.transform), parseFloat(style.fontSize) / 10];
    return Math.abs(box.left - shift.m41 + box.width / 2 - (own.left + own.width / 2)) <= near && Math.abs(box.top - shift.m42 + box.height / 2 - (own.top + own.height / 2)) <= near;
  };
  const tabled = (el, style, ends) => {
    const cut = [parseFloat(ends[0].marginBottom), parseFloat(ends[1].marginTop)];
    pen.font = [style.fontStyle, style.fontWeight, style.fontSize, style.fontFamily].join(" ");
    return cut.every((n) => n < 0) && Math.abs(parseFloat(style.lineHeight) + cut[0] + cut[1] - pen.measureText("H").actualBoundingBoxAscent) <= parseFloat(style.fontSize) / 10;
  };
  /**
   * How the line a text is on is trimmed: the text-box of the block the line is in, as the browser says it, or of a block around that one
   * with nothing else in it, whose line it is too. What a stylesheet adds as a block of its own has its own.
   */
  const trim = (el, which) => {
    const word = (style, at) => (/^trim/.test(style.getPropertyValue("text-box-trim")) ? style.getPropertyValue("text-box") : at && capped(at) ? "cap alphabetic" : "normal");
    if (which && getComputedStyle(el, which).display !== "inline") return word(getComputedStyle(el, which));
    for (let said; ; el = el.parentElement) {
      const [style, up] = [getComputedStyle(el), el.parentElement];
      const inline = style.display === "inline";
      // Only a block has lines of its own to trim: a row's or a grid's items are not on its line.
      if (!inline && (!/^(block|inline-block|flow-root|list-item|table-cell)$/.test(style.display) || (said = word(style, el)) !== "normal")) return said ?? "normal";
      if (!up || up.hasAttribute("data-dsc") || !(inline || (up.children.length === 1 && ![...up.childNodes].some((node) => node.nodeType === 3 && node.data.trim())))) return "normal";
    }
  };
  // An element's whole box as the layout gives it: the computed size, with the paddings and borders CSS leaves out of it. Not the rectangle
  // on the screen, which a transform scales and turns.
  const sizeOf = (el) => {
    const s = getComputedStyle(el);
    const edges = (sides) => (s.boxSizing === "border-box" ? 0 : sides.reduce((sum, side) => sum + parseFloat(s["padding" + side]) + parseFloat(s["border" + side + "Width"]), 0));
    return [["width", "Left", "Right"], ["height", "Top", "Bottom"]].map(([prop, ...sides]) => Math.round(((parseFloat(s[prop]) || 0) + edges(sides)) * 100) / 100 + "px");
  };
  // What SVG gives a shape that nothing is said about. Only what differs from it is written into a drawing's markup.
  const START = { fill: "rgb(0, 0, 0)", stroke: "none", "fill-opacity": "1", "fill-rule": "nonzero", "clip-rule": "nonzero", "stroke-width": "1px", "stroke-opacity": "1",
    "stroke-linecap": "butt", "stroke-linejoin": "miter", "stroke-miterlimit": "4", "stroke-dasharray": "none", "stroke-dashoffset": "0px", opacity: "1" };
  // What styles can give a shape beyond its paint: where it is, its form, and what is laid over it. The markup carries none of that.
  const BEYOND = ["transform", "translate", "rotate", "scale", "d", "cx", "cy", "r", "rx", "ry", "x", "y", "width", "height", "filter", "clip-path", "mask", "mix-blend-mode", "paint-order", "vector-effect"];
  const KEPT = "defs, clipPath, mask, symbol, pattern, marker, linearGradient, radialGradient, filter, title, desc";
  /**
   * An svg element as the browser shows it. \`svg\`: its markup, made to stand on its own: each shape with the paint its styles compute, no classes,
   * its laid-out size, and without a shape its styles hide. \`altered\`: said where its styles change a shape beyond its paint, which the markup does not carry.
   */
  // A drawing turned about its middle and no other way, whose shapes stay in the circle its view leaves, is its shapes turned (0323): the turn, and the middle.
  const turnOf = (el, s = getComputedStyle(el), m = /^matrix\\(([^,]+), ([^,]+), ([^,]+), ([^,]+), 0, 0\\)$/.exec(s.transform)) => {
    if (!(el instanceof SVGSVGElement) || !m || [s.rotate, s.scale, s.translate].some((one) => one !== "none") || !/^(xMidYMid|$)/.test(el.getAttribute("preserveAspectRatio") ?? "")) return undefined;
    const [a, b, c, d] = m.slice(1).map(Number), [w, h] = [s.width, s.height].map(parseFloat), view = el.viewBox.baseVal;
    if (Math.abs(a - d) > 1e-4 || Math.abs(b + c) > 1e-4 || Math.abs(a * a + b * b - 1) > 1e-4 || s.transformOrigin.split(" ").some((one, i) => Math.abs(parseFloat(one) - [w, h][i] / 2) > 0.01)) return undefined;
    const [x, y, vw, vh] = view?.width ? [view.x, view.y, view.width, view.height] : [0, 0, w, h], mid = [x + vw / 2, y + vh / 2];
    const far = (shape, t = getComputedStyle(shape), box = shape.getBBox(), at = (px, py) => Math.hypot(px - mid[0], py - mid[1])) =>
      (shape.localName === "circle" ? at(shape.cx.baseVal.value, shape.cy.baseVal.value) + shape.r.baseVal.value : shape.localName === "ellipse" ? at(shape.cx.baseVal.value, shape.cy.baseVal.value) + Math.max(shape.rx.baseVal.value, shape.ry.baseVal.value) : Math.max(...[[box.x, box.y], [box.x + box.width, box.y], [box.x, box.y + box.height], [box.x + box.width, box.y + box.height]].map(([px, py]) => at(px, py)))) + (t.stroke === "none" ? 0 : parseFloat(t.strokeWidth) / 2);
    const shapes = [...el.querySelectorAll("*")].filter((one) => one instanceof SVGGeometryElement && getComputedStyle(one).display !== "none");
    if (shapes.some((one) => !/^(none|matrix\\(1, 0, 0, 1, 0, 0\\))$/.test(getComputedStyle(one).transform) || one.parentElement !== el || far(one) > Math.min(vw, vh) / 2 + 0.01)) return undefined;
    // A quarter turn or a half one is the part's own rotate (0233), and stays so.
    const angle = Math.round((Math.atan2(b, a) * 18000) / Math.PI) / 100;
    return Math.abs(angle % 90) < 0.01 || Math.abs(Math.abs(angle % 90) - 90) < 0.01 ? undefined : [angle, ...mid];
  };
  const svgOf = (el) => {
    const copy = el.cloneNode(true), filters = filtersOn(el);
    // Rules of the drawing's own are left out of its markup, and what they give each shape is written on it: in a page they would reach every drawing (0429).
    const [shapes, twins] = [el, copy].map((one) => [...one.querySelectorAll("*")].filter((shape) => shape.localName !== "style"));
    for (const rules of copy.querySelectorAll("style")) rules.remove();
    const paint = () => shapes.map((shape) => Object.keys(START).map((prop) => getComputedStyle(shape).getPropertyValue(prop)));
    // A fill or a stroke that follows the text color changes when the text color does.
    const [before, was, weight] = [paint(), el.style.getPropertyValue("color"), el.style.getPropertyPriority("color")];
    el.style.setProperty("color", "rgb(1, 2, 3)", "important");
    const after = paint();
    el.style.setProperty("color", was, weight);
    for (const twin of twins) for (const name of ["class", "style"]) twin.removeAttribute(name);
    // The copy, with no class and no style on its shapes, where no stylesheet reaches it and it inherits what the drawing inherits:
    // what a shape computes to there is what its own attributes give it. What differs from that in the page is the styles' doing.
    const host = el.parentElement.appendChild(document.createElement("dsc-svg"));
    host.attachShadow({ mode: "open" }).appendChild(copy);
    // Beside a drawing that is not displayed it is not either: a browser gives a turn of a shape another form there (0429).
    if (getComputedStyle(el).display === "none") host.style.display = "none";
    // A shape its styles hide is left out of the markup, and takes no part in what is compared: the browser does not draw it.
    // Whether it is displayed is asked up through the groups that hold it: each has a display of its own. Visibility is handed down, so the shape's own says it.
    const off = (shape) => shape !== el && (getComputedStyle(shape).display === "none" || off(shape.parentElement));
    const open = (s) => s.fill === "none" || s.fill === "rgba(0, 0, 0, 0)";
    // One dash and a gap as long: a line with no fill wholly in the gap is not drawn (0145), and one wholly in the dash has none (0264). pathLength scales both.
    const dashed = (shape, s = getComputedStyle(shape)) => {
      if (!/^([\\d.]+)px(, \\1px)?$/.test(s.strokeDasharray)) return undefined;
      const long = shape.getTotalLength(), k = shape.hasAttribute("pathLength") ? long / shape.pathLength.baseVal : 1, dash = parseFloat(s.strokeDasharray) * k, from = (((parseFloat(s.strokeDashoffset) * k) % (2 * dash)) + 2 * dash) % (2 * dash);
      return from > dash - 0.01 && from + long < 2 * dash + 0.01 ? open(s) && "none" : from + long < dash + 0.01 ? "whole" : undefined;
    };
    // A circle with no fill of which its dashes show one stretch is that stretch (0220): Figma takes no offset of a dash. Its line starts on the right and runs clockwise.
    // A turn of a circle's own about its middle turns the arc it is written as (0386): a spinner's track starts at the top.
    const turnAbout = (s, x, y, m = /^matrix\\(([^)]*)\\)$/.exec(s.transform)?.[1].split(", ").map(Number), about = s.transformOrigin.split(" ").map(parseFloat)) =>
      m && Math.abs(m[0] - m[3]) < 1e-3 && Math.abs(m[1] + m[2]) < 1e-3 && Math.abs(Math.hypot(m[0], m[1]) - 1) < 1e-3 && Math.abs(about[0] - x) < 0.01 && Math.abs(about[1] - y) < 0.01 ? Math.atan2(m[1], m[0]) : undefined;
    const arc = (shape, s = getComputedStyle(shape)) => {
      const dashes = s.strokeDasharray === "none" ? [] : s.strokeDasharray.split(", ").map(parseFloat);
      if (shape.localName !== "circle" || !open(s) || !dashes.length) return undefined;
      // A place in percent is of the drawing's own view, which a browser does not know where the drawing is not displayed. A size its styles give in pixels is the size (0290).
      const view = shape.ownerSVGElement?.viewBox.baseVal, whole = view?.width ? [view.width, view.height, Math.hypot(view.width, view.height) / Math.SQRT2] : undefined;
      const [x, y, r] = ["cx", "cy", "r"].map((name, i) => !shape.hasAttribute(name) && /px$/.test(s[name]) ? parseFloat(s[name]) : ((one) => (one.unitType === 2 && whole ? (one.valueInSpecifiedUnits / 100) * whole[i] : one.value))(shape[name].baseVal)), long = 2 * Math.PI * r;
      // Dashes of a circle with a path length are counted in it (0290).
      const k = shape.hasAttribute("pathLength") ? long / shape.pathLength.baseVal : 1, off = (parseFloat(s.strokeDashoffset) || 0) * k;
      const list = (dashes.length % 2 ? [...dashes, ...dashes] : dashes).map((one) => one * k), period = list.reduce((sum, one) => sum + one, 0);
      if (!(period > 0) || long / period > 100) return undefined;
      const shown = [];
      for (let at = -(((off % period) + period) % period); at < long; ) for (const [i, one] of list.entries()) {
        const [from, to] = [Math.max(0, at), Math.min(long, at + one)];
        if (i % 2 === 0 && to - from > 0.01) shown.push([from, to]);
        at += one;
      }
      if (shown.length > 1 && shown[0][0] === 0 && shown.at(-1)[1] === long) shown.unshift([shown.pop()[0], shown.shift()[1] + long]);
      if (shown.length !== 1 || shown[0][1] - shown[0][0] >= long) return shown.length > 1 && off ? "dashed" : undefined;
      const turn = turnAbout(s, x, y) ?? 0;
      const spot = (at) => [x + r * Math.cos(at / r + turn), y + r * Math.sin(at / r + turn)].map((one) => Math.round(one * 1000) / 1000).join(" ");
      return "M" + spot(shown[0][0]) + "A" + r + " " + r + " 0 " + (shown[0][1] - shown[0][0] > long / 2 + 0.01 ? 1 : 0) + " 1 " + spot(shown[0][1]);
    };
    const arcs = shapes.map((shape) => (shape instanceof SVGGeometryElement ? arc(shape) : undefined));
    const gone = shapes.map((shape) => !shape.closest(KEPT) && (off(shape) || (shape instanceof SVGGeometryElement && (getComputedStyle(shape).visibility !== "visible" || dashed(shape) === "none"))));
    // A place or a size the styles give a shape in pixels or percent is written on it (0290): the markup then draws what the browser draws.
    // So is one its markup gives in a unit of type or of the screen (0385): an importer that knows no such unit leaves the shape out.
    shapes.forEach((shape, i) => shape instanceof SVGGeometryElement && ["cx", "cy", "r", "rx", "ry", "x", "y", "width", "height"].forEach((prop) => ((value) => (value !== getComputedStyle(twins[i]).getPropertyValue(prop) || /(r?em|ex|ch|v(w|h|min|max)|cm|mm|in|pt|pc|q)$/i.test(twins[i].getAttribute(prop) ?? "")) && /^-?[\\d.]+(px|%)$/.test(value) && twins[i].setAttribute(prop, value.replace(/px$/, "")))(getComputedStyle(shape).getPropertyValue(prop))));
    // A transform that moves nothing is none (0302): an animation read where it ends leaves one.
    const style = (shape, prop, v = getComputedStyle(shape).getPropertyValue(prop)) => (v === "matrix(1, 0, 0, 1, 0, 0)" ? "none" : v);
    // A stroke that does not scale is as wide as it shows, in the drawing's own units, where the drawing scales it alike both ways (0339).
    const unscaled = shapes.map((shape) => ((m) => (shape instanceof SVGGeometryElement && getComputedStyle(shape).vectorEffect === "non-scaling-stroke" && m && Math.abs(Math.hypot(m.a, m.b) - Math.hypot(m.c, m.d)) < 0.001 ? Math.hypot(m.a, m.b) : undefined))(shape.getCTM?.()));
    const changed = BEYOND.filter((prop) => shapes.some((shape, i) => !gone[i] && !(prop === "vector-effect" && unscaled[i]) && !(prop === "transform" && arcs[i] && arcs[i] !== "dashed" && turnAbout(getComputedStyle(shape), shape.cx.baseVal.value, shape.cy.baseVal.value) !== undefined) && style(shape, prop) !== style(twins[i], prop)));
    // What its styles say of its letters, of the marks at a line's ends and of a flood is written on the shape as well, where its markup says another thing (0429). So are letters it has from the page around the drawing.
    const words = shapes.map((shape, i) => (/^(text|tspan|textPath)$/.test(shape.localName) ? ["font-family", "font-size", "font-weight", "font-style", "letter-spacing", "text-anchor", "dominant-baseline"] : shape instanceof SVGGeometryElement ? ["marker-start", "marker-mid", "marker-end"] : /^fe(Flood|DropShadow)$/.test(shape.localName) ? ["flood-color", "flood-opacity"] : [])
      .flatMap((prop) => ((said) => (said === style(twins[i], prop) && !(shape.localName === "text" && /^(font|letter)-/.test(prop) && !/^(400|normal)$/.test(said) && !twins[i].closest("[" + prop + "]")) ? [] : [[prop, hue(said.replace(/px$/, ""), filters)]]))(style(shape, prop))));
    host.remove();
    twins.forEach((twin, i) => {
      if (gone[i]) return twin.remove();
      const part = arcs[i] && arcs[i] !== "dashed" ? document.createElementNS("http://www.w3.org/2000/svg", "path") : undefined;
      if (part) {
        for (const { name, value } of twin.attributes) if (!/^(cx|cy|r|pathLength)$/.test(name)) part.setAttribute(name, value);
        part.setAttribute("d", arcs[i]);
        part.append(...twin.childNodes);
        twin.replaceWith(part);
        twin = part;
      }
      for (const [prop, said] of words[i]) twin.setAttribute(prop, said);
      // A mask that works by what it leaves clear, not by its lightness, as Figma's own drawings say it.
      if (shapes[i].localName === "mask" && getComputedStyle(shapes[i]).maskType === "alpha") twin.setAttribute("style", "mask-type:alpha");
      Object.keys(START).forEach((prop, k) => {
        const value = before[i][k] === after[i][k] ? hue(before[i][k], filters) : "currentColor";
        twin.removeAttribute(prop);
        // What a "use" or a "text" is painted with is written on it, as on a shape: Figma's import keeps it there (tried 2026-12-07).
        if ((part || (shapes[i] instanceof SVGGeometryElement && dashed(shapes[i]) === "whole")) && prop.startsWith("stroke-dash")) return;
        if ((shapes[i] instanceof SVGGeometryElement || /^(use|text|tspan|textPath)$/.test(shapes[i].localName) || prop === "opacity") && value !== START[prop]) twin.setAttribute(prop, value);
      });
      if (unscaled[i]) twin.setAttribute("stroke-width", Math.round((parseFloat(getComputedStyle(shapes[i]).strokeWidth) / unscaled[i]) * 1000) / 1000 + "px");
    });
    // A gradient's stops keep the color their styles give them, and every id is the drawing's own, by its place, with what refers to it (0291).
    twins.forEach((twin, i) => shapes[i].localName === "stop" && ["stop-color", "stop-opacity"].forEach((prop) => twin.setAttribute(prop, hue(getComputedStyle(shapes[i]).getPropertyValue(prop), filters))));
    const ids = new Map([...copy.querySelectorAll("[id]")].map((one, k) => [one.id, "dsc-" + (k + 1)]));
    for (const one of [copy, ...copy.querySelectorAll("*")]) for (const { name, value } of [...one.attributes]) {
      if (name === "id" && ids.has(value)) one.setAttribute(name, ids.get(value));
      else if (/href$/.test(name) && ids.has(value.slice(1))) one.setAttribute(name, "#" + ids.get(value.slice(1)));
      else if (value.includes("url(")) one.setAttribute(name, value.replace(/url\\(["']?#([^"')]+)["']?\\)/g, (all, id) => (ids.has(id) ? "url(#" + ids.get(id) + ")" : all)));
    }
    const turn = turnOf(el);
    if (turn) {
      const group = copy.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "g"));
      group.setAttribute("transform", "rotate(" + turn.join(" ") + ")");
      group.append(...[...copy.childNodes].filter((one) => one !== group && one.localName !== "defs"));
    }
    for (const { name } of [...copy.attributes]) if (name !== "viewBox" && name !== "preserveAspectRatio") copy.removeAttribute(name);
    const [width, height] = sizeOf(el);
    copy.setAttribute("width", width.slice(0, -2));
    copy.setAttribute("height", height.slice(0, -2));
    // With no frame of its own its units are its pixels: said as one, so its shapes keep it without the size (0327).
    if (!copy.getAttribute("viewBox")) copy.setAttribute("viewBox", "0 0 " + parseFloat(width) + " " + parseFloat(height));
    // A view of another shape than its box stands in the box's middle as large as fits (0393): said as a view of the box's shape around it, since
    // Figma stretches a drawing to its frame. Wix's dash is a view 8 by 2 in a box 8 by 8.
    ((view, [w, h]) => {
      if (view.length !== 4 || !(view[2] > 0 && view[3] > 0 && w > 0 && h > 0) || Math.abs(view[2] / view[3] - w / h) < 0.01 || !/^(xMidYMid( meet)?)?$/.test((copy.getAttribute("preserveAspectRatio") ?? "").trim())) return;
      const scale = Math.min(w / view[2], h / view[3]), [vw, vh] = [w / scale, h / scale];
      // A place in percent is of the view, and would move with it: it is said in the drawing's own units.
      const of = (name) => (/^([cf]?x|x[12]|rx|width)$/.test(name) ? view[2] : /^([cf]?y|y[12]|ry|height)$/.test(name) ? view[3] : Math.hypot(view[2], view[3]) / Math.SQRT2);
      for (const one of copy.querySelectorAll("*")) if (one.parentElement.closest("svg") === copy && !one.closest("symbol") && (!/^(\\w+Gradient|stop|mask|filter|pattern|fe\\w+)$/.test(one.localName) || [...one.attributes].some(({ value }) => value === "userSpaceOnUse")))
        for (const { name, value } of [...one.attributes]) if (/^-?[\\d.]+%$/.test(value) && /^([xy][12]?|[cfr][xy]|r|width|height|stroke-width)$/.test(name)) one.setAttribute(name, String(Math.round(parseFloat(value) * of(name) * 10) / 1000));
      copy.setAttribute("viewBox", [view[0] - (vw - view[2]) / 2, view[1] - (vh - view[3]) / 2, vw, vh].map((one) => Math.round(one * 1000) / 1000).join(" "));
    })(copy.getAttribute("viewBox").split(/[\\s,]+/).map(Number), [parseFloat(width), parseFloat(height)]);
    const altered = changed.length ? "its styles change a shape of the drawing beyond its paint (" + changed.join(", ") + "), which the drawing's markup does not carry" : arcs.some((one, i) => one === "dashed" && !gone[i]) ? "a line of it is dashed from another place than its start (stroke-dashoffset), which Figma has no word for" : undefined;
    // An svg in the drawing with no size of its own is as large as the one around it, as the browser resolves it; Figma would give it its view's (0365).
    shapes.forEach((shape, i) => shape.localName === "svg" && ["width", "height"].forEach((size) => twins[i].hasAttribute(size) || twins[i].setAttribute(size, String(shape[size].baseVal.value))));
    // The paint of its own box is a ground under its shapes, in the view's units (0371): Grafana's knob is the background of its tick.
    const own = getComputedStyle(el), ground = (hue(own.backgroundColor, filters).match(/[\\d.]+/g) ?? []).map(Number), [w, h] = [parseFloat(width), parseFloat(height)];
    let unground;
    if (el.localName === "svg" && ground.length > 3 ? ground[3] > 0 : ground.length === 3) {
      const view = copy.getAttribute("viewBox").split(/[\\s,]+/).map(Number), corners = ["TopLeft", "TopRight", "BottomRight", "BottomLeft"].map((at) => own["border" + at + "Radius"]);
      const r = Math.min(/%$/.test(corners[0]) ? (parseFloat(corners[0]) / 100) * w : parseFloat(corners[0]) || 0, w / 2, h / 2);
      if (own.backgroundImage !== "none" || SIDES.some((side) => parseFloat(own["padding-" + side]) || parseFloat(own["border-" + side + "-width"])) || new Set(corners).size > 1 || Math.abs(view[2] / view[3] - w / h) > 0.01) unground = "its box's background is not in its markup: it has a picture, padding, a border or corners not alike, or its view is another shape";
      else {
        const rect = copy.insertBefore(document.createElementNS("http://www.w3.org/2000/svg", "rect"), [...copy.children].find((one) => one.localName !== "defs") ?? null);
        Object.entries({ x: view[0], y: view[1], width: view[2], height: view[3], rx: (r * view[2]) / w, ry: (r * view[3]) / h, fill: "rgb(" + ground.slice(0, 3).join(", ") + ")" }).forEach(([name, value]) => rect.setAttribute(name, String(value)));
        if (ground.length > 3 && ground[3] < 1) rect.setAttribute("fill-opacity", String(ground[3]));
      }
    }
    return inked({ svg: new XMLSerializer().serializeToString(copy), ...(altered ?? unground ? { altered: altered || unground } : {}) });
  };
  // The white space that folds: a space, a tab, a line break. Anything else is a letter, a no-break space too. Every reader of text here asks these three:
  // the joining, the trimming, the edges and the room.
  const [FRONT, BACK, RUN] = [/^[ \\t\\n\\r\\f]+/, /[ \\t\\n\\r\\f]+$/, /[ \\t\\n\\r\\f]+/g];
  const bare = (text) => text.replace(FRONT, "").replace(BACK, "");
  // Whether an element lies in the flow of what holds it: displayed, and not placed out of it. And whether something takes room in a line: a text
  // node with anything in it, or an element in the flow that is not empty. One answer each, for every reader here.
  /** Whether an element has nothing in it, paints nothing and takes no room. In the line it is then not displayed (0288). */
  const vacant = (el, style = getComputedStyle(el), at = el.getBoundingClientRect()) => !/^(BR|WBR)$/.test(el.tagName) && !el.parentElement.hasAttribute("data-dsc") && !el.childNodes.length && (at.width === 0 || (at.height === 0 && style.display !== "inline")) && ["::before", "::after"].every((end) => getComputedStyle(el, end).content === "none") && /^(rgba\\(0, 0, 0, 0\\)|transparent)$/.test(style.backgroundColor) && style.backgroundImage === "none" && style.outlineStyle === "none" && style.boxShadow === "none" && SIDES.every((side) => parseFloat(style.getPropertyValue("padding-" + side)) === 0 && parseFloat(style.getPropertyValue("border-" + side + "-width")) === 0);
  const flows = (el) => getComputedStyle(el).display !== "none" && !/^(absolute|fixed)$/.test(getComputedStyle(el).position);
  const roomy = (node) => (node.nodeType === 3 ? node.data !== "" : node.nodeType === 1 && flows(node) && [...node.getClientRects()].some((box) => box.width > 0));
  /**
   * How far what lies in an element's flow runs past its right edge, inside its border. Asked with every transform off, as the sizes are. What is
   * out of the flow stands where it likes, and so does what a position or a margin below zero moves: none of it makes the element too small for
   * what is in it. What a child cuts off does not run past it.
   */
  const past = (el) => {
    // An element with no box of its own (display: contents, or not displayed) has no edge to run past.
    if (!el.getClientRects().length) return 0;
    const [edge, range] = [el.getBoundingClientRect().right - parseFloat(getComputedStyle(el).borderRightWidth), document.createRange()];
    const reach = (node, slack) => [...node.childNodes].reduce((far, child) => {
      if (child.nodeType === 3 && bare(child.data) !== "") return (range.selectNodeContents(child), Math.max(far, ...[...range.getClientRects()].map((box) => box.right - slack)));
      if (child.nodeType !== 1 || !flows(child)) return far;
      const style = getComputedStyle(child);
      const moved = slack + (style.position === "relative" ? parseFloat(style.left) || 0 : 0) - Math.min(0, parseFloat(style.marginRight) || 0);
      return Math.max(far, child.getBoundingClientRect().right - moved, child instanceof SVGElement || style.overflowX !== "visible" ? -Infinity : reach(child, moved));
    }, -Infinity);
    return Math.max(0, Math.round((reach(el, 0) - edge) * 100) / 100);
  };
  /**
   * The rows of a grid's named areas where the grid is a column of them (0148): each row one area across, or an area for each column, no area in
   * two rows, and every item in the flow, in an area of its own by its name. Asked as 0141's box is: for a new contract, or one with such a box.
   */
  const areaRows = (grid, s = getComputedStyle(grid), rows = [...s.gridTemplateAreas.matchAll(/"([^"]*)"/g)].map((row) => row[1].trim().split(/\\s+/)), names = rows.flatMap((row) => [...new Set(row)])) => {
    const held = [...grid.children].map((item) => getComputedStyle(item)).map((item) => (/^(static|relative)$/.test(item.position) && item.display !== "none" && ${JSON.stringify(LINES)}.every((line) => item.getPropertyValue(line) === item.gridRowStart) ? item.gridRowStart : ""));
    // A grid whose rows make no box is read so for every contract (0357): only a row with an item beside another area makes one.
    return (window.dscBoxed || rows.every((row) => new Set(row).size === 1 || !row.some((name) => held.includes(name)))) && /grid$/.test(s.display) && rows.length > 1 && rows.every((row) => [1, row.length].includes(new Set(row).size)) && new Set(names).size === names.length && new Set(held).size === held.length && held.every((name) => names.includes(name)) &&
      [...grid.childNodes].every((node) => node.nodeType !== 3 || !node.data.trim()) && ["::before", "::after"].every((end) => getComputedStyle(grid, end).content === "none") ? rows : undefined;
  };
  /**
   * A grid whose first column is one area in its first row and nothing under it, beside columns that are rows of areas as 0148 reads them (0280): the
   * area and a box of the rest, in a row. Its name, the rows of the rest, and the tracks: the first one and those of the rest.
   */
  const besides = (grid, s = getComputedStyle(grid), rows = [...s.gridTemplateAreas.matchAll(/"([^"]*)"/g)].map((row) => row[1].trim().split(/\\s+/))) => {
    // A last column whose one area is in every row stands after the rest (0399).
    const end = rows[0]?.at(-1), last = rows[0]?.length > 2 && ![".", rows[0][0]].includes(end) && rows.every((row) => row.at(-1) === end && row.indexOf(end) === row.length - 1) ? end : undefined;
    const [first, rest, tracks] = [rows[0]?.[0], rows.map((row) => row.slice(1, last ? -1 : undefined)), String(grid.computedStyleMap().get("grid-template-columns")).split(/\\s+(?![^(]*\\))/)];
    const names = rest.flatMap((row) => [...new Set(row)]), items = [...grid.children].map((item) => getComputedStyle(item)).filter((item) => item.display !== "none");
    const fits = window.dscBoxed && /grid$/.test(s.display) && rows.length > 1 && first !== "." && tracks.length === rows[0].length && (rows.slice(1).every((row) => row[0] === ".") || rows.every((row) => row[0] === first)) && rest.every((row) => row.length && !row.includes(".") && !row.includes(first) && [1, row.length].includes(new Set(row).size)) &&
      new Set(names).size === names.length && items.every((item) => /^(static|relative)$/.test(item.position) && ${JSON.stringify(LINES)}.every((line) => item.getPropertyValue(line) === item.gridRowStart) && (item.gridRowStart === first || item.gridRowStart === last || names.includes(item.gridRowStart))) &&
      [...grid.childNodes].every((node) => node.nodeType !== 3 || !node.data.trim()) && ["::before", "::after"].every((end) => getComputedStyle(grid, end).content === "none");
    return fits ? { first, last, rest, tracks } : undefined;
  };
  /**
   * A grid whose every item is placed by line numbers, in one row and in cells of its own, is read as the named areas it makes, where those are what 0148
   * or 0280 reads (0321). The page is told the areas, which lays it out the same; where they are neither, it is told what it had again.
   */
  const lineAreas = (grid, s = getComputedStyle(grid)) => {
    // Items that share an area by its name are stood out of the layout as 0325 has it, and nothing more (0353).
    const named = s.gridTemplateAreas !== "none";
    if (!/grid$/.test(s.display)) return;
    const cols = String(grid.computedStyleMap().get("grid-template-columns")).split(/\\s+(?![^(]*\\))/).length;
    const all = [...grid.children].filter((item) => getComputedStyle(item).display !== "none"), lines = (item, c = getComputedStyle(item)) => [c.gridRowStart, c.gridRowEnd, c.gridColumnStart, c.gridColumnEnd].join();
    // Of items that take the same cells, the first with a size of its own stays and the others stand out of the layout where they are laid out (0325).
    const cells = new Map(), sized = (item) => ["width", "height"].every((size) => item.computedStyleMap().get(size)?.unit === "px");
    for (const item of all.filter((one) => (!named && (lines(one).split(",")[0] !== "auto" || lines(one).split(",")[2] !== "auto" || getComputedStyle(one).position === "absolute")) || (named && /^(static|relative)$/.test(getComputedStyle(one).position) && !lines(one).includes("auto")))) cells.set(lines(item), [...(cells.get(lines(item)) ?? []), item]);
    // Where they share it by a line's name, the one that covers the others stays, so that the cell keeps its size (0405).
    // Boxes as laid out, before a transform moves or scales them.
    const plain = (one, was = one.getAttribute("style")) => (one.style.cssText += ";transform:none!important;scale:none!important;translate:none!important;rotate:none!important", ((r) => (was === null ? one.removeAttribute("style") : one.setAttribute("style", was), r))(one.getBoundingClientRect()));
    const covers = (item, group, box = plain(item)) => group.map((one) => plain(one)).every((r) => r.left >= box.left - 0.5 && r.top >= box.top - 0.5 && r.right <= box.right + 0.5 && r.bottom <= box.bottom + 0.5);
    const byName = (item) => lines(item).split(",").some((line) => /^[a-z_]/i.test(line) && !/^(auto|span\\b)/.test(line));
    const keeps = (group) => ((own) => (own && covers(own, group) ? own : (group.every(byName) && group.find((item) => covers(item, group))) || own || group[0]))(group.find(sized));
    const over = [...cells.values()].flatMap((group) => ((keep) => group.filter((item) => item !== keep))(keeps(group))), items = all.filter((item) => !over.includes(item));
    // What is out of the layout already must not move with the position the grid is given (0353).
    const fixed = [...grid.querySelectorAll("*")].filter((one) => !over.includes(one) && /^(absolute|fixed)$/.test(getComputedStyle(one).position)).map((one) => [one, one.getBoundingClientRect()]);
    if (named && !over.length) return;
    const span = (start, end, count, from = ((n) => (n < 0 ? count + 2 + n : n))(parseInt(start)), wide = /^span (\\d+)$/.exec(end)) =>
      ((to) => (String(parseInt(start)) === start && from > 0 && to > from ? [from, to] : undefined))(end === "auto" ? from + 1 : wide ? from + +wide[1] : ((n) => (n < 0 ? count + 2 + n : n))(parseInt(end)));
    let spots = items.map((item) => getComputedStyle(item)).map((c) => [span(c.gridRowStart, c.gridRowEnd, NaN), span(c.gridColumnStart, c.gridColumnEnd, cols)]);
    // Where one spans columns and the grid puts the others where there is room, each stands where the browser put it (0523).
    const lay = (list, gap, at) => list.split(" ").map(parseFloat).map((size, i, all) => ((start) => [start, start + size])(at + all.slice(0, i).reduce((sum, one) => sum + one + (parseFloat(gap) || 0), 0)));
    const outer = grid.getBoundingClientRect(), [across, down] = [lay(s.gridTemplateColumns, s.columnGap, outer.left + grid.clientLeft + parseFloat(s.paddingLeft)), lay(s.gridTemplateRows, s.rowGap, outer.top + grid.clientTop + parseFloat(s.paddingTop))];
    if (!named && items.length > 1 && !spots.every(([row, col]) => row && col) && items.some((item) => ((c) => c.gridColumnEnd !== "auto" || c.gridColumnStart !== "auto")(getComputedStyle(item)))) spots = items.map((item) => {
      const r = item.getBoundingClientRect(), middle = (r.top + r.bottom) / 2, [from, to, row] = [across.findIndex(([a]) => Math.abs(a - r.left) < 1), across.findIndex(([, b]) => Math.abs(b - r.right) < 1), down.findIndex(([a, b]) => middle > a - 0.5 && middle < b + 0.5)];
      return getComputedStyle(item).gridRowEnd === "auto" && from >= 0 && to >= from && row >= 0 ? [[row + 1, row + 2], [from + 1, to + 2]] : [];
    });
    // Items that share the one cell by a line's name leave one item, which a grid of one cell places as it would with no name (0405).
    const placed = (item, c = getComputedStyle(item)) => c.gridRowStart !== "auto" && c.gridColumnStart !== "auto", lone = !named && items.length === 1 && over.length > 0 && [...items, ...over].every((item) => placed(item));
    if (!named && !lone && (items.length < 2 || !spots.every(([row, col]) => row && col && row[1] === row[0] + 1 && col[1] <= Math.max(cols, across.length) + 1))) return;
    const map = named || lone ? [] : Array.from({ length: Math.max(...spots.map(([row]) => row[0])) }, () => Array(Math.max(cols, across.length)).fill("."));
    if (!named && !lone) for (const [i, [[row], [from, to]]] of spots.entries()) for (let k = from; k < to; k++) if (map[row - 1][k - 1] !== ".") return; else map[row - 1][k - 1] = "dsc-" + (i + 1);
    const was = [grid, ...all].map((one) => [one, one.style.cssText]), box = grid.getBoundingClientRect(), at = over.map((item) => item.getBoundingClientRect());
    if (over.length && s.position === "static") grid.style.position = "relative";
    over.forEach((item, i) => Object.assign(item.style, { position: "absolute", margin: "0px", left: at[i].left - box.left - grid.clientLeft + "px", top: at[i].top - box.top - grid.clientTop + "px", width: at[i].width + "px", height: at[i].height + "px" }));
    if (fixed.some(([one, then]) => ((now) => Math.abs(now.left - then.left) + Math.abs(now.top - then.top) > 0.5)(one.getBoundingClientRect()))) return was.forEach(([one, text]) => (one.style.cssText = text));
    if (named) return;
    if (lone) {
      const [item, then] = [items[0], items[0].getBoundingClientRect()], count = (prop) => String(grid.computedStyleMap().get(prop)).replace(/\\[[^\\]]*\\]/g, " ").trim().split(/\\s+(?![^(]*\\))/).length;
      if (count("grid-template-columns") === 1 && count("grid-template-rows") === 1) item.style.gridArea = "auto";
      if (((now) => Math.abs(now.left - then.left) + Math.abs(now.top - then.top) > 0.5)(item.getBoundingClientRect())) item.style.gridArea = "";
      return;
    }
    // One row is a row by its lines already (0278).
    if (map.length === 1) return;
    grid.style.gridTemplateAreas = map.map((row) => '"' + row.join(" ") + '"').join(" ");
    items.forEach((item, i) => (item.style.gridArea = "dsc-" + (i + 1)));
    if (!areaRows(grid) && !besides(grid)) was.forEach(([one, text]) => (one.style.cssText = text));
  };
  /**
   * An element of a mount that leaves a text out, as it is in the same mount with the text (0236): with one of them gone, the next of a tag would
   * take its place. Where both have as many of the tag it is the one at its place, else the one with its classes.
   */
  const mounts = new Map([...document.querySelectorAll("[data-dsc]")].map((el) => [el.getAttribute("data-dsc"), el]));
  const whole = (el) => {
    const at = el.getAttribute("data-dsc");
    if (at !== null) return mounts.get(window.dscLike[at]);
    const up = whole(el.parentElement), named = (one) => one.getAttribute("class"), [was, is] = [up, el.parentElement].map((box) => [...(box?.children ?? [])].filter((one) => one.tagName === el.tagName));
    return was.length === is.length ? was[is.indexOf(el)] : was.filter((one) => named(one) === named(el))[is.filter((one) => named(one) === named(el)).indexOf(el)];
  };
  const path = (el) => (whole(el) ? path(whole(el)) : el.parentElement.hasAttribute("data-dsc") ? "" : path(el.parentElement) + ">" + el.tagName + [...el.parentElement.children].filter((one) => one.tagName === el.tagName).indexOf(el));
  /** The words a field shows (0166): its value, or the option that is chosen, as its own; its placeholder where it has no value. */
  const fieldWords = (el) => {
    const line = el instanceof HTMLInputElement && /^(text|search|email|url|tel|password|number|button|submit|reset)$/.test(el.type);
    if (!window.dscWords || !(line || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement)) return undefined;
    const text = el instanceof HTMLSelectElement ? (el.selectedOptions[0]?.text ?? "") : el.type === "password" ? "\u2022".repeat(el.value.length) : el.value;
    return { text: bare(text), placeholder: text === "" ? bare(el.placeholder ?? "") : "", wraps: el instanceof HTMLTextAreaElement };
  };
  // What a closed details holds, or a box hidden until it is found, is not displayed (0494): the browser passes over it, and its own styles do not say so.
  for (const box of document.querySelectorAll("[data-dsc] *")) if ((box.localName === "details" && !box.open) || getComputedStyle(box).contentVisibility === "hidden") for (const one of box.childNodes)
    if (one.nodeType === 3) one.data = ""; else if (one.nodeType === 1 && !(box.localName === "details" && one === box.querySelector(":scope > summary"))) one.style.setProperty("display", "none", "important");
  // A one-line field that shows words in one mount holds them in its middle, and is read so in every mount.
  const fields = new Set([...document.querySelectorAll("[data-dsc] :is(input, select)")].filter((el) => ((one) => one?.text || one?.placeholder)(fieldWords(el))).map(path));
  /**
   * The line height of a one-line field's words (0496): its own, and its font's where that is higher, as a browser lays it out. Its placeholder stands in the same
   * line, though the browser answers "normal" for it.
   */
  const [lineOf, lows] = [(el) => (el instanceof HTMLInputElement && !/^(button|submit|reset)$/.test(el.type) ? (lows.get(el) ? "normal" : getComputedStyle(el).lineHeight) : undefined), new Map()];
  for (const el of document.querySelectorAll("[data-dsc] input")) {
    const s = getComputedStyle(el), probe = Object.assign(document.createElement("div"), { textContent: "x" });
    if (s.lineHeight === "normal" || !fieldWords(el)) continue;
    for (const prop of ["font-family", "font-size", "font-weight", "font-style", "font-stretch"]) probe.style.setProperty(prop, s.getPropertyValue(prop));
    document.body.append(probe);
    lows.set(el, parseFloat(s.lineHeight) < probe.getBoundingClientRect().height - 0.5);
    probe.remove();
  }
  /** What \`ask\` answers while an element has these styles too. */
  const during = (el, css, ask) => {
    const was = el.getAttribute("style");
    el.style.cssText += ";" + css;
    const answer = ask();
    was === null ? el.removeAttribute("style") : el.setAttribute("style", was);
    return answer;
  };
  /** An element is told a position, to hold what the page says is placed in it. In the browser it has none, and lies under the parts that do (0174). */
  const seat = (styles) => (styles.position === "static" ? Object.assign(styles, { position: "relative" }, styles["z-index"] === "auto" ? { "z-index": "0.001" } : {}) : styles);
  /** The box that what is placed in this one is placed against, where that is further up and inside the component (0174). */
  /** Whether a transform or a translate moves it across or down. */
  const slides = (s, down) => Math.abs((([x, y = "0px"]) => parseFloat(down ? y : x))(s.translate === "none" ? ["0px"] : s.translate.split(" "))) + Math.abs(new DOMMatrix(s.transform === "none" ? undefined : s.transform)[down ? "m42" : "m41"]) > 0.01;
  const grips = (s) => [s.transform, s.translate, s.rotate, s.scale, s.filter, s.backdropFilter, s.perspective].some((one) => one !== "none"), holds = (s) => s.position !== "static" || grips(s);
  const further = (box) => {
    if (!box.parentElement?.closest("[data-dsc]") || holds(getComputedStyle(box))) return;
    let up = box.parentElement;
    while (!up.hasAttribute("data-dsc") && !holds(getComputedStyle(up))) up = up.parentElement;
    return up.hasAttribute("data-dsc") ? undefined : up;
  };
  const SIDES = ["top", "right", "bottom", "left"];
  // A text that is not given can leave its element behind, with nothing in it and no room of its own (0581). In a mount where another one has words there, it is no item
  // of its box, as one the component leaves out is none.
  const empties = [...document.querySelectorAll("[data-dsc] *")].filter((el) => !el.childNodes.length && !el.closest("svg") && vacant(el));
  const [tags, filled] = [new Set(empties.map((el) => el.tagName)), new Set()];
  if (tags.size) for (const el of document.querySelectorAll("[data-dsc] *")) if (tags.has(el.tagName) && el.textContent.trim()) filled.add(path(el));
  const emptied = new Set(empties.filter((el) => filled.has(path(el))));
  /** How much of a color shows, however the browser spells it. */
  const alphaOf = (tint) => (tint === "transparent" ? 0 : Number((/^rgba\\(.*, ([\\d.]+)\\)$/.exec(tint) ?? /\\/ ([\\d.]+)\\)$/.exec(tint) ?? [])[1] ?? 1));
  // What is turned in the layout, where its margins make up for the room it then takes (0233): it covers as much to its sides, and above and under it, as they give (0583).
  const spun = new Set([...document.querySelectorAll("[data-dsc] *")].filter((el) => {
    const s = getComputedStyle(el), m = (/^matrix\\((.*), 0, 0\\)$/.exec(s.transform)?.[1] ?? "").split(", ").map(Number);
    const turned = m.length === 4 ? s.rotate === "none" && Math.abs(m[0] - m[3]) < 1e-4 && Math.abs(m[1] + m[2]) < 1e-4 && Math.abs(Math.hypot(m[0], m[1]) - 1) < 1e-4 : s.transform === "none" && /^-?[\\d.]+deg$/.test(s.rotate);
    if (!turned || !/^(static|relative)$/.test(s.position)) return false;
    const own = el.getBoundingClientRect(), [across, down] = [own.width, own.height].map((covers, i) => (covers - parseFloat(sizeOf(el)[i])) / 2);
    return Math.max(Math.abs(across), Math.abs(down)) > 0.05 && [down, across, down, across].every((room, side) => Math.abs(parseFloat(s.getPropertyValue("margin-" + SIDES[side])) - room) < 0.1);
  }));
  // What is out of the layout with no side stated, and with nothing in the component to place it against, stands where the browser put it in the box it is in (0441): that box is told a position.
  const free = (one, s = getComputedStyle(one)) => s.position === "absolute" && s.display !== "none" && SIDES.every((side) => String(one.computedStyleMap().get(side)) === "auto");
  const keptIn = (one, box) => { for (let up = one; up !== box; up = up.parentElement) if (holds(getComputedStyle(up))) return true; return false; };
  const loose = (one, box = one.parentElement) => free(one) && !box.hasAttribute("data-dsc") && getComputedStyle(box).display !== "contents" && !holds(getComputedStyle(box)) && !further(box) && [box, ...box.querySelectorAll("*")].every((other) =>
    (other === box || getComputedStyle(other).position !== "absolute" || free(other) || keptIn(other.parentElement, box)) && ["::before", "::after"].every((end) => ((s) => /^(none|normal)$/.test(s.content) || s.position !== "absolute" || keptIn(other, box))(getComputedStyle(other, end))));
  /** The styles of everything in a box, and of what a stylesheet puts in it; and of those that are out of the layout. */
  const inner = (box) => [...[...box.children].map((one) => getComputedStyle(one)), ...["::before", "::after"].map((one) => getComputedStyle(box, one)).filter((s) => s.content !== "none" && s.content !== "normal")].filter((s) => s.display !== "none");
  const lifted = (box) => inner(box).filter((s) => s.position === "absolute");
  /** Whether a box holds nothing but what is placed against the box around it: it has no size, no words and no paint. */
  const over = (box, up = further(box), s = getComputedStyle(box)) => up !== undefined && up === box.parentElement && getComputedStyle(up).position !== "static" && box.offsetWidth * box.offsetHeight === 0 && bare(box.textContent) === bare([...box.children].map((one) => one.textContent).join("")) &&
    !(/flex|grid/.test(getComputedStyle(up).display) && (parseFloat(getComputedStyle(up).columnGap) || parseFloat(getComputedStyle(up).rowGap))) && lifted(box).length > 0 && lifted(box).length === inner(box).length;
  // A component in the line that holds words alone, and shows its box somewhere, is painted as high as the font's own line, whatever line height it is told (0240).
  const painted = (() => {
    const tags = [...document.querySelectorAll("[data-dsc] > :only-child")].filter((el) => getComputedStyle(el).display === "inline" && !el.children.length && el.textContent.trim() !== "" && el.getClientRects().length === 1 && !/^(BUTTON|INPUT|SELECT|TEXTAREA|IMG)$/.test(el.tagName)).map((el) => [el, getComputedStyle(el)]);
    const shows = (s) => alphaOf(s.backgroundColor) > 0 || s.backgroundImage !== "none" || s.boxShadow !== "none" || ["Top", "Right", "Bottom", "Left"].some((side) => parseFloat(s["border" + side + "Width"]) > 0);
    const lines = ([el, s]) => el.getBoundingClientRect().height - ["paddingTop", "paddingBottom", "borderTopWidth", "borderBottomWidth"].reduce((sum, one) => sum + parseFloat(s[one]), 0) - parseFloat(s.lineHeight);
    // So is an element of words inside it, alone in its line in a block, where some mount shows its box (0564).
    const lone = (el, up = el.parentElement) => /^(block|flow-root|inline-block|list-item)$/.test(getComputedStyle(up).display) && [...up.childNodes].every((one) => one === el || (one.nodeType === 3 ? !one.data.trim() : one.nodeType !== 1 || !flows(one) || !/^inline/.test(getComputedStyle(one).display)));
    const chips = [...document.querySelectorAll("[data-dsc] > * *")].filter((el) => !el.closest("svg") && getComputedStyle(el).display === "inline" && !el.children.length && el.textContent.trim() !== "" && el.getClientRects().length === 1 && !/^(BUTTON|INPUT|SELECT|TEXTAREA|IMG)$/.test(el.tagName) && lone(el)).map((el) => [el, getComputedStyle(el), path(el)]);
    const shown = new Set(chips.filter(([, s]) => shows(s)).map(([, , at]) => at));
    return new Set([...(tags.some(([, s]) => shows(s)) && tags.some((one) => Math.abs(lines(one)) > 0.5) ? tags : []), ...chips.filter(([, , at]) => shown.has(at))].map(([el]) => el));
  })();
  /** The styles of an element, or of what a stylesheet puts before or after its content (\`which\`: "::before", "::after"). */
  // What a shift's margin holds (0277, 0289), filled as the rooms are read: read asks it only after.
  const nudges = new Map();
  /** The least and the largest sizes that limit nothing where they are (0421), by element. */
  const idle = new Map();
  // An element alone in its box that is moved or scaled from its place in the flow (the knob of a switch) is said as the browser shows it (0138):
  // out of the layout, at the place and the size it is seen at. Only in a box with a height of its own, which does not hug it. A turn is not read this way.
  // Not what a shift's margin holds (0277, 0289): a margin box around it in another mount would have no position to place it against.
  // A box out of the layout held to its top and its bottom has a height of its own too (0304).
  const pinned = (box, s = getComputedStyle(box)) => /^(absolute|fixed)$/.test(s.position) && ["top", "bottom"].every((side) => String(box.computedStyleMap().get(side)) !== "auto");
  // And a width of its own, or one its layout gives it whatever is in it (0345): a box whose width hugs the element would stop hugging it.
  const across = (box, s = getComputedStyle(box), up = box.parentElement && getComputedStyle(box.parentElement)) => String(box.computedStyleMap().get("width")) !== "auto" || (/^(absolute|fixed)$/.test(s.position) ? ["left", "right"].every((side) => String(box.computedStyleMap().get(side)) !== "auto") : /^(block|flex|grid|flow-root|list-item)$/.test(s.display) && s.float === "none" && !!up && !/flex|grid/.test(up.display));
  const shifted = (one, s = getComputedStyle(one), m = /^matrix\\(([^,]+), 0, 0, ([^,]+), ([^,]+), ([^,]+)\\)$/.exec(s.transform), [a, d, x, y] = (m ?? [0, 1, 1, 0, 0]).slice(1).map(Number)) => !nudges.has(one) && [...one.parentElement.childNodes].every((n) => n === one || (n.nodeType === 1 && /^(absolute|fixed)$/.test(getComputedStyle(n).position))) && !one.parentElement.hasAttribute("data-dsc") && (String(one.parentElement.computedStyleMap().get("height")) !== "auto" || pinned(one.parentElement)) && across(one.parentElement) && s.float === "none" && s.rotate === "none" && (s.transform === "none" || m) && a * d !== 0 &&
    (a !== 1 || d !== 1 || x !== 0 || y !== 0 || s.translate !== "none" || s.scale !== "none" || (s.position === "relative" && [s.top, s.left].some((said) => !/^(auto|0px)$/.test(said)))) && /^(static|relative)$/.test(s.position);
  // A filter of colors alone (brightness, saturate, invert and the like) gives every color under it another (0448): the one that is seen is said, and no
  // filter. It is no token's then. \`filtersOn\`: those an element stands under, its own first, or none where one of them does more than that.
  /** Whether a font has a weight axis: its letters are wider at one end of it, or the page declares it for a range of weights. A font without one ignores the setting (0443). */
  const axes = new Map(), weighed = (family) => axes.get(family) ?? axes.set(family, ((one) => {
    const wide = (n) => ((one.style.fontVariationSettings = '"wght" ' + n), one.getBoundingClientRect().width), first = family.split(",")[0].trim().replace(/["']/g, "");
    return [wide(100) !== wide(900) || [...document.fonts].some((face) => face.family.replace(/["']/g, "") === first && / /.test(face.weight)), one.remove()][0];
  })(Object.assign(document.body.appendChild(document.createElement("span")), { textContent: "mmmwwwiii", style: "position:absolute;font-size:72px;font-family:" + family }))).get(family);
  const HUES = /^(?:(?:brightness|contrast|grayscale|hue-rotate|invert|opacity|saturate|sepia)\\([^()]*\\)\\s*)+$/, FADES = /opacity\\(([\\d.]+)\\)\\s*/g, hued = new Map(), pan = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
  const filtersOn = (el, which) => {
    const all = which ? [getComputedStyle(el, which).filter] : [];
    for (let up = el; up && !up.hasAttribute("data-dsc"); up = up.parentElement) all.push(getComputedStyle(up).filter);
    return all.every((one) => one === "none" || HUES.test(one)) ? all.filter((one) => one !== "none").join(" ").replace(FADES, "").trim() : "";
  };
  const hue = (text, filters) => filters ? text.replace(/#[0-9a-f]{6}\\b|(?:rgba?|color|oklch|oklab|lab|lch)\\([^()]*\\)/g, (one) => {
    if (!hued.has(filters + one)) {
      const [, solid, clear = "1"] = /^rgba?(\\([^,]+, [^,]+, [^,)]+)(?:, ([\\d.]+))?\\)$/.exec(one) ?? /^([^/]+?)(?: \\/ ([\\d.]+))?\\)$/.exec(one) ?? [];
      pan.clearRect(0, 0, 1, 1), (pan.filter = filters), (pan.fillStyle = solid ? (solid.startsWith("(") ? "rgb" : "") + solid + ")" : one), pan.fillRect(0, 0, 1, 1);
      const seen = [...pan.getImageData(0, 0, 1, 1).data].slice(0, 3).join(", ");
      hued.set(filters + one, Number(clear) === 0 ? one : clear === "1" ? "rgb(" + seen + ")" : "rgba(" + seen + ", " + clear + ")");
    }
    return hued.get(filters + one);
  }) : text;
  // What an element's styles say of its size, counted with its paddings and borders: asked before a size so counted is said of one that counts without them (0579).
  const bordered = (el, styles, s = getComputedStyle(el)) => {
    if (styles["box-sizing"] === "content-box") for (const [size, used, a, b] of [["width", "inline-size", "left", "right"], ["height", "block-size", "top", "bottom"]]) {
      const more = ["padding-" + a, "padding-" + b, "border-" + a + "-width", "border-" + b + "-width"].reduce((sum, one) => sum + (parseFloat(s.getPropertyValue(one)) || 0), 0);
      for (const prop of more ? [size, used, "min-" + size, "max-" + size] : []) if (/^[\\d.]*[1-9][\\d.]*px$/.test(styles[prop])) styles[prop] = parseFloat(styles[prop]) + more + "px";
    }
    return Object.assign(styles, { "box-sizing": "border-box" });
  };
  const read = (el, which) => {
    const style = getComputedStyle(el, which);
    const styles = Object.fromEntries(${JSON.stringify(CSS_PROPS)}.map((prop) => [prop, style.getPropertyValue(prop)]));
    // A gutter is told as the styles say it, though the page gives it no room (0410).
    // A weight said as an axis of the font is its weight (0443).
    ((m) => m && weighed(style.fontFamily) && (styles["font-weight"] = m[1]))(/"wght" ([\\d.]+)/.exec(styles["font-variation-settings"]));
    // A transform that moves nothing is none, and a color its letters are filled with is the color of its words (0447).
    // What is placed in such an element is placed against it all the same: it is told a position of its own.
    if (styles.position === "fixed" && (which || !el.parentElement.hasAttribute("data-dsc")) && grips(getComputedStyle(which ? el : el.parentElement))) styles.position = "absolute";
    if (styles.transform === "matrix(1, 0, 0, 1, 0, 0)") Object.assign(styles, { transform: "none" }, styles.position === "static" ? { position: "relative" } : {});
    if (!(el instanceof SVGElement) && alphaOf(styles["-webkit-text-fill-color"]) > 0) styles.color = styles["-webkit-text-fill-color"];
    if (!which && window.dscUnseen?.has(el)) styles["content-visibility"] = "auto";
    if (!which && window.dscGutters?.has(el)) styles["scrollbar-gutter"] = window.dscGutters.get(el);
    if (!which || which === "::placeholder") styles["line-height"] = (which && styles["line-height"] !== "normal" ? undefined : lineOf(el)) ?? styles["line-height"];
    // A picture is in the page as its bytes. It is handed back once, and named by a short key where it is shown.
    // A data URL may have a quote in it, which the browser writes with a backslash before it: an SVG's text, which the bundler does not put in base64.
    styles["background-image"] = styles["background-image"].replace(/url\\("(data:(?:[^"\\\\]|\\\\.)*)"\\)/g, (_, data) => "url(" + keyOf(data.replace(/\\\\(.)/g, "$1")) + ")");
    // A computed size or margin is the one laid out, in pixels. The typed map gives it as the styles state it: "auto", "100%", "40px".
    // There is no such map for a pseudo-element. Its styles come back as stated while its element is not drawn.
    const [was, weight] = [el.style.getPropertyValue("display"), el.style.getPropertyPriority("display")];
    if (which) el.style.setProperty("display", "none", "important");
    for (const prop of ${JSON.stringify(STATED)}) styles[prop] = which ? style.getPropertyValue(prop) : String(el.computedStyleMap().get(prop));
    if (which) el.style.setProperty("display", was, weight);
    if (!which && /^(INPUT|SELECT)$/.test(el.tagName) && fields.has(path(el))) Object.assign(styles, { display: /^inline/.test(style.display) ? "inline-flex" : style.display === "none" ? "none" : "flex", "flex-direction": "row", "align-items": "center", "white-space": "normal", "justify-content": { center: "center", right: "flex-end", end: "flex-end" }[style.textAlign] ?? "flex-start" });
    // A placeholder is as large as its words: the browser tells no size of it. Its field cuts off what is longer.
    if (which === "::placeholder") {
      const pen = document.body.appendChild(document.createElement("div")), own = getComputedStyle(el), { placeholder, wraps } = fieldWords(el);
      for (const prop of ["font-family", "font-size", "font-weight", "font-style", "font-stretch", "line-height", "letter-spacing", "word-spacing", "text-transform", "font-feature-settings"]) pen.style.setProperty(prop, prop === "line-height" ? styles[prop] : style.getPropertyValue(prop));
      Object.assign(pen.style, { position: "absolute", whiteSpace: wraps ? "pre-wrap" : "pre", width: wraps ? el.clientWidth - parseFloat(own.paddingLeft) - parseFloat(own.paddingRight) + "px" : "max-content" }), (pen.textContent = placeholder);
      Object.assign(styles, { display: "block", content: '""', overflow: "visible", "overflow-x": "visible", "overflow-y": "visible", "text-overflow": "clip", "white-space": "normal", width: "auto", height: "auto", "inline-size": pen.getBoundingClientRect().width + "px", "block-size": pen.getBoundingClientRect().height + "px" });
      pen.remove();
    }
    // A width of min-content whose words break is no width a frame that hugs has: it is the one laid out (0499).
    if (!which && styles.width === "min-content" && ((own) => during(el, "width:max-content!important", () => el.getBoundingClientRect().width) - own > 0.5)(el.getBoundingClientRect().width)) styles.width = style.width;
    // Two things only the layout knows: over how many lines the element's box breaks, and how far what lies in its flow runs past its width.
    styles["text-box"] = trim(el, which);
    // The padding and the shift of a crop by empty blocks are the crop's own (0338).
    if (!which && capped(el) && getComputedStyle(el, "::before").display === "block") Object.assign(styles, { "padding-top": "0px", "padding-bottom": "0px", transform: "none", translate: "none" });
    // Such a grid is said as a grid of one column, and an item whose area is a whole row stands in it with no name.
    if (!which && areaRows(el)) Object.assign(styles, { "grid-template-areas": "none", "grid-template-columns": "none" });
    // Its rows are as the styles say them (0331): laid out, a row as large as what is in it holds that item's margins too. A row of areas
    // that names none, as high as nothing and with no room between rows, is no row (0328); so is one whose areas no item takes (0354).
    if (!which && areaRows(el)) ((said, laid) => (styles["grid-template-rows"] = said.filter((track, i) => !(/^(normal|0px)$/.test(style.rowGap) && (areaRows(el)[i] ?? ["."]).every((name) => name === "." || ![...el.children].some((item) => getComputedStyle(item).gridRowStart === name)) && parseFloat(laid[i]) === 0)).join(" ") || "none"))(String(el.computedStyleMap().get("grid-template-rows")).split(/\\s+(?![^(]*\\))/), style.gridTemplateRows.split(/\\s+(?![^(]*\\))/));
    if (!which && areaRows(el.parentElement)?.some((row) => row[0] === style.gridRowStart && new Set(row).size === 1)) for (const line of ${JSON.stringify(LINES)}) styles[line] = "auto";
    // The grid of 0280 is one row of its first area and the rest, and an item whose area is a whole row of the rest stands there with no name.
    if (!which && besides(el)) ((b) => Object.assign(styles, { "grid-template-areas": '"' + b.first + " dsc-rest" + (b.last ? " " + b.last : "") + '"', "grid-template-columns": b.tracks[0] + " 1fr" + (b.last ? " " + b.tracks.at(-1) : "") }))(besides(el));
    if (!which && besides(el.parentElement)?.rest.some((row) => row.includes(style.gridRowStart) && [...el.parentElement.children].filter((one) => row.includes(getComputedStyle(one).gridRowStart)).length === 1)) for (const line of ${JSON.stringify(LINES)}) styles[line] = "auto";
    if (!which) Object.assign(styles, { ${JSON.stringify(PIECES)}: String(el.getClientRects().length), ${JSON.stringify(OVER)}: String(pasts.get(el) ?? 0) });
    if (!which && spun.has(el)) Object.assign(styles, { ${JSON.stringify(SPUN)}: "1", ...Object.fromEntries(SIDES.map((side) => ["margin-" + side, "0px"])) });
    // A button said to be in the line is a box in it (0223).
    if (!which && el.tagName === "BUTTON" && styles.display === "inline") styles.display = "inline-block";
    if (!which && painted.has(el)) {
      const { width, height } = el.getBoundingClientRect();
      Object.assign(styles, { display: "inline-block", "box-sizing": "border-box", "line-height": "normal", "block-size": height + "px", "inline-size": width + "px" });
    }
    // A drawing and an image have the size they are laid out at.
    if (el instanceof SVGSVGElement || el instanceof HTMLImageElement) {
      const all = ["width", "height"].filter((size) => styles[size] === "100%");
      [styles.width, styles.height] = sizeOf(el);
      if (all.length) styles[${JSON.stringify(FILLED)}] = all.join(" ");
    }
    // What is kept for a screen reader and hidden from sight is not displayed (0086): out of the layout, a pixel wide and high at most, and clipped.
    const unseen = (one, s = getComputedStyle(one)) => /^(absolute|fixed)$/.test(s.position) && s.overflowX !== "visible" && (s.clip !== "auto" || s.clipPath !== "none") && one.offsetWidth <= 1 && one.offsetHeight <= 1;
    if (!which && unseen(el)) styles.display = "none";
    // So is one clipped to a rectangle with nothing in it, however large it is laid out (0183).
    const [clipTop, clipRight, clipBottom, clipLeft] = (/^rect\\((.*)\\)$/.exec(style.clip)?.[1] ?? "").split(/[ ,]+/).map((edge) => parseFloat(edge));
    if (/^(absolute|fixed)$/.test(style.position) && (clipRight <= clipLeft || clipBottom <= clipTop)) styles.display = "none";
    // So is what a transform scales to nothing (0102), which then has no turn or shift to read.
    if ((([a, b, c, d]) => a * d === b * c)((/^matrix\\((.*)\\)$/.exec(styles.transform)?.[1] ?? "1, 0, 0, 1").split(", ").map(Number))) Object.assign(styles, { display: "none", transform: "none" });
    if (!which && turnOf(el)) styles.transform = "none";
    // So is what a clip cuts away whole (0281): out of the layout it is not there, in the flow it keeps its room.
    if (((m) => m && ((side) => side(0) + side(2) >= 100 || side(1) + side(3) >= 100)((k) => ((all) => parseFloat(all[k] ?? all[k % 2] ?? all[0]) * (/%$/.test(all[k] ?? all[k % 2] ?? all[0]) ? 1 : 100 / (k % 2 ? el.offsetWidth || 1 : el.offsetHeight || 1)))(m[1].split(" "))))(/^inset\\(([^)a-z]*?(?:%|px)(?: [^)a-z]*?(?:%|px))*)\\)$/.exec(style.clipPath))) Object.assign(styles, /^(absolute|fixed)$/.test(style.position) ? { display: "none" } : { opacity: "0", "clip-path": "none" });
    // A first letter in styles of its own, in a block box with words of its own, is named (0375): Figma has no word for it.
    if (!which && /^(block|inline-block|list-item|flow-root|table-cell)$/.test(style.display) && wordsOf(el).pieces) ((first) => ((set) => set.length && (styles["dsc-first-letter"] = set.map((one) => one + ": " + first.getPropertyValue(one)).join("; ")))(["text-transform", "color", "font-size", "font-weight", "font-style", "font-family"].filter((one) => first.getPropertyValue(one) !== style.getPropertyValue(one))))(getComputedStyle(el, "::first-letter"));
    // An empty element in the line that paints nothing and takes no room is not displayed (0288).
    if (!which && style.display === "inline" && vacant(el, style)) styles.display = "none";
    // The component's own element that is empty and in the line is as large as it is measured: its styles say no size, and a frame in Figma
    // that hugs nothing keeps the gray box it was made as (0591).
    if (!which && style.display === "inline" && el.parentElement.hasAttribute("data-dsc") && !el.childNodes.length && !/^(IMG|SVG|INPUT|SELECT|TEXTAREA|VIDEO|CANVAS|IFRAME|EMBED|OBJECT|BR|WBR)$/i.test(el.tagName) && ["::before", "::after"].every((end) => getComputedStyle(el, end).content === "none")) ((at) => Object.assign(styles, { "inline-size": at.width + "px", "block-size": at.height + "px", "box-sizing": "border-box" }))(el.getBoundingClientRect());
    // An empty ::before or ::after no higher or no wider than nothing, with no margin and no paint, is not displayed (0394): Wix's single-line
    // text ends in a block 0 high as wide as its line, which a frame in Figma would grow to.
    if (which && style.content === '""' && (parseFloat(style.height) === 0 || parseFloat(style.width) === 0) && ["Top", "Right", "Bottom", "Left"].every((side) => !parseFloat(style["margin" + side]) && !parseFloat(style["border" + side + "Width"])) && /^(rgba\\(0, 0, 0, 0\\)|transparent)$/.test(style.backgroundColor) && style.backgroundImage === "none" && style.boxShadow === "none" && style.outlineStyle === "none") styles.display = "none";
    // Words at size 0 show nothing, and Figma takes no size under 1 (0398): they are at 1px, not displayed where their box has no room.
    if (!which && parseFloat(style.fontSize) === 0 && wordsOf(el).texts.length) Object.assign(styles, { "font-size": "1px" }, parseFloat(style.lineHeight) === 0 ? { "line-height": "1px" } : {}, el.getBoundingClientRect().width * el.getBoundingClientRect().height === 0 ? { display: "none" } : {});
    // What visibility hides keeps its room and is not seen (0122): no opacity. Not where something in it shows again.
    if (style.visibility !== "visible" && (which || [...el.querySelectorAll("*")].every((inner) => getComputedStyle(inner).visibility !== "visible"))) Object.assign(styles, { opacity: "0", visibility: "visible" });
    // What a stylesheet draws alone in a box with a height of its own, in a block's flow, with a margin or a shift (the knob of a switch), is out of the
    // layout at the place its margin gives it (0147), in a box that holds it. Only where the margin above it stays in the box. Its shift is told with its sides.
    // In a grid that puts it in a column by a line, it stands after the columns before that line (0157). No number where a line does not say its place.
    const track = (box, up, s, line = /grid$/.test(up.display) && s.gridColumnStart !== "auto" ? Number(s.gridColumnStart) : 1, gap = parseFloat(up.columnGap) || 0, columns = up.gridTemplateColumns.replace(/\\[[^\\]]*\\]/g, "").trim().split(/\\s+/).map(parseFloat), wide = (some) => some.reduce((sum, one) => sum + one + gap, 0)) => line === 1 ? 0 : line > 1 && line <= columns.length && /^(auto|1)$/.test(s.gridRowStart) && s.gridColumnEnd === "auto" && !/center|end|right|baseline/.test(s.justifySelf === "auto" ? up.justifyItems : s.justifySelf) && Math.abs(wide(columns) - gap - (box.clientWidth - parseFloat(up.paddingLeft) - parseFloat(up.paddingRight))) < 1 ? wide(columns.slice(0, line - 1)) : NaN;
    // So is one as wide as its box and a length more or less, or as high (0575): a strip that slides over a button.
    const bare = (box) => SIDES.every((side) => parseFloat(getComputedStyle(box).getPropertyValue("padding-" + side)) === 0), past = /^calc\\(100% [+-] [\\d.]+px\\)$/;
    const wider = (box, end) => bare(box) && during(box, "display:none!important", () => ((one) => [one.width, one.height])(getComputedStyle(box, end))).some((size) => past.test(size));
    const alone = (box, end, s = getComputedStyle(box, end), up = getComputedStyle(box)) => !box.childNodes.length && getComputedStyle(box, end === "::before" ? "::after" : "::before").content === "none" && s.content !== "none" &&
      s.display === "block" && (s.position === "static" || (s.position === "relative" && [s.top, s.right, s.bottom, s.left].every((side) => /^(auto|0px)$/.test(side)))) && track(box, up, s) >= 0 && s.float === "none" && (String(box.computedStyleMap().get("height")) !== "auto" || pinned(box)) && (up.display !== "block" || parseFloat(up.borderTopWidth) + parseFloat(up.paddingTop) > 0 || (parseFloat(s.marginTop) === 0 && wider(box, end))) &&
      (s.transform !== "none" || s.translate !== "none" || track(box, up, s) > 0 || ["Top", "Right", "Bottom", "Left"].some((side) => parseFloat(s["margin" + side]) !== 0) || wider(box, end));
    const told = [styles.width, styles.height];
    if (which && alone(el, which)) Object.assign(styles, { position: "absolute", right: "auto", bottom: "auto", ...Object.fromEntries(["width", "height"].map((size) => [size, /%|auto/.test(styles[size]) ? style[size] : styles[size]])), left: parseFloat(getComputedStyle(el).paddingLeft) + track(el, getComputedStyle(el), style) + parseFloat(style.marginLeft) + "px", top: parseFloat(getComputedStyle(el).paddingTop) + parseFloat(style.marginTop) + "px", "margin-top": "0px", "margin-right": "0px", "margin-bottom": "0px", "margin-left": "0px" });
    if (which && alone(el, which) && wider(el, which)) for (const [k, [size, near, far]] of [["width", "left", "right"], ["height", "top", "bottom"]].entries()) if (past.test(told[k])) styles[size] = told[k]; else if (told[k] === "100%" && styles[near] === "0px") Object.assign(styles, { [size]: "auto", [far]: "0px" });
    // So is one alone in the flow of a row that centers it, turned (a tick): turned about its middle, it keeps its place (0406).
    const centered = (box, end, s = getComputedStyle(box, end), up = getComputedStyle(box), other = getComputedStyle(box, end === "::before" ? "::after" : "::before")) => !box.childNodes.length && s.content !== "none" &&
      (other.content === "none" || /^(absolute|fixed)$/.test(other.position)) && s.position === "static" && /flex$/.test(up.display) && up.flexDirection === "row" && up.justifyContent === "center" &&
      (s.alignSelf === "auto" ? up.alignItems : s.alignSelf) === "center" && (s.rotate !== "none" || /^matrix\\(([^,]+), ([^,]+), ([^,]+), ([^,]+), 0, 0\\)$/.test(s.transform) && !/^matrix\\(1, 0, 0, 1,/.test(s.transform));
    if (which && !alone(el, which) && centered(el, which)) {
      const up = getComputedStyle(el), px = (one) => parseFloat(one) || 0, sides = (a, b) => (style.boxSizing === "border-box" ? 0 : px(style["padding" + a]) + px(style["padding" + b]) + px(style["border" + a + "Width"]) + px(style["border" + b + "Width"]));
      const [w, h] = [px(style.width) + sides("Left", "Right"), px(style.height) + sides("Top", "Bottom")], [inW, inH] = [el.clientWidth - px(up.paddingLeft) - px(up.paddingRight), el.clientHeight - px(up.paddingTop) - px(up.paddingBottom)];
      Object.assign(styles, { position: "absolute", right: "auto", bottom: "auto", width: style.width, height: style.height, left: px(up.paddingLeft) + (inW - w - px(style.marginLeft) - px(style.marginRight)) / 2 + px(style.marginLeft) + "px", top: px(up.paddingTop) + (inH - h - px(style.marginTop) - px(style.marginBottom)) / 2 + px(style.marginTop) + "px", "margin-top": "0px", "margin-right": "0px", "margin-bottom": "0px", "margin-left": "0px" });
    }
    if (!which && style.position === "static" && (alone(el, "::before") || alone(el, "::after") || centered(el, "::before") || centered(el, "::after"))) styles.position = "relative";
    if (!which && el.tagName === "BUTTON" && styles.display === "inline") styles.display = "inline-block";
    // A clip along the whole box, with its corners, is one (0217).
    if (styles["clip-path"] === "border-box") Object.assign(styles, { "clip-path": "none", overflow: "hidden" });
    // And what is moved out of the layout wholly off the page, to its left or above it (0381): kept for a screen reader.
    // Not the component's own element: where a script puts a popup says nothing of its look.
    if (!which && !el.parentElement.hasAttribute("data-dsc") && /^(absolute|fixed)$/.test(style.position) && ((box) => box.width * box.height > 0 && (box.right <= 0 || box.bottom <= 0))(el.getBoundingClientRect())) styles.display = "none";
    // And what lies wholly outside a box that clips it (0104): a fill moved out of its track.
    for (let up = el.parentElement, own = el.getBoundingClientRect(); !which && up && !up.hasAttribute("data-dsc") && own.width * own.height > 0; up = up.parentElement) {
      const [box, clips] = [up.getBoundingClientRect(), getComputedStyle(up)];
      if ((/hidden|clip/.test(clips.overflowX) && (own.right <= box.left || own.left >= box.right)) || (/hidden|clip/.test(clips.overflowY) && (own.bottom <= box.top || own.top >= box.bottom)))
        // In the flow it keeps its room (0296): hidden, a layer in Figma gives its room to the others.
        // Not in a box kept for a screen reader (0086): that box is not displayed, and nothing in it is.
        Object.assign(styles, /^(absolute|fixed)$/.test(style.position) || ((at) => { for (; at && !at.hasAttribute("data-dsc"); at = at.parentElement) if (unseen(at)) return true; })(el.parentElement) ? { display: "none", ${JSON.stringify(BEYOND)}: "1" } : { opacity: "0", ${JSON.stringify(BEYOND)}: style.opacity });
    }
    // A float whose margins take back its width takes no room in its line (0134): it is out of the layout, held to the side it floats to, and its box is given a position to hold it.
    const adrift = (one, s = getComputedStyle(one)) => /^(left|right)$/.test(s.float) && s.position === "static" && one.offsetWidth + parseFloat(s.marginLeft) + parseFloat(s.marginRight) <= 0;
    if (!which && adrift(el)) Object.assign(styles, { position: "absolute", float: "none", top: el.getBoundingClientRect().top - el.parentElement.getBoundingClientRect().top - el.parentElement.clientTop - parseFloat(style.marginTop) + "px", [style.float]: getComputedStyle(el.parentElement).getPropertyValue("padding-" + style.float) });
    if (!which && shifted(el)) Object.assign(bordered(el, styles), ((own, up, px = (length) => Math.round(length * 100) / 100 + "px") => ({ position: "absolute", translate: "none", scale: "none", transform: "none", right: "auto", bottom: "auto", left: px(own.left - up.left - el.parentElement.clientLeft), top: px(own.top - up.top - el.parentElement.clientTop), "box-sizing": "border-box", width: px(own.width), height: px(own.height), "margin-top": "0px", "margin-right": "0px", "margin-bottom": "0px", "margin-left": "0px" }))(el.getBoundingClientRect(), el.parentElement.getBoundingClientRect()));
    if (!which && [...el.children].some((one) => adrift(one) || shifted(one) || loose(one))) seat(styles);
    // Where it stands with no shift of its own, which core adds to it.
    if (!which && loose(el)) Object.assign(styles, ((own, up, px = (length) => Math.round(length * 100) / 100 + "px") => ({ left: px(own.left - up.left - el.parentElement.clientLeft - parseFloat(style.marginLeft)), top: px(own.top - up.top - el.parentElement.clientTop - parseFloat(style.marginTop)) }))(during(el, "transform:none!important;translate:none!important;rotate:none!important;scale:none!important", () => el.getBoundingClientRect()), el.parentElement.getBoundingClientRect()));
    // So is an empty element out of the layout, scaled with no turn, in the box it is in (0297): Figma has no scale. A shift alone core tells with the sides.
    const scaled = ((m) => !which && style.position === "absolute" && el.offsetParent === el.parentElement && !el.childNodes.length && style.rotate === "none" && m && Number(m[1]) > 0 && Number(m[2]) > 0 && (m[1] !== "1" || m[2] !== "1"))(/^matrix\\(([^,]+), 0, 0, ([^,]+), ([^,]+), ([^,]+)\\)$/.exec(style.transform));
    if (scaled) Object.assign(bordered(el, styles), ((own, up, px = (length) => Math.round(length * 100) / 100 + "px") => ({ translate: "none", scale: "none", transform: "none", right: "auto", bottom: "auto", left: px(own.left - up.left - el.parentElement.clientLeft), top: px(own.top - up.top - el.parentElement.clientTop), "box-sizing": "border-box", width: px(own.width), height: px(own.height) }))(el.getBoundingClientRect(), el.parentElement.getBoundingClientRect()));
    // What is placed against a box further up than the one it is in (0174). A box that holds nothing else lies over that one, as high as the highest
    // thing in it. Any other box holds what is in it, and the sides are told against it: along a pair where the two end at the same places, as stated.
    const within = which ? el : el.parentElement;
    if (!which && over(el)) Object.assign(styles, { position: "absolute", top: "0px", right: "0px", bottom: "0px", left: "0px", width: "auto", height: "auto", "z-index": String(Math.max(...lifted(el).map((s) => Number(s.zIndex) || 0)) || "auto") });
    else if (!which && further(el) && lifted(el).length && el.getClientRects().length === 1) seat(styles);
    const far = style.position === "absolute" && style.display !== "none" ? further(within) : undefined;
    if (far && !over(within) && within.getClientRects().length === 1 && (which || el.getClientRects().length)) {
      const [own, its] = [within, far].map((box) => [getComputedStyle(box), box.getBoundingClientRect()]).map(([s, at]) => ({ top: at.top + parseFloat(s.borderTopWidth), bottom: at.bottom - parseFloat(s.borderBottomWidth), left: at.left + parseFloat(s.borderLeftWidth), right: at.right - parseFloat(s.borderRightWidth) }));
      const px = (side, by) => Math.round((parseFloat(style.getPropertyValue(side)) - by) * 100) / 100 + "px";
      for (const [near, end, size] of [["top", "bottom", "height"], ["left", "right", "width"]]) {
        const [before, after] = [own[near] - its[near], its[end] - own[end]];
        if (Math.abs(before) < 0.01 && Math.abs(after) < 0.01) continue;
        // At half of a box around the same middle it stands at half of this one (0565).
        if (styles[near] === "50%" && styles[end] === "auto" && Math.abs(before - after) < 1) continue;
        const bare = styles[near] === "auto" && styles[end] === "auto";
        if (bare || styles[near] !== "auto") styles[near] = px(near, before);
        if (styles[end] !== "auto") styles[end] = px(end, after);
        if (/%/.test(styles[size])) styles[size] = style.getPropertyValue(size);
      }
    }
    // A box that clips nothing that flows in it does not clip what is placed against a box further up (0275).
    if (!which && style.overflow !== "visible" && (further(el) ? lifted(el).length : [...el.children].some((one) => loose(one))) && el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight) styles.overflow = "visible";
    const held = far ?? within;
    // One held to both sides and placed between them by an alignment of its own is as large as what is in it there, and stands where the browser put it (0498).
    if (style.position === "absolute") for (const [near, far, size, at] of [["top", "bottom", "height", style.alignSelf], ["left", "right", "width", style.justifySelf]]) if (![near, far].some((side) => styles[side] === "auto") && styles[size] === "auto" && !/^(auto|normal|stretch|anchor-center)$/.test(at)) {
      const px = (...of) => of.reduce((sum, one) => sum + (parseFloat(style.getPropertyValue(one)) || 0), 0), all = px(size, ...(style.boxSizing === "border-box" ? [] : ["padding-" + near, "padding-" + far, "border-" + near + "-width", "border-" + far + "-width"]));
      const room = (size === "width" ? held.clientWidth : held.clientHeight) - px(near, far, "margin-" + near, "margin-" + far) - all;
      if (/center$/.test(at) && px(near, "margin-" + near) === px(far, "margin-" + far) && !slides(style, near === "top")) Object.assign(styles, { [near]: "50%", [far]: "auto", ["margin-" + near]: -all / 2 + "px", ["margin-" + far]: "0px" });
      else if (/end$/.test(at)) styles[near] = "auto";
      else Object.assign(styles, { [near]: /center$/.test(at) ? px(near) + room / 2 + "px" : styles[near], [far]: "auto" });
    }
    // So is one that margins hold in the middle between its two sides, or at one of them (0517). One moved from the middle stands where that puts it.
    if (style.position === "absolute" && !el.parentElement.hasAttribute("data-dsc")) for (const [near, far, size] of [["top", "bottom", "height"], ["left", "right", "width"]]) {
      const autos = [near, far].map((side) => styles["margin-" + side] === "auto"), px = (...of) => of.reduce((sum, one) => sum + (parseFloat(style.getPropertyValue(one)) || 0), 0);
      if (!autos.some(Boolean)) continue;
      const all = px(size, ...(style.boxSizing === "border-box" ? [] : ["padding-" + near, "padding-" + far, "border-" + near + "-width", "border-" + far + "-width"])), free = ![near, far].some((side) => styles[side] === "auto") && styles[size] !== "auto";
      if (free && autos.every(Boolean) && Math.abs(px(near, "margin-" + near) - px(far, "margin-" + far)) < 0.05 && !slides(style, near === "top")) Object.assign(styles, { [near]: "50%", [far]: "auto", ["margin-" + near]: -all / 2 + "px", ["margin-" + far]: "0px" });
      else Object.assign(styles, free && autos.every(Boolean) ? { [near]: px(near, "margin-" + near) + "px", [far]: "auto" } : free ? { [autos[0] ? near : far]: "auto" } : {}, autos[0] ? { ["margin-" + near]: "0px" } : {}, autos[1] ? { ["margin-" + far]: "0px" } : {});
    }
    // An element out of the layout with neither side stated along a pair stands where the browser put it (0103): the near side is that distance.
    // Only in a box with a position of its own: against the page, the distance changes with where a mount stands.
    if (style.position === "absolute" && getComputedStyle(held).position !== "static")
      for (const [near, far, size] of [["top", "bottom", "height"], ["left", "right", "width"]]) if (styles[near] === "auto" && styles[far] === "auto") {
        const [up, at] = [getComputedStyle(el.parentElement), (...of) => of.reduce((sum, one) => sum + parseFloat(style.getPropertyValue(one)), 0)];
        styles[near] = style.getPropertyValue(near);
        // Where a flex box or a grid puts it in the middle, that is its place, however long the words beside it (0442).
        // Not one as large as the box, which fills it, nor one moved from there.
        if (!which && held === el.parentElement && styles[size] !== "100%" && !grips(style) && /flex$|grid$/.test(up.display) && [up.justifyContent, up.justifyItems, up.alignItems, style.alignSelf, style.justifySelf].some((one) => /center$/.test(one)) && Math.abs(at(near, "margin-" + near) - at(far, "margin-" + far)) < 0.5)
          Object.assign(styles, { [near]: "50%", ["margin-" + near]: -at(size, ...(style.boxSizing === "border-box" ? [] : ["padding-" + near, "padding-" + far, "border-" + near + "-width", "border-" + far + "-width"])) / 2 + "px", ["margin-" + far]: "0px" });
      }
    // Its margin in percent is pixels, of the width of that box inside its border (0407), also where a calc adds pixels to it.
    if (style.position === "absolute" && getComputedStyle(held).position !== "static")
      for (const side of ["top", "right", "bottom", "left"]) ((said, m = /^(?:calc\\()?(-?[\\d.]+)%(?:\\s*([+-])\\s*(-?[\\d.]+)px\\))?$/.exec(styles["margin-" + side])) => m && (styles["margin-" + side] = Math.round(((Number(m[1]) * held.clientWidth) / 100 + (m[2] ? (m[2] === "-" ? -1 : 1) * Number(m[3]) : 0)) * 100) / 100 + "px"))();
    // A percent of a box whose size is set in pixels is pixels too (0107): set there itself, or in percent of a box that is, up to the component's own element.
    // So is a percent of a box that fills, up to the width the mount is shown at (0125), and a size worked out from a percent (0155). It fills: no width stated, and as wide as its box has room.
    const room = (box, s, up) => Math.abs(box.offsetWidth + parseFloat(s.marginLeft) + parseFloat(s.marginRight) - up.clientWidth + parseFloat(getComputedStyle(up).paddingLeft) + parseFloat(getComputedStyle(up).paddingRight)) < 1;
    // And 100% across a row that wraps (0383): it takes a line of its own, where a layer that fills in Figma takes what its line has left.
    // And 100% of such a box where the element stands in a line that moves it off the box's top or bottom (0349): the room the line keeps
    // stands between them as a box of its own (0218).
    const pushed = (one, box, [a, b, s] = [one.getBoundingClientRect(), box.getBoundingClientRect(), getComputedStyle(box)]) => Math.abs(a.top - b.top - parseFloat(s.borderTopWidth) - parseFloat(s.paddingTop)) > 0.5 || Math.abs(b.bottom - a.bottom - parseFloat(s.borderBottomWidth) - parseFloat(s.paddingBottom)) > 0.5;
    // So does a box that stands at its least size, stated in pixels (0270).
    const least = (box, size, at = String(box.computedStyleMap().get("min-" + size))) => /px$/.test(at) && Math.abs((size === "width" ? box.offsetWidth : box.offsetHeight) - parseFloat(at)) < 0.5;
    // And a box out of the layout held to both sides in pixels, in a box that is set (0294).
    const sided = (box, size, s = box.computedStyleMap()) => getComputedStyle(box).position === "absolute" && box.offsetParent?.closest("[data-dsc]") && (size === "width" ? ["left", "right"] : ["top", "bottom"]).every((side) => /px$/.test(String(s.get(side))));
    const set = (box, size) => ((said) => /px$/.test(said) || (said === "auto" && least(box, size)) || (said === "auto" && !box.hasAttribute("data-dsc") && sided(box, size) && set(box.offsetParent, size)) || (!box.hasAttribute("data-dsc") && (/%$/.test(said) || (said === "auto" && size === "width" && room(box, getComputedStyle(box), box.parentElement))) && set(box.parentElement, size)))(String(box.computedStyleMap().get(size)));
    if (style.position !== "absolute" || getComputedStyle(held).position !== "static")
      for (const [prop, size] of [["width", "width"], ["left", "width"], ["right", "width"], ["height", "height"], ["top", "height"], ["bottom", "height"]])
        if (/^(-?[\\d.]+%|(calc|clamp|min|max)\\(.*%.*\\))$/.test(styles[prop]) && (styles[prop] !== "100%" || prop !== size || (!which && prop === "width" && ((up) => /flex$/.test(up.display) && up.flexWrap !== "nowrap" && !up.flexDirection.startsWith("column"))(getComputedStyle(within))) || (!which && /^inline-/.test(style.display) && !within.hasAttribute("data-dsc") && /px$/.test(String(within.computedStyleMap().get(size))) && pushed(el, within))) && (styles[prop] !== "50%" || prop === size) && (set(style.position === "absolute" ? held : within, size) || styles[prop].startsWith("clamp(") && styles[prop].includes(", " + style.getPropertyValue(prop) + ","))) styles[prop] = style.getPropertyValue(prop);
    // A size of 100% less a length, out of the layout, with one side in pixels and the other auto, is held to both sides (0377).
    if (styles.position === "absolute") for (const [size, near, far] of [["width", "left", "right"], ["height", "top", "bottom"]]) ((m) => m && [[near, far], [far, near]].some(([one, other]) => /px$/.test(styles[one]) && styles[other] === "auto" && Object.assign(styles, { [other]: Math.round((Number(m[1].replace(/^\\+ /, "-").replace(/^- /, "")) - parseFloat(styles[one])) * 100) / 100 + "px", [size]: "auto" })))(/^calc\\(100% ([+-] [\\d.]+)px\\)$/.exec(styles[size]));
    // A side at 100% of a box that is not set, or at that and a length, is as far past the other side (0514): under a box as high as its words.
    if (styles.position === "absolute" && getComputedStyle(held).position !== "static") for (const [near, far, axis] of [["top", "bottom", 1], ["left", "right", 0]]) for (const [one, other] of [[near, far], [far, near]]) {
      const moved = [style.translate === "none" ? 0 : parseFloat(style.translate.split(" ")[axis]) || 0, Number(/^matrix\\((.*)\\)$/.exec(style.transform)?.[1].split(", ")[4 + axis] ?? 0)].some((by) => Math.abs(by) > 0.01);
      if (/^(100%|calc\\(100% [+-] [\\d.]+px\\))$/.test(styles[one]) && styles[other] === "auto" && !moved) Object.assign(styles, { [other]: style.getPropertyValue(other), [one]: "auto" });
    }
    // Room between items in percent, and shares of the room that are not even, are pixels in a box whose width is set (0518).
    if (!which) for (const gap of ["column-gap", "row-gap"]) if (/^[\\d.]+%$/.test(styles[gap]) && set(el, gap[0] === "c" ? "width" : "height")) styles[gap] = Math.round(parseFloat(styles[gap]) * (gap[0] === "c" ? el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) : el.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom))) / 100 + "px";
    if (!which && parseFloat(style.flexGrow) > 0 && !/^(absolute|fixed)$/.test(style.position)) ((up) => {
      // One that stands at its least or its largest size takes no share: a layer that fills is held by those too.
      const size = up.flexDirection.startsWith("column") ? "height" : "width", ends = (s) => ["min-", "max-"].some((end, i) => /[1-9].*px$/.test(s.getPropertyValue(end + size)) && (parseFloat(s[size]) - parseFloat(s.getPropertyValue(end + size))) * (i ? -1 : 1) < 0.01);
      const many = [...within.children].filter((one) => flows(one) && parseFloat(getComputedStyle(one).flexGrow) > 0 && !ends(getComputedStyle(one))).map((one) => one.getBoundingClientRect()[size]);
      if (/flex$/.test(up.display) && !ends(style) && Math.max(...many) - Math.min(...many) > 0.5 && set(within, size)) Object.assign(bordered(el, styles), { "dsc-share": styles["flex-grow"], [size]: el.getBoundingClientRect()[size] + "px", "flex-grow": "0", "flex-shrink": "0", "flex-basis": "auto", ["min-" + size]: "auto", ["max-" + size]: "none" });
    })(getComputedStyle(within));
    // As many columns as there is room for are the columns there are (0519).
    if (!which && /auto-(fit|fill)/.test(styles["grid-template-columns"])) ((all) => all.length && (styles["grid-template-columns"] = (/fr\\b/.test(styles["grid-template-columns"]) && Math.max(...all) - Math.min(...all) < 0.05 ? all.map(() => "1fr") : all.map((one) => one + "px")).join(" ")))(style.gridTemplateColumns.split(" ").map(parseFloat).filter((one) => one > 0));
    // A track that fits what is in it up to a length is as large as that, or the length (0519).
    if (!which && /fit-content\\(/.test(styles["grid-template-columns"])) ((parts, used) => parts.length === used.length && (styles["grid-template-columns"] = parts.map((one, i) => ((m) => (m ? (used[i] < Number(m[1]) - 0.01 ? "max-content" : m[1] + "px") : one))(/^fit-content\\(([\\d.]+)px\\)$/.exec(one))).join(" ")))(styles["grid-template-columns"].split(/\\s+(?![^(]*\\))/), style.gridTemplateColumns.split(" ").map(parseFloat));
    // Rows that share the room of a grid that is as high as they are have the height of the highest (0524): the grid is one of rows as high as what is in
    // them, and an item that is lower by itself has that height.
    const evens = (grid, s = getComputedStyle(grid)) => /grid$/.test(s.display) && String(grid.computedStyleMap().get("height")) === "auto" && /[\\d.]fr\\b/.test(String(grid.computedStyleMap().get("grid-auto-rows")) + " " + String(grid.computedStyleMap().get("grid-template-rows"))) && Math.abs(during(grid, "align-self:flex-start!important", () => grid.offsetHeight) - grid.offsetHeight) < 1;
    if (!which && evens(el)) Object.assign(styles, { "grid-auto-rows": "auto", "grid-template-rows": "none" });
    if (!which && el.parentElement && styles.height === "auto" && style.position !== "absolute" && evens(el.parentElement) && during(el.parentElement, "grid-auto-rows:auto!important;grid-template-rows:none!important", () => el.offsetHeight) < el.offsetHeight - 0.5) Object.assign(bordered(el, styles), { height: el.getBoundingClientRect().height + "px" });
    for (const prop of (!which && idle.get(el)) || []) if (!/^(none|auto|-?[\\d.]+px)$/.test(styles[prop])) Object.assign(styles, { "dsc-idle": (styles["dsc-idle"] ? styles["dsc-idle"] + ", " : "") + prop + " is " + styles[prop], [prop]: prop.startsWith("max") ? "none" : "auto" });
    // One in percent that holds the element to its size, in such a box, is that size.
    if (!which) for (const prop of ["min-width", "min-height", "max-width", "max-height"]) if (/%/.test(styles[prop]) && set(style.position === "absolute" ? held : within, prop.slice(4))) {
      // The percent of its box's room, which an item of a row need not stand at.
      const [box, size, [a, b]] = [style.position === "absolute" ? held : within, prop.slice(4), prop.endsWith("width") ? ["left", "right"] : ["top", "bottom"]], pad = style.position === "absolute" ? 0 : [a, b].reduce((sum, side) => sum + parseFloat(getComputedStyle(box).getPropertyValue("padding-" + side)), 0);
      styles[prop] = /^[\\d.]+%$/.test(styles[prop]) ? Math.round(parseFloat(styles[prop]) * ((size === "width" ? box.clientWidth : box.clientHeight) - pad)) / 100 + "px" : style.getPropertyValue(size);
    }
    // A decoration is drawn through everything inside the element that sets it, and is not inherited.
    // Not into a box that stands in the line, a float or what is out of the layout (0497).
    const shut = (s, up) => /^inline-/.test(s.display) || /^(absolute|fixed)$/.test(s.position) || (s.float !== "none" && !/(flex|grid)$/.test(getComputedStyle(up).display));
    for (let up = which ? el : el.parentElement, own = style; styles["text-decoration-line"] === "none" && up && !up.hasAttribute("data-dsc") && !shut(own, up); own = getComputedStyle(up), up = up.parentElement) if (line(up) !== "none") for (const one of ["line", "style", "color", "thickness"]) styles["text-decoration-" + one] = getComputedStyle(up).getPropertyValue("text-decoration-" + one);
    // How clear a filter makes an element is its opacity.
    if (HUES.test(styles.filter) && styles.filter.includes("opacity")) {
      Object.assign(styles, { opacity: String(Math.round([...styles.filter.matchAll(FADES)].reduce((sum, [, by]) => sum * Number(by), Number(styles.opacity)) * 1000) / 1000), filter: styles.filter.replace(FADES, "").trim() || "none" });
      if (styles.position === "static") styles.position = "relative";
    }
    const filters = filtersOn(el, which);
    if (filters) for (const prop of ["color", "-webkit-text-fill-color", "background-color", "background-image", "box-shadow", "outline-color", "text-decoration-color", ...SIDES.map((side) => "border-" + side + "-color")]) styles[prop] = hue(styles[prop], filters);
    // A picture under it is not told in other colors, nor is another component, and the filter stays named. What is placed in an element with a filter is placed against it (0395).
    const pictured = (one) => one.localName === "img" || [null, "::before", "::after"].some((end) => /url\\("data:(?!image\\/svg)/.test(getComputedStyle(one, end).backgroundImage)) || (one !== el && !!madeBy(one));
    if (filters && !/url\\(p/.test(styles["background-image"]) && (which || ![el, ...el.querySelectorAll("*")].some(pictured))) (styles.filter = "none"), styles.position === "static" && (styles.position = "relative");
    return styles;
  };
  const pictures = [];
  const keyOf = (data) => "p" + (pictures.includes(data) ? pictures.indexOf(data) : pictures.push(data) - 1);
  const seen = [];
  /** What a stylesheet puts before or after an element's content, as a child of it. Its text is its content when that is one piece of words; what stands after a slash there is said in place of them by a screen reader. */
  /** An element with nothing in it and one plain color that is cut to a polygon, as a drawing of that shape (0230). Its view is 100 wide, so it is the same drawing at every size. */
  /** The browser's own check box or radio button as Chrome draws it in its light look (0276). */
  const native = (el, [wide, high] = [el.offsetWidth, el.offsetHeight], w = Math.min(wide, high), h = w, off = el.disabled, on = el.checked, half = el.type === "checkbox" && el.indeterminate, f = (n) => Math.round(n * 100) / 100) => {
    const accent = getComputedStyle(el).accentColor, ink = accent === "auto" ? "#0075ff" : accent, [line, paper, mark] = ["#767676", "#ffffff", "#ffffff"];
    // One that is disabled is seen through (0571): a ring, what is in it and the mark, none over another's edge.
    const faint = (name, color, alpha) => ' ' + name + '="' + color + '" ' + name + '-opacity="' + alpha + '"';
    const stroke = '" stroke="' + mark + (off ? '" stroke-opacity="0.6' : "") + '" stroke-width="' + f(h * 0.16) + '"';
    const [ring, inner] = [faint("stroke", "#bebebe", 0.69), faint("fill", ...(el.type === "checkbox" && (on || half) ? ["#c5c5c5", 0.77] : ["#f5f5f5", 0.68]))];
    const disc = (by, paint) => '<circle cx="' + f(w / 2) + '" cy="' + f(h / 2) + '" r="' + f(by) + '"' + paint + "/>";
    const sheet = el.type === "radio" ? disc(w / 2 - 0.5, ' fill="none"' + ring) + disc(w / 2 - 1, inner) + (on ? disc(w * 0.3, faint("fill", "#767676", 0.3)) : "")
      : '<rect x="0.5" y="0.5" width="' + (w - 1) + '" height="' + (h - 1) + '" rx="1.5" fill="none"' + ring + '/><rect x="1" y="1" width="' + (w - 2) + '" height="' + (h - 2) + '" rx="1"' + inner + "/>";
    const body = off && (el.type === "radio" || !(on || half)) ? sheet : el.type === "radio" ? '<circle cx="' + f(w / 2) + '" cy="' + f(h / 2) + '" r="' + f(w / 2 - 0.5) + '" fill="' + paper + '" stroke="' + (on ? ink : line) + '"/>' + (on ? '<circle cx="' + f(w / 2) + '" cy="' + f(h / 2) + '" r="' + f(w * 0.3) + '" fill="' + ink + '"/>' : "")
      : on || half ? (off ? sheet : '<rect width="' + w + '" height="' + h + '" rx="2" fill="' + ink + '"/>') + (half ? '<path d="M' + f(w * 0.28) + " " + f(h / 2) + "H" + f(w * 0.72) + stroke + ' stroke-linecap="round"/>' : '<path d="M' + f(w * 0.2) + " " + f(h * 0.5) + "l" + f(w * 0.2) + " " + f(h * 0.2) + "L" + f(w * 0.8) + " " + f(h * 0.2) + '" fill="none' + stroke + "/>")
      : '<rect x="0.5" y="0.5" width="' + (w - 1) + '" height="' + (h - 1) + '" rx="1.5" fill="' + paper + '" stroke="' + line + '"/>';
    // A browser draws it square, in the middle of a box that is not.
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + wide + " " + high + '" width="' + wide + '" height="' + high + '" data-cut="native">' + (wide === high ? body : '<g transform="translate(' + f((wide - w) / 2) + " " + f((high - h) / 2) + ')">' + body + "</g>") + "</svg>";
  };
  const cutOf = (el, which, s = getComputedStyle(el, which)) => {
    if (window.dscCuts && !which && el.tagName === "INPUT" && /^(checkbox|radio)$/.test(el.type) && s.appearance === "auto" && el.offsetWidth > 0) return { svg: native(el) };
    // An empty round box with a solid border of one width, whose sides are not all one color, is that ring: a spinner (0295).
    const [b, tints, side] = [parseFloat(s.borderTopWidth), SIDES.map((one) => s.getPropertyValue("border-" + one + "-color")), (one) => SIDES.map((at) => s.getPropertyValue(one.replace("*", at)))];
    // A pseudo-element has no size of its own to ask: its border box is told by its styles (0311).
    const box = (one) => parseFloat(s.getPropertyValue(one)) + (s.boxSizing === "border-box" ? 0 : (one === "width" ? ["left", "right"] : ["top", "bottom"]).reduce((sum, at) => sum + parseFloat(s.getPropertyValue("border-" + at + "-width")) + parseFloat(s.getPropertyValue("padding-" + at)), 0));
    const [whole, high] = which ? [box("width"), box("height")] : [el.offsetWidth, el.offsetHeight], roundness = ["top-left", "top-right", "bottom-right", "bottom-left"].map((corner) => s.getPropertyValue("border-" + corner + "-radius"));
    if (window.dscCuts && (which || !el.firstChild) && b > 0 && whole > 0 && high === whole && new Set(tints).size > 1 && side("border-*-style").every((one) => one === "solid") && side("border-*-width").every((one) => parseFloat(one) === b)
      && side("padding-*").every((one) => one === "0px") && s.backgroundImage === "none" && roundness.every((one) => one === "50%" || parseFloat(one) >= whole / 2 - 0.01)) {
      const f = (n) => Math.round(n * 1000) / 1000, [c, r] = [whole / 2, (whole - b) / 2], at = (deg) => f(c + r * Math.cos((deg * Math.PI) / 180)) + " " + f(c + r * Math.sin((deg * Math.PI) / 180));
      const paint = (kind, tint, [, rgb, alpha] = /^rgba\\((\\d+, \\d+, \\d+), ([\\d.]+)\\)$/.exec(tint) ?? []) => kind + '="' + (rgb ? "rgb(" + rgb + ")" : tint) + '"' + (alpha ? " " + kind + '-opacity="' + alpha + '"' : "");
      const clear = (tint) => alphaOf(tint) === 0;
      const ground = clear(s.backgroundColor) ? "" : '<circle cx="' + f(c) + '" cy="' + f(c) + '" r="' + f(s.backgroundClip === "border-box" ? c : c - b) + '" ' + paint("fill", s.backgroundColor) + "/>";
      const arcs = tints.map((tint, i) => (clear(tint) ? "" : '<path d="M' + at(225 + 90 * i) + "A" + f(r) + " " + f(r) + " 0 0 1 " + at(315 + 90 * i) + '" fill="none" ' + paint("stroke", tint) + ' stroke-width="' + b + '"/>')).join("");
      return { svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + whole + " " + whole + '" width="' + whole + '" height="' + whole + '" data-cut="ring">' + ground + arcs + "</svg>" };
    }
    // An empty box with no room inside its borders, which are not all one color, is the triangles they meet in: an arrow (0513).
    const wide = SIDES.map((at) => parseFloat(s.getPropertyValue("border-" + at + "-width")));
    if (window.dscCuts && (which || !el.firstChild) && (whole - wide[1] - wide[3] < 0.01 || high - wide[0] - wide[2] < 0.01) && whole > 0 && high > 0 && new Set(tints.filter((_, i) => wide[i] > 0)).size > 1 && side("border-*-style").every((one, i) => one === "solid" || !wide[i]) && roundness.every((one) => parseFloat(one) === 0) && s.backgroundImage === "none") {
      const [outer, inner] = [[[0, 0], [whole, 0], [whole, high], [0, high]], [[wide[3], wide[0]], [whole - wide[1], wide[0]], [whole - wide[1], high - wide[2]], [wide[3], high - wide[2]]]], paint = (tint, [, rgb, alpha] = /^rgba\\((\\d+, \\d+, \\d+), ([\\d.]+)\\)$/.exec(tint) ?? []) => ' fill="' + (rgb ? "rgb(" + rgb + ")" : tint) + '"' + (alpha ? ' fill-opacity="' + alpha + '"' : "");
      return { svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + whole + " " + high + '" width="' + whole + '" height="' + high + '" data-cut="arrow">' + tints.map((tint, i) => (alphaOf(tint) === 0 || !wide[i] ? "" : '<path d="M' + [outer[i], outer[(i + 1) % 4], inner[(i + 1) % 4], inner[i]].map((point) => point.join(" ")).join("L") + 'Z"' + paint(tint) + "/>")).join("") + "</svg>" };
    }
    const [, rule, corners] = window.dscCuts ? /^polygon\\((?:(nonzero|evenodd), )?(.*)\\)$/.exec(s.clipPath) ?? [] : [];
    const [width, height] = [parseFloat(s.width), parseFloat(s.height)];
    const bare = s.backgroundImage === "none" && SIDES.every((side) => [s.getPropertyValue("border-" + side + "-width"), s.getPropertyValue("padding-" + side)].every((length) => length === "0px"));
    // One drawing written into the stylesheet as a mask, whole and in the middle, is that drawing in the box's color (0271).
    // A clear gradient beside it draws nothing (0380): each list of the mask is asked at the drawing's own place in it.
    const one = layersOf(s.maskImage).findIndex((layer) => !clearOf(layer)), at = (list) => layersOf(list)[one] ?? layersOf(list).at(-1);
    const [, base, data] = window.dscCuts && bare && s.clipPath === "none" && (at(s.maskSize) === "contain" || at(s.maskSize) === s.width + " " + s.height || (at(s.maskSize).replace(/ auto$/, "") === s.width && s.width === s.height)) && at(s.maskRepeat) === "no-repeat" && /^(50% 50%|center)$/.test(at(s.maskPosition)) ? /^url\\("data:image\\/svg\\+xml(;base64)?,(.*)"\\)$/.exec(drawsOnly(s.maskImage)) ?? [] : [];
    if (data !== undefined && s.width.endsWith("px") && width > 0 && height > 0) {
      const doc = new DOMParser().parseFromString(base ? atob(data) : decodeURIComponent(data.replace(/\\\\"/g, '"')), "image/svg+xml"), root = doc.documentElement;
      if (root.tagName !== "svg") return {};
      // One length is the width, and the height follows the drawing (0384): in a square box it is the box only where the drawing is no taller than wide.
      if (at(s.maskSize).replace(/ auto$/, "") === s.width && ((box) => box.length === 4 && box[3] > box[2] + 0.01)((root.getAttribute("viewBox") ?? "").split(/[\\s,]+/).map(Number))) return {};
      if (!root.getAttribute("viewBox")) root.setAttribute("viewBox", "0 0 " + parseFloat(root.getAttribute("width") ?? width) + " " + parseFloat(root.getAttribute("height") ?? height));
      for (const one of [root, ...root.querySelectorAll("*")]) for (const paint of ["fill", "stroke"]) if (one.getAttribute(paint) && one.getAttribute(paint) !== "none") one.setAttribute(paint, "currentColor");
      if (!root.getAttribute("fill")) root.setAttribute("fill", "currentColor");
      Object.entries({ width, height, "data-cut": "mask" }).forEach(([name, value]) => root.setAttribute(name, String(value)));
      return { svg: new XMLSerializer().serializeToString(root) };
    }
    const plain = bare && s.maskImage === "none";
    const points = (corners ?? "").split(", ").map((corner) => corner.split(" ").map((one, i) => (/^-?[\\d.]+(%|px)$/.test(one) ? Math.round((one.endsWith("%") ? (parseFloat(one) * (i ? height : width)) / 100 : parseFloat(one)) * (1e5 / width)) / 1000 : NaN)));
    if (!plain || !s.width.endsWith("px") || !(width > 0 && height > 0) || !points.every((point) => point.length === 2 && point.every((one) => !Number.isNaN(one)))) return {};
    return { svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 ' + Math.round((height * 1e5) / width) / 1000 + '" data-cut="clip-path" width="' + width + '" height="' + height + '"><path d="M' + points.map((point) => point.join(" ")).join("L") + 'Z" fill="currentColor"' + (rule === "evenodd" ? ' fill-rule="evenodd"' : "") + "/></svg>" };
  };
  const cut = new Set(), stands = [];
  // A color of a space other than sRGB is written into a drawing's markup as the red, green and blue it shows: Figma's import drew it black (0316).
  const dye = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const inked = (one) => (one.svg ? Object.assign(one, { svg: one.svg.replace(/<[^>]*>/g, (tag) => tag.replace(/ (fill|stroke|stop-color)="((?:color\\((?!srgb )|(?<![a-z])(?:lab|lch)\\()[^()]*\\))"/g, (all, prop, color) => {
    dye.clearRect(0, 0, 1, 1), (dye.fillStyle = color), dye.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = dye.getImageData(0, 0, 1, 1).data, alpha = prop !== "stop-color" && a < 255 && !tag.includes(" " + prop + "-opacity=");
    return " " + prop + '="rgb(' + r + ", " + g + ", " + b + ')"' + (alpha ? " " + prop + '-opacity="' + Math.round((a / 255) * 1000) / 1000 + '"' : "");
  })) }) : one);
  const asCut = (styles) => Object.assign(styles, { color: styles["background-color"], "background-color": "rgba(0, 0, 0, 0)", "background-clip": "border-box", "clip-path": "none" }, styles["mask-image"] ? { "mask-image": "none" } : {});
  const shape = (el, node, which) => ((own) => own.svg && (cut.add(Object.assign(node, own)), asCut(node.styles), /data-cut="(native|ring)"/.test(own.svg) && !which && Object.assign(node.styles, { width: el.offsetWidth + "px", height: el.offsetHeight + "px" }), /data-cut="(ring|arrow)"/.test(own.svg) && SIDES.forEach((one) => (node.styles["border-" + one + "-width"] = "0px")), own.svg.includes('data-cut="arrow"') && ((m) => Object.assign(node.styles, { width: m[1] + "px", height: m[2] + "px", "inline-size": m[1] + "px", "block-size": m[2] + "px", "box-sizing": "border-box" }))(/ width="([\\d.]+)" height="([\\d.]+)"/.exec(own.svg))))(inked(((own) => (own.svg ? Object.assign(own, { svg: hue(own.svg, filtersOn(el, which)) }) : own))(cutOf(el, which))));
  // One letter of an icon font is the outline of its glyph, in the text color, where the browser lays it out in its box (0312).
  const glyphOf = (el, which, text, s = getComputedStyle(el, which)) => {
    const code = text.codePointAt(0), font = text.length === 1 && code >= 0xe000 && code <= 0xf8ff && window.dscGlyphs?.get(s.fontFamily.split(",")[0].trim().replace(/^["']|["']$/g, "").toLowerCase()), one = font && font.glyph(code);
    if (!one || SIDES.some((side) => parseFloat(s.getPropertyValue("padding-" + side)) || parseFloat(s.getPropertyValue("border-" + side + "-width")))) return undefined;
    const k = parseFloat(s.fontSize) / font.upm, line = s.lineHeight === "normal" ? (font.asc + font.desc + font.gap) * k : parseFloat(s.lineHeight), boxed = s.display !== "inline";
    const [w, h] = [boxed && s.width.endsWith("px") ? parseFloat(s.width) : one.advance * k, boxed && s.height.endsWith("px") ? parseFloat(s.height) : line];
    const x = /center/.test(s.textAlign) ? (w - one.advance * k) / 2 : /right|end/.test(s.textAlign) ? w - one.advance * k : 0, base = (line - (font.asc + font.desc) * k) / 2 + font.asc * k;
    const f = (n) => Math.round(n * 1000) / 1000, at = ([px, py]) => f(x + px * k) + " " + f(base - py * k), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 1];
    const d = one.contours.filter((points) => points.length).map((points) => {
      const first = points.findIndex((q) => q[2]), ring = first < 0 ? points : [...points.slice(first), ...points.slice(0, first)], start = first < 0 ? mid(points[points.length - 1], points[0]) : ring[0];
      let out = "M" + at(start), ctrl;
      for (const q of [...ring.slice(first < 0 ? 0 : 1), start]) [out, ctrl] = [out + (q[2] ? (ctrl ? "Q" + at(ctrl) + " " : "L") + at(q) : ctrl ? "Q" + at(ctrl) + " " + at(mid(ctrl, q)) : ""), q[2] ? undefined : q];
      return out + "Z";
    }).join("");
    return { svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + f(w) + " " + f(h) + '" width="' + f(w) + '" height="' + f(h) + '" data-cut="glyph"><path d="' + d + '" fill="currentColor"/></svg>', width: f(w) + "px", height: f(h) + "px" };
  };
  /**
   * What the counters stand at where a stylesheet writes one (0521), as CSS counts: one lives in the element that resets it, in what is in that and in what comes after it
   * beside it, and what is not displayed counts nothing. Undefined for a value with anything else in it, or a way to write numbers that is not here.
   */
  const counts = new Map();
  const numeral = (n, how) => (how === undefined || how === "decimal" ? String(n) : how === "decimal-leading-zero" ? String(n).padStart(2, "0") : /^(lower|upper)-(alpha|latin)$/.test(how) && n > 0 ? ((text) => (how[0] === "u" ? text.toUpperCase() : text))(((at) => { let out = ""; for (; at > 0; at = Math.floor((at - 1) / 26)) out = String.fromCharCode(97 + ((at - 1) % 26)) + out; return out; })(n)) : undefined);
  const tally = (el, owner, all) => {
    const step = (which, home, s = getComputedStyle(el, which)) => {
      if (s.display === "none" || (which && /^(none|normal)$/.test(s.content))) return false;
      const pairs = (text) => [...text.matchAll(/([\\w-]+) (-?\\d+)/g)].map(([, name, n]) => [name, Number(n)]), own = (name) => all.get(name) ?? all.set(name, []).get(name);
      for (const [name, n] of pairs(s.counterReset)) [own(name).at(-1)?.home === home && own(name).pop(), own(name).push({ home, n })];
      for (const [name, n] of pairs(s.counterIncrement)) [own(name).length || own(name).push({ home, n: 0 }), (own(name).at(-1).n += n)];
      for (const [name, n] of pairs(s.counterSet)) [own(name).length || own(name).push({ home, n: 0 }), (own(name).at(-1).n = n)];
      if (!which || !/counters?\\(/.test(s.content)) return true;
      const parts = [...s.content.matchAll(/"((?:[^"\\\\]|\\\\.)*)"|counter\\(([\\w-]+)(?:, ([\\w-]+))?\\)|counters\\(([\\w-]+), "((?:[^"\\\\]|\\\\.)*)"(?:, ([\\w-]+))?\\)/g)];
      const text = parts.map(([, words, one, how, many, between, each]) => (words !== undefined ? words.replace(/\\\\(.)/g, "$1") : one ? numeral(own(one).at(-1)?.n ?? 0, how) : own(many).map((at) => numeral(at.n, each)).join(between)));
      if (parts.map(([whole]) => whole).join(" ") === s.content && !text.includes(undefined)) counts.set(el, { ...counts.get(el), [which]: text.join("") });
      return true;
    };
    if (!step(undefined, owner)) return;
    step("::before", el);
    for (const child of el.children) tally(child, el, all);
    step("::after", el);
    for (const list of all.values()) while (list.at(-1)?.home === el) list.pop();
  };
  for (const host of document.querySelectorAll("[data-dsc]")) for (const el of host.children) tally(el, host, new Map());
  const added = (el, which) => {
    const counted = counts.get(el)?.[which], content = counted === undefined ? getComputedStyle(el, which).content : JSON.stringify(counted);
    // Nothing but white space in the line is no part (0143): it has no box and no words, and the room it takes is told with the words beside it.
    if (content === "none" || content === "normal" || (/^"\\s+"$/.test(content) && getComputedStyle(el, which).display === "inline")) return [];
    const words = /^"((?:[^"\\\\]|\\\\.)*)"(?: \\/ .*)?$/.exec(content);
    const node = { tag: which, classes: [], text: words ? words[1].replace(/\\\\(.)/g, "$1") : "", styles: Object.assign(read(el, which), counted === undefined ? {} : { content }), marked: {}, children: [] };
    const glyph = window.dscCuts && node.text && glyphOf(el, which, node.text);
    if (glyph) Object.assign(node, { text: "", svg: glyph.svg }, { styles: Object.assign(node.styles, { width: glyph.width, height: glyph.height }) });
    else if (node.text === "") shape(el, node, which);
    // A picture its background shows once, wholly inside it, is a drawing or a fill of its own, as an element's is (0380).
    const [s, img] = [getComputedStyle(el, which), window.dscPictures?.get(drawsOnly(getComputedStyle(el, which).backgroundImage))];
    const edge = (side) => parseFloat(s["border" + side + "Width"]);
    const inner = [["width", "Left", "Right"], ["height", "Top", "Bottom"]].map(([size, a, b]) => parseFloat(s[size]) - (s.boxSizing === "border-box" ? edge(a) + edge(b) : -parseFloat(s["padding" + a]) - parseFloat(s["padding" + b])));
    const where = img?.naturalWidth && !node.svg && s.backgroundRepeat === "no-repeat" && s.backgroundOrigin === "padding-box" && inner.every((length) => length > 0) && placedIn(s, img, inner);
    if (where && where.at.every((from, i) => from >= 0 && from + where.size[i] <= inner[i] + 0.01)) node.children.push(pictureOf(img, s, where.at, where.size, node.styles, filtersOn(el, which)));
    if (!node.svg) within(s, node, inner);
    seen.push([el, node, which]);
    return [node];
  };
  /**
   * The room white space takes in the line before a child element, and before the element's own words when they are one piece (\`words\`: its text nodes).
   * A text that hugs in Figma drops a space at its end, so the room cannot ride with the words. One rule, wherever the white space lies: in the
   * element's own text, between two of its text nodes, or at the edge of an inline child's words. There is room where the layout shows some between
   * where one part's words end and the next part's begin, margins left out. It is as wide as a space is where that white space lies, asked of the
   * layout too: a space put into that element, out of its flow, takes its font with every property of it. So no font has to be named, and the answer
   * does not depend on where in the line the parts happen to stand. A width that is no width is handed on as -1: the room could not be measured.
   */
  const leads = (el, words) => {
    const out = new Map();
    if (/flex|grid/.test(getComputedStyle(el).display)) return out;
    /** Where words begin and end in the line: from the first letter of the first text node to the last letter of the last. */
    const inked = (texts) => {
      const [range, first, last] = [document.createRange(), texts[0], texts[texts.length - 1]];
      range.setStart(first, first.data.length - first.data.replace(FRONT, "").length);
      range.setEnd(last, last.data.replace(BACK, "").length);
      return [range.getBoundingClientRect().left, range.getBoundingClientRect().right];
    };
    const inline = (piece) => piece !== words && getComputedStyle(piece).display === "inline";
    const wide = (host) => {
      const probe = host.appendChild(document.createElement("dsc-space"));
      probe.style.cssText = "all: unset; position: absolute; visibility: hidden; white-space: pre;";
      probe.textContent = " ";
      const measured = Math.round(parseFloat(getComputedStyle(probe).width) * 100) / 100;
      probe.remove();
      return measured > 0 ? measured : -1;
    };
    const edges = (piece) => {
      if (piece === words) return inked(words);
      const [box, style, texts] = [piece.getBoundingClientRect(), getComputedStyle(piece), []];
      const walker = document.createTreeWalker(piece, NodeFilter.SHOW_TEXT);
      // Words stand in the line where everything that holds them, up to the piece, takes room there.
      const lined = (text) => {
        for (let up = text.parentElement; up !== piece; up = up.parentElement) if (!roomy(up)) return false;
        return true;
      };
      for (let node; inline(piece) && (node = walker.nextNode()); ) if (bare(node.data) !== "" && lined(node)) texts.push(node);
      const [left, right] = [box.left + parseFloat(style.paddingLeft) + parseFloat(style.borderLeftWidth), box.right - parseFloat(style.paddingRight) - parseFloat(style.borderRightWidth)];
      // White space at an edge of an inline child's words lies in the child's box. The room it takes is between the two parts all the same.
      const [from, to] = texts.length ? inked(texts) : [left, right];
      return [box.left - parseFloat(style.marginLeft) + Math.max(0, from - left), box.right + parseFloat(style.marginRight) - Math.max(0, right - to)];
    };
    let [before, space] = [undefined, false];
    for (const node of el.childNodes) {
      const here = node.nodeType === 3 ? (words && node === words[0] ? words : undefined) : roomy(node) ? node : undefined;
      if (node.nodeType === 3 && FRONT.test(node.data) && (here || bare(node.data) === "")) space = true;
      // Where the white space between the two parts' words lies: a run of it shows as its first space. At the end of the child before, else in
      // the element's own text, else at the start of the child after. Nowhere: there is no room to count.
      // White space is at the edge of a child only where the last or first thing in it, however deep in the line, is text: an icon after
      // the space is the edge, and no room.
      // What takes no room is passed over on the way to it: an element that is not displayed, is out of the flow, or is empty.
      const edge = (piece, side) => {
        let node = piece[side];
        while (node && !roomy(node)) node = node[side === "lastChild" ? "previousSibling" : "nextSibling"];
        return node?.nodeType === 1 && inline(node) && node[side] ? edge(node, side) : node;
      };
      // So is white space a stylesheet puts at that edge of the child (0143).
      const put = (piece, side) => /^"(.*)"$/.exec(getComputedStyle(piece, side === "lastChild" ? "::after" : "::before").content)?.[1] ?? "";
      const edged = (piece, side, at) => inline(piece) && ((edge(piece, side)?.nodeType === 3 && at.test(edge(piece, side).data)) || at.test(put(piece, side)));
      const lies = !here || !before ? undefined : edged(before, "lastChild", BACK) ? before : space ? el : edged(here, "firstChild", FRONT) ? here : undefined;
      // The room before the element's own words is kept under the element itself.
      if (lies && edges(here)[0] - edges(before)[1] > 0.5) out.set(here === words ? el : here, wide(lies));
      if (here) [before, space] = [here, false];
      if (node.nodeType === 3 && words && node === words[words.length - 1] && BACK.test(node.data)) space = true;
    }
    return out;
  };
  /** An element's own words, and where they stand among its child elements: in one piece, or with elements between them. */
  const wordsOf = (el) => {
    const kids = [...el.childNodes].filter((node) => node.nodeType === 1 || (node.nodeType === 3 && bare(node.data) !== ""));
    const texts = kids.filter((node) => node.nodeType === 3);
    return { kids, texts, pieces: texts.filter((node, i) => i === 0 || kids.indexOf(node) !== kids.indexOf(texts[i - 1]) + 1).length };
  };
  // Where two pieces stand is asked of the page with every transform switched off, once for all elements: what is measured is the layout.
  // A crop by empty blocks around one drawing, standing over its middle, stands for the drawing (0340): its scaffold is taken off.
  const unframed = document.head.appendChild(document.createElement("style"));
  unframed.textContent = "[data-dsc-unframed]::before,[data-dsc-unframed]::after{content:none!important}";
  for (const el of document.querySelectorAll("[data-dsc] *")) if (framed(el)) {
    for (const prop of ["padding-top", "padding-bottom", "padding-left", "padding-right"]) el.style.setProperty(prop, "0px", "important");
    for (const prop of ["transform", "translate"]) el.style.setProperty(prop, "none", "important");
    el.setAttribute("data-dsc-unframed", "");
    const drawing = el.querySelector("svg");
    for (const side of SIDES) drawing.style.setProperty("margin-" + side, "0px", "important");
    drawing.style.setProperty("display", "block", "important");
  }
  // A crop by empty blocks is told with its shift, which only puts its words back where its box is laid out: past that, the box is measured where it is laid out.
  for (const el of document.querySelectorAll("[data-dsc] *")) if (capped(el) && getComputedStyle(el, "::before").display === "block") for (const prop of ["transform", "translate"]) el.style.setProperty(prop, "none", "important");
  const tell = (el, told) => Object.entries(told).forEach(([name, value]) => el.style.setProperty(name, value, "important"));
  // What is drawn smaller or larger with what is in it (the label that floats over a field) is told at the size it is seen at (0459): every length in it, and where it
  // stands by its sides, or in the flow by its margins. Kept where nothing moves. Not the component's own element, whose press would lose its tokens.
  for (const el of document.querySelectorAll("[data-dsc] * > *")) {
    const s = getComputedStyle(el), m = /^matrix\\(([^,]+), 0, 0, ([^,]+), [^)]+\\)$/.exec(s.transform === "none" && /^[\\d.]+$/.test(s.scale) ? "matrix(" + s.scale + ", 0, 0, " + s.scale + ", 0, 0)" : s.scale === "none" ? s.transform : ""), k = Number(m?.[1]);
    const all = [el, ...el.querySelectorAll("*")].filter((one) => !one.parentElement.closest("svg"));
    if (!(k > 0) || Math.abs(k - Number(m[2])) > 0.0001 || Math.abs(k - 1) < 0.001 || s.rotate !== "none" || !el.childNodes.length || el.closest("svg") || all.some((one) => ["::before", "::after"].some((end) => !/^(none|normal)$/.test(getComputedStyle(one, end).content)))) continue;
    const near = (one) => ((r) => [r.left, r.top, r.right, r.bottom])(one.getBoundingClientRect()), mount = [...el.closest("[data-dsc]").querySelectorAll("*")], before = mount.map(near), was = all.map((one) => one.getAttribute("style"));
    const scaled = (text) => text.replace(/-?[\\d.]+px/g, (one) => Math.round(parseFloat(one) * k * 1000) / 1000 + "px");
    const told = all.map((one, i) => Object.fromEntries(${JSON.stringify(SCALES)}.filter((prop) => i || !/^(margin|top|right|bottom|left)/.test(prop)).flatMap((prop) => ((said) => (/[1-9]\\d*(\\.\\d+)?px/.test(said) ? [[prop, scaled(said)]] : []))(one.computedStyleMap().getAll(prop).map(String).join(" ")))));
    const [flat, lies, by] = [(tell(el, { transform: "none", scale: "none" }), near(el)), /^(absolute|fixed)$/.test(s.position), before[mount.indexOf(el)]];
    all.forEach((one, i) => tell(one, told[i]));
    const px = (side) => parseFloat(getComputedStyle(el).getPropertyValue(side)) || 0;
    if (lies) for (const [side, k, back] of [[String(el.computedStyleMap().get("left")) === "auto" && String(el.computedStyleMap().get("right")) !== "auto" ? "right" : "left", 0, 2], [String(el.computedStyleMap().get("top")) === "auto" && String(el.computedStyleMap().get("bottom")) !== "auto" ? "bottom" : "top", 1, 3]]) tell(el, { [side]: Math.round((px(side) + (/right|bottom/.test(side) ? near(el)[back] - by[back] : by[k] - near(el)[k])) * 100) / 100 + "px" });
    else tell(el, Object.fromEntries([["left", by[0] - flat[0]], ["top", by[1] - flat[1]], ["right", flat[2] - by[2]], ["bottom", flat[3] - by[3]]].map(([side, room]) => ["margin-" + side, Math.round((px("margin-" + side) + room) * 100) / 100 + "px"]).concat(s.position === "static" ? [["position", "relative"]] : [])));
    if (!mount.every((one, i) => near(one).every((at, j) => Math.abs(at - before[i][j]) <= 0.5))) all.forEach((one, i) => (was[i] === null ? one.removeAttribute("style") : one.setAttribute("style", was[i])));
  }
  const flat = document.head.appendChild(document.createElement("style"));
  flat.textContent = "[data-dsc] *,[data-dsc] *::before,[data-dsc] *::after{transform:none!important;rotate:none!important;scale:none!important;translate:none!important}";
  // A line of boxes and words in more than one alignment, standing as a row in its middle would, is that row (0342): tried, and kept where nothing moves.
  for (const el of document.querySelectorAll("[data-dsc] *")) {
    const s = getComputedStyle(el), kids = [...el.children].filter(flows), va = (one) => getComputedStyle(one).verticalAlign;
    const raised = (one, t = getComputedStyle(one)) => t.position === "relative" && [t.top, t.bottom].some((side) => side !== "auto" && parseFloat(side) !== 0);
    const way = s.display === "inline" && el.tagName === "BUTTON" ? "inline-block" : s.display;
    const own = wordsOf(el);
    if (el.closest("svg") || !/^(block|inline-block|flow-root|inline)$/.test(way) || own.pieces > 1 || kids.length + own.pieces < 2) continue;
    if (!kids.every((one) => /^inline(-block|-flex|-grid)?$/.test(getComputedStyle(one).display))) continue;
    if (!kids.some((one) => va(one) !== "baseline" || raised(one)) || kids.every((one) => va(one) === "middle" && !raised(one))) continue;
    // Words are held by their own edges: as an item of the row their element is as high as their line.
    const worded = [el, ...kids].map((one) => getComputedStyle(one).display === "inline" && !/^(svg|img|canvas|video)$/i.test(one.tagName)), line = own.kids.filter((one) => kids.includes(one) || one === own.texts[0]);
    const ranged = (one, text = one.nodeType === 3 ? one.data : "") => ((range) => [text ? (range.setStart(one, text.length - text.trimStart().length), range.setEnd(one, text.trimEnd().length)) : range.selectNodeContents(one), range.getBoundingClientRect()][1])(document.createRange());
    const edges = (one) => ((r) => [r.left, r.top, r.right, r.bottom])(one.nodeType === 3 || worded[[el, ...kids].indexOf(one)] ? ranged(one) : one.getBoundingClientRect());
    const all = [...(way === "inline" ? [el.parentElement] : [el]), ...line], before = all.map(edges), was = [el, ...kids].map((one) => one.getAttribute("style"));
    const along = /center/.test(s.textAlign) ? "center" : /right|end/.test(s.textAlign) ? "flex-end" : "normal", still = (near) => all.every((one, i) => edges(one).every((at, k) => Math.abs(at - before[i][k]) <= near));
    const row = (align) => {
      tell(el, { display: way === "block" || way === "flow-root" ? "flex" : "inline-flex", "flex-direction": "row", "flex-wrap": "nowrap", "align-items": align, "justify-content": along });
      for (const one of kids.filter((kid) => raised(kid))) tell(one, { top: "auto", bottom: "auto" });
    };
    const undo = () => [el, ...kids].forEach((one, i) => (was[i] === null ? one.removeAttribute("style") : one.setAttribute("style", was[i])));
    if (way !== "inline" && !own.pieces && !kids.some((one) => /top|bottom/.test(va(one)))) if ((row("center"), still(0.5))) continue; else undo();
    // Or at its start, each box at the place it has in its line (0457): that much more margin above it and before it, and under the lowest as much as the line keeps there.
    row("flex-start");
    const px = (one, side) => parseFloat(getComputedStyle(one).getPropertyValue("margin-" + side)) || 0, by = (one, k) => before[all.indexOf(one)][k] - edges(one)[k], more = (one, side, length) => Math.abs(length) > 0.01 && tell(one, { ["margin-" + side]: Math.round((px(one, side) + length) * 100) / 100 + "px" });
    for (const [i, one] of line.entries()) if (kids.includes(one)) more(one, "left", by(one, 0)), more(one, "top", by(one, 1)); else if (kids.includes(line[i - 1])) more(line[i - 1], "right", by(one, 0));
    if (way !== "inline") ((lowest) => more(lowest, "bottom", by(el, 3)))(kids.reduce((low, one) => (edges(one)[3] + px(one, "bottom") > edges(low)[3] + px(low, "bottom") ? one : low)));
    if (!still(0.1)) if (way !== "inline" || !["top", "middle", "bottom"].some((at) => (tell(el, { "vertical-align": at }), still(0.1)))) undo();
  }
  // A table is a column of rows, each a row of cells as wide as they are laid out (0414), and so is a grid whose rows take its columns
  // (subgrid): told so, and kept where nothing moves.
  const roleOf = (el, s = getComputedStyle(el)) => ({ "table": "table", "inline-table": "table", "table-row": "row", "table-cell": "cell", "table-caption": "caption", "table-column": "none", "table-column-group": "none" })[s.display]
    ?? (/^table-/.test(s.display) ? "rows" : s.display === "grid" && s.gridTemplateColumns.startsWith("subgrid") ? ([...el.children].filter(flows).some((one) => roleOf(one)) ? "rows" : "row") : undefined);
  for (const top of document.querySelectorAll("[data-dsc] *")) {
    const s = getComputedStyle(top), kids = [...top.children].filter(flows), lined = s.display === "grid" && !roleOf(top) && kids.length > 0 && kids.every((one) => /^rows?$/.test(roleOf(one)));
    if (!lined && (!roleOf(top) || /none|caption/.test(roleOf(top)) || s.display === "grid" || /table|row/.test(roleOf(top.parentElement)))) continue;
    const found = [], collect = (el, role) => (found.push([el, role]), /table|row/.test(role) && [...el.children].filter(flows).forEach((one) => collect(one, role === "row" ? "cell" : (roleOf(one) ?? "other"))));
    collect(top, lined ? "table" : roleOf(top));
    if (found.some(([, role]) => role === "other")) continue;
    const words = (el) => ((range) => [range.selectNodeContents(el), range.getBoundingClientRect()][1])(document.createRange()).top;
    const edges = (el) => ((r) => [r.left, r.top, r.right, r.bottom])(el.getBoundingClientRect()), wide = (el, side) => parseFloat(getComputedStyle(el).getPropertyValue("border-" + side + "-width"));
    const all = [top, ...top.querySelectorAll("*")].filter((el) => getComputedStyle(el).display !== "none" && !found.some(([one, role]) => role === "none" && one.contains(el)));
    const [was, before, high] = [all.map((el) => el.getAttribute("style")), all.map(edges), new Map(found.map(([el]) => [el, words(el)]))];
    const merged = !lined && s.borderCollapse === "collapse", [across, down] = merged ? ["0px", "0px"] : [s.borderSpacing.split(" ")[0], s.borderSpacing.split(" ").at(-1)];
    const zero = (what) => Object.fromEntries(SIDES.map((side) => [what.replace("*", side), "0px"]));
    // A table that holds its cells with no row between them is that row.
    const inRow = (el, role) => role === "row" || (role === "table" && [...el.children].filter(flows).every((one) => roleOf(one) === "cell"));
    const rows = found.filter(([el, role]) => inRow(el, role)).map(([el]) => [...el.children].filter(flows));
    // Where borders collapse, one that two cells share is drawn once: by the cell above it and the one before it. One of a row's own gives way to its cells'.
    const shared = !merged ? [] : [...rows.flatMap((row, i) => row.flatMap((el, j) => [...(i && rows[i - 1].some((up) => wide(up, "bottom"))  ? [[el, "top"]] : []), ...(j && wide(row[j - 1], "right") ? [[el, "left"]] : [])])),
      ...found.filter(([, role]) => /table|row/.test(role)).flatMap(([el]) => SIDES.filter((side) => rows.flat().some((cell) => el.contains(cell) && wide(cell, side))).map((side) => [el, side]))];
    const told = found.map(([el, role]) => {
      const own = getComputedStyle(el), loose = el === top && !lined && String(el.computedStyleMap().get("width")) === "auto" ? { width: "fit-content" } : {};
      if (role === "none") return [el, { display: "none" }];
      if (role === "caption") return [el, { display: "block" }];
      if (role === "cell") return [el, { ...(own.display === "table-cell" ? { display: "block", height: "auto", ...zero("margin-*") } : {}), ...(el === top ? loose : rows.some((row) => row.length === 1 && row[0] === el) ? { width: "auto", flex: "1 1 0" } : { width: el.getBoundingClientRect().width + "px", "box-sizing": "border-box", "max-width": "none", flex: "none" }) }];
      const gap = lined ? {} : { "column-gap": across, "row-gap": down };
      const bare = lined || role === "table" ? {} : { ...zero("margin-*"), ...zero("padding-*"), ...(merged ? {} : zero("border-*-width")), height: "auto", ...(el === top ? loose : { width: "auto" }) };
      const room = lined || role !== "table" ? {} : { ...loose, ...Object.fromEntries(SIDES.map((side, k) => ["padding-" + side, (merged ? 0 : parseFloat(own.getPropertyValue("padding-" + side)) + parseFloat(k % 2 ? across : down)) + "px"])) };
      return [el, { display: own.display === "inline-table" ? "inline-flex" : "flex", "flex-direction": inRow(el, role) ? "row" : "column", "flex-wrap": "nowrap", "align-items": "stretch", "justify-content": "normal", ...gap, ...bare, ...room }];
    });
    const heights = new Map(found.map(([el]) => [el, el.getBoundingClientRect().height]));
    told.forEach(([el, how]) => tell(el, how));
    shared.forEach(([el, side]) => tell(el, { ["border-" + side + "-width"]: "0px" }));
    for (const [el, role] of found) if ((role === "row" || el === top) && role !== "none" && heights.get(el) - el.getBoundingClientRect().height > 0.5) tell(el, { height: heights.get(el) + "px", "box-sizing": "border-box" });
    // What a cell places in its middle or at its foot is one thing there: a word or a box.
    for (const [el, role] of found) if (role === "cell" && Math.abs(words(el) - high.get(el)) > 0.5 && [...el.childNodes].filter((one) => one.nodeType === 1 || one.data?.trim()).length === 1) tell(el, { display: "flex", "flex-direction": "column", "justify-content": getComputedStyle(el).verticalAlign === "bottom" ? "flex-end" : "center" });
    if (!all.every((el, i) => edges(el).every((at, k) => Math.abs(at - before[i][k]) <= (merged ? 1 : 0.5)))) all.forEach((el, i) => (was[i] === null ? el.removeAttribute("style") : el.setAttribute("style", was[i])));
    else for (const [el, role] of found) if (role === "none") el.remove();
  }
  // A fieldset's legend stands above its content, which is laid out apart from it, and the fieldset's border and ground begin at the legend's middle (0501): they are told
  // off it, for a box of their own there, and the padding above its content as the legend's margin. Kept where nothing moves. \`frames\`: its styles before, and where they begin.
  const legendOf = (el) => (el.localName === "fieldset" ? [...el.children].find((one) => one.localName === "legend" && flows(one) && getComputedStyle(one).float === "none" && getComputedStyle(one).display !== "contents") : undefined);
  const [frames, PAINT] = [new Map(), ["background-color", "background-image", "background-size", "background-position", "background-repeat", "background-blend-mode", "background-clip", "background-origin", "box-shadow", ...SIDES.flatMap((side) => ["width", "style", "color"].map((one) => "border-" + side + "-" + one)), ...["top-left", "top-right", "bottom-right", "bottom-left"].map((at) => "border-" + at + "-radius")]];
  for (const el of document.querySelectorAll("[data-dsc] fieldset")) {
    const legend = legendOf(el), s = getComputedStyle(el), px = (side) => parseFloat(s.getPropertyValue(side)) || 0;
    if (!legend) continue;
    const near = (one) => ((r) => [r.left, r.top, r.right, r.bottom])(one.getBoundingClientRect()), mount = [...el.closest("[data-dsc]").querySelectorAll("*")], before = mount.map(near), was = [el, legend].map((one) => one.getAttribute("style"));
    const painted = SIDES.some((side) => px("border-" + side + "-width") > 0) || alphaOf(s.backgroundColor) > 0 || s.backgroundImage !== "none" || s.boxShadow !== "none", lower = Math.round(Math.max(0, legend.offsetHeight - px("border-top-width")) / 2);
    const gap = px("border-top-width") > 0 && s.borderTopStyle !== "none" && alphaOf(s.borderTopColor) > 0 && legend.getBoundingClientRect().width > 0.5;
    const padded = !/(flex|grid)$/.test(s.display) && px("padding-top") > 0, foot = parseFloat(getComputedStyle(legend).marginBottom) + px("padding-top") + "px";
    if (window.dscClips && painted && lower > 0) {
      frames.set(el, { was: was[0], lower, gap });
      tell(el, { ...Object.fromEntries(["left", "right", "bottom"].flatMap((side) => (px("border-" + side + "-width") > 0 ? [["padding-" + side, px("padding-" + side) + px("border-" + side + "-width") + "px"]] : []))), ...Object.fromEntries(SIDES.map((side) => ["border-" + side + "-width", "0px"])), background: "none", "box-shadow": "none", ...(s.overflow === "visible" ? { "border-radius": "0px" } : {}) });
    }
    if (padded) tell(el, { "padding-top": "0px" });
    tell(legend, { ...(String(legend.computedStyleMap().get("width")) === "auto" ? { width: "fit-content" } : {}), "margin-top": "0px", ...(padded ? { "margin-bottom": foot } : {}) });
    if (mount.every((one, i) => near(one).every((at, k) => Math.abs(at - before[i][k]) < 0.05))) continue;
    frames.delete(el);
    [el, legend].forEach((one, i) => (was[i] === null ? one.removeAttribute("style") : one.setAttribute("style", was[i])));
  }
  /** The border and the ground of such a fieldset, as its own styles have them. */
  const paintOf = (el, now = el.getAttribute("style"), was = frames.get(el).was) => {
    was === null ? el.removeAttribute("style") : el.setAttribute("style", was);
    const styles = read(el);
    el.setAttribute("style", now);
    return Object.fromEntries(PAINT.map((prop) => [prop, styles[prop]]));
  };
  // One that is a flex box or a grid is that for its content alone.
  const besideLegend = (el) => ((legend) => (legend && window.dscBoxed && /(flex|grid)$/.test(getComputedStyle(el).display) && [...el.children].some((one) => one !== legend && flows(one)) ? legend : undefined))(legendOf(el));
  const [HELD, STACK] = [["display", "flex-direction", "flex-wrap", "justify-content", "align-items", "align-content", "justify-items", "column-gap", "row-gap", "grid-template-columns", "grid-template-rows", "grid-template-areas", "grid-auto-flow", "grid-auto-columns", "grid-auto-rows", "padding-top"],
    { "flex-direction": "column", "flex-wrap": "nowrap", "justify-content": "normal", "align-items": "normal", "align-content": "normal", "justify-items": "normal", "column-gap": "normal", "row-gap": "normal", "grid-template-columns": "none", "grid-template-rows": "none", "grid-template-areas": "none", "padding-top": "0px" }], contents = [];
  // An item held to the middle or to one end across its box by margins that take the room there stands there by its own alignment (0458).
  for (const el of document.querySelectorAll("[data-dsc] * > *")) {
    const up = getComputedStyle(el.parentElement), wide = /flex$/.test(up.display) ? /^column/.test(up.flexDirection) : /grid$/.test(up.display) ? undefined : null;
    if (wide === null || !flows(el) || el.closest("svg") !== null && el.tagName !== "svg") continue;
    const was = el.getAttribute("style"), at = el.getBoundingClientRect();
    for (const [axis, near, far] of [["align-self", "top", "bottom"], ["justify-self", "left", "right"]]) {
      const [a, b] = [near, far].map((side) => String(el.computedStyleMap().get("margin-" + side)) === "auto");
      if ((a || b) && (wide === undefined || wide === (near === "left"))) tell(el, { [wide === undefined ? axis : "align-self"]: a && b ? "center" : a ? "flex-end" : "flex-start", ...(a ? { ["margin-" + near]: "0px" } : {}), ...(b ? { ["margin-" + far]: "0px" } : {}) });
    }
    const now = el.getBoundingClientRect();
    if (["left", "top", "width", "height"].some((one) => Math.abs(now[one] - at[one]) > 0.05)) was === null ? el.removeAttribute("style") : el.setAttribute("style", was);
  }
  // Before anything is measured: a grid placed by lines is told its areas (0321).
  for (const grid of document.querySelectorAll("[data-dsc] *")) lineAreas(grid);
  const laid = [...document.querySelectorAll("[data-dsc] *")].filter((el) => !el.closest("svg"));
  // A least or a largest size that is no length in pixels (a percent, the size of what is in it) limits nothing where nothing moves without it (0421).
  const limits = new Map();
  for (const el of [...laid, ...document.querySelectorAll("[data-dsc] :not(svg) > svg")]) for (const prop of ["min-width", "min-height", "max-width", "max-height"])
    if (!/^(none|auto|-?[\\d.]+px)$/.test(String(el.computedStyleMap().get(prop)))) limits.set(el.closest("[data-dsc]"), [...(limits.get(el.closest("[data-dsc]")) ?? []), [el, prop, el.style.getPropertyValue(prop), el.style.getPropertyPriority(prop)]]);
  const spots = (mount, { left, top } = mount.getBoundingClientRect(), range = document.createRange()) => [...mount.querySelectorAll("*")].flatMap((el) => [el, ...[...el.childNodes].filter((one) => one.nodeType === 3 && one.data.trim())]).flatMap((one) => (({ x, y, width, height }) => [x - left, y - top, width, height])((one.nodeType === 3 ? (range.selectNodeContents(one), range) : one).getBoundingClientRect()));
  const stood = new Map([...limits.keys()].map((mount) => [mount, spots(mount)])), back = ([el, prop, was, how]) => el.style.setProperty(prop, was, how);
  for (let nth = 0; [...limits.values()].some((some) => nth < some.length); nth++) {
    const tried = [...limits].filter(([, some]) => nth < some.length);
    for (const [, some] of tried) some[nth][0].style.setProperty(some[nth][1], some[nth][1].startsWith("max") ? "none" : "auto", "important");
    const moved = new Set(tried.filter(([mount]) => ((was) => spots(mount).some((at, i) => Math.abs(at - was[i]) > 0.01))(stood.get(mount))).map(([mount]) => mount));
    for (const [mount, some] of tried) if (moved.has(mount)) back(some[nth]); else idle.set(some[nth][0], [...(idle.get(some[nth][0]) ?? []), some[nth][1]]);
  }
  for (const some of limits.values()) some.forEach(back);
  // What floats beside words or blocks stands out of the layout at its place, or in a row with them, where nothing that shows moves by that (0522).
  const floats = new Map(), shows = (mount, { left, top } = mount.getBoundingClientRect(), range = document.createRange()) => [...mount.querySelectorAll("*")].filter((el) => !el.closest("svg") || el.tagName === "svg").flatMap((el) => {
    const s = getComputedStyle(el), words = [...el.childNodes].filter((one) => one.nodeType === 3 && one.data.trim()).flatMap((one) => (range.selectNodeContents(one), [...range.getClientRects()]));
    return [...(el.parentElement === mount || /^(svg|img|input|select|textarea|canvas|video)$/i.test(el.tagName) || alphaOf(s.backgroundColor) > 0 || s.backgroundImage !== "none" || s.boxShadow !== "none" || SIDES.some((side) => parseFloat(s.getPropertyValue("border-" + side + "-width"))) ? [el.getBoundingClientRect()] : []), ...words];
  }).flatMap((r) => [r.x - left, r.y - top, r.width, r.height]);
  for (const el of laid) if (/^(left|right)$/.test(getComputedStyle(el).float) && flows(el) && !el.parentElement.hasAttribute("data-dsc") && !/(flex|grid)$/.test(getComputedStyle(el.parentElement).display) && el.offsetWidth + parseFloat(getComputedStyle(el).marginLeft) + parseFloat(getComputedStyle(el).marginRight) > 0) floats.set(el.parentElement, [...(floats.get(el.parentElement) ?? []), el]);
  for (const [box, some] of floats) {
    const mount = box.closest("[data-dsc]"), before = shows(mount), s = getComputedStyle(box), kids = [...box.children].filter(flows), was = [box, ...kids].map((one) => [one, one.getAttribute("style")]), side = (one) => getComputedStyle(one).float;
    const still = () => ((now) => now.length === before.length && now.every((at, i) => Math.abs(at - before[i]) < 0.05))(shows(mount)) || (was.forEach(([one, text]) => (text === null ? one.removeAttribute("style") : one.setAttribute("style", text))), false);
    const out = () => {
      const [outer, at] = [box.getBoundingClientRect(), some.map((one) => [one, side(one), one.getBoundingClientRect()])], px = (length) => Math.round(length * 100) / 100 + "px";
      if (s.position === "static") tell(box, { position: "relative" });
      for (const [one, way, r] of at) tell(one, { float: "none", position: "absolute", ...Object.fromEntries(SIDES.map((edge) => ["margin-" + edge, "0px"])), top: px(r.top - outer.top - box.clientTop), [way]: px(way === "left" ? r.left - outer.left - box.clientLeft : outer.right - parseFloat(s.borderRightWidth) - r.right), [way === "left" ? "right" : "left"]: "auto", bottom: "auto" });
    };
    const row = () => {
      const [lefts, rights] = ["left", "right"].map((way) => some.filter((one) => side(one) === way));
      tell(box, { display: /^inline/.test(s.display) ? "inline-flex" : "flex", "flex-direction": "row", "flex-wrap": "nowrap", "align-items": "flex-start", "justify-content": "normal", "column-gap": "0px" });
      for (const one of kids) if (!some.includes(one)) tell(one, { "flex-grow": "1", "flex-shrink": "1", "flex-basis": "0px", "min-width": "0px" });
      lefts.forEach((one, i) => tell(one, { float: "none", "flex-shrink": "0", order: String(i - lefts.length) }));
      rights.forEach((one, i) => tell(one, { float: "none", "flex-shrink": "0", order: String(rights.length - i), ...(i === rights.length - 1 && kids.length === some.length ? { "margin-left": "auto" } : {}) }));
    };
    [out, row].some((way) => (way(), still()));
  }
  // A margin under zero on a side of a flex box that its items give back there, by their margin or their padding, is no room at all (0286): taken off both, nothing moves.
  for (const [el, sides] of laid.map((el) => {
    const s = getComputedStyle(el), row = s.flexDirection === "row", kids = [...el.children].filter((one) => flows(one));
    if (!/flex$/.test(s.display) || !/^(row|column)$/.test(s.flexDirection) || s.flexWrap !== "nowrap" || !kids.length) return [el, []];
    const margin = (one, side) => (/auto|%/.test(String(one.computedStyleMap().get("margin-" + side))) ? NaN : parseFloat(getComputedStyle(one).getPropertyValue("margin-" + side)));
    return [el, SIDES.flatMap((side, k) => {
      const along = row === (k % 2 === 1), by = -margin(el, side), touch = along ? [k === 0 || k === 3 ? kids[0] : kids.at(-1)] : kids;
      // Or by its padding on that side, where it paints nothing there and has no size stated across it.
      const padded = (one, t = getComputedStyle(one)) => alphaOf(t.backgroundColor) === 0 && t.backgroundImage === "none" && t.boxShadow === "none" && parseFloat(t.getPropertyValue("border-" + side + "-width")) === 0 && String(one.computedStyleMap().get(k % 2 ? "width" : "height")) === "auto" && parseFloat(t.getPropertyValue("padding-" + side)) >= by;
      const how = (one) => (margin(one, side) >= by ? "margin-" : padded(one) ? "padding-" : undefined);
      return by > 0 && touch.every(how) ? [[side, by, touch.map((one) => [one, how(one) + side, parseFloat(getComputedStyle(one).getPropertyValue(how(one) + side))])]] : [];
    })];
  })) {
    if (!sides.length) continue;
    // One with a size of its own there, all of its room, may stand elsewhere without them: only where nothing but its own edge moves.
    const own = sides.some(([side]) => String(el.computedStyleMap().get(/left|right/.test(side) ? "width" : "height")) !== "auto"), others = own ? [...el.closest("[data-dsc]").querySelectorAll("*")].filter((one) => one !== el) : [];
    const at = () => others.flatMap((one) => ((r) => [r.left, r.top, r.right, r.bottom])(one.getBoundingClientRect())), was = [el, ...sides.flatMap(([, , touch]) => touch.map(([one]) => one))].map((one) => [one, one.getAttribute("style")]), before = at();
    for (const [side, by, touch] of sides) [el.style.setProperty("margin-" + side, "0px", "important"), touch.forEach(([one, field, was]) => one.style.setProperty(field, Math.round((was - by) * 100) / 100 + "px", "important"))];
    if (at().some((now, i) => Math.abs(now - before[i]) > 0.05)) for (const [one, style] of was.reverse()) style === null ? one.removeAttribute("style") : one.setAttribute("style", style);
  }
  const [rooms, pasts] = [new Map(laid.map((el) => [el, leads(el, wordsOf(el).pieces === 1 ? wordsOf(el).texts : undefined)])), new Map(laid.map((el) => [el, past(el)]))];
  flat.remove();
  const rest = ((blank) => [read(blank), blank.remove()][0])(document.body.appendChild(document.createElement("div")));
  // An item whose margin shows and is not the gap of its box stands in a box of its own, which has that margin as its padding (0141, 0164): one
  // across the direction its box lays out in, one before the first item or after the last, and every one between items that are not spaced
  // evenly. The box is no element of the page: its styles are those of an empty box in the same place. Margins that are all the same between
  // the items stay margins, for the gap. A margin under zero, the same on both sides across a row, makes the box that much lower than the item, which stands in its middle.
  const boxes = [];
  /** Whether all of a row that can wrap stands on one line. */
  const oneLine = (box, at = [...box.children].map((one) => one.getBoundingClientRect())) => at.every((one) => one.top < Math.min(...at.map((other) => other.height ? other.bottom : Infinity)));
  /** The line each item of a flex box that wraps stands in, where there is more than one (0566): a new one begins under the one before, no further along. */
  const linesIn = (box, items, s = getComputedStyle(box)) => {
    if (!/flex$/.test(s.display) || s.flexWrap === "nowrap" || s.flexDirection !== "row" || items.length < 2) return undefined;
    const at = items.map((one) => (one.nodeType === 3 ? ((range) => (range.selectNodeContents(one), range))(document.createRange()) : one).getBoundingClientRect()), lines = at.reduce((all, one, i) => [...all, i && one.left <= at[i - 1].left + 0.5 && one.top > at[i - 1].top + 0.5 ? all[i - 1] + 1 : (all[i - 1] ?? 0)], []);
    return lines.at(-1) ? lines : undefined;
  };
  /** How an element is laid out: a button told to stand in the line like words is a box in it all the same (0231). */
  const laysOut = (one) => ((way) => (way === "inline" && one.tagName === "BUTTON" ? "inline-block" : way))(getComputedStyle(one).display);
  /** The boxes an element in the line is: itself, a drawing or an image too, or what stands in an element that is no box of its own and has no words (a label around a switch). */
  const bodiesOf = (one, s = getComputedStyle(one)) => {
    if (/^inline-(block|flex|grid)$/.test(laysOut(one)) || painted.has(one) || (s.display === "inline" && /^(svg|img|canvas|video)$/i.test(one.tagName))) return [one];
    if (s.display !== "inline" || wordsOf(one).pieces || [s.paddingTop, s.borderTopWidth, s.paddingBottom, s.borderBottomWidth].some((length) => length !== "0px")) return undefined;
    const under = [...one.children].filter(flows).map((child) => (/^(block|flow-root|flex|grid)$/.test(getComputedStyle(child).display) ? [child] : bodiesOf(child)));
    return under.length && under.every(Boolean) ? under.flat() : undefined;
  };
  const inLine = (one) => !!bodiesOf(one);
  // A box and what is in it are laid out with no scale and no turn on them, nor on what they stand in, and are measured so (0488).
  const turned = new Set([...document.querySelectorAll("[data-dsc] *")].filter((el) => !el.parentElement.closest("svg") && ((s) => s.scale !== "none" || s.rotate !== "none" || !/^(none|matrix\\(1, 0, 0, 1, .*)$/.test(s.transform))(getComputedStyle(el))));
  const upright = (el, ask) => (!turned.size || el.hasAttribute("data-dsc") ? ask() : upright(el.parentElement, turned.has(el) ? () => during(el, "transform:none!important;scale:none!important;rotate:none!important", ask) : ask));
  const rectOf = (el) => upright(el, () => el.getBoundingClientRect());
  const boundsOf = (one, at = (bodiesOf(one) ?? [one]).map(rectOf), [left, top, right, bottom] = [Math.min(...at.map((box) => box.left)), Math.min(...at.map((box) => box.top)), Math.max(...at.map((box) => box.right)), Math.max(...at.map((box) => box.bottom))]) => ({ left, top, right, bottom, width: right - left, height: bottom - top });
  /** Where the lines of words beside blocks begin and end, with the room a line keeps above and under its letters. A box put around them would be one more for the stylesheet to count (:last-child). */
  const standsAt = (texts, range = document.createRange()) => {
    range.setStartBefore(texts[0]), range.setEndAfter(texts.at(-1));
    const [at, line] = [[...range.getClientRects()].filter((one) => one.height > 0), parseFloat(getComputedStyle(texts[0].parentElement).lineHeight)], more = line > 0 && at.length ? line - at[0].height : 0;
    if (!at.length) return { top: 0, bottom: 0 };
    return { top: Math.min(...at.map((one) => one.top)) - Math.floor(more / 2), bottom: Math.max(...at.map((one) => one.bottom)) + more - Math.floor(more / 2) };
  };
  /** The words of an inline element, where nothing but words is in it, and whether their line is at least as high as its box's own (0298): alone in it, they stand as a block does (0511). */
  const lettersOf = (el) => [...el.childNodes].flatMap((one) => (one.nodeType === 3 ? (bare(one.data) ? [one] : []) : one.nodeType === 1 ? lettersOf(one) : []));
  const wordy = (one, s = getComputedStyle(one)) => s.display === "inline" && s.verticalAlign === "baseline" && !/^(svg|img|canvas|video|br)$/i.test(one.tagName) && [...one.querySelectorAll("*")].every((kid) => getComputedStyle(kid).display === "inline" && !/^(svg|img|canvas|video|br)$/i.test(kid.tagName)) && lettersOf(one).length > 0;
  const strip = (one, s = getComputedStyle(one), up = getComputedStyle(one.parentElement)) => wordy(one) && parseFloat(s.lineHeight) >= parseFloat(up.lineHeight) && parseFloat(s.fontSize) >= parseFloat(up.fontSize);
  /** Where an item stands: words smaller than their line's own by their line, which keeps room around them as around a box (0564). */
  const placeOf = (one) => (!inLine(one) && wordy(one) ? { ...boundsOf(one), ...((at) => ({ ...at, height: at.bottom - at.top }))(standsAt(lettersOf(one))) } : boundsOf(one));
  // The room above and under such items, in boxes that are as high as what is in them: not stretched, and with no least height (0218).
  const tight = laid.filter((el) => !/^svg$/i.test(el.tagName) && /^(block|flow-root|inline-block|list-item)$/.test(laysOut(el)) && [...el.children].some((one) => flows(one) && (inLine(one) || (wordy(one) && !strip(one)))));
  const was = tight.map((el) => el.getAttribute("style"));
  // Not where an item is sized in percent of a box that states its height (0348): at its content's height the item had nothing to be a percent of.
  for (const el of tight) if (String(el.computedStyleMap().get("height")) === "auto" || ![...el.children].some((one) => flows(one) && /%/.test(String(one.computedStyleMap().get("height"))))) el.style.cssText += ";height:auto!important;min-height:0!important;align-self:flex-start!important";
  const above = (el) => [...el.children].filter((one) => flows(one)).map((one) => ((box, own, s) => [own.top - box.top - parseFloat(s.borderTopWidth) - parseFloat(s.paddingTop), box.bottom - own.bottom - parseFloat(s.borderBottomWidth) - parseFloat(s.paddingBottom)])(rectOf(el), placeOf(one), getComputedStyle(el)));
  const under = new Map(tight.map((el) => [el, above(el)]));
  tight.forEach((el, i) => (was[i] === null ? el.removeAttribute("style") : el.setAttribute("style", was[i])));
  /** The room around the items of a box in its direction and across it: for each item its margins, and the space before it. Undefined where one is in no pixels, or the items are not laid out one after the other. */
  // An item at the start of a line moved across it by a translate, and still inside it, stands where that much more margin puts it (0277).
  const nudged = (el, row, box, last) => {
    // A shift by a relative position counts as a translate (0359): its offsets are added, and taken off where it is read as margin.
    // Only across the line: one along it is 0138's to place.
    const s = getComputedStyle(el), off = s.position === "relative" && !(parseFloat(row ? s.left : s.top) || 0) ? [parseFloat(s.left) || 0, parseFloat(s.top) || 0] : [0, 0];
    const m = s.transform === "none" && (off[0] || off[1]) ? [, 0, 0] : /^matrix\\(1, 0, 0, 1, ([^,]+), ([^)]+)\\)$/.exec(s.transform), [x, y] = (m ?? [0, 0, 0]).slice(1).map((n, i) => Number(n) + off[i]), by = row ? y : x;
    const still = off[0] || off[1] ? { top: "auto", bottom: "auto", left: "auto", right: "auto" } : {};
    const self = s.alignSelf === "auto" ? box.alignItems : s.alignSelf, side = row ? "top" : "left", own = el.getBoundingClientRect(), outer = el.parentElement.getBoundingClientRect();
    // The shift of a crop by empty blocks is the crop's (0338).
    if (!m || [s.translate, s.rotate, s.scale].some((one) => one !== "none") || !/^(static|relative)$/.test(s.position) || capped(el)) return [0, 0];
    // Or the last item moved along the line, in a box of a stated size whose items stand at its start (0289): nothing after it moves.
    const along = row ? x : y, start = row ? "left" : "top";
    if (along !== 0) {
      if (by !== 0 || !(along > 0) || !last || !/^(normal|flex-start|start)$/.test(box.justifyContent) || String(el.parentElement.computedStyleMap().get(row ? "width" : "height")) === "auto") return [0, 0];
      if ((row ? own.right : own.bottom) > (row ? outer.right - parseFloat(box.borderRightWidth) - parseFloat(box.paddingRight) : outer.bottom - parseFloat(box.borderBottomWidth) - parseFloat(box.paddingBottom)) + 0.01) return [0, 0];
      nudges.set(el, { transform: "none", ...(s.position === "static" ? { position: "relative" } : {}), ...still, ["margin-" + start]: Math.round((parseFloat(s.getPropertyValue("margin-" + start)) + along) * 100) / 100 + "px" });
      return [0, along];
    }
    if (!(by > 0)) return [0, 0];
    if (!/^(flex-start|start|self-start|flow-start)$/.test(self) && !(/^(normal|stretch)$/.test(self) && String(el.computedStyleMap().get(row ? "height" : "width")) !== "auto")) return [0, 0];
    if ((row ? own.bottom : own.right) > (row ? outer.bottom - parseFloat(box.borderBottomWidth) - parseFloat(box.paddingBottom) : outer.right - parseFloat(box.borderRightWidth) - parseFloat(box.paddingRight)) + 0.01) return [0, 0];
    nudges.set(el, { transform: "none", ...(s.position === "static" ? { position: "relative" } : {}), ...still, ["margin-" + side]: Math.round((parseFloat(s.getPropertyValue("margin-" + side)) + by) * 100) / 100 + "px" });
    return [by, 0];
  };
  /** Whether an element shows the words a prop was given: it is as large as they are. */
  const worded = (el) => el.textContent.includes("dsc:") || window.dscSaid[el.closest("[data-dsc-at]").dataset.dscAt].some((one) => el.textContent.includes(one));
  const roomsOf = (box) => upright(box, () => {
    const s = getComputedStyle(box);
    // A line of boxes beside the element's own words, each in its middle, is a row (0269).
    const middle = (kids = [...box.children].filter(flows)) => wordsOf(box).pieces === 1 && kids.length && kids.every((one) => inLine(one) && getComputedStyle(one).verticalAlign === "middle") && oneLine(box, kids.map((one) => one.getBoundingClientRect()));
    // A line of boxes and of words in elements of their own is a row, with its items' margins along it, and across it a box's (0453). Words beside blocks are an item of the column.
    const flow = [...box.children].filter(flows), boxed = (one) => inLine(one) && SIDES.every((side, i) => i % 2 || !(parseFloat(getComputedStyle(one).getPropertyValue("margin-" + side)) < 0));
    const strung = wordsOf(box).pieces === 0 && flow.length > 1 && flow.some(boxed) && flow.every((one) => boxed(one) || getComputedStyle(one).display === "inline") && oneLine(box, flow.map((one) => one.getBoundingClientRect()));
    const beside = wordsOf(box).pieces === 1 && flow.length > 0 && flow.every((one) => /^(block|flow-root|flex|grid|table)$/.test(getComputedStyle(one).display));
    // A grid whose items stand in one row is a row of them too (0277).
    const way = /^svg$/i.test(box.tagName) ? undefined : /grid$/.test(s.display) && /^row/.test(s.gridAutoFlow) && [...box.children].filter(flows).length > 1 && oneLine(box) ? "row" : /flex$/.test(s.display) ? (s.flexWrap === "nowrap" || oneLine(box) || linesIn(box, [...box.children].filter(flows)) ? { row: "row", "row-reverse": "turned", column: "column" }[s.flexDirection] : undefined) : /^(block|flow-root|inline-block|list-item)$/.test(laysOut(box)) ? (strung ? "row" : wordsOf(box).pieces === 0 || beside ? "block" : middle() ? "row" : undefined) : undefined;
    // The box's own words in one piece are an item too, with no margins and no box of their own.
    const own = wordsOf(box), items = own.kids.filter((one) => one !== besideLegend(box) && (one.nodeType === 3 ? one === own.texts[0] : ((s) => /^(static|relative)$/.test(s.position) && s.display !== "none" && !emptied.has(one) && !(s.display === "inline" && vacant(one, s)))(getComputedStyle(one))));
    // One box in the line between two blocks, or alone in its box, has a line to itself, which keeps room for letters above and under it (0218).
    const inline = items.map((one) => way === "block" && one.nodeType === 1 && /^inline/.test(getComputedStyle(one).display)), said = items.map((one, k) => inline[k] && !inLine(one) && wordy(one)), strips = items.map((one, k) => said[k] && strip(one)), lines = inline.map((one, k) => one && !strips[k]);
    if (!way || !items.length || (way === "block" && ((inline[0] && inline.length > 1 && inline.every(Boolean)) || inline.some((one, k) => one && inline[k + 1]) || !items.every((one, k) => one.nodeType === 3 || ((own) => (/^(block|flow-root|flex|grid|table|list-item)$/.test(own.display) || inLine(one) || said[k]) && own.float === "none" && (own.position === "static" || /^(auto|0px)$/.test(own.top)))(getComputedStyle(one)))))) return undefined;
    const broken = linesIn(box, items);
    const [before, after] = way === "row" ? [3, 1] : way === "turned" ? [1, 3] : [0, 2];
    const px = items.map((one, k) => SIDES.map(one.nodeType === 3 || spun.has(one) ? () => 0 : (side, i) => (strung || said[k] || painted.has(one)) && !(i % 2) && getComputedStyle(one).display === "inline" && !/^(svg|img|canvas|video)$/i.test(one.tagName) ? 0 : (/auto|%/.test(String(one.computedStyleMap().get("margin-" + side))) ? undefined : parseFloat(getComputedStyle(one).getPropertyValue("margin-" + side)))));
    // In a row or a column an element with nothing left in it keeps its gap, its margins and what room it has (0581): the item beside it takes them.
    if (/flex$/.test(s.display) && way !== "block" && !broken) own.kids.forEach((kid, n) => {
      if (!emptied.has(kid)) return;
      const [up, next] = [own.kids.slice(0, n).reverse(), own.kids.slice(n)].map((some) => some.find((one) => items.includes(one))), [k, side] = up ? [items.indexOf(up), after] : [items.indexOf(next), before];
      const room = [before, after].reduce((sum, one) => sum + (parseFloat(getComputedStyle(kid).getPropertyValue("margin-" + SIDES[one])) || 0), kid.getBoundingClientRect()[way === "column" ? "height" : "width"]);
      if (px[k][side] !== undefined) px[k][side] += room + (parseFloat(way === "column" ? s.rowGap : s.columnGap) || 0);
    });
    // The one item of a row or a column that a margin pushes along it, taking the room there (0506): how the items stand then, or that it needs a box for that room.
    const push = /flex$/.test(s.display) && /^(row|column)$/.test(way) && !broken ? items.map((one) => [before, after].map((side) => one.nodeType === 1 && String(one.computedStyleMap().get("margin-" + SIDES[side])) === "auto")) : [];
    const pushed = push.filter((two) => two.some(Boolean)).length === 1 && !items.some((one) => one.nodeType === 1 && parseFloat(getComputedStyle(one).flexGrow) > 0) ? push.findIndex((two) => two.some(Boolean)) : -1;
    if (pushed >= 0) [before, after].forEach((side, i) => push[pushed][i] && (px[pushed][side] = 0));
    const pushes = pushed < 0 ? undefined : { at: pushed, sides: push[pushed], how: ((k, last, [a, b]) => (items.length === 2 && (k ? a && !b : b && !a) ? "apart" : !k && a && (b ? !last : true) ? (b ? "center" : "end") : !(k < last) && b && !a ? "start" : "box"))(pushed, items.length - 1, push[pushed]) };
    // In a row on its baseline where an item aligned so has no words, Chrome takes that item's baseline from a drawing in it and Figma from its
    // bottom (0360): every item stands where the browser put it, its distance from the top its margin.
    const top = box.getBoundingClientRect().top + parseFloat(s.borderTopWidth) + parseFloat(s.paddingTop);
    const based = way === "row" && !broken && items.every((one) => one.nodeType === 1 && getComputedStyle(one).transform === "none" && /^(auto|baseline)$/.test(getComputedStyle(one).alignSelf) && one.getBoundingClientRect().top > top - 0.5) && items.some((one) => ((self) => (self === "auto" ? s.alignItems : self) === "baseline")(getComputedStyle(one).alignSelf) && !one.textContent.trim());
    if (based) items.forEach((one, k) => [(px[k][0] = Math.round((one.getBoundingClientRect().top - top) * 100) / 100), getComputedStyle(one).alignSelf === "baseline" && nudges.set(one, { ...nudges.get(one), "align-self": "flex-start" })]);
    if (way && way !== "block" && !strung && !based) items.forEach((one, k) => ((n) => one.nodeType === 1 && px[k][n] !== undefined && ((by) => [(px[k][n] += by[0]), by[1] && (px[k][before] += by[1])])(nudged(one, way !== "column", s, way !== "turned" && k === items.length - 1 && px[k][before] !== undefined)))(way === "column" ? 3 : 0));
    // In a block's flow margins fall together, and out of a box with nothing at its edge: where the items stand says what is left of them.
    const [outer, at] = [box.getBoundingClientRect(), way === "block" ? items.map((one, k) => (one.nodeType === 3 ? standsAt(own.texts) : placeOf(one))) : []];
    const inner = [outer.top + parseFloat(s.borderTopWidth) + parseFloat(s.paddingTop), outer.bottom - parseFloat(s.borderBottomWidth) - parseFloat(s.paddingBottom)];
    const kept = (length, line) => (line && Math.abs(length) < 0.5 ? 0 : Math.round(length * 100) / 100);
    const spaces = items.map((_, k) => (way === "block" ? kept(k ? at[k].top - at[k - 1].bottom : lines[0] ? under.get(box)[0][0] : at[0].top - inner[0], inline[k] || inline[k - 1]) : px[k][before] === undefined || (k && px[k - 1][after] === undefined) ? undefined : px[k][before] + (k ? px[k - 1][after] : 0)));
    const last = way !== "block" ? px[px.length - 1][after] : String(box.computedStyleMap().get("height")) === "auto" || (lines[0] && box.tagName === "BUTTON") ? (lines[lines.length - 1] ? kept(under.get(box).at(-1)[1], true) : ((rest) => (strips.at(-1) && Math.abs(rest) <= 0.51 ? 0 : rest))(kept(inner[1] - at[at.length - 1].bottom))) : 0;
    // Where the line of words alone in it begins is known to half a pixel: it is what the margins there ask for, where it is that near.
    const asked = (k) => (k ? Math.max(0, px[k - 1][2], px[k][0]) + Math.min(0, px[k - 1][2], px[k][0]) : 0);
    spaces.forEach((space, k) => (strips[k] || strips[k - 1]) && Math.abs(space - asked(k)) <= 0.51 && (spaces[k] = asked(k)));
    // The room a line keeps under or above the one box in it, beside a block, is more margin of that box (0511).
    if (way === "block") spaces.forEach((space, k) => {
      if (!k || !(lines[k] || lines[k - 1]) || space < 0 || Math.abs(asked(k) - space) < 0.05) return;
      [px[k - 1][2], px[k][0]] = lines[k] ? [0, space] : [space, 0];
      for (const [j, side] of [[k - 1, 2], [k, 0]]) if (items[j].nodeType === 1) nudges.set(items[j], { ...nudges.get(items[j]), ["margin-" + SIDES[side]]: px[j][side] + "px", ...(said[j] ? { ${JSON.stringify(LINED)}: "1" } : {}) });
    });
    // On more than one line each item keeps its margins to itself.
    if (broken) spaces.forEach((_, k) => (spaces[k] = px[k][before]));
    const between = broken ? [] : spaces.slice(1);
    return { way, broken, pushes, based, lined: based && items.every((one) => ((self) => (self === "auto" ? s.alignItems : self) === "baseline")(getComputedStyle(one).alignSelf)), items, lines, px, before, after, spaces, last, stretch: /^(normal|stretch)$/.test(s.alignItems) || way === "block", room: [parseFloat(s.width), parseFloat(s.height)].map((length, k) => (s.boxSizing === "border-box" ? length - (k ? outer.height - inner[1] + inner[0] : box.offsetWidth - box.clientWidth + parseFloat(s.paddingLeft) + parseFloat(s.paddingRight)) : length)), even: between.every((one) => one === between[0]), fits: [...spaces, last].every((one) => one !== undefined) && between.every((one) => one >= 0) };
  });
  const around = new Map(laid.filter((el) => el.children.length).flatMap((el) => ((rooms) => (rooms ? [[el, rooms]] : []))(roomsOf(el))));
  // What its position or a translate moves from its place in the flow, where nothing above holds it, is told as margins (0439): more before it, or as much
  // more before as less after it. The first way that moves nothing in its mount is kept, and none where every way does (a line of words takes no margin above it).
  /** Whether a box may be made around an item: on a contract that exists only around what it has one for, or what is in it would be found no more (0439). */
  const boxable = (el) => window.dscBoxed === true || (Array.isArray(window.dscBoxed) && [...el.classList, el.tagName.toLowerCase()].some((name) => window.dscBoxed.includes(name)));
  // A shape turned in the flow, alone or with a shift, that covers other room than its layout leaves it stands out of the layout in a box as large as it is (0586): Figma gives a turned layer in its layout the room it covers.
  const swung = (el, s = getComputedStyle(el)) => {
    if (s.transform === "none" && s.rotate === "none") return false;
    const m = s.transform === "none" ? [1, 0, 0, 1, 0, 0] : (/^matrix\\((.*)\\)$/.exec(s.transform)?.[1] ?? "").split(", ").map(Number), by = (Math.atan2(m[1], m[0]) * 180) / Math.PI + (s.rotate === "none" ? 0 : /^-?[\\d.]+deg$/.test(s.rotate) ? parseFloat(s.rotate) : NaN);
    if (m.length !== 6 || !(Math.abs(by % 360) > 0.01) || spun.has(el) || !boxable(el) || el.textContent.trim() || !flows(el) || s.float !== "none" || s.scale !== "none" || laysOut(el) === "inline" && !/^(svg|img)$/i.test(el.tagName) || parseFloat(s.flexGrow) > 0) return false;
    if (Math.abs(m[0] - m[3]) > 1e-4 || Math.abs(m[1] + m[2]) > 1e-4 || Math.abs(Math.hypot(m[0], m[1]) - 1) > 1e-4) return false;
    const own = rectOf(el), middle = s.transformOrigin.split(" ").slice(0, 2).every((at, i) => Math.abs(parseFloat(at) - (i ? own.height : own.width) / 2) < 0.05), quarter = Math.abs(by / 90 - Math.round(by / 90)) < 1e-4;
    return !(middle && Math.hypot(m[4], m[5]) < 0.05 && s.translate === "none" && quarter && (Math.round(by / 90) % 2 === 0 || Math.abs(own.width - own.height) < 0.1));
  };
  // Where no margin says it, in a column, it stands out of the layout at its shift, in a box as large as it is that keeps its place in the flow (0567).
  const drifts = new Map();
  const spare = (el, up = el.parentElement, wide = up.getBoundingClientRect().width) => Math.abs(during(el, "display:none!important", () => up.getBoundingClientRect().width) - wide) < 0.5;
  for (const el of laid) {
    const s = getComputedStyle(el), box = el.parentElement, moves = s.translate !== "none" || /^matrix\\(1, 0, 0, 1, /.test(s.transform) || (s.position === "relative" && [s.left, s.top].some((at) => (parseFloat(at) || 0) !== 0));
    if (!moves || !boxable(el) || !flows(el) || box.hasAttribute("data-dsc") || ["::before", "::after"].some((end) => ((t) => !/^(none|normal)$/.test(t.content) && t.display !== "none" && !/^(absolute|fixed)$/.test(t.position))(getComputedStyle(box, end))) || nudges.has(el) || shifted(el) || capped(el) || s.float !== "none" || s.rotate !== "none" || s.scale !== "none" || !/^(none|matrix\\(1, 0, 0, 1, .*)$/.test(s.transform)) continue;
    const mount = el.closest("[data-dsc]"), before = spots(mount), was = el.getAttribute("style"), still = () => ((now) => now.every((at, i) => Math.abs(at - before[i]) < 0.05))(spots(mount));
    const own = [rectOf(el), rectOf(box), getComputedStyle(box)], px = (one, name) => parseFloat(getComputedStyle(one).getPropertyValue(name)) || 0;
    tell(el, { position: "relative", left: "auto", right: "auto", top: "auto", bottom: "auto", translate: "none", transform: "none" });
    // How far it was moved is measured: a shift can be told in percent of the element, or in lines (0439).
    const by = ["left", "top"].map((side) => Math.round((own[0][side] - rectOf(el)[side]) * 100) / 100);
    if (!by.some(Boolean)) { was === null ? el.removeAttribute("style") : el.setAttribute("style", was); continue; }
    const kept = [[0, "left", "right"], [1, "top", "bottom"]].every(([axis, near, end], _, both) => {
      const d = by[axis], rest = axis ? [0, 0] : [0, by[1]], [a, b] = [near, end].map((side) => px(el, "margin-" + side));
      el.style.setProperty("transform", rest[1] ? "translate(0px, " + rest[1] + "px)" : "none", "important");
      if (!d) return axis ? still() : true;
      if ([near, end].some((side) => /auto|%/.test(String(el.computedStyleMap().get("margin-" + side))))) return false;
      const tries = d > 0 ? [[a + d, b], [a + 2 * d, b], [a + d, b - d]] : [[a, b - d], [a, b - 2 * d], [a + d, b - d]];
      // In a block's flow margins fall together: the one that leaves the space it now has, whatever its neighbors ask for.
      if (axis && /^(block|flow-root|inline-block|list-item)$/.test(laysOut(box))) {
        const [prev, next] = [[...box.children].slice(0, [...box.children].indexOf(el)).filter(flows).at(-1), [...box.children].slice([...box.children].indexOf(el) + 1).find(flows)];
        const over = own[0].top - (prev ? rectOf(prev).bottom : own[1].top + px(box, "border-top-width") + px(box, "padding-top")), under = (next ? rectOf(next).top : own[1].bottom - px(box, "border-bottom-width") - px(box, "padding-bottom")) - own[0].bottom;
        for (const top of [over, over - (prev ? px(prev, "margin-bottom") : 0)]) for (const foot of [under, under - (next ? px(next, "margin-top") : 0)]) tries.push([top, foot]);
      }
      return tries.some(([one, other]) => [tell(el, { ["margin-" + near]: one + "px", ["margin-" + end]: other + "px" }), still()][1]);
    });
    if (!kept) {
      const back = () => (was === null ? el.removeAttribute("style") : el.setAttribute("style", was));
      back();
      if (!/^(block|flow-root|inline-block|list-item)$/.test(laysOut(box)) && !(/flex$/.test(own[2].display) && own[2].flexDirection === "column")) continue;
      if (!spare(el) && worded(el) && !/px$/.test(String(el.computedStyleMap().get("width")))) continue;
      tell(el, { position: "relative", left: "auto", right: "auto", top: "auto", bottom: "auto", translate: "none", transform: "none" });
      if (under.has(box)) under.set(box, during(box, String(box.computedStyleMap().get("height")) === "auto" ? "min-height:0!important;align-self:flex-start!important" : "", () => above(box)));
      const rooms = roomsOf(box);
      if (!rooms || rooms.items.indexOf(el) < 0) { back(); if (under.has(box)) under.set(box, above(box)); continue; }
      drifts.set(el, by), around.set(box, rooms);
      continue;
    }
    ((rooms) => (rooms ? around.set(box, rooms) : around.delete(box)))(roomsOf(box));
  }
  // Words of their own in an inline element in the middle of an inline element's line: their padding and margins above and under move nothing there, where they paint nothing (0372).
  for (const el of laid.filter((one) => laysOut(one) === "inline" && !wordsOf(one).pieces)) {
    const kids = [...el.children].filter(flows), worded = (one, t = getComputedStyle(one)) => t.display === "inline" && !one.children.length && wordsOf(one).pieces === 1;
    if (kids.length < 2 || !kids.every((one) => (inLine(one) || worded(one)) && getComputedStyle(one).verticalAlign === "middle")) continue;
    for (const one of kids.filter((kid) => worded(kid) && ((t) => alphaOf(t.backgroundColor) === 0 && t.backgroundImage === "none" && SIDES.every((side) => !parseFloat(t.getPropertyValue("border-" + side + "-width"))))(getComputedStyle(kid))))
      nudges.set(one, { ...nudges.get(one), "padding-top": "0px", "padding-bottom": "0px", "margin-top": "0px", "margin-bottom": "0px" });
  }
  // A margin under zero at an edge is taken from the padding of the box on that side, where it has as much (0164): of its first or last item, and
  // across a column where every item has the same. That makes no box, so it is read for every contract.
  const eased = new Map();
  for (const [el, one] of around) {
    if (one.broken) continue;
    const s = getComputedStyle(el);
    const take = (side, length, items) => {
      const pad = parseFloat(s.getPropertyValue("padding-" + SIDES[side]));
      if (!(length < 0) || pad + length < 0) return false;
      eased.set(el, { ...eased.get(el), ["padding-" + SIDES[side]]: Math.round((pad + length) * 100) / 100 + "px" });
      for (const item of items) [eased.set(item, { ...eased.get(item), ["margin-" + SIDES[side]]: "0px" }), (one.px[one.items.indexOf(item)][side] = 0)];
      return true;
    };
    if (take(one.before, one.spaces[0], one.items.slice(0, 1))) one.spaces[0] = 0;
    if (take(one.after, one.last, one.items.slice(-1))) one.last = 0;
    if (one.way === "block" || one.before === 0) for (const side of [1, 3]) if (one.px.every((four) => four[side] === one.px[0][side])) take(side, one.px[0][side], one.items);
  }
  /** An element's styles with that. One whose size is that of its content is as much larger inside. */
  const ease = (el, styles) => {
    const own = { ...styles, ...nudges.get(el), ...eased.get(el) };
    if (styles["box-sizing"] === "content-box" && eased.has(el)) for (const [sides, sizes] of [[["left", "right"], ["width", "inline-size"]], [["top", "bottom"], ["height", "block-size"]]])
      for (const size of sizes) if (/px$/.test(own[size])) own[size] = parseFloat(own[size]) + sides.reduce((sum, side) => sum + parseFloat(getComputedStyle(el).getPropertyValue("padding-" + side)) - parseFloat(eased.get(el)["padding-" + side] ?? getComputedStyle(el).getPropertyValue("padding-" + side)), 0) + "px";
    return own;
  };
  // What one mount needs, every mount gets: the parts are then the same in all of them.
  // Not a mount that leaves a prop out to see its default, or a text (0236): what is left with no words there decides no part.
  const planned = (el) => !window.dscBare.includes(el.closest("[data-dsc-at]").dataset.dscAt);
  // Room that a contract has in the boxes of the items stays in them where it comes out even (0531).
  const uneven = new Set([...around].filter(([el, one]) => (!one.even || one.items.some((item) => window.dscSpaced.some((name) => item.classList?.contains(name) || item.tagName?.toLowerCase() === name))) && planned(el)).map(([el]) => path(el)));
  // An item pushed by an auto margin has a box that takes the room, with the item at its end, where its row does not stand in one way in every mount (0506).
  const ways = new Map();
  for (const [el, one] of around) if (planned(el) || window.dscGoes.includes(el.closest("[data-dsc-at]").dataset.dscAt)) ways.set(path(el), (ways.get(path(el)) ?? new Set()).add(one.pushes?.how));
  const takes = (el, one = around.get(el)) => !!one?.pushes && (ways.get(path(el))?.size > 1 || one.pushes.how === "box");
  for (const [el, one] of around) if (!one.fits && planned(el)) uneven.delete(path(el));
  // An item that a text brings takes the room after it along when the text is left out (0236): else the next one would keep it.
  // Whoever has the margin: the next one keeps what it has in the mount without the text (0239).
  const [goes, keeps, rests] = [new Set(), new Map(), new Map()];
  for (const at of window.dscGoes) {
    const [from, to] = [window.dscLike[at], at].map((one) => [...document.querySelectorAll('[data-dsc="' + one + '"] *')]), left = new Map(to.filter((el) => !emptied.has(el)).map((el) => [whole(el), el]));
    for (const el of from) {
      if (el.closest("svg") || left.has(el)) continue;
      goes.add(path(el));
      const one = around.get(el.parentElement), next = one?.items[one.items.indexOf(el) + 1], alone = around.get(left.get(next)?.parentElement);
      if (next?.nodeType === 1 && alone) keeps.set(window.dscLike[at] + path(el), [one.px[one.items.indexOf(next)][one.before], alone.px[alone.items.indexOf(left.get(next))]?.[alone.before]]);
      // One that keeps it as the first, with room to see there, has it around itself in every mount: a gap goes with the item before it (0569).
      if (next?.nodeType === 1 && alone && alone.items[0] === left.get(next) && alone.spaces[0] > 0.05) uneven.add(path(el.parentElement));
      // So has one that keeps it as the last where the text after it goes, a title with no words under it (0576).
      const last = one?.items[one.items.indexOf(el) - 1], alike = last?.nodeType === 1 ? around.get(left.get(last)?.parentElement) : undefined;
      if (alike && alike.items.at(-1) === left.get(last) && alike.last > 0.05) uneven.add(path(el.parentElement)), rests.set(path(last), alike.last);
    }
  }
  // A mount with another prop switched, which has none without the text beside it, has the answer of the one at rest where the margin is the same there.
  const kept = (el, margin) => {
    const at = el.closest("[data-dsc-at]").dataset.dscAt, like = window.dscLike[at] ?? at, [own, rest] = [like, window.dscRest[like]].map((one) => keeps.get(one + path(el)));
    return own ? own[1] : rest?.[0] === margin ? rest[1] : undefined;
  };
  const trails = (one, k) => (!one.broken && one.items[k]?.nodeType === 1 && k < one.items.length - 1 && goes.has(path(one.items[k])) ? Math.max(0, one.spaces[k + 1] - Math.max(0, kept(one.items[k], one.px[k + 1][one.before]) ?? one.px[k + 1][one.before])) : 0);
  const rested = (one, k) => (!one.broken && one.items[k]?.nodeType === 1 && k < one.items.length - 1 ? Math.min(Math.max(0, one.spaces[k + 1]), rests.get(path(one.items[k])) ?? 0) : 0);
  /** What an item's box holds around it, for each side: the margin that is its padding, and the one that stays a margin for the gap. */
  const held = (child, one = around.get(child.parentElement), k = one?.items.indexOf(child)) => {
    // What 0138 places out of the layout stands in no box of its own.
    if (!(k >= 0) || shifted(child)) return undefined;
    const [apart, row] = [uneven.has(path(child.parentElement)), one.way === "row" || one.way === "turned"];
    const cross = row ? [0, 2] : [1, 3];
    // A margin that takes all the room there is before it or after it stays its box's (0456): what it has on its other sides is the box's to hold.
    const grows = [0, 1, 2, 3].filter((side) => one.px[k][side] === undefined && String(child.computedStyleMap().get("margin-" + SIDES[side])) === "auto" && (one.way === "block" || side === one.before || side === one.after));
    const px = one.px[k].map((length, side) => (grows.includes(side) ? 0 : length)), [a, b] = cross.map((side) => px[side]);
    // In a block they put it in the middle, or at its end (0458).
    const amid = one.way !== "block" ? undefined : grows.includes(1) && grows.includes(3) ? "center" : grows.includes(3) ? "flex-end" : undefined;
    // Under zero on one side alone across a row, the box is that much shorter with its item at the other end (0300).
    // Under zero on both, an item at the start or stretched hangs out of its box at its margins (0322).
    // Where both are the same and it is not stretched, it stands in the middle of a shorter box as before.
    const stands = ((own) => (/^(auto|normal)$/.test(own) ? getComputedStyle(child.parentElement).alignItems : own))(getComputedStyle(child).alignSelf);
    // Its margins along the row are its box's where the items are spaced evenly (0366).
    const hung = row && Math.max(a, b) < 0 && (!apart || px[1] === 0 && px[3] === 0) && /^(normal|stretch|(flex-|self-|flow-)?start)$/.test(stands) && (a !== b || /^(normal|stretch)$/.test(stands));
    // Across a column too (0449), but for one as wide as the words it is given: the box would not be as wide as other words. \`fills\`: it is as wide as its room, which something else gives.
    const [own, up] = [rectOf(child), child.parentElement], fixed = /px$/.test(String(child.computedStyleMap().get(row ? "height" : "width")));
    const fills = !row && Math.min(a, b) < 0 && String(child.computedStyleMap().get("width")) === "auto" && !one.lines[k] && (one.way === "block" ? /^(block|flow-root|flex|grid|list-item)$/.test(laysOut(child)) : /^(normal|stretch)$/.test(stands)) && ((whole) => Math.abs(during(child, "display:none!important", () => up.getBoundingClientRect().width) - whole) < 0.5)(up.getBoundingClientRect().width);
    const wide = row || fills || fixed || !worded(child);
    // One as wide as the words it is given hangs out of a box as wide as the room there (0567).
    const drift = drifts.get(child), hangs = drift ?? (!wide && boxable(child) && !capped(child.parentElement) && !capped(child) && amid === undefined && one.way !== "row" && (Math.min(a, b) < 0 || (!k && one.spaces[0] < -0.05)) && spare(child) ? [0, 0] : undefined);
    if (!hangs && px.some((length) => length === undefined)) return undefined;
    if (!hangs && Math.min(a, b) < 0 && (amid !== undefined || (row ? a !== b && Math.max(a, b) < 0 && !hung : !wide || (a !== b && Math.max(a, b) < 0)))) return undefined;
    // One that stands elsewhere across the direction than the others (0172): its box is as large as the room there, and holds it where it stands.
    const [self, all] = [child, child.parentElement].map((el, i) => getComputedStyle(el)[i ? "alignItems" : "alignSelf"].replace(i ? /^(start|flow-start|normal|stretch)$/ : /^(start|self-start|flow-start)$/, "flex-start").replace(/^(end|self-end|flow-end)$/, "flex-end"));
    const rest = one.room[row ? 1 : 0] - Math.max(0, a) - Math.max(0, b);
    // In a row on more than one line it stands in the middle or at the end of its line, which has that room above and under it (0566).
    const line = one.broken && one.items.filter((_, i) => one.broken[i] === one.broken[k]).map((it) => [rectOf(it), getComputedStyle(it)]);
    const aside = line && /^(center|flex-end)$/.test(self) && a >= 0 && b >= 0 ? [own.top - a - Math.min(...line.map(([r, s]) => r.top - parseFloat(s.marginTop))), Math.max(...line.map(([r, s]) => r.bottom + parseFloat(s.marginBottom))) - own.bottom - b].map((by) => (by > 0.05 ? Math.round(by * 100) / 100 : 0)) : [0, 0];
    const moved = amid !== undefined ? (own.width < rest - 0.5 ? amid : undefined) : line ? undefined : one.way !== "block" && a >= 0 && b >= 0 && /^(flex-start|center|flex-end)$/.test(self) && self !== all && (row ? own.height : own.width) < rest - 0.5 ? self : undefined;
    const pads = [0, 0, 0, 0], stays = [0, 0, 0, 0];
    [pads[cross[0]], pads[cross[1]]] = [a + aside[0], b + aside[1]];
    if (one.broken) [pads[one.before], pads[one.after]] = [px[one.before], px[one.after]].map((length) => Math.max(0, length));
    else [pads[one.before], stays[one.before]] = k === 0 || apart ? [Math.max(0, (one.spaces[k] ?? 0) - trails(one, k - 1) - rested(one, k - 1)), Math.min(0, k ? 0 : px[one.before])] : [0, px[one.before]];
    if (!one.broken) [pads[one.after], stays[one.after]] = k === one.items.length - 1 ? [Math.max(0, one.last ?? 0), Math.min(0, px[one.after])] : [!apart ? 0 : one.items[k + 1].nodeType === 3 ? Math.max(0, one.spaces[k + 1]) : trails(one, k) + rested(one, k), apart ? 0 : px[one.after]];
    // The first or the last that reaches past its box's edge, by a margin under zero no padding there takes, stands in a box as much shorter, at its other end (0444).
    // Not one as large as the words it is given: the box would not be as large as other words. Nor one that grows along its row: both would fill. In a block's flow
    // a box can be lower than what is in it, or an item be scaled past its edge: only what its margin takes counts.
    const taken = takes(child.parentElement) && one.pushes.at === k ? one.pushes.sides : undefined;
    if (!taken && one.pushes?.at === k) grows.push(...[one.before, one.after].filter((_, i) => one.pushes.sides[i]));
    const over = one.broken ? [px[one.before], px[one.after]].map((length) => (length < -0.05 ? length : 0)) : [k ? 0 : one.way === "block" ? Math.max(one.spaces[0], px[one.before]) : stays[one.before], k < one.items.length - 1 ? 0 : one.way === "block" ? Math.max(one.last, px[one.after]) : stays[one.after]].map((length) => (length < -0.05 ? length : 0));
    const tuck = !hangs && over.some(Boolean) && (over[0] === over[1] || !over[0] || !over[1]) && !hung && !(row && parseFloat(getComputedStyle(child).flexGrow) > 0) && (!worded(child) || /px$/.test(String(child.computedStyleMap().get(row ? "width" : "height")))) ? over : undefined;
    // Where none may be made around it, it still gives its margin to the box the next one has.
    if (!boxable(child) && (moved || tuck || pads.some((length) => length !== 0) || !(one.items[k + 1]?.nodeType === 1 && boxable(one.items[k + 1])))) return undefined;
    const swings = !hangs && !hung && !tuck && !taken && !fills && Math.min(...pads) >= 0 && swung(child);
    if (tuck || hangs) [stays[one.before], stays[one.after]] = [over[0] ? 0 : stays[one.before], over[1] ? 0 : stays[one.after]];
    // One in a line of words has its box in that line, at its own place there (0451).
    const lies = row && !/(flex|grid)$/.test(getComputedStyle(child.parentElement).display) && /^inline/.test(getComputedStyle(child).display);
    return { row, hangs: hangs && { by: hangs, over }, swings, taken, turned: one.way === "turned", fills, hung, tuck, lies, line: one.lines[k], pads, aside: aside.some(Boolean), stays: stays.map((length, side) => (grows.includes(side) && one.way !== "block" ? "auto" : length + "px")), apart, moved, across: lies ? undefined : moved !== undefined ? rest : (one.stretch && /^(auto|normal)$/.test(getComputedStyle(child).alignSelf)) || /^(stretch|normal)$/.test(getComputedStyle(child).alignSelf) ? one.room[row ? 1 : 0] - Math.max(0, a) - Math.max(0, b) : undefined };
  };
  // Where an item stands with a text left out is its own word all the same (0172).
  const wanted = new Set([...around.values()].flatMap((one) => one.items).filter((el) => el.nodeType === 1 && ((own) => own && (planned(el) ? own.moved || own.hangs || own.swings || own.tuck || own.taken || own.pads.some((one) => one !== 0) : own.moved && el.closest("[data-dsc-at]").dataset.dscAt in window.dscLike))(held(el))).map(path));
  // Beside words in a line no rooms are measured: its box has its margins there.
  for (const el of turned) if (!around.has(el.parentElement) && planned(el) && swung(el)) wanted.add(path(el));
  // The room a line keeps has a box only where the item has one in every mount that shows it: else the mounts would have other parts (0218).
  // Another element in its place, by its classes, is no such mount.
  const whose = (el) => path(el) + "." + [...el.classList].join(".");
  const lined = new Set([...around.values()].flatMap((one) => one.items.filter((el, k) => one.lines[k] && wanted.has(path(el)))).map(whose));
  for (const el of lined.size ? laid : []) if (lined.has(whose(el)) && planned(el) && flows(el) && !held(el)) wanted.delete(path(el));
  // A box of the reader's is read from an element of its own tag, which no rule of the system names (0301).
  const blankIn = (el) => Object.assign(el.appendChild(document.createElement("dsc-box")), { style: "display: block" });
  const inBox = (child, node) => {
    // An item that has a box in another mount, whose room cannot be measured here, stands in one with no padding (0272): it is not gone.
    const own = held(child) ?? (window.dscBoxed && wanted.has(path(child)) && getComputedStyle(child).display !== "none" ? ((box) => ({ row: !/flex$/.test(box.display) || !/^column/.test(box.flexDirection), line: !/(flex|grid)$/.test(box.display) && /^inline/.test(getComputedStyle(child).display), pads: [0, 0, 0, 0], ...(swung(child) ? { swings: true, stays: SIDES.map((side) => getComputedStyle(child).getPropertyValue("margin-" + side)) } : { stays: ["0px", "0px", "0px", "0px"] }), apart: false }))(getComputedStyle(child.parentElement)) : undefined);
    // One that needs no box, among items that are not spaced evenly, has given its margin to the next one's.
    if (own && !wanted.has(path(child)) && own.apart) boxes.push([undefined, node]);
    // One its styles do not display here has its box all the same, with nothing to see in it (0236).
    // So has one the page reads as not displayed, kept for a screen reader (0086), where no room of its own is measured here (0337).
    const gone = wanted.has(path(child)) && (getComputedStyle(child).display === "none" ? !own : !held(child) && node.styles.display === "none");
    if (!gone && (!own || !wanted.has(path(child)))) return node;
    const probe = blankIn(child.parentElement), named = [...node.classes, node.tag];
    if (gone) return ((styles) => (probe.remove(), { tag: "margin", classes: named, text: "", styles: { ...styles, display: "none" }, marked: {}, children: [node] }))(read(probe));
    const [styles, size, item, [above, , under]] = [read(probe), placeOf(child), getComputedStyle(child), own.pads];
    probe.remove();
    // Across its direction the box is as its item is: along a row the item stands in it as it would in the row, and else under nothing, as wide as it.
    // It stands in its row where its item's order puts it (0392): Kaizen's switch puts its label first with order: -1.
    Object.assign(styles, { display: "flex", "flex-direction": own.row ? "row" : "column", "box-sizing": "content-box", "align-self": own.aside ? "auto" : item.alignSelf, order: item.order, "z-index": item.zIndex, ...(item.position !== "static" || grips(item) || item.opacity < 1 || item.mixBlendMode !== "normal" || item.isolation === "isolate" ? { position: "relative" } : {}), ...Object.fromEntries(${JSON.stringify(LINES)}.map((line) => [line, node.styles[line]])), "inline-size": (own.row ? undefined : own.across) ?? size.width, "block-size": (own.row && Math.min(above, under) >= 0 ? own.across : undefined) ?? size.height + Math.min(above, 0) + Math.min(under, 0) }, own.row ? { "flex-grow": item.flexGrow, "flex-shrink": item.flexShrink, "flex-basis": item.flexBasis } : {}, Math.min(above, under) < 0 ? { height: size.height + Math.min(above, 0) + Math.min(under, 0) + "px", "align-items": own.row && own.across !== undefined && String(child.computedStyleMap().get("height")) === "auto" && during(child, "align-self:flex-start!important", () => child.getBoundingClientRect().height) < size.height - 0.5 ? "stretch" : above >= 0 ? "flex-start" : under >= 0 ? "flex-end" : "center" } : {}, own.line || own.lies ? { display: "inline-flex", "vertical-align": item.verticalAlign, "inline-size": size.width, ...(own.line ? { ${JSON.stringify(LINED)}: "1" } : {}) } : {}, own.moved ? { "align-self": "stretch", "align-items": own.moved } : {});
    for (const size of ["inline-size", "block-size"]) styles[size] = styles[size] + "px";
    for (const [at, side] of SIDES.entries()) [styles["padding-" + side], styles["margin-" + side]] = [Math.max(0, own.pads[at]) + "px", own.stays[at]];
    if (own.hangs) {
      const { by: [dx, dy], over: [top, foot] } = own.hangs, room = around.get(child.parentElement).room[0], up = getComputedStyle(child.parentElement), px = (length) => Math.round(length * 100) / 100 + "px";
      const [left, high] = [size.left - child.parentElement.getBoundingClientRect().left - parseFloat(up.borderLeftWidth) - parseFloat(up.paddingLeft), px(size.height + top + foot)], right = room - left - size.width;
      const filled = String(child.computedStyleMap().get("width")) === "auto" && /^(block|flow-root|flex|grid|list-item)$/.test(laysOut(child)) && Math.abs(left - parseFloat(item.marginLeft)) < 0.5 && Math.abs(right - parseFloat(item.marginRight)) < 0.5;
      Object.assign(styles, { display: "flex", position: "relative", "align-self": "stretch", "vertical-align": "baseline", "align-items": "flex-start", "justify-content": "flex-start", "inline-size": px(room), width: "auto", height: high, "block-size": high, "padding-left": "0px", "padding-right": "0px", "margin-left": "0px", "margin-right": "0px" });
      delete styles[${JSON.stringify(LINED)}];
      const amid = !filled && !dx && left > 0.5 && Math.abs(left - right) < 1, end = !filled && !amid && right > -0.5 && right < left - 1;
      Object.assign(node.styles, { position: "absolute", top: px(own.pads[0] + top + dy), bottom: "auto", ...(amid ? { left: "50%", right: "auto" } : { left: end ? "auto" : px(left + dx), right: end || filled ? px(right - dx) : "auto" }), "margin-top": "0px", "margin-bottom": "0px", "margin-right": "0px", "margin-left": amid ? px(-size.width / 2) : "0px" });
    }
    // Across a column it holds an item that is wider than itself at its other end, or in its middle (0449): as wide as its room where the item is, or else as much narrower than the item.
    if (!own.row && !own.hangs && Math.min(own.pads[1], own.pads[3]) < 0) {
      const width = Math.round((size.width + Math.min(own.pads[1], 0) + Math.min(own.pads[3], 0)) * 100) / 100 + "px";
      Object.assign(styles, own.fills ? {} : { width, "inline-size": width }, { "align-items": own.pads[3] >= 0 ? "flex-start" : own.pads[1] >= 0 ? "flex-end" : "center" });
      Object.assign(bordered(child, node.styles), { width: size.width + "px", "align-self": "auto" });
    }
    if (own.tuck) ((length) => Object.assign(styles, { [own.row ? "width" : "height"]: length, [own.row ? "inline-size" : "block-size"]: length, "flex-basis": "auto", "justify-content": own.tuck.every(Boolean) ? "center" : !!own.tuck[0] !== own.turned ? "flex-end" : "flex-start" }))(Math.round((size[own.row ? "width" : "height"] + own.tuck[0] + own.tuck[1]) * 100) / 100 + "px");
    if (own.taken) ((along, used) => Object.assign(styles, { "flex-grow": "1", "flex-shrink": "1", "flex-basis": "0px", ["min-" + along]: "0px", "justify-content": own.taken.every(Boolean) ? "center" : own.taken[0] ? "flex-end" : "flex-start", [own.row ? "inline-size" : "block-size"]: Math.round((size[along] + used) * 100) / 100 + "px" }))(own.row ? "width" : "height", (own.row ? ["left", "right"] : ["top", "bottom"]).reduce((sum, side, i) => sum + (own.taken[i] ? parseFloat(item.getPropertyValue("margin-" + side)) : 0), 0));
    if (own.swings) {
      const px = ["width", "height"].map((side) => Math.round(size[side] * 100) / 100 + "px"), of = { width: px[0], "inline-size": px[0], height: px[1], "block-size": px[1] };
      Object.assign(styles, of, { position: "relative" });
      Object.assign(bordered(child, node.styles), of, { position: "absolute", top: own.pads[0] + "px", left: own.pads[3] + "px", right: "auto", bottom: "auto", ...Object.fromEntries(SIDES.map((side) => ["margin-" + side, "0px"])) });
    }
    if (own.hung && !own.line) {
      Object.assign(styles, { position: "relative", "align-items": "flex-start" });
      Object.assign(node.styles, { position: "absolute", top: above + "px", left: "0px", right: "auto", "margin-top": "0px", "margin-bottom": "0px", "margin-left": "0px", "margin-right": "0px" }, /^(auto|content)$/.test(item.flexBasis) ? {} : (bordered(child, node.styles), { width: size.width + "px" }), own.across === undefined ? { bottom: "auto" } : { bottom: under + "px", height: "auto" });
    }
    // What 0138 places stands in the box this item has in another mount (0272) as in its own: the box holds it, from where the box begins (0304).
    if (shifted(child)) {
      styles.position = "relative";
      // Less where it stands in the flow with no shift, which is where the box stands (0341): not only the parent's padding puts it there.
      const [seen, flow] = ["", ";position:static!important;transform:none!important;translate:none!important;scale:none!important"].map((css) => during(child, css, () => child.getBoundingClientRect()));
      // The box begins at its margin.
      const kept = getComputedStyle(child);
      node.styles.left = Math.round((seen.left - flow.left + parseFloat(kept.marginLeft)) * 100) / 100 + "px";
      node.styles.top = Math.round((seen.top - flow.top + parseFloat(kept.marginTop)) * 100) / 100 + "px";
    }
    // It is told from the boxes beside it by what is in it: where one of them is gone, a place is another's (0236).
    const box = { tag: "margin", classes: named, text: "", styles, marked: {}, children: [node] };
    // The space before it can be the margin of the item before it, with that one's token.
    const one = around.get(child.parentElement), k = one?.items.indexOf(child);
    boxes.push([box, node, own.apart && k && one.px[k][one.before] !== one.spaces[k] - trails(one, k - 1) ? [SIDES[one.before], one.items[k - 1], SIDES[one.after]] : undefined]);
    return box;
  };
  /**
   * The component of another contract that made an element, with what it was given (0167): of the components around the element, up to the next
   * element out or the one that is read, the outermost that another contract names. It counts where it made this one element and nothing beside it.
   */
  const madeBy = (el) => {
    const key = Object.keys(el).find((name) => /^__react(Fiber|InternalInstance)\\$/.test(name));
    let made;
    for (let at = window.dscOthers.length && key ? el[key].return : null; at && typeof at.type !== "string" && ![at.type, at.elementType].includes(window.dscOwn); at = at.return) {
      const other = window.dscOthers.find(([, one]) => at.type === one || at.elementType === one);
      if (other) made = [other[0], at];
    }
    if (!made) return undefined;
    const tops = (fiber) => (fiber ? [...(typeof fiber.type === "string" || fiber.tag === 6 ? [fiber] : tops(fiber.child)), ...tops(fiber.sibling)] : []);
    if (tops(made[1].child).length !== 1) return undefined;
    const given = Object.entries(made[1].memoizedProps ?? {});
    const plain = (value) => ["string", "number", "boolean"].includes(typeof value);
    const inside = (value) => (Array.isArray(value) ? value.some(inside) : !!value && typeof value === "object" && "$$typeof" in value);
    // One that came through a prop of this component is not named: which it is, is asked of that one's own contract.
    const whose = (value) => (value && !/^dsc-slot-/.test(value.key ?? "") ? window.dscOthers.find(([, one]) => one === value || one === value.type)?.[0] : undefined);
    const fills = Object.fromEntries(given.flatMap(([name, value]) => ((id) => (id === undefined ? [] : [[name, id]]))(whose(value))));
    const words = (value) => (Array.isArray(value) && value.length && !value.some(inside) ? value.filter((one) => plain(one) && typeof one !== "boolean").join("") : value);
    const [holds, dressed] = [given.filter(([, value]) => inside(value)).map(([name]) => name), given.filter(([name, value]) => /^(className|style)$/.test(name) && value).map(([name]) => name)];
    const focused = window.dscFocus.includes(el.closest("[data-dsc-at]").dataset.dscAt) && el.closest("[data-dsc]").querySelector(${JSON.stringify(FOCUSED)});
    const slot = /dsc-slot-([\\w$]+)$/.exec(made[1].key ?? "")?.[1];
    return { id: made[0], at: made[1].index, ...(slot === undefined ? {} : { slot }), props: Object.fromEntries(given.map(([name, value]) => [name, words(value)]).filter(([, value]) => plain(value))), ...(holds.length ? { holds } : {}), ...(Object.keys(fills).length ? { fills } : {}), ...(dressed.length ? { dressed } : {}), ...(focused && el.contains(focused) ? { focus: true } : {}) };
  };
  ${DRAWS_ONLY}
  /** How large, and where, a background's one picture is drawn in a box (0135): its own size, fitted, or given. */
  const placedIn = (s, img, inner) => {
    const own = [img.naturalWidth, img.naturalHeight];
    const fit = /^(cover|contain)$/.test(s.backgroundSize) && Math[s.backgroundSize === "cover" ? "max" : "min"](inner[0] / own[0], inner[1] / own[1]);
    const given = s.backgroundSize.split(" ").map((one, i) => (one.endsWith("%") ? (parseFloat(one) * inner[i]) / 100 : parseFloat(one)));
    const size = own.map((length, i) => (fit ? length * fit : given[i] >= 0 ? given[i] : given[1 - i] >= 0 ? (given[1 - i] * length) / own[1 - i] : length));
    const at = s.backgroundPosition.split(/ (?![^(]*\\))/).map((one, i) => [...one.matchAll(/(-?) ?([\\d.]+)(%|px)/g)].reduce((sum, [, minus, n, unit]) => sum + (minus ? -1 : 1) * (unit === "%" ? (n * (inner[i] - size[i])) / 100 : +n), 0));
    return { own, fit, size, at };
  };
  /** The picture a background shows once in a box, as a drawing or a fill of its own under what is in it (0135, 0332; for a ::before or ::after too, 0380). */
  /** A drawing in a file of its own, at the size it is shown at: put into the page apart from it, where neither one's rules reach the other. */
  const filed = (markup, [width, height], filters, fit = {}) => {
    const host = document.body.appendChild(document.createElement("div")), page = host.attachShadow({ mode: "open" }).appendChild(document.createElement("div"));
    page.innerHTML = markup;
    const drawing = page.querySelector("svg");
    if (drawing && !drawing.getAttribute("viewBox")) Object.entries(fit).forEach(([name, value]) => drawing.setAttribute(name, value));
    drawing?.setAttribute("style", "display:block;width:" + width + "px;height:" + height + "px");
    // Under a filter of colors alone the drawing is told in the colors that are seen (0448).
    page.setAttribute("style", "color:#000;filter:" + (filters || "none"));
    const told = drawing ? svgOf(drawing) : undefined;
    host.remove();
    return told;
  };
  /** The drawing an image element shows whole, where it shows an SVG file (0464), and whether the element has more than it: a border, room around it, a ground, round corners. */
  const fileOf = (el, s = getComputedStyle(el), [, base, data] = /^data:image\\/svg\\+xml[^,]*?(;base64)?,(.*)$/s.exec(el.currentSrc) ?? []) => {
    if (!window.dscCuts || data === undefined) return undefined;
    const pads = ["Left", "Right", "Top", "Bottom"].map((side) => parseFloat(s["padding" + side])), size = [el.clientWidth - pads[0] - pads[1], el.clientHeight - pads[2] - pads[3]], own = [el.naturalWidth, el.naturalHeight];
    if (!size.every((length) => length > 0) || s.objectPosition !== "50% 50%" || !(/^(fill|contain)$/.test(s.objectFit) || (s.objectFit === "scale-down" && own.every((length, i) => length >= size[i])))) return undefined;
    const drawing = filed(base ? new TextDecoder().decode(Uint8Array.from(atob(data), (one) => one.charCodeAt(0))) : decodeURIComponent(data), size, filtersOn(el), { viewBox: "0 0 " + own.join(" "), ...(s.objectFit === "fill" ? { preserveAspectRatio: "none" } : {}) });
    const framed = pads.some(Boolean) || SIDES.some((side) => parseFloat(s.getPropertyValue("border-" + side + "-width"))) || alphaOf(s.backgroundColor) > 0 || s.backgroundImage !== "none" || s.boxShadow !== "none" || /[1-9]/.test(s.borderRadius);
    return drawing && { drawing: { ...drawing, svg: drawing.svg.replace(/^<svg[^>]*/, (head) => head + ' data-cut="file"') }, framed, size };
  };
  /**
   * Where a picture that is shown once stands in its element, along both sides (0568). Where the element's size there is its own it is where it was put. Else it is
   * held to both sides where it is said to be all of the room, and to the far side where its place is told from there: what is in the element gives its size.
   */
  const pinnedBy = (el, sized, placed, at, size, inner, room = [0, 0, ...inner]) => Object.assign({}, ...[["left", "right", "width"], ["top", "bottom", "height"]].map(([near, far, length], k) => {
    const px = (n) => Math.round(n * 100) / 100 + "px", own = !el || /px$/.test(String(el.computedStyleMap().get(length))), laid = { [k ? "block-size" : "inline-size"]: px(size[k]) };
    if (!own && sized[k] === "100%" && Math.abs(size[k] - room[k + 2]) < 0.01) return { ...laid, [near]: px(at[k]), [far]: px(inner[k] - at[k] - size[k]), [length]: "auto" };
    if (!own && /^(100%|calc\\(100% [+-] [\\d.]+px\\))$/.test(placed[k])) return { ...laid, [near]: "auto", [far]: px(inner[k] - at[k] - size[k]), [length]: px(size[k]) };
    return { [near]: px(at[k]), [length]: px(size[k]) };
  }));
  const pictureOf = (img, s, at, size, styles, filters, el, inner = []) => {
    const [sized, placed] = [s.backgroundSize, s.backgroundPosition].map((said) => ((two) => [two[0], two[1] ?? "auto"])(said.split(/\\s+(?![^(]*\\))/)));
    // A picture that is a drawing is given as one, with its markup: Figma takes no SVG as a fill.
    const drawing = img.markup && filed(img.markup, size, filters);
    if (drawing && filters) styles.filter = "none";
    const fill = drawing ? {} : { "background-image": drawsOnly(styles["background-image"]), "background-size": "cover", "background-position": "50% 50%", "background-repeat": "no-repeat" };
    const picture = { tag: "::picture", classes: [], text: "", marked: {}, children: [], styles: { ...rest, color: hue(rest.color, filters), position: "absolute", "z-index": "-1", content: '""', ...pinnedBy(el, sized, placed, at, size, inner), ...fill }, ...(drawing || {}) };
    seat(Object.assign(styles, { "background-image": "none" }));
    return picture;
  };
  /**
   * A background clipped to the inside of a border that is seen through is a box of its own there (0450), under everything in its element, with the inner shadows, which begin
   * there too. \`size\`: the element's box inside its border.
   */
  /** A corner as a length: one in percent is of the box. */
  const corner = (said, w, h) => (said.endsWith("%") ? (parseFloat(said) / 100) * Math.min(w, h) : parseFloat(said));
  const halves = (shadows) => [true, false].map((inside) => shadows.split(/, (?![^(]*\\))/).filter((one) => /inset/.test(one) === inside && one !== "none").join(", ") || "none");
  const within = (s, node, size) => {
    const [pads, rims] = [["padding", ""], ["border", "Width"]].map(([kind, end]) => ["Top", "Right", "Bottom", "Left"].map((side) => parseFloat(s[kind + side + end])));
    const clear = ["Top", "Right", "Bottom", "Left"].some((side, i) => rims[i] > 0 && alphaOf(s["border" + side + "Color"]) < 1);
    if (!window.dscClips || !clear || !(s.backgroundClip === "padding-box" || (s.backgroundClip === "content-box" && !pads.some(Boolean))) || /url\\(/.test(s.backgroundImage) || (s.backgroundImage === "none" && alphaOf(s.backgroundColor) === 0) || !size.every((length) => length > 0)) return;
    const [inner, outer] = halves(node.styles["box-shadow"]), [w, h] = size.map((length) => Math.round(length * 100) / 100 + "px");
    const radii = ["top-left", "top-right", "bottom-right", "bottom-left"].map((at, k) => ["border-" + at + "-radius", Math.max(0, corner(node.styles["border-" + at + "-radius"], size[0] + rims[1] + rims[3], size[1] + rims[0] + rims[2]) - Math.max(rims[k < 2 ? 0 : 2], rims[k % 3 ? 1 : 3])) + "px"]);
    const moved = Object.fromEntries(["background-color", "background-image", "background-size", "background-position", "background-repeat", "background-blend-mode"].map((prop) => [prop, node.styles[prop]]));
    // Under what the background is told as boxes of its own there (0409), and as one of them.
    const [first, layers] = [node.children.findIndex((one) => one.tag === "::picture"), node.children.filter((one) => one.tag === "::picture")];
    if (layers.length === 1) layers[0].classes = ["dsc-layer-1"];
    const box = { tag: "::picture", classes: first < 0 ? [] : ["dsc-layer-" + (layers.length + 1)], text: "", marked: {}, children: [], styles: { ...rest, position: "absolute", "z-index": "-1", content: '""', left: "0px", top: "0px", right: "0px", bottom: "0px", width: "auto", height: "auto", "inline-size": w, "block-size": h, ...moved, "box-shadow": inner, ...Object.fromEntries(radii) } };
    node.children.splice(first < 0 ? node.children.length : first, 0, box);
    clips.push([box, node, moved]);
    const bare = { "background-color": "rgba(0, 0, 0, 0)", "background-image": "none", "background-clip": "border-box", "box-shadow": outer };
    seat(Object.assign(node.styles, bare));
  };
  const clips = [], inks = [], blacks = [];
  // A drawing with a line or a shadow around it in some mount is a box that has it, with the drawing in it (0455).
  // One that is clear, or as large as nothing, is no ring. Another element at its place in another mount is told by its classes.
  const casts = (said) => said.split(/, (?![^(]*\\))/).some((one) => ((tint) => tint !== undefined && alphaOf(tint) > 0 && /[1-9]/.test(one.slice(tint.length)))(/^[a-z-]+\\([^)]*\\)/.exec(one)?.[0]));
  const rung = window.dscRings ? [...document.querySelectorAll("[data-dsc] svg,[data-dsc] input")].filter((el) => (window.dscRings === true || window.dscRings.some((step) => el.matches(step))) && !el.parentElement.closest("svg") && planned(el) && !el.parentElement.hasAttribute("data-dsc") && ((s) => (!/^(none|auto)$/.test(s.outlineStyle) && parseFloat(s.outlineWidth) > 0 && alphaOf(s.outlineColor) > 0) || casts(s.boxShadow))(getComputedStyle(el))).map((el) => [path(el), [...el.classList]]) : [];
  const ringed = (el) => rung.length > 0 && ((at) => rung.some(([one, names]) => one === at && (!names.length || !el.classList.length || names.some((name) => el.classList.contains(name)))))(path(el));
  const walk = (el) => {
    const drawn = el instanceof SVGSVGElement;
    const shows = fieldWords(el);
    const { kids, texts, pieces } = shows ? { kids: [], texts: [], pieces: 0 } : wordsOf(el);
    const pseudo = shows || drawn || capped(el) ? [[], []] : [added(el, "::before"), added(el, "::after")];
    // Words with elements in them are one text: all the words in order, and no child elements. A text property replaces all the words of a text,
    // so this is not done where some of the words are a prop's. Each element between the words has to be in the line and have words of its own.
    // One way to join text nodes into words: every one in order, white space and all, and then what the browser does with white space:
    // a run of it shows as one space, unless the element keeps it as written.
    // Under pre-line runs of spaces fold and line breaks stay.
    const kept = getComputedStyle(el).whiteSpace, breaks = (one) => one.nodeName === "BR" && getComputedStyle(one).display !== "none";
    const joined = (text) => bare(/^(pre|pre-wrap|break-spaces)$/.test(kept) ? text : text.replace(kept === "pre-line" ? /[ \\t]+/g : RUN, " "));
    // A line break in them is one of the words (0520). One at their end breaks nothing.
    const broken = !shows && !drawn && el.querySelector("br") !== null, wordsIn = (one) => (one.nodeType === 3 ? joined("|" + one.data + "|").slice(1, -1) : breaks(one) ? "\\n" : [...one.childNodes].map(wordsIn).join(""));
    const said = !broken ? joined(el.textContent) : /^(pre|pre-wrap|break-spaces)$/.test(kept) ? wordsIn(el).replace(/\\n$/, "") : wordsIn(el).replace(/ *\\n */g, "\\n").replace(/ +/g, " ").replace(/^ +| +$|\\n$/g, "");
    const one = (pieces > 1 || (broken && pieces > 0)) && !pseudo[0].length && !pseudo[1].length && !said.includes(${JSON.stringify(MARKER)}) &&
      [...el.children].every((child) => breaks(child) || (getComputedStyle(child).display === "inline" && bare(child.textContent) !== "" && !child.querySelector("svg, img")));
    const text = shows ? shows.text : one ? said : joined([...el.childNodes].filter((node) => node.nodeType === 3).map((node) => node.data).join(""));
    const room = drawn || one ? new Map() : rooms.get(el);
    const children = shows?.placeholder ? [((node) => (seen.push([el, node, "::placeholder"]), node))({ tag: "::placeholder", classes: [], text: shows.placeholder, styles: read(el, "::placeholder"), marked: {}, children: [] })] : shows || drawn || one ? [] : [...pseudo[0], ...[...el.children].map((child) => Object.assign(inBox(child, walk(child)), room.has(child) ? { lead: room.get(child) } : {})), ...pseudo[1]];
    const picture = el instanceof HTMLImageElement && el.currentSrc.startsWith("data:") && el.naturalWidth > 0, file = picture && fileOf(el), shown = picture && !file;
    // A row of several areas is a box that is no element (0148): a grid of one row with the grid's columns and those areas, as large as its items together.
    const boxOf = (kids, items, more, sides = items.map((item) => item.getBoundingClientRect()), probe = blankIn(el), styles = read(probe)) => (probe.remove(), { tag: "areas", classes: [], text: "", marked: {}, children: kids,
      styles: Object.assign(styles, { display: "grid", "column-gap": getComputedStyle(el).columnGap, "inline-size": Math.max(...sides.map((one) => one.right)) - Math.min(...sides.map((one) => one.left)) + "px", "block-size": Math.max(...sides.map((one) => one.bottom)) - Math.min(...sides.map((one) => one.top)) + "px" }, more) });
    const [nodeOf, named] = [(item) => children[[...el.children].indexOf(item)], (name) => [...el.children].filter((item) => getComputedStyle(item).gridRowStart === name)];
    const rowBox = (row, items, tracks = String(el.computedStyleMap().get("grid-template-columns"))) => boxOf(items.map(nodeOf), items, { "grid-template-areas": '"' + row.join(" ") + '"', "grid-template-columns": tracks });
    // The rest of 0280 is such a column, where a row with more than one item in it is a row of its own.
    const beside = !drawn && besides(el), after = beside && beside.rest.map((row) => [row, [...new Set(row)].flatMap(named)]);
    const lined = beside ? [...named(beside.first).map(nodeOf), boxOf(after.flatMap(([row, items]) => (items.length > 1 ? [rowBox(row, items, beside.tracks.slice(1, beside.last ? -1 : undefined).join(" "))] : items.map(nodeOf))), after.flatMap(([, items]) => items),
      { "grid-template-areas": "none", "grid-template-columns": "none", "row-gap": getComputedStyle(el).rowGap, ...Object.fromEntries(${JSON.stringify(LINES)}.map((line) => [line, "dsc-rest"])) }), ...(beside.last ? named(beside.last).map(nodeOf) : [])]
      : (!drawn && besideLegend(el)) ? ((legend) => ((rest) => [nodeOf(legend), Object.assign(boxOf(children.filter((one) => rest.includes(one)), [...el.children].filter((one) => one !== legend && flows(one)), {}), { holds: true }), ...children.filter((one) => one !== nodeOf(legend) && !rest.includes(one))])(children.filter((one) => one !== nodeOf(legend) && !/^(absolute|fixed)$/.test(one.styles.position))))(besideLegend(el))
      : (!drawn && areaRows(el)) ? areaRows(el).map((row) => [row, [...new Set(row)].flatMap(named)]).flatMap(([row, items]) => (items.length && new Set(row).size > 1 ? [rowBox(row, items)] : items.map(nodeOf))) : children;
    const node = { tag: el.tagName.toLowerCase(), classes: [...el.classList], attrs: Object.fromEntries([...el.attributes].filter((one) => /^(data-(?!dsc)|aria-|(role|type|open|checked)$)/.test(one.name)).map((one) => [one.name, one.value])), text: drawn ? "" : text, styles: ease(el, read(el)), marked: {}, children: lined, ...(drawn ? svgOf(el) : file && !file.framed ? file.drawing : {}),
      ...(el.dataset.scope && el.dataset.part ? { mark: [el.dataset.scope, el.dataset.part] } : {}),
      ...((made) => (made ? { made } : {}))(madeBy(el)),
      ...(shown ? { picture: keyOf(el.currentSrc), natural: [el.naturalWidth, el.naturalHeight] } : {}),
      ...(pieces === 1 && !drawn ? { textAt: kids.indexOf(texts[0]) } : {}), ...(pieces === 1 && room.has(el) ? { textLead: room.get(el) } : {}), ...(one && ![...el.children].every(breaks) ? { inner: [...el.children].filter((child) => !breaks(child)).map((child) => child.tagName.toLowerCase()) } : {}) };
    // The content of a fieldset beside its legend: a box with the fieldset's layout, in a column under the legend.
    for (const box of node.children.filter((one) => one.holds)) {
      const legend = besideLegend(el), at = legend.getBoundingClientRect(), all = el.getBoundingClientRect(), own = getComputedStyle(el), px = (prop) => parseFloat(own.getPropertyValue(prop)) || 0, way = node.styles.display.replace("inline-", "");
      const [width, height] = [el.clientWidth - px("padding-left") - px("padding-right"), all.bottom - px("border-bottom-width") - px("padding-bottom") - Math.max(all.top + px("border-top-width"), at.bottom + (parseFloat(getComputedStyle(legend).marginBottom) || 0))];
      Object.assign(box.styles, Object.fromEntries(HELD.map((prop) => [prop, node.styles[prop]])), { display: way, "inline-size": width + "px", "block-size": height + "px" }, String(el.computedStyleMap().get("height")) === "auto" ? {} : { "flex-grow": "1" });
      Object.assign(node.styles, STACK, { display: node.styles.display.replace("grid", "flex") });
      contents.push([box, node, way]);
    }
    if (frames.has(el)) {
      const { lower, gap } = frames.get(el), box = { tag: "::picture", classes: [], text: "", marked: {}, children: [], styles: { ...rest, position: "absolute", "z-index": "-1", content: '""', left: "0px", top: lower + "px", right: "0px", bottom: "0px", width: "auto", height: "auto", "box-sizing": "border-box", "inline-size": el.offsetWidth + "px", "block-size": el.offsetHeight - lower + "px", ...paintOf(el) } };
      node.children.push(box);
      contents.push([box, el]);
      seat(Object.assign(node.styles, gap ? { "dsc-notch": "1" } : {}));
    }
    // With an item in a box for its own alignment, and the others at the top, a baseline has nothing to align (0219).
    const line = around.get(el), top = el.getBoundingClientRect().top + parseFloat(getComputedStyle(el).borderTopWidth) + parseFloat(getComputedStyle(el).paddingTop);
    const apart = (item) => item.nodeType === 1 && wanted.has(path(item)) && held(item)?.moved;
    if (line?.based) Object.assign(node.styles, { "align-items": "flex-start", ...(line.lined ? { "${BASED}": "1" } : {}) });
    if (node.styles["align-items"] === "baseline" && line?.way === "row" && line.items.some(apart) && line.items.every((item) => apart(item) || (item.nodeType === 1 && Math.abs(item.getBoundingClientRect().top - top) < 0.5))) node.styles["align-items"] = "flex-start";
    // The page's text color does not reach a drawing in a file.
    const black = file && hue("rgb(0, 0, 0)", filtersOn(el));
    if (file) blacks.push([node, { color: black, "-webkit-text-fill-color": black }]), Object.assign(node.styles, blacks.at(-1)[1]);
    if (file?.framed) node.children.push({ tag: "::picture", classes: [], text: "", marked: {}, children: [], ...file.drawing, styles: { ...rest, content: '""', "flex-shrink": "0", width: file.size[0] + "px", height: file.size[1] + "px", "inline-size": file.size[0] + "px", "block-size": file.size[1] + "px", color: black, "-webkit-text-fill-color": black } }), Object.assign(node.styles, { display: /^inline/.test(node.styles.display) ? "inline-flex" : node.styles.display === "none" ? "none" : "flex", "flex-direction": "row", "align-items": "flex-start" });
    // A picture a background shows once, at a size or a place of its own, is a box of its own under everything in its element (0135): out of
    // the layout, as large as the picture is drawn there and wholly inside the element, which is left without it and holds it by a position.
    const [s, img] = [getComputedStyle(el), window.dscPictures.get(drawsOnly(getComputedStyle(el).backgroundImage))];
    const inner = [el.offsetWidth - parseFloat(s.borderLeftWidth) - parseFloat(s.borderRightWidth), el.offsetHeight - parseFloat(s.borderTopWidth) - parseFloat(s.borderBottomWidth)];
    const { own, fit, size, at } = img ? placedIn(s, img, inner) : { own: [] };
    // One that leaves none of its element free shows a piece of itself: said with its size and place in percents of it (0214), unless it covers from the middle.
    const piece = (size, at, inner) => size.every((length, i) => at[i] <= 0.01 && at[i] + length >= inner[i] - 0.01) && [size.map((length, i) => (100 * length) / inner[i] + "%").join(" "), size.map((length, i) => (length - inner[i] < 0.01 ? 50 : (100 * at[i]) / (inner[i] - length)) + "%").join(" ")];
    const whole = !drawn && own[0] && !img.markup && inner.every((length) => length > 0) && s.backgroundOrigin === "padding-box" && !(fit && s.backgroundPosition === "50% 50%") && !(s.backgroundSize === "auto" && s.backgroundRepeat === "repeat") && piece(size, at, inner);
    if (shown && s.objectFit === "cover" && s.objectPosition !== "50% 50%") {
      const box = ["inline-size", "block-size"].map((side) => parseFloat(node.styles[side]));
      const by = Math.max(box[0] / el.naturalWidth, box[1] / el.naturalHeight);
      const large = [el.naturalWidth * by, el.naturalHeight * by];
      const from = s.objectPosition.split(" ").map((one, i) => (one.endsWith("%") ? (parseFloat(one) * (box[i] - large[i])) / 100 : parseFloat(one)));
      const seen = box.every((length) => length > 0) && piece(large, from, box);
      if (seen) Object.assign(node.styles, { "object-fit": seen.join(" at "), "object-position": "50% 50%" });
    }
    if (whole) Object.assign(node.styles, { "background-image": drawsOnly(node.styles["background-image"]), "background-size": whole[0], "background-position": whole[1], "background-repeat": "no-repeat" });
    // A drawing is one also where it is fitted in the middle, which a fill would say of any other picture (0332).
    else if (!drawn && own[0] && s.backgroundRepeat === "no-repeat" && s.backgroundOrigin === "padding-box" && !(fit && s.backgroundPosition === "50% 50%" && !img.markup) && at.every((from, i) => from >= 0 && from + size[i] <= inner[i] + 0.01)) {
      node.children.push(pictureOf(img, s, at, size, node.styles, filtersOn(el), el, inner));
    }
    // Gradients each drawn once at a size and a place of their own are each a box of its own under what is in the element (0409): a tick of two strokes, a knob.
    const images = drawn ? [] : layersOf(s.backgroundImage), drawing = images.flatMap((one, i) => (one === "none" ? [] : [i])), grads = drawing.map((i) => images[i]);
    const [sizes, places, repeats] = [s.backgroundSize, s.backgroundPosition, s.backgroundRepeat].map((list) => ((said) => drawing.map((i) => said[i % said.length]))(layersOf(list)));
    const box = s.backgroundOrigin.split(", ")[0] === "content-box" ? [parseFloat(s.paddingLeft), parseFloat(s.paddingTop), el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight), el.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom)] : [0, 0, el.clientWidth, el.clientHeight];
    const layers = grads.map((one, i) => {
      const size = ((said) => [said[0], said[1] ?? "auto"].map((v, k) => (v === "auto" ? box[k + 2] : v.endsWith("%") ? (parseFloat(v) * box[k + 2]) / 100 : /px$/.test(v) ? parseFloat(v) : NaN)))(sizes[i].split(" "));
      const at = places[i].split(" ").map((v, k) => (v.endsWith("%") ? (parseFloat(v) * (box[k + 2] - size[k])) / 100 : /px$/.test(v) ? parseFloat(v) : NaN));
      const round = /^radial-gradient\\((circle |ellipse )?closest-side, (.*)\\)$/.exec(one), stops = round?.[2].split(/, (?![^(]*\\))/).map((stop, k, all) => ((m) => (m ? [m[1], parseFloat(m[2])] : [stop, k === 0 ? 0 : k === all.length - 1 ? 100 : NaN]))(/^(.*) ([\\d.]+)%$/.exec(stop)));
      // A circle in a box that is not square stands in the middle of it, as large as its shorter side.
      if (round?.[1] === "circle ") ((m) => size.forEach((length, k) => ((at[k] += (length - m) / 2), (size[k] = m))))(Math.min(...size));
      // A place in a stop worked out from a percent and pixels is the percent of the gradient's line it comes to.
      const line = ((deg) => Math.abs(size[0] * Math.sin(deg)) + Math.abs(size[1] * Math.cos(deg)))((parseFloat(/^linear-gradient\\((-?[\\d.]+)deg/.exec(one)?.[1] ?? "180") * Math.PI) / 180);
      const plain = one.replace(/calc\\((-?[\\d.]+)% ([+-]) ([\\d.]+)px\\)/g, (_, p, sign, px) => Math.round((Number(p) + ((sign === "-" ? -1 : 1) * Number(px) * 100) / line) * 100) / 100 + "%");
      const image = round ? (stops.every(([, n]) => n >= 0) ? "radial-gradient(" + stops.map(([color, n]) => color + " " + Math.round((n / Math.SQRT2) * 100) / 100 + "%").join(", ") + ")" : undefined) : /^radial/.test(one) ? undefined : plain;
      return image && [...size, ...at].every((n) => n >= 0) && at.every((from, k) => from + size[k] <= box[k + 2] + 0.01) ? [image, at[0] + box[0], at[1] + box[1], ...size] : undefined;
    });
    if (grads.length && grads.every((one) => /^(linear|radial)-gradient\\(/.test(one)) && !(layersOf(s.backgroundSize).length === 1 && /^(auto|cover|contain|100% 100%)$/.test(sizes[0])) && repeats.every((one) => one === "no-repeat") && layers.every(Boolean)) {
      for (const [i, [image, ...place]] of [...layers.entries()].reverse()) {
        const [sized, placed] = [sizes[i], places[i]].map((said) => ((two) => [two[0], two[1] ?? "auto"])(said.split(/\\s+(?![^(]*\\))/)));
        const stands = pinnedBy(/^radial-gradient\\(circle /.test(grads[i]) ? undefined : el, sized.map((one) => (one === "auto" ? "100%" : one)), placed, place.slice(0, 2), place.slice(2), [el.clientWidth, el.clientHeight], box);
        node.children.push({ tag: "::picture", classes: layers.length > 1 ? ["dsc-layer-" + (i + 1)] : [], text: "", marked: {}, children: [], styles: { ...rest, position: "absolute", "z-index": "-1", content: '""', ...stands, "background-image": hue(image, filtersOn(el)), "background-size": "100% 100%", "background-position": "0% 0%", "background-repeat": "no-repeat" } });
      }
      seat(Object.assign(node.styles, { "background-image": "none", "background-origin": "padding-box" }));
    }
    // A spinner's ring is asked first: it has its ground in its drawing (0295).
    if (!node.svg && !shown && node.text === "" && !node.children.length) {
      if (!el.parentElement.hasAttribute("data-dsc")) shape(el, node);
      else {
        // The component's own element stays a box, and has the drawing in it (0512).
        const inside = { tag: "::picture", classes: [], text: "", marked: {}, children: [], styles: { ...node.styles } };
        shape(el, inside);
        if (inside.svg) {
          const bare = { "background-color": "rgba(0, 0, 0, 0)", "clip-path": "none", "mask-image": "none", ...Object.fromEntries(SIDES.flatMap((one) => [["border-" + one + "-width", "0px"], ["padding-" + one, "0px"]])) };
          if (/data-cut="(native|ring|arrow)"/.test(inside.svg)) Object.assign(node.styles, { width: el.offsetWidth + "px", height: el.offsetHeight + "px", "box-sizing": "border-box", "inline-size": el.offsetWidth + "px", "block-size": el.offsetHeight + "px" });
          Object.assign(inside.styles, { ...rest, content: '""', width: "100%", height: "100%", "inline-size": node.styles["inline-size"], "block-size": node.styles["block-size"], color: inside.styles.color, "-webkit-text-fill-color": inside.styles.color });
          Object.assign(node.styles, bare, { display: /^inline/.test(node.styles.display) ? "inline-flex" : node.styles.display === "none" ? "none" : "flex", "flex-direction": "row", "align-items": "flex-start" });
          node.children.push(inside);
          stands.push([inside, node, bare]);
        }
      }
    }
    if (!node.svg && !shown) within(s, node, inner);
    // A background of one color clipped to the content box is a box of its own under everything in its element too (0324).
    const inset = ["Top", "Right", "Bottom", "Left"].map((side) => [parseFloat(s["padding" + side]), parseFloat(s["border" + side + "Width"])]);
    if (!drawn && s.backgroundClip === "content-box" && s.backgroundImage === "none" && s.boxShadow === "none" && alphaOf(s.backgroundColor) > 0 && inset.some(([pad]) => pad > 0)) {
      const round = (k) => Math.max(0, corner(s[["borderTopLeftRadius", "borderTopRightRadius", "borderBottomRightRadius", "borderBottomLeftRadius"][k]], el.offsetWidth, el.offsetHeight) - Math.max(...[k < 2 ? 0 : 2, k % 3 ? 1 : 3].map((at) => inset[at][0] + inset[at][1]))) + "px";
      const [left, top, width, height] = [inset[3][0], inset[0][0], el.clientWidth - inset[1][0] - inset[3][0], el.clientHeight - inset[0][0] - inset[2][0]].map((length) => Math.round(length * 100) / 100 + "px");
      node.children.push({ tag: "::picture", classes: [], text: "", marked: {}, children: [], styles: { ...rest, position: "absolute", "z-index": "-1", content: '""', left, top, width, height, "background-color": node.styles["background-color"], ...Object.fromEntries(["top-left", "top-right", "bottom-right", "bottom-left"].map((at, k) => ["border-" + at + "-radius", round(k)])) } });
      seat(Object.assign(node.styles, { "background-color": "rgba(0, 0, 0, 0)", "background-clip": "border-box" }));
    }
    if (node.svg && ringed(el)) {
      const { svg, altered } = node, inside = { tag: "::picture", classes: [], text: "", marked: {}, children: [], svg, ...(altered ? { altered } : {}), styles: { ...rest, content: '""', width: "100%", height: "100%", "inline-size": node.styles["inline-size"], "block-size": node.styles["block-size"], color: node.styles.color, "-webkit-text-fill-color": node.styles.color } };
      for (const key of ["svg", "altered"]) delete node[key];
      node.children.push(inside);
      Object.assign(node.styles, { display: /^inline/.test(node.styles.display) ? "inline-flex" : node.styles.display === "none" ? "none" : "flex", "flex-direction": "row", "align-items": "flex-start", "background-color": "rgba(0, 0, 0, 0)" });
      inks.push([inside, node]);
    }
    seen.push([el, node]);
    return node;
  };
  // A mount's box is the page's own, or, under a wrapper, one drawn inside it: not there where the mount threw or the wrapper showed nothing.
  const roots = [...document.querySelectorAll("[data-dsc-at]")].map((at) => (at.hasAttribute("data-dsc") ? at : at.querySelector("[data-dsc]"))).map((host) => (host?.firstElementChild ? walk(host.firstElementChild) : null));
  // A font family this machine does not have: words set in it are as wide as in the font behind it, whichever of two fonts stands there.
  // One that is another browser's word for the system's font (-apple-system, ui-sans-serif) is no font a machine can lack: what stands behind it is what is seen (0229).
  // A family the page declares is asked of the page: it is lacking where none of its fonts came. The words need not be in the plain weight asked here.
  const span = (font) => ((pen.font = "72px " + font), pen.measureText("mmmmmmmmmmlli").width);
  const own = (first) => [...document.fonts].filter((face) => face.family.replace(/^["']|["']$/g, "").toLowerCase() === first.replace(/^["']|["']$/g, "").toLowerCase());
  const lacks = (first) => (own(first).length ? own(first).every((face) => face.status !== "loaded") : ["monospace", "serif"].every((behind) => span(first + ", " + behind) === span(behind)));
  // Only what draws letters asks for a font: a page loads none for a box with no words (0500).
  const letters = ([el, node, which]) => node.text !== "" || which === "::placeholder" || (/^(INPUT|TEXTAREA)$/.test(el.tagName) && !/^(checkbox|radio|range|color|file|hidden|image)$/.test(el.type) ? el.value + el.placeholder !== "" : el.tagName === "SELECT" && !!el.selectedOptions[0]?.text);
  const missing = [...new Set(seen.filter(letters).map(([el, , which]) => getComputedStyle(el, which).fontFamily.split(",")[0].trim()))].filter((first) => first && !/^(-|ui-)/.test(first) && lacks(first)).sort();
  // A token is a custom property that holds at the box a component is mounted in, wherever it was set: on the page's root, or on what the
  // setup file's wrapper draws around that box (a theme that sets its spacing on its own element).
  const html = document.documentElement;
  // A browser cuts a line to whole pixels of its screen (0186), and under a zoom these are too small to see: what the styles state is told beside it (0489).
  html.style.setProperty("zoom", "1000", "important");
  for (const [el, node, which] of seen) for (const prop of ${JSON.stringify([...WIDTHS, "outline-width", "outline-offset"])}) if (parseFloat(node.styles[prop]))
    ((said, off = Math.abs(parseFloat(said) - parseFloat(node.styles[prop]))) => off && off < 0.5 && (node.styles["${CUT}" + prop] = said))(getComputedStyle(el, which).getPropertyValue(prop));
  html.style.removeProperty("zoom");
  const { tokens, markers } = (${TOKENS})();
  for (const [name, marker] of markers) html.style.setProperty(name, marker, "important");
  // The same at every mount's box and at everything around it, in one rule: the root's value does not reach a box under an element that sets
  // the property again, and what a box inherits (the size of its letters) was made of the token by the element that set it.
  document.head.appendChild(document.createElement("style")).textContent = ":has([data-dsc]),[data-dsc]{" + markers.map(([name, marker]) => name + ":" + marker + "!important").join(";") + "}";
  for (const [el, node, which] of seen) node.marked = which ? read(el, which) : ease(el, read(el));
  for (const [inside, node, bare] of stands) (inside.marked = { ...inside.styles, "background-color": node.marked["background-color"] }), Object.assign(node.marked, bare);
  for (const [el, node, which = ""] of seen) if (Object.values(el.dscThemed?.[which] ?? {}).some((set) => Object.keys(set).length)) node.themed = el.dscThemed[which];
  for (const node of cut) asCut(node.marked);
  for (const [node, told] of blacks) Object.assign(node.marked, told);
  for (const [box, node, moved] of clips) (box.marked = { ...box.styles, ...Object.fromEntries(Object.keys(moved).map((prop) => [prop, node.marked[prop]])), "box-shadow": halves(node.marked["box-shadow"])[0] }), Object.assign(node.marked, { "background-color": "rgba(0, 0, 0, 0)", "background-image": "none", "box-shadow": halves(node.marked["box-shadow"])[1] });
  for (const [inside, node] of inks) (inside.marked = { ...inside.styles, color: node.marked.color }), (node.marked["background-color"] = "rgba(0, 0, 0, 0)");
  for (const [, node] of seen) for (const box of node.children) if (box.tag === "areas") box.marked = { ...box.styles, "column-gap": node.marked["column-gap"] };
  for (const [box, of, way] of contents) if (of.nodeType) box.marked = { ...box.styles, ...paintOf(of) }; else (box.marked = { ...box.styles, ...Object.fromEntries(HELD.map((prop) => [prop, of.marked[prop]])), display: way }), Object.assign(of.marked, STACK, { display: of.styles.display });
  const margins = new Map(seen.filter(([, , which]) => !which).map(([el, node]) => [el, { ...node.marked }]));
  for (const [box, node, from] of boxes) {
    if (box) box.marked = { ...box.styles, ...Object.fromEntries(SIDES.map((side) => [(box.styles["padding-" + side] === "0px" ? "margin-" : "padding-") + side, node.marked["margin-" + side]])), ...(from ? { ["padding-" + from[0]]: margins.get(from[1])["margin-" + from[2]] } : {}) };
    for (const side of SIDES) node.styles["margin-" + side] = node.marked["margin-" + side] = "0px";
  }
  // A lacking family whose every @font-face takes it from the web (0374): the page is offline, so the project has to give it.
  const faces = (rules) => [...rules].flatMap((rule) => (rule.cssRules ? faces(rule.cssRules) : rule instanceof CSSFontFaceRule ? [rule.style] : []));
  const declared = [...document.styleSheets].flatMap((sheet) => { try { return faces(sheet.cssRules); } catch { return []; } });
  const fetched = missing.filter((first) => ((all) => all.length && all.every((face) => ((urls) => urls.length && urls.every((one) => /^(https?:)?\\/\\//.test(one)))([...face.getPropertyValue("src").matchAll(/url\\(\\s*["']?([^"')]+)/g)].map((one) => one[1]))))(declared.filter((face) => face.getPropertyValue("font-family").replace(/["']/g, "").trim().toLowerCase() === first.replace(/["']/g, "").toLowerCase())));
  return { tokens, roots, pictures, missing, fetched, beside: !!window.dscBeside };
})()`;

/** Where Chrome, Chromium and Edge usually are, in the order they are tried. */
function usualPlaces(): string[] {
  const env = process.env;
  if (process.platform === "darwin") return ["Google Chrome", "Chromium", "Microsoft Edge"].map((name) => `/Applications/${name}.app/Contents/MacOS/${name}`);
  if (process.platform === "win32") {
    const folders = [env.PROGRAMFILES, env["PROGRAMFILES(X86)"]].filter((folder): folder is string => !!folder);
    return ["Google\\Chrome\\Application\\chrome.exe", "Microsoft\\Edge\\Application\\msedge.exe"].flatMap((exe) => folders.map((folder) => path.join(folder, exe)));
  }
  const folders = (env.PATH ?? "").split(path.delimiter).filter(Boolean);
  return ["google-chrome", "chromium", "chromium-browser", "microsoft-edge"].flatMap((name) => folders.map((folder) => path.join(folder, name)));
}

interface Chrome {
  send<T = unknown>(method: string, params?: object, sessionId?: string): Promise<T>;
  /** Gives up on the browser: whatever is asked and not answered fails, with this as the reason. */
  stop(why: string): void;
  close(): Promise<void>;
}

/** Starts the browser on a profile of its own and speaks the DevTools protocol over its pipe: JSON messages, each ended by a zero byte. */
function launch(exe: string): Chrome {
  const profile = mkdtempSync(path.join(os.tmpdir(), "dsc-chrome-"));
  const child = spawn(exe, ["--headless", "--remote-debugging-pipe", `--user-data-dir=${profile}`, ...FLAGS], { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"] });
  const [input, output] = [child.stdio[3] as Writable, child.stdio[4] as Readable];
  const waiting = new Map<number, { method: string; resolve: (result: never) => void; reject: (error: Error) => void }>();
  let last = 0;
  let buffer = "";
  let stopped: Error | undefined;
  const stop = (why: string) => {
    stopped ??= new Stopped(`the browser at ${exe} ${why}`);
    for (const entry of waiting.values()) entry.reject(stopped);
    waiting.clear();
  };
  const gone = new Promise<void>((resolve) => {
    child.on("error", (error: NodeJS.ErrnoException) => (stop(`could not be started (${error.code ?? error.message})`), resolve()));
    child.once("exit", () => (stop("closed before it answered"), resolve()));
  });
  // A pipe to a browser that is gone fails. Its exit has already said so.
  for (const pipe of [input, output]) pipe.on("error", () => {});
  output.setEncoding("utf8").on("data", (text: string) => {
    const pieces = text.split("\0");
    pieces[0] = buffer + pieces[0];
    buffer = pieces.pop() ?? "";
    for (const piece of pieces) {
      let message: { id?: number; result?: unknown; error?: { message: string } };
      try {
        message = JSON.parse(piece) ?? {};
      } catch {
        return stop("gave an answer that could not be read");
      }
      const entry = waiting.get(message.id ?? 0);
      waiting.delete(message.id ?? 0);
      if (message.error) entry?.reject(new Error(`the browser refused ${entry.method}: ${message.error.message}`));
      else entry?.resolve(message.result as never);
    }
  });
  const write = (id: number, method: string, params: object, sessionId?: string) => input.write(`${JSON.stringify({ id, method, params, sessionId })}\0`);
  return {
    stop,
    send: (method, params = {}, sessionId) =>
      new Promise((resolve, reject) => {
        if (stopped) return reject(stopped);
        waiting.set(++last, { method, resolve, reject });
        write(last, method, params, sessionId);
      }),
    async close() {
      stop("was closed");
      write(0, "Browser.close", {});
      const timer = setTimeout(() => child.kill("SIGKILL"), 5000);
      await gone;
      clearTimeout(timer);
      // A process of its own that the browser leaves behind can hold on to the pipes, and the run would never end (0582).
      for (const pipe of [input, output]) pipe.destroy();
      try {
        rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
      } catch {
        // A temp folder that will not go is not worth failing for.
      }
    },
  };
}

/** An .svg file as a component (0076): its own element, taking the props it is given. */
function svgComponent(text: string): string {
  const [, attrs = "", inner = ""] = /<svg\b([^>]*)>([\s\S]*)<\/svg>/.exec(text) ?? [];
  const own: Record<string, string> = {};
  for (const [, name, , value] of attrs.matchAll(/([\w:-]+)\s*=\s*(["'])(.*?)\2/g)) {
    if (name !== "style") own[name === "class" ? "className" : /^(aria|data)-/.test(name!) ? name! : name!.replace(/[-:](\w)/g, (_, letter: string) => letter.toUpperCase())] = value!;
  }
  return `import { createElement } from "react";\nconst Svg = (props) => createElement("svg", { ...${JSON.stringify(own)}, ...props, dangerouslySetInnerHTML: { __html: ${JSON.stringify(inner)} } });\nexport default Svg;\nexport const ReactComponent = Svg;\n`;
}
const SVG = "dsc-svg";
/** What the page said, in the setup's words where the setup can put it right. */
export const plain = (message: string): string => (message.includes("tag name provided ('data:image/svg") ? 'an .svg file is used as a component. If your build makes components of them, say "svg": "component" under code in dsc.config.json' : message.startsWith("No loader is configured") ? `${message}. If your build changes such files before a browser sees them (Sass, Less), name a script with its steps under code.plugins in dsc.config.json` : message);
/** When this run began. */
const STARTED = Date.now();
/** `paths`: the picture files of the bundle, by the hash of their bytes, each with its path from the project's folder. */
type Built = { js: string; css: string; paths: Map<string, string>; sheets: string[]; scripts: string[]; wrapped: boolean; given: Record<string, string | number | boolean> };
const sha1 = (bytes: Uint8Array): string => createHash("sha1").update(bytes).digest("hex");

/** The props a case has switched, but for those that leave out a text a property shows (0236). One that a variant gives it (0539) is as any other. */
const turned = ({ flip, props }: RenderCase): string[] => (flip?.split(",") ?? []).filter((one) => textOf(one) === undefined || textOf(one)! in props);
const lacks = (one: RenderCase): boolean => turned(one).length < (one.flip?.split(",") ?? []).length;
/** For each case that leaves a text out, the one that is the same with it: both by their place in the list. */
function likes(cases: RenderCase[]): Record<string, string> {
  const key = (one: RenderCase) => JSON.stringify([Object.entries(one.values).sort(), one.state, turned(one), one.width]);
  const all = new Map(cases.flatMap((one, index) => (one.without === undefined && !lacks(one) ? [[key(one), String(index)] as const] : [])));
  return Object.fromEntries(cases.flatMap((one, index) => ((to) => (to !== undefined && (lacks(one) || (one.without !== undefined && !/^[*=]/.test(one.without) && !(one.without in one.values))) ? [[String(index), to]] : []))(all.get(key(one)))));
}
/** For each case with a true/false prop switched, the one that is the same with none: both by their place in the list. */
function rests(cases: RenderCase[]): Record<string, string> {
  const key = ({ values, state, width }: RenderCase) => JSON.stringify([Object.entries(values).sort(), state, width]), plain = cases.map((one, index) => [key(one), index, one.flip === undefined && one.without === undefined] as const);
  const all = new Map(plain.flatMap(([name, index, rest]) => (rest ? [[name, String(index)] as const] : [])));
  return Object.fromEntries(plain.flatMap(([name, index, rest]) => (!rest && all.has(name) ? [[String(index), all.get(name)!]] : [])));
}
let trials = 0;
/**
 * A build step of the project's own that sees a trial (0246): it reads a file from the disk, so for as long as it takes the trial's text stands in
 * one beside the real one, where the paths in it still lead where they did.
 */
const seeing = (step: Plugin, tried: (file: string) => string | undefined): Plugin => ({ ...step, setup: (hooks) => step.setup(Object.assign(Object.create(hooks) as typeof hooks, { onLoad: ((how, load) => hooks.onLoad(how, async (args) => {
  const text = args.namespace === "file" ? tried(args.path) : undefined;
  if (text === undefined) return load(args);
  const beside = path.join(path.dirname(args.path), `.dsc-trial-${process.pid}-${++trials}-${path.basename(args.path)}`);
  writeFileSync(beside, text);
  try {
    return await load({ ...args, path: beside });
  } finally {
    unlinkSync(beside);
  }
})) as typeof hooks.onLoad })) });
/** One script and one stylesheet for a component, made in memory. The script leaves `mount(index, props)` in the page. */
async function bundle(options: RenderOptions, job: RenderJob, steps: Plugin[], inputs?: Set<string>): Promise<Built | { error: string; own?: true }> {
  const from = (file: string) => JSON.stringify(`./${file}`);
  // What goes around the component (0413) stands within what goes around every component.
  const outer = [options.wrapper, job.parent].flatMap((one) => (one ? [one] : []));
  const around = [...outer.map((one, n) => `import { ${one.exportName} as Around${n} } from ${from(one.file)};`),
    `const Wrapper = ${outer.length ? `(props) => ${outer.reduceRight((within, _, n) => `createElement(Around${n}, null, ${within})`, "props.children")}` : "null"};`].join("\n");
  // A value that is what a file of the project exports (0413) is given by the bundle, and is no script of the component's.
  const samples = Object.entries(job.given ?? {}).flatMap(([name, value]) => ((one) => (one ? [{ name, ...one }] : []))(exported(value)));
  const entry = [...options.styles.map((file) => `import ${from(file)};`), `import { ${job.exportName} as Component } from ${from(job.file)};`, around, MOUNT].join("\n");
  const root = path.resolve(options.root);
  const slashed = (file: string) => file.split(path.sep).join("/");
  // The components of other contracts that this one's bundle holds are given to the page by their contracts' ids (0167): an element they made is said as theirs.
  // One that a prop of this component is given is there whatever the bundle holds (0168).
  const fills = Object.entries(job.slots ?? {});
  const there = (job.others ?? []).filter((one) => inputs?.has(one.file) || fills.some(([, { id }]) => id === one.id));
  const nested = there.map((one, n) => `import { ${one.exportName} as Other${n} } from ${from(one.file)};`).join("\n");
  const contents = [entry, nested, ...samples.map((one, n) => `import { ${one.exportName} as Sample${n} } from ${from(one.file)};`), `window.dscGiven = {${samples.map((one, n) => `${JSON.stringify(one.name)}: Sample${n}`).join(", ")}};`, `window.dscOthers = [${there.map((one, n) => `[${JSON.stringify(one.id)}, Other${n}]`).join(", ")}];`,
    `window.dscSlots = {${fills.map(([name, { id, props, bare }]) => `${JSON.stringify(name)}: [Other${there.findIndex((one) => one.id === id)}, ${JSON.stringify(props)}, ${!!bare}]`).join(", ")}};`].join("\n");
  const other = { ...options.texts, ...options.sheets?.[job.key] };
  try {
    const { outputFiles, metafile } = await build({
      stdin: { contents, resolveDir: root },
      absWorkingDir: root,
      bundle: true,
      write: false,
      outdir: "dsc-out",
      format: "iife",
      platform: "browser",
      jsx: "automatic",
      resolveExtensions: [".tsx", ".ts", ".jsx", ".js", ".css", ".json", ".mjs", ".mts"], // the bundler's own, and then what a project's build also finds in a folder (0150)
      define: { "process.env.NODE_ENV": '"production"', ...options.define },
      loader: Object.fromEntries([...PICTURES, ...FONTS].map((ending) => [ending, "dataurl" as const])),
      metafile: true,
      logLevel: "silent",
      // A trial's text stands in for the file. Every other file is read as it is.
      plugins: [
        ...steps.map((step) => seeing(step, (file) => other[slashed(path.relative(root, file))])),
        { name: "dsc-trial", setup: (hooks) => hooks.onLoad({ filter: /\.(css|[cm]?[jt]sx?)$/ }, (args) => { const text = other[slashed(path.relative(root, args.path))]; return text === undefined ? undefined : { contents: text, resolveDir: path.dirname(args.path), loader: args.path.endsWith(".module.css") ? "local-css" : args.path.endsWith("css") ? "css" : args.path.endsWith("x") ? "tsx" : "ts" }; }) },
        // An .svg a script imports is a component where the setup says so, or the import does (0076). One a stylesheet names is a picture.
        { name: SVG, setup: (hooks) => {
          hooks.onResolve({ filter: /\.svg(\?react)?$/ }, async (args) => {
            if (args.pluginData === SVG || args.kind === "url-token" || args.kind === "import-rule" || !(options.svg || args.path.endsWith("?react"))) return undefined;
            const found = await hooks.resolve(args.path.replace(/\?react$/, ""), { kind: args.kind, importer: args.importer, resolveDir: args.resolveDir, pluginData: SVG });
            return found.errors.length ? { errors: found.errors } : { path: found.path, namespace: SVG };
          });
          hooks.onLoad({ filter: /.*/, namespace: SVG }, (args) => ({ contents: svgComponent(readFileSync(args.path, "utf8")), loader: "js", resolveDir: root }));
        } },
        // A built stylesheet names its fonts and pictures from the root of its site ("/assets/a.woff2"). That root is the nearest folder above
        // the stylesheet, in the project, that has the file. One that no folder has is left as it is named: the page then lacks it.
        { name: "dsc-site-root", setup: (hooks) => hooks.onResolve({ filter: /^\/[^/]/ }, (args) => {
          if (args.kind !== "url-token" || existsSync(args.path)) return undefined;
          for (let dir = args.resolveDir; dir.startsWith(root); dir = path.dirname(dir)) if (existsSync(path.join(dir, args.path))) return { path: path.join(dir, args.path) };
          return { path: args.path, external: true };
        }) },
      ],
    });
    const held = new Set(Object.keys(metafile.inputs).map(slashed));
    if (!inputs && job.others?.some((one) => held.has(one.file))) return bundle(options, job, steps, held);
    // A stylesheet a build made is read only while no script of the bundle was changed after it (0073): a class it has no style for would
    // read as the style being gone. What this run wrote itself is not held against it.
    const at = (file: string) => statSync(path.resolve(root, file)).mtimeMs;
    const scripts = Object.keys(metafile.inputs).filter((file) => /\.[cm]?[jt]sx?$/.test(file) && !file.startsWith("..") && !file.includes("node_modules"));
    for (const sheet of options.built ?? []) {
      const late = scripts.find((file) => at(file) > at(sheet) && at(file) < STARTED);
      if (late) return { error: `${sheet} was made before ${slashed(late)} was last changed. Build the stylesheet again` };
    }
    const text = (ending: string) => outputFiles.find((file) => file.path.endsWith(ending))?.text ?? "";
    const files = Object.keys(metafile.inputs).filter((file) => PICTURES.includes(path.extname(file).toLowerCase()) && !file.startsWith(`${SVG}:`));
    const sheets = Object.keys(metafile.inputs).filter((file) => SHEET.test(file) && !options.styles.includes(slashed(file)) && !file.startsWith("..") && !file.includes("node_modules")).map(slashed);
    const paths = new Map(files.map((file) => [sha1(readFileSync(path.resolve(root, file))), slashed(file)]));
    // A value the setup gives an attribute (0092): the path of a picture file in the folder is the picture, in the page as its bytes like any other.
    const given = Object.fromEntries(Object.entries(job.given ?? {}).filter(([, value]) => !exported(value)).map(([name, value]) => {
      if (typeof value !== "string") return [name, value];
      const [kind, file] = [path.extname(value).slice(1).toLowerCase(), path.resolve(root, value)];
      if (!PICTURES.includes(`.${kind}`) || path.relative(root, file).startsWith("..") || !statSync(file, { throwIfNoEntry: false })?.isFile()) return [name, value];
      const bytes = readFileSync(file);
      paths.set(sha1(bytes), slashed(value));
      return [name, `data:image/${kind === "svg" ? "svg+xml" : kind === "jpg" ? "jpeg" : kind};base64,${bytes.toString("base64")}`];
    }));
    return { js: text(".js"), css: text(".css"), paths, sheets, scripts: scripts.map(slashed).filter((file) => file === job.file || ![...samples, job.parent].some((one) => one?.file === file)), wrapped: outer.length > 0, given };
  } catch (error) {
    // The file the bundler stopped at is named with its line where it is another than the component's (0126).
    const { text = (error as Error).message, location: at } = (error as BuildFailure).errors?.[0] ?? {};
    return { error: `${job.file}: ${at && slashed(path.relative(root, path.resolve(root, at.file))) !== job.file ? `${slashed(path.relative(root, path.resolve(root, at.file)))}:${at.line}: ` : ""}${plain(text.trim().split("\n")[0]!)}`, own: true };
  }
}

/** How many mounts the page gives back in one answer. */
const PART = 100;
/** Something the page threw: the job's own trouble, not the browser's. */
class PageError extends Error {}
/** The browser itself is gone or stuck. That, and nothing else, ends the reading of every component still to come. */
class Stopped extends Error {}
type Evaluated = { result: { value?: unknown }; exceptionDetails?: { text: string; exception?: { description?: string; value?: unknown } } };

/** One job on a page of its own: mount every case, force the states, read twice. */
/**
 * Each use in a mount whose shape stands outside its drawing is that shape, as a nested svg at its place and size (0369): in the page, or in a
 * sprite file the project serves (0368). A sprite file not served is one the scripts asked for (0367). So is one of its own drawing that is painted as the
 * use is and not as where it is defined (0577), a group of it: an icon out of Sketch.
 */
const UNUSE = `window.dscUnuse = () => { const sheets = {};
  for (const use of document.querySelectorAll("[data-dsc-at] use")) {
    const [file, id] = (use.getAttribute("href") ?? use.getAttribute("xlink:href") ?? "").split("#");
    const inner = !file && id && use.ownerSVGElement?.querySelector('[id="' + CSS.escape(id) + '"]');
    if (!id || (inner && ["fill", "stroke", "stroke-width", "color"].every((one) => getComputedStyle(use)[one] === getComputedStyle(inner)[one]))) continue;
    if (file && !window.dscFiles[file]) { window.dscAsked.add(file); continue; }
    const target = inner || (file ? (sheets[file] ??= new DOMParser().parseFromString(atob(window.dscFiles[file].split(",")[1]), "image/svg+xml")) : document).getElementById(id);
    if (!target) continue;
    if (!/^(svg|symbol)$/.test(target.localName)) {
      const [group, shape] = [document.createElementNS("http://www.w3.org/2000/svg", "g"), document.importNode(target, true)], at = ["x", "y"].map((one) => use[one].baseVal.value);
      for (const { name, value } of use.attributes) if (!/(^|:)href$|^(x|y|width|height)$/.test(name)) group.setAttribute(name, value);
      if (at.some(Boolean)) group.setAttribute("transform", ((use.getAttribute("transform") ?? "") + " translate(" + at.join(" ") + ")").trim());
      shape.removeAttribute("id"), group.append(shape), use.replaceWith(group);
      continue;
    }
    const box = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    for (const { name, value } of use.attributes) if (!/(^|:)href$/.test(name)) box.setAttribute(name, value);
    if (target.getAttribute("viewBox")) box.setAttribute("viewBox", target.getAttribute("viewBox"));
    box.append(...[...(target.localName === "symbol" ? target.childNodes : [target])].map((one) => document.importNode(one, true)));
    use.replaceWith(box);
    for (const size of ["width", "height"]) box.setAttribute(size, String(box[size].baseVal.value));
  } };`;

/** The files of the project's own folders that the app serves at addresses its scripts asked for (0368), as data URLs by the address asked. */
function servedOf({ root, serve = {} }: RenderOptions, asked: string[] = []): Record<string, string> | undefined {
  const clean = (one: string) => one.replace(/^\.?\//, "").split(/[?#]/)[0]!;
  const found = asked.flatMap((one) => Object.entries(serve).flatMap(([start, folder]) => {
    const file = clean(one).startsWith(clean(start)) ? path.join(root, folder, clean(one).slice(clean(start).length)) : undefined;
    return file && statSync(file, { throwIfNoEntry: false })?.isFile() ? [[one, `data:${file.endsWith(".svg") ? "image/svg+xml" : file.endsWith(".json") ? "application/json" : "application/octet-stream"};base64,${readFileSync(file).toString("base64")}`] as const] : [];
  }));
  return found.length ? Object.fromEntries(found) : undefined;
}

async function renderJob(chrome: Chrome, job: RenderJob, built: Built, marks: Record<string, string> = {}, themes: Record<string, string> = {}, files: Record<string, string> = {}): Promise<RawLook> {
  const { targetId } = await chrome.send<{ targetId: string }>("Target.createTarget", { url: "about:blank" });
  try {
    const { sessionId } = await chrome.send<{ sessionId: string }>("Target.attachToTarget", { targetId, flatten: true });
    const page = <T = unknown>(method: string, params: object = {}) => chrome.send<T>(method, params, sessionId);
    const evaluate = async <T>(expression: string): Promise<T> => {
      const { result, exceptionDetails: thrown } = await page<Evaluated>("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
      if (thrown) throw new PageError(String(thrown.exception?.description ?? thrown.exception?.value ?? thrown.text).split("\n")[0]);
      return result.value as T;
    };
    // Nothing is taken from the web (0313): what comes in, and when, is no part of the project.
    await page("Network.enable");
    await page("Network.emulateNetworkConditions", { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    await page("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    // The page is told a light screen with its own colors, so a computer set to dark or to high contrast reads the same look as any other.
    const screen = (scheme: string) => page("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: scheme }, { name: "forced-colors", value: "none" }] });
    await screen("light");
    const { frameTree } = await page<{ frameTree: { frame: { id: string } } }>("Page.getFrameTree");
    // The mounts stand in groups. For each change the reading makes, the browser lays the page out again, and asks every block beside the one that
    // changed: with some thousand mounts side by side that was most of the time a component took.
    const each = job.cases.map((_, index) => `<div data-dsc-at="${index}"${built.wrapped ? "" : ` data-dsc="${index}"`}></div>`);
    const hosts = each.flatMap((_, index) => (index % 50 ? [] : [`<div>${each.slice(index, index + 50).join("")}</div>`])).join("");
    const html = `<!doctype html><html><head><meta charset="utf-8"><style>${built.css.replace(/<\/style/gi, "<\\/style")}${STILL}</style></head><body><div style="height:8px"></div>${hosts}</body></html>`;
    await page("Page.setDocumentContent", { frameId: frameTree.frame.id, html });
    // What a component's timer brings within two seconds is read where it ends (0329), as an animation is: the page's own waits keep the clock.
    const soon = "window.dscWait = window.setTimeout.bind(window); window.setTimeout = (run, ms, ...rest) => window.dscWait(run, +ms > 0 && +ms <= 2000 ? 0 : ms, ...rest);";
    // What a script asks for as it runs is noted (0367): the page gives nothing, so what it brings is missing.
    // What the project serves is given from its own folder (0368).
    const asks = `window.dscAsked = new Set(); window.dscFiles = ${JSON.stringify(files)}; const dscGive = (one) => window.dscFiles[one] ?? (window.dscAsked.add(one), undefined); const dscFetch = window.fetch.bind(window); window.fetch = (what, ...rest) => dscFetch(dscGive(String(what?.url ?? what)) ?? what, ...rest); const dscOpen = XMLHttpRequest.prototype.open; XMLHttpRequest.prototype.open = function (method, url, ...rest) { return dscOpen.call(this, method, dscGive(String(url)) ?? url, ...rest); }; ${UNUSE}`;
    const threw = await evaluate<(string | null)[]>(`${soon}\n${asks}\n${built.js}\n;${JSON.stringify(job.cases.map((c) => ({ ...built.given, ...c.props })))}.map((props, index) => window.mount(index, props))`);
    if (threw.length && threw.every((message) => message !== null)) throw new PageError(threw[0]!);
    // What was drawn elsewhere can come a few frames after the mount (0412). A popup a script places by its trigger, and that has none
    // here, stands off the page: it is put back, and so is a parent (0413), or its part is in no picture (0415).
    await evaluate("new Promise((done) => { let frames = 0; const step = () => (window.dscHome() && ++frames < 10 ? requestAnimationFrame(step) : done()); step(); })");
    await evaluate(`for (const box of document.querySelectorAll("[data-dsc]")) for (let up = box.firstElementChild; up && !up.hasAttribute("data-dsc-at"); up = up.parentElement) {
      if (!/^(absolute|fixed)$/.test(getComputedStyle(up).position) || !((at) => at.width * at.height > 0 && (at.right <= 0 || at.bottom <= 0))(up.getBoundingClientRect())) continue;
      for (const [name, value] of [["transform", "none"], ["translate", "none"], ...(up.contains(box) ? [["position", "static"]] : [])]) up.style.setProperty(name, value, "important");
    }`);
    // What the page need not draw while it is out of view (content-visibility: auto) is drawn in every mount, and holds what is in it as it did (0494).
    // What sticks to the window as a page scrolls stands where it is laid out (0515): where it sticks to is where its mount happens to be.
    await evaluate(`document.querySelectorAll("[data-dsc-at]").forEach((at) => window.dscApart(at, true));
    for (const el of document.querySelectorAll("[data-dsc] *")) for (const [name, value] of ((s) => [...(s.contentVisibility === "auto" && (window.dscUnseen ??= new Set()).add(el) ? [["content-visibility", "visible"], ["contain", "layout style paint"]] : []), ...(s.position === "sticky" ? [["position", "relative"], ["inset", "auto"]] : [])])(getComputedStyle(el))) el.style.setProperty(name, value, "important");`);
    // The focus a script takes as it opens (a dialog, a menu) is in one mount alone: the state is forced where it is asked (0415).
    await evaluate("void document.activeElement?.blur()");
    const forced = job.cases.flatMap((c, index) => (FORCED.has(c.state) && threw[index] === null ? [[index, FORCED.get(c.state)] as const] : []));
    if (forced.length) {
      await page("DOM.enable");
      await page("CSS.enable");
      const { root } = await page<{ root: { nodeId: number } }>("DOM.getDocument", { depth: 0 });
      // Focus is asked of the first field in the component (0128), and the component's own element is told the focus is within it. With no field, of its own.
      // The page is asked once for all of them: asked for each mount, it goes through every mount each time, and some thousand took minutes (0202).
      const firsts = async (selector: string): Promise<Map<string, number>> => {
        const { nodeIds } = await page<{ nodeIds: number[] }>("DOM.querySelectorAll", { nodeId: root.nodeId, selector });
        const at = await evaluate<string[]>(`[...document.querySelectorAll(${JSON.stringify(selector)})].map((el) => el.closest("[data-dsc]").dataset.dsc)`);
        return new Map(at.map((index, n) => [index, nodeIds[n]!] as const).reverse());
      };
      const [owns, fields] = [await firsts("[data-dsc] > :first-child"), await firsts(`[data-dsc] :is(${FOCUSED})`)];
      // Sent together: between two that wait for each other the browser styles the whole page again.
      const asked: Promise<unknown>[] = [];
      for (const [index, forcedPseudoClasses] of forced) {
        const own = owns.get(String(index));
        const nodeId = (forcedPseudoClasses!.includes("focus") && fields.get(String(index))) || own;
        if (nodeId) asked.push(page("CSS.forcePseudoState", { nodeId, forcedPseudoClasses }));
        if (own && nodeId !== own) asked.push(page("CSS.forcePseudoState", { nodeId: own, forcedPseudoClasses: ["focus-within"] }));
        // A pointer over the component stands over its first field too (0378): the input under it, or the one its label is for.
        if (!forcedPseudoClasses!.includes("focus") && fields.get(String(index)) && fields.get(String(index)) !== own) asked.push(page("CSS.forcePseudoState", { nodeId: fields.get(String(index))!, forcedPseudoClasses }));
        // A state a script marks (0144): the attributes the setup file names for it are set on the same elements.
        for (const name of forcedPseudoClasses!.flatMap((state) => (marks[state] ?? "").split(/\s+/).filter(Boolean))) for (const at of new Set([nodeId, own])) if (at) asked.push(page("DOM.setAttributeValue", { nodeId: at, name, value: "true" }));
      }
      await Promise.all(asked);
    }
    // Each box is given its case's width (0050), once the states are forced. A token is its custom property; one that gives no length leaves the
    // box as wide as the page. Nothing is asked of the component here: core holds its laid-out width against the width its box was told.
    const widths = job.cases.map((c) => c.width?.replace(/^\{(.+)\}$/, "var(--$1)") ?? "");
    await evaluate(`${JSON.stringify(widths)}.forEach((width, index) => void document.querySelector('[data-dsc="' + index + '"]')?.style.setProperty("width", width))`);
    // A gutter kept for a scroll bar takes no room (0410): no scroll bar is drawn here, and a machine that always shows scroll bars kept their
    // strip for a gutter all the same, so one component read two ways. What the styles say is kept for the line that names it.
    await evaluate(`void (window.dscGutters = new Map([...document.querySelectorAll("*")].flatMap((el) => ((said) => (said === "auto" ? [] : [[el, (el.style?.setProperty("scrollbar-gutter", "auto", "important"), said)]]))(getComputedStyle(el).scrollbarGutter))))`);
    // The fonts the words are laid out in are there before anything is measured. None other is waited for, and none stops the reading: one that
    // has not come in time is left to the font behind it, and its family is named as one the machine lacks.
    // Then the page settles (0293): what a script changes once it sees its size (a ResizeObserver) comes at the next frame. A frame with nothing
    // changed in it ends the wait; a page that goes on changing is read after 20 frames or a second.
    const settled = `new Promise((done) => {
      let calm = 0, frames = 0;
      const seen = new MutationObserver(() => void (calm = 0));
      seen.observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });
      const end = () => (seen.disconnect(), done());
      const late = (window.dscWait ?? setTimeout)(end, 1000);
      const step = () => (++frames > 20 || ++calm > 1 ? (clearTimeout(late), end()) : requestAnimationFrame(step));
      requestAnimationFrame(step);
    })`;
    const fonts = `Promise.race([document.fonts.ready, new Promise((done) => (window.dscWait ?? setTimeout)(done, ${FONT_MS}))]).then(() => ${settled})`;
    // So is every picture a background shows once: how large it is drawn there is told from its own size (0135).
    await evaluate(`${DRAWS_ONLY}
    Promise.all([...new Set([...document.querySelectorAll("[data-dsc] *")].flatMap((el) => [null, "::before", "::after"].map((which) => drawsOnly(getComputedStyle(el, which).backgroundImage))))].map(async (said) => {
      const src = /^url\\("(data:.*)"\\)$/.exec(said)?.[1].replace(/\\\\(.)/g, "$1");
      if (src) await (window.dscPictures ??= new Map()).set(said, Object.assign(new Image(), { src, markup: src.startsWith("data:image/svg+xml") ? await (await fetch(src)).text() : undefined })).get(said).decode().catch(() => {});
    })).then(() => void (window.dscPictures ??= new Map()))`);
    await evaluate("window.dscUnuse()");
    await evaluate(MIDWAY);
    if (job.cuts) await evaluate(GLYPHS);
    const askedOf = () => evaluate<string[]>("[...window.dscAsked].filter((one) => !/^(data|blob):/.test(one)).sort()");
    if (job.pictures) return { tokens: {}, mounts: [], far: await evaluate(`${fonts}.then(() => {})`).then(() => holdPictures(page, evaluate, job.pictures!, job.lettered)), ...((asked) => (asked.length ? { asked } : {}))(await askedOf()) };
    // The tokens in each further mode (0161), before any stands at its marker: the class or the attribute is put on the page's root and on
    // everything around a mount, as a theme does, and taken away again.
    const modes: NonNullable<RawLook["modes"]> = {};
    if (Object.keys(themes).length) await evaluate(`(${SHOWN})(undefined, (${TOKENS})().tokens)`);
    for (const [mode, how] of Object.entries(themes)) {
      const [, name = "", value = ""] = /^\[([\w-]+)(?:=["']?([\w-]+)["']?)?\]$/.exec(how) ?? [];
      if (how.startsWith("(")) await screen("dark");
      modes[mode] = await evaluate(`(() => {
        const at = ${how.startsWith("(")} ? [] : [...document.querySelectorAll(":root, :has([data-dsc]), [data-dsc]")];
        const [name, value] = ${JSON.stringify(name ? [name, value] : ["class", how.slice(1)])};
        const had = at.map((el) => el.getAttribute(name));
        at.forEach((el, n) => el.setAttribute(name, name === "class" ? ((had[n] ?? "") + " " + value).trim() : value));
        const { tokens } = (${TOKENS})();
        (${SHOWN})(${JSON.stringify(mode)}, tokens);
        at.forEach((el, n) => (had[n] === null ? el.removeAttribute(name) : el.setAttribute(name, had[n])));
        return tokens;
      })()`);
      if (how.startsWith("(")) await screen("light");
    }
    const { tokens, pictures: shown, missing, fetched, asked, beside } = await evaluate<{ tokens: RawLook["tokens"]; pictures: string[]; missing: string[]; fetched: string[]; asked: string[]; beside: boolean }>(`${fonts}.then(() => { window.dscBoxed = ${JSON.stringify(job.boxed ?? false)}; window.dscSpaced = ${JSON.stringify(job.spaced ?? [])}; window.dscRings = ${JSON.stringify(job.rings ?? false)}; window.dscClips = ${!!job.clips}; window.dscSaid = ${JSON.stringify(job.cases.map((one) => (job.texts ?? []).flatMap((name) => (typeof one.props[name] === "string" && one.props[name] !== "" ? [one.props[name]] : []))))}; window.dscFocus = ${JSON.stringify(job.cases.flatMap((one, index) => (one.state === "focus-visible" ? [String(index)] : [])))}; window.dscWords = ${!!job.words}; window.dscCuts = ${!!job.cuts}; window.dscBare = ${JSON.stringify(job.cases.flatMap((one, index) => (one.without === undefined && !lacks(one) ? [] : [String(index)])))}; window.dscLike = ${JSON.stringify(likes(job.cases))}; window.dscRest = ${JSON.stringify(rests(job.cases))}; window.dscGoes = ${JSON.stringify(job.cases.flatMap((one, index) => (lacks(one) ? [String(index)] : [])))}; const look = ${LOOK}; window.dscRoots = look.roots; return { ...look, roots: [], asked: [...window.dscAsked].filter((one) => !/^(data|blob):/.test(one)).sort() }; })`);
    // Each picture by the hash of its bytes, which is how the sides tell pictures apart. One over the limit keeps its place and gives up its bytes.
    const pictures: NonNullable<RawLook["pictures"]> = {};
    const hashes = shown.map((data) => {
      // A picture comes back as a data URL: in base64, or, for a text file such as an SVG, as its text with some characters percent-encoded.
      // The text is decoded as a browser decodes it, byte by byte: "%" and two hex digits are one byte, and any other "%" stays (width="100%").
      const [, type = "", how = "", body = ""] = /^data:([^;,]*)([^,]*),(.*)$/s.exec(data) ?? [];
      const plain = () => Buffer.from(Buffer.from(body, "utf8").toString("latin1").replace(/%([0-9a-f]{2})/gi, (_, hex: string) => String.fromCharCode(parseInt(hex, 16))), "latin1");
      const bytes = how.includes(";base64") ? Buffer.from(body, "base64") : plain();
      const hash = sha1(bytes);
      pictures[hash] = { path: built.paths.get(hash) ?? "", type, bytes: bytes.length > PICTURE_LIMIT ? "" : bytes.toString("base64"), ...(bytes.length > PICTURE_LIMIT ? { over: true as const } : {}) };
      return hash;
    });
    // Each word is held once. A component of some thousand mounts says the same few hundred of them millions of times over, and most of the time
    // its look took went to clearing the memory.
    const words = new Map<string, string>();
    const once = (word: string): string => words.get(word) ?? words.set(word, word).get(word)!;
    const name = (node: RawNode | null): void => {
      if (!node) return;
      for (const styles of [node.styles, node.marked]) {
        styles["background-image"] = (styles["background-image"] ?? "").replace(/url\(p(\d+)\)/g, (_, key) => `url(#${hashes[Number(key)]})`);
        for (const key in styles) styles[key] = once(styles[key]!);
      }
      if (node.svg !== undefined) node.svg = once(node.svg);
      if (node.picture !== undefined) node.picture = hashes[Number(node.picture.slice(1))]!;
      node.children.forEach(name);
    };
    // The mounts come back a part at a time. Chrome refuses an answer over a size ("Object is too large to be returned by value"), and some
    // thousand mounts of a component with many elements pass it.
    const roots: (RawNode | null)[] = [];
    for (let at = 0; at < job.cases.length; at += PART) {
      const part = await evaluate<(RawNode | null)[]>(`window.dscRoots.slice(${at}, ${at + PART})`);
      part.forEach(name);
      roots.push(...part);
    }
    const all = job.cases.map((c, index): RawMount => {
      const error = threw[index] ?? null;
      const asked = { values: c.values, state: c.state, ...(c.flip === undefined ? {} : { flip: c.flip }), ...(c.without === undefined ? {} : { without: c.without }), ...(c.width === undefined ? {} : { width: c.width }) };
      return error === null ? { ...asked, root: roots[index] ?? null } : { ...asked, root: null, error };
    });
    // The mounts that leave a prop out (0055) are no combination: they are kept apart.
    const [mounts, bare] = [all.filter((mount) => mount.without === undefined), all.filter((mount) => mount.without !== undefined)];
    return { tokens, ...(Object.keys(modes).length ? { modes } : {}), mounts, ...(bare.length ? { bare } : {}), ...(shown.length ? { pictures } : {}), ...(missing.length ? { missing } : {}), ...(fetched.length ? { fetched } : {}), ...(asked.length ? { asked } : {}), ...(beside ? { beside } : {}) };
  } finally {
    await chrome.send("Target.closeTarget", { targetId }).catch(() => {});
  }
}

/** Never throws. One browser for all jobs, always closed before it returns. */
export async function renderLooks(options: RenderOptions, jobs: RenderJob[]): Promise<Map<string, Rendered>> {
  const results = new Map<string, Rendered>();
  /** The same error for every job that has no answer yet. */
  const rest = (error: string) => {
    for (const job of jobs) if (!results.has(job.key)) results.set(job.key, { error });
    return results;
  };
  const exe = options.browser || usualPlaces().find((place) => existsSync(place));
  if (!exe) return rest(NO_BROWSER);
  if (!existsSync(exe)) return rest(`there is no browser at ${exe}`);
  let chrome: Chrome | undefined;
  /** The job before this one ran out of time. */
  let late = false;
  // The project's own build steps (0093). A script that gives none is the project's fault, as a component that does not build is.
  const steps: Plugin[] = [];
  if (options.plugins) {
    const named = `${options.plugins} (code.plugins in dsc.config.json)`;
    const given: unknown = await import(pathToFileURL(path.resolve(options.root, options.plugins)).href).then((script: { default?: unknown }) => script.default, (error: Error) => error);
    const error = given instanceof Error ? `${named} could not be loaded: ${given.message.split("\n")[0]}` : Array.isArray(given) ? undefined : `${named} does not export a list of plugins as its default`;
    if (error) return new Map(jobs.map((job) => [job.key, { error, own: true as const }]));
    steps.push(...(given as Plugin[]));
  }
  try {
    for (const job of jobs) {
      const built = await bundle(options, job, steps);
      if ("error" in built) {
        results.set(job.key, built);
        continue;
      }
      // The browser starts with the first job that has something to show.
      const browser = (chrome ??= launch(exe));
      const ms = waitFor(job, options.jobMs);
      let out = false;
      const timer = setTimeout(() => ((out = true), browser.stop(`did not answer within ${ms / 1000} seconds${job.cases.length > 100 ? `, with ${job.cases.length} mounts to read: name the props Figma need not have under code.attributes in the setup file` : ""}`)), ms);
      try {
        const first = await renderJob(browser, job, built, options.states, options.modes);
        // Files its scripts asked for that the project serves: read once more with them given (0368).
        const files = servedOf(options, first.asked);
        results.set(job.key, { look: files ? await renderJob(browser, job, built, options.states, options.modes, files) : first, sheets: built.sheets, scripts: built.scripts });
        late = false;
      } catch (error) {
        // One component's failure is that component's alone, whatever threw: the component on the page (its own fault), or the reader while it
        // read this one. Only a browser that stopped is everybody's. One that ran out of time over a component is closed, and the next
        // component gets a new one: a component can be slow by itself. Two in a row, and it is the browser.
        const slow: boolean = error instanceof Stopped && out && !late;
        if (error instanceof Stopped && !slow) throw error;
        late = slow;
        if (slow) await browser.close();
        if (slow) chrome = undefined;
        results.set(job.key, slow ? { error: (error as Error).message, own: true } : error instanceof PageError ? { error: `${job.exportName} could not be rendered: ${plain(error.message)}${/^(ReferenceError: )?\S+ is not defined$/.test(error.message) ? ". If your build puts a value there, name it under code.define in dsc.config.json" : options.wrapper || plain(error.message) !== error.message ? "" : ". If it needs a theme or a provider around it, name that under code.wrapper in dsc.config.json"}`, own: true } : { error: `${job.exportName} could not be read: ${(error as Error).message}` });
      } finally {
        clearTimeout(timer);
      }
    }
  } catch (error) {
    rest((error as Error).message);
  } finally {
    await chrome?.close();
  }
  return results;
}
