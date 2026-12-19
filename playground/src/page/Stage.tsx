// The component, shown to a person: in a frame of its own, from the bundle the worker made of the sources on the page.
import { useEffect, useRef, useState } from "react";
import regular from "inter-ui/Inter (web)/Inter-Regular.woff2";
import italic from "inter-ui/Inter (web)/Inter-Italic.woff2";
import medium from "inter-ui/Inter (web)/Inter-Medium.woff2";
import mediumItalic from "inter-ui/Inter (web)/Inter-MediumItalic.woff2";
import semiBold from "inter-ui/Inter (web)/Inter-SemiBold.woff2";
import semiBoldItalic from "inter-ui/Inter (web)/Inter-SemiBoldItalic.woff2";
import type { Ringed, Told } from "../frame/stage";
import inside from "../frame/stage.ts?text";

/** The fonts the fixture ships, as bytes in the stylesheet: the frame has no address to load a file from. */
let fonts: Promise<Map<string, string>> | undefined;
// Found beside this script, also where the page that runs it stands elsewhere (the docs site's gallery).
const asData = async (file: string) => {
  const bytes = await (await fetch(new URL(file, import.meta.url))).blob();
  return new Promise<string>((done) => Object.assign(new FileReader(), { onload(this: FileReader) { done(this.result as string); } }).readAsDataURL(bytes));
};
let react: Promise<string> | undefined;
/** React, for every component's frame: the bundles ask for it by name (bundle.ts). */
const runtime = () => (react ??= fetch(new URL("react.js", import.meta.url)).then((got) => got.text()));
const load = () => (fonts ??= Promise.all([regular, italic, medium, mediumItalic, semiBold, semiBoldItalic].map(async (file) => [file.split("/").at(-1)!, await asData(file)] as const)).then((all) => new Map(all)));
const FRAME = "html{background:#f7f7f9 radial-gradient(#d3d4da 1px,#0000 1px) 0 0/20px 20px}html,body{margin:0;height:100%}body{position:relative;display:grid;place-content:safe center;box-sizing:border-box;min-height:100%;padding:28px}#grid{display:grid;gap:28px 24px;align-items:center;justify-items:start}";
/**
 * For a frame that is laid out as the set beside it (Told's `like`, which the docs site's gallery sends): after FRAME, in place of the dots, the
 * middle and the fit. The ground, the names' colors, the inset and the zoom are told to the frame (stage.ts); the letters of the names are the page's.
 */
const LIKE = (letters: string) =>
  `@font-face{font-family:"Geist (names)";font-weight:100 900;src:url("${letters}") format("woff2")}html{background:var(--dsc-stage-ground);color-scheme:light;overflow:auto hidden}html,body{height:auto}body{display:block;width:max-content;min-width:100%;min-height:0}#grid{width:max-content}` +
  '#grid>span{color:var(--dsc-stage-name);font:var(--dsc-stage-size,11px)/1.2 "Geist (names)",system-ui,sans-serif;letter-spacing:normal;word-spacing:normal;text-transform:none;white-space:nowrap;transition:color .12s ease}#grid>span[data-says=head]{align-self:end}#grid>span[data-lit]{color:var(--dsc-stage-ink)}' +
  // Over its row a name takes no room of its own: it stands in the room between two rows, nearer its own, and stays in view while the frame is moved sideways.
  "html[data-over] #grid>span[data-says=name]{position:sticky;left:var(--dsc-stage-left);align-self:start;margin:6px 0 -20px}" +
  // The line around the variant pointed at is a pixel on the screen at any zoom, and only its color moves.
  "#grid>div{zoom:var(--dsc-stage-zoom,1);outline:calc(1px/var(--dsc-stage-zoom,1)) solid #0000;outline-offset:calc(6px/var(--dsc-stage-zoom,1));transition:outline-color .12s ease}#grid>div[data-twin]{outline-color:var(--dsc-stage-line)}@media(prefers-reduced-motion:reduce){#grid>span,#grid>div{transition:none}}";
let names: Promise<string> | undefined;

/**
 * `ringed`: the parts to show a ring around, each new one once. `onHigh`: the height every variant needs, as the frame says it.
 * For a frame laid out as the set beside it (Told's `like`): `zoom`, `twin` (the item pointed at on the set's side) and `pan` (how far the set is
 * moved sideways) are said to the frame as they change, `onTwin` and `onPan` hear the same from it, and `onHigh` gets the width too, with the zoom
 * both were measured at. `title`: what the frame is called where the page has no sources on it.
 */
