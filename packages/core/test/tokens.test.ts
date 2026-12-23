import { describe, expect, it } from "vitest";
import { nextTokens, tokenDecisions } from "@dsc/core";
import type { FigmaVariable, RawToken, TokenInput } from "@dsc/core";

const tint = (hex: string): RawToken => ({ type: "color", marker: "", resolved: `rgb(${[1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)).join(", ")})` });
const paint = (hex: string) => ({ r: parseInt(hex.slice(1, 3), 16) / 255, g: parseInt(hex.slice(3, 5), 16) / 255, b: parseInt(hex.slice(5, 7), 16) / 255, a: 1 });
const variable = (name: string, values: (string | number)[], more: Partial<FigmaVariable> = {}): FigmaVariable => ({
  id: `V:${name}`, name, type: typeof values[0] === "number" ? "FLOAT" : "COLOR", collection: "Tokens",
  modes: values.map((value, n) => ({ name: ["Light", "Dark"][n]!, value: typeof value === "string" ? paint(value) : value })), ...more,
});
const input = (over: Partial<TokenInput>): TokenInput => ({ used: new Map([["accent", new Set(["color"])]]), code: { default: { accent: tint("#112233") } }, file: { variables: [variable("accent", ["#112233"])], fonts: {} }, base: {}, sets: [], made: new Set(), collection: "Tokens", ...over });
const said = (over: Partial<TokenInput>) => tokenDecisions(input(over)).decisions.map((d) => [d.token, d.mode, d.result]);

