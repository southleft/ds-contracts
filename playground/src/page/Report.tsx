// Under the bar: the tool's own text, whole, and what this page is and is not.
import { CaretRight } from "@phosphor-icons/react/dist/csr/CaretRight";
import { useEffect, useRef } from "react";
import { partsOf } from "./sections";

export function Report({ command, lines, name }: { command: string; lines: string[]; name: string }) {
  const { sections } = partsOf(lines, name);
  const facts = sections.find((one) => one.title === "Facts")?.lines[0]?.replace(`${name}: `, "");
  const box = useRef<HTMLDetailsElement>(null);
  // Open where there is room. On a phone the bar says it, and the text is one touch away.
  useEffect(() => void (box.current!.open = matchMedia("(min-width: 64rem)").matches), []);
  return (
    <details className="report" ref={box} open>
      <summary><CaretRight weight="bold" aria-hidden="true" /><span>What the tool prints</span> <code>{command}</code> <span className="sum">{facts ?? "nothing was compared"}</span></summary>
      <pre tabIndex={0} aria-label={`The report of ${command}`}>{lines.join("\n")}</pre>
    </details>
  );
}
export const About = () => (
  <div className="about">
    <section>
      <h2>What runs here</h2>
      <p>The tool itself, in your browser: the code that <code>dsc status</code> and <code>dsc sync</code> run, unchanged. It reads the component with the TypeScript compiler, bundles it, renders every combination in a hidden frame, compares the code, the contract and the set, and writes the changes. Nothing you type leaves this page, and nothing is kept when you close it.</p>
    </section>
    <section>
      <h2>How this page differs from the installed tool</h2>
      <ul>
        <li>Figma here is a stand-in: the simulator that the tool's own tests use. It does what we believe Figma does, and running it doesn't test Figma itself.</li>
        <li>The installed tool starts Chrome, Chromium or Edge and renders in it. Here it renders in the browser you have open, at that browser's zoom. Hover, press and focus are set by rewriting the stylesheet's rules.</li>
        <li>In the set you can change the fields in the panel, its properties and its options. You cannot add, delete, move or rename a layer, add a property, or change a variable's value. A token's value can be changed in <code>tokens.css</code>, and sync writes it to the variable.</li>
        <li>There are twenty components, each with its own contract and set, and all three agree at the start. A component made of other components contains them as instances of their sets. A change to Button belongs to Button: you sync it on Button's page, and every set that contains a Button is updated.</li>
        <li> <code>dsc generate</code>, <code>dsc init</code>, <code>dsc check</code>, <code>dsc sync</code> without <code>--apply</code>, drawing a set for the first time, and starting from a set in Figma are not on this page.</li>
        <li>A match here is a match on this page's samples. It proves nothing about your system.</li>
      </ul>
    </section>
  </div>
);