export function Stage({ name, bundle, told, ringed, onAct, onProblem, onHigh, zoom, twin, pan, onTwin, onPan, title }: { name: string; bundle: { js: string; css: string }; told: Told; ringed: (Ringed & { n: number }) | undefined; onAct: (prop: string, value: unknown) => void; onProblem: (problem: string | undefined) => void; onHigh?: (high: number, wide?: number, zoom?: number) => void; zoom?: number; twin?: number | null; pan?: number; onTwin?: (item: number) => void; onPan?: (left: number) => void; title?: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [page, setPage] = useState<string>();
  const asked = JSON.stringify(told);
  const latest = useRef(asked);
  latest.current = asked;
  const acted = useRef(onAct);
  acted.current = onAct;
  const high = useRef(onHigh);
  high.current = onHigh;
  const also = useRef({ zoom, twin, pan, onTwin, onPan });
  also.current = { zoom, twin, pan, onTwin, onPan };
  const waiting = useRef<Ringed>(undefined);
  const say = (what: unknown) => frame.current?.contentWindow?.postMessage(what, "*");
  const like = Boolean(told.like);
  useEffect(() => {
    let off = false;
    void Promise.all([load(), runtime(), like ? (names ??= asData("fonts/geist.woff2")) : ""]).then(([files, given, letters]) => {
      if (off) return;
      const css = bundle.css.replace(/url\("?[^"]*?([\w-]+\.woff2)"?\)/g, (_, file: string) => `url("${files.get(file) ?? ""}")`);
      setPage(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${name}</title><style>${css.replace(/<\/style/gi, "<\\/style")}</style><style>${FRAME}${like ? LIKE(letters) : ""}</style></head><body><div id="grid"></div><script>${given.replace(/<\/script/gi, "<\\/script")}</script><script>${bundle.js.replace(/<\/script/gi, "<\\/script")}</script><script>${inside}</script></body></html>`);
    });
    return () => void (off = true);
  }, [bundle, name, like]);
  useEffect(() => {
    const hear = ({ source, data }: MessageEvent<{ stage?: true; ready?: true; problem?: string; act?: [string, unknown]; high?: number; wide?: number; zoom?: number; twin?: number; pan?: number }>) => {
      if (source !== frame.current?.contentWindow || !data?.stage) return;
      if (data.act) return acted.current(...data.act);
      if (data.high) return high.current?.(data.high, data.wide, data.zoom);
      // Asked by its name, not its worth: the first item is 0, and so is a set that is not moved.
      if ("twin" in data) return also.current.onTwin?.(data.twin!);
      if ("pan" in data) return also.current.onPan?.(data.pan!);
      if (!data.ready) return onProblem(data.problem);
      // The zoom first, so that nothing is shown at another one.
      if (also.current.zoom !== undefined) say({ zoom: also.current.zoom });
      say(JSON.parse(latest.current));
      for (const key of ["twin", "pan"] as const) if (also.current[key] !== undefined) say({ [key]: also.current[key] });
      if (waiting.current) say(waiting.current);
    };
    addEventListener("message", hear);
    return () => removeEventListener("message", hear);
  }, [onProblem]);
  useEffect(() => say(JSON.parse(asked)), [asked]);
  useEffect(() => void (zoom !== undefined && say({ zoom })), [zoom]);
  useEffect(() => void (twin !== undefined && say({ twin })), [twin]);
  useEffect(() => void (pan !== undefined && say({ pan })), [pan]);
  // The frame may be about to start again with other sources: then the ring is shown there, once it is ready.
  useEffect(() => {
    if (!ringed) return;
    waiting.current = ringed;
    say(ringed);
    const timer = setTimeout(() => (waiting.current = undefined), 900);
    return () => clearTimeout(timer);
  }, [ringed?.n]);
  // No frame before there is something to put in it: one that starts empty and is filled at once can stay empty.
  return page === undefined ? null : <iframe ref={frame} sandbox="allow-scripts" srcDoc={page} title={title ?? `${name}, rendered by React from the source on this page`} />;
}