describe("what is done about a token's value (0161)", () => {
  const red = { variables: [variable("accent", ["#ff0000"])], fonts: {} };
  it("gives the side that changed to the other, and nothing where both did or nothing was agreed", () => {
    expect(said({})).toEqual([["accent", "default", "match"]]);
    expect(said({ file: red, base: { accent: { default: "#112233" } } })).toEqual([["accent", "default", "code"]]);
    expect(said({ file: red, base: { accent: { default: "#ff0000" } } })).toEqual([["accent", "default", "figma"]]);
    expect(said({ file: red, base: { accent: { default: "#00ff00" } } })).toEqual([["accent", "default", "conflict"]]);
    expect(said({ file: red })).toEqual([["accent", "default", "conflict"]]);
    // --prefer names the side of a conflict, and not of a change one side alone made.
    expect(said({ file: red, prefer: "code" })).toEqual([["accent", "default", "figma"]]);
    expect(said({ file: red, prefer: "figma" })).toEqual([["accent", "default", "code"]]);
    expect(said({ file: red, prefer: "code", base: { accent: { default: "#112233" } } })).toEqual([["accent", "default", "code"]]);
    // A token the run itself wrote into code for its variable has the variable's value in every mode, whatever was agreed on the name before (0483).
    expect(said({ file: red, given: new Set(["accent"]), base: { accent: { default: "#ff0000" } } })).toEqual([["accent", "default", "code"]]);
  });

  it("holds each mode by itself, and adds one to the tool's own collection alone, with every token of it", () => {
    const code = { default: { accent: tint("#112233"), other: tint("#445566") }, Dark: { accent: tint("#ddeeff"), other: tint("#aabbcc") } };
    expect(said({ code, file: { variables: [variable("accent", ["#112233", "#000000"])], fonts: {} }, base: { accent: { default: "#112233", Dark: "#000000" } } })).toEqual([["accent", "default", "match"], ["accent", "Dark", "figma"]]);
    const bare = [variable("accent", ["#112233"]), variable("other", ["#445566"])];
    expect(said({ code, file: { variables: bare, fonts: {} } })).toEqual([["accent", "default", "match"], ["accent", "Dark", "figma"], ["other", "default", "match"], ["other", "Dark", "figma"]]);
    const theirs = tokenDecisions(input({ code, file: { variables: bare, fonts: {} }, collection: "Mine" }));
    expect([theirs.decisions.length, theirs.left]).toEqual([1, ['1 token (accent) is not compared in Dark: the collection "Tokens" has no mode of that name, only Light']]);
  });

  it("writes nothing where a collection's first mode is another theme than the look at rest, or a mode was renamed (0480)", () => {
    const code = { default: { accent: tint("#112233") }, Dark: { accent: tint("#ddeeff") } };
    const held = (modes: string[], over: Partial<TokenInput> = {}) => {
      const one = variable("accent", ["#112233", "#ddeeff"].slice(0, modes.length));
      one.modes!.forEach((mode, n) => ((mode.name = modes[n]!), (mode.value = paint(modes[n] === "Light" ? "#112233" : "#ddeeff"))));
      const got = tokenDecisions(input({ code, file: { variables: [one], fonts: {} }, base: { accent: { default: "#112233", Dark: "#ddeeff" } }, ...over }));
      return [got.decisions.map((d) => [d.mode, d.result]), ...got.held];
    };
    const agreed = [["default", "match"], ["Dark", "match"]];
    expect(held(["Light", "Dark"], { first: { Tokens: "Light" } })).toEqual([agreed]);
    // Dark stands first: both of code's looks would be written over one column, and --prefer does not change that.
    const first = '1 token (accent) is not compared: the collection "Tokens" has "Dark" as its first mode, which its layers show at rest, and code.modes names it as a further one. In Figma, make the look at rest the first mode.';
    expect([held(["Dark", "Light"]), held(["Dark", "Light"], { base: {}, prefer: "code" })]).toEqual([[[], first], [[], first]]);
    // The same with no mode named in the setup is known by the mode that stood first when the two last agreed.
    const alone = { code: { default: code.default } };
    expect(held(["Dark", "Light"], { ...alone, first: { Tokens: "Light" } })[1]).toContain('is "Dark" and was "Light" when the two last agreed. Put "Light" first again');
    expect([held(["Dark", "Light"], { ...alone, first: { Tokens: "Light" }, prefer: "figma" }), held(["Night", "Dark"], { ...alone, first: { Tokens: "Light" } })]).toEqual([[[["default", "code"]]], [[["default", "code"]]]]);
    // Renamed, or spelled in another case, it is no mode to add, but where --prefer code says so.
    expect(held(["Light", "Night"])).toEqual([[["default", "match"]], '1 token (accent) is not compared in Dark: the collection "Tokens" has no mode of that name, only Light, Night. Where one of these is it, give code.modes its name. dsc sync --apply --prefer code adds "Dark" beside them.']);
    expect(held(["Light", "dark"], { base: {} })[1]).toContain("only Light, dark. Where one of these is it");
    expect([held(["Light", "Night"], { prefer: "code" }), held(["Light", "Night"], { base: {} }), held(["Light", "Night"], { made: new Set(["accent"]) })]).toEqual(Array(3).fill([[["default", "match"], ["Dark", "figma"]]]));
  });

  it("counts a mode whose page has no value for it as the look at rest, and gives one the run wrote into code a value there (0483)", () => {
    const base = { accent: { default: "#112233" } };
    const dark = (values: string[], over: Partial<TokenInput> = {}) => said({ code: { default: { accent: tint("#112233") }, Dark: {} }, base, file: { variables: [variable("accent", values)], fonts: {} }, ...over }).map(([, mode, result]) => [mode, result]);
    expect([dark(["#112233"]), dark(["#112233", "#112233"]), dark(["#112233", "#ddeeff"])]).toEqual([[["default", "match"]], [["default", "match"], ["Dark", "match"]], [["default", "match"], ["Dark", "conflict"]]]);
    expect(dark(["#112233", "#ddeeff"], { base: { accent: { default: "#112233", Dark: "#112233" } } })[1]).toEqual(["Dark", "code"]);
    // What names a new token shows nothing on that page until it has a value there: also the one it has at rest, and where its variable has one mode alone.
    expect([["#112233", "#ddeeff"], ["#112233", "#112233"], ["#112233"]].map((values) => dark(values, { given: new Set(["accent"]) }))).toEqual(Array(3).fill([["default", "match"], ["Dark", "code"]]));
  });

  it("names what either side has in a theme the setup does not name, and nothing where that is the look at rest (0484)", () => {
    const left = (dark: string, over: Partial<TokenInput> = {}) => tokenDecisions(input({ file: { variables: [variable("accent", ["#112233", dark])], fonts: {} }, ...over })).left;
    const line = '1 token (accent) is not compared in Dark, a mode of the collection "Tokens" that code.modes does not name. Where code has it, name it there with what switches code to it, as in { "Dark": ".dark" }';
    expect([left("#ddeeff"), left("#112233"), left("#ddeeff", { code: { default: { accent: tint("#112233") }, dark: { accent: tint("#112233") } } })]).toEqual([[line], [], []]);
    expect(left("#112233", { unnamed: { accent: [".dark", ".a", ".b", ".c"], other: [".dark"] } })).toEqual([expect.stringMatching(/^1 token \(accent\) is not compared under \.dark, \.a, \.b and 1 more, where code has another value and which code\.modes does not name\./)]);
    // Where the setup names a mode the collection has not, the line for that one says which it has.
    expect(left("#ddeeff", { code: { default: { accent: tint("#112233") }, Night: { accent: tint("#ddeeff") } }, collection: "Mine" })).toEqual(['1 token (accent) is not compared in Night: the collection "Tokens" has no mode of that name, only Light, Dark']);
  });

  it("compares what a variable takes its value from too, and names it on the one that takes it", () => {
    const [from, accent] = [variable("blue", ["#ff0000"]), variable("accent", ["#ff0000"])];
    accent.modes![0]!.alias = "V:blue";
    const { decisions } = tokenDecisions(input({ code: { default: { accent: tint("#112233"), blue: tint("#112233") } }, file: { variables: [from, accent], fonts: {} }, base: { accent: { default: "#112233" }, blue: { default: "#112233" } } }));
    expect(decisions.map((d) => [d.token, d.result, d.alias, d.follows])).toEqual([["accent", "code", "blue", "blue"], ["blue", "code", undefined, undefined]]);
  });

  it("reads an opacity, which counts to 100 in Figma, as code has it, and takes no variable of another kind", () => {
    const code = { default: { muted: { type: "number", marker: "", resolved: "0.7" } as RawToken } };
    const used = new Map([["muted", new Set(["opacity"])]]);
    expect(said({ used, code, file: { variables: [variable("muted", [70])], fonts: {} } })).toEqual([["muted", "default", "match"]]);
    expect(tokenDecisions(input({ used, code, file: { variables: [variable("muted", [40])], fonts: {} }, base: { muted: { default: "0.4" } } })).decisions[0]!.raw).toBe(70);
    expect(said({ used, code, file: { variables: [variable("muted", ["#112233"])], fonts: {} } })).toEqual([]);
  });

  it("takes, of two variables of one name, the one a layer is bound to, else the one in the setup's collection", () => {
    const two = [variable("accent", ["#ff0000"], { id: "V:other", collection: "Other system" }), variable("accent", ["#112233"])];
    const taken = (over: Partial<TokenInput>) => tokenDecisions(input({ file: { variables: two, fonts: {} }, ...over })).decisions[0]!.variable.id;
    const sets = [{ variants: [{ layer: { bound: { color: "V:other" }, children: [] } }] }] as unknown as TokenInput["sets"];
    expect([taken({}), taken({ collection: undefined }), taken({ sets })]).toEqual(["V:accent", "V:other", "V:other"]);
  });

  it("records what matches, and leaves the last agreed value where the sides differ", () => {
    const base = { accent: { default: "#000000" }, old: { default: "1px" } };
    expect(nextTokens(base, tokenDecisions(input({ base })).decisions)).toEqual({ accent: { default: "#112233" }, old: { default: "1px" } });
    expect(nextTokens(base, tokenDecisions(input({ base, file: red })).decisions)).toEqual(base);
  });
});
