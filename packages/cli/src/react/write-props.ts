// The one React writer. It edits a component's props and defaults where they are declared, and it writes a new component from the system's template.
// Every edit is kept only if the project's type check shows no new errors; otherwise it is undone and handed to a person.
// A new component is kept only if it also reads back as its contract's interface.
import { existsSync, mkdirSync, readFileSync, rmSync, rmdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import ts from "typescript";
import { CONTENT, isSwitch, quoted, REST, RESTING, STATE, canon, capital, color, cssColor, fieldsOf, optionsOf, slotOf, markStep, rulesOf, swapOnly, textOf, typeName, whether, words } from "@dsc/core";
import type { CodeEdit, Contract, Part } from "@dsc/core";
import { calledFor } from "./add-lines";
import { loadProject, locate, outside, readComponent, resolved } from "./read-props";
import type { Located, Project } from "./read-props";
import { onlyDrawing, repainted, scopeOf, sheetText } from "./write-styles";

type Edit = Exclude<CodeEdit, { kind: "manual" }>;
type Place = NonNullable<Contract["bindings"]["code"]>;
/** A change to a file of the project, at the node a person would look for. `copied`: the option whose line in a table it says again. */
type Splice = { at: ts.Node; start: number; end: number; text: string; copied?: string };
/** Where options are written: a union of words, a list, an enum, or a table that has them as its lines' names or as their values. `word`: the option a member stands for. */
type Listed = { form: "union" | "list" | "enum" | "keys" | "values"; members: readonly ts.Node[]; word(member: ts.Node): string | undefined };

const TYPES = { boolean: "true/false", text: "text", enum: "a choice" };
const show = (value: string | boolean) => (typeof value === "string" ? JSON.stringify(value) : String(value));

/** One edit in plain words: as an instruction, or as something done. */
export function phrase(edit: Edit, done = false): string {
  const [add, remove, set] = done ? ["added", "removed", "set"] : ["add", "remove", "set"];
  switch (edit.kind) {
    case "addProp":
      return `${add} prop ${edit.prop} (${TYPES[edit.type]})${done ? " to the props type. The component does not use it yet." : ""}`;
    case "removeProp":
      return `${remove} prop ${edit.prop}`;
    case "addOption":
      return `${add} ${show(edit.option)} to ${edit.prop}`;
    case "removeOption":
      return `${remove} ${show(edit.option)} from ${edit.prop}`;
    case "setDefault":
      return `${set} the default of ${edit.prop} to ${show(edit.value)}`;
  }
}

/** The quote mark of the first string in the file. */
const quoteOf = (node: ts.Node): string | undefined => (ts.isStringLiteral(node) ? node.getText()[0] : ts.forEachChild(node, quoteOf));

/** A value as it is written, without `as const`, `satisfies …` or brackets around it. */
const bare = (node: ts.Node | undefined): ts.Node | undefined => (node && (ts.isAsExpression(node) || ts.isSatisfiesExpression(node) || ts.isParenthesizedExpression(node)) ? bare(node.expression) : node);
const worded = (node: ts.Node | undefined): string | undefined => (node && ts.isStringLiteralLike(node) ? node.text : undefined);
const nameOf = (node: ts.Node): string | undefined => ((name) => (name && ts.isIdentifier(name) ? name.text : worded(name)))((node as Partial<ts.NamedDeclaration>).name);
/** What a name stands for: a type, an enum, a value. */
const declared = ({ program }: Project, name: ts.Node): ts.Declaration[] => ((symbol) => (symbol && resolved(program.getTypeChecker(), symbol).getDeclarations()) ?? [])(program.getTypeChecker().getSymbolAtLocation(name));
const valueOf = (project: Project, name: ts.Node) => bare(declared(project, name).map((one) => (one as ts.VariableDeclaration).initializer).find(Boolean));
const within = (node: ts.Node, out: ts.Node[] = []): ts.Node[] => (out.push(node), ts.forEachChild(node, (one) => void within(one, out)), out);
const linesOf = (table: ts.Node | undefined): Listed[] => (table && ts.isObjectLiteralExpression(table) && table.properties.some(nameOf) ? [{ form: "keys", members: table.properties, word: nameOf }] : []);

/** Where a prop's options are written, from what declares it: followed through names, in any file of the project (0543). */
function listsOf(project: Project, node: ts.Node | undefined, depth = 0): Listed[] {
  if (!node || depth > 9 || outside(project.program, node)) return [];
  const next = (one: ts.Node | undefined) => listsOf(project, one, depth + 1);
  const typeOf = (type: ts.TypeNode): ts.Node | undefined => (ts.isParenthesizedTypeNode(type) ? typeOf(type.type) : ts.isTypeQueryNode(type) ? valueOf(project, type.exprName) : undefined);
  if (ts.isParenthesizedTypeNode(node) || ts.isTypeAliasDeclaration(node) || ts.isPropertySignature(node)) return next(node.type);
  if (ts.isEnumDeclaration(node)) return [{ form: "enum", members: node.members, word: (one) => worded((one as ts.EnumMember).initializer) }];
  // A prop that a table of variants gives (`VariantProps<typeof button>`) is declared by a line of that table, and its options are the lines in it.
  if (ts.isPropertyAssignment(node)) return linesOf(bare(node.initializer));
  if (ts.isTypeOperatorNode(node)) return linesOf(typeOf(node.type));
  if (ts.isTypeReferenceNode(node)) return ((lists) => (lists.length ? lists : (node.typeArguments ?? []).flatMap(next)))(declared(project, node.typeName).flatMap(next));
  if (ts.isUnionTypeNode(node) || ts.isLiteralTypeNode(node)) {
    const [members, word] = [ts.isUnionTypeNode(node) ? node.types : [node], (one: ts.Node) => (ts.isLiteralTypeNode(one) ? worded(one.literal) : undefined)];
    return [...(members.some(word) ? [{ form: "union" as const, members, word }] : []), ...members.filter((one) => !ts.isLiteralTypeNode(one)).flatMap(next)];
  }
  if (!ts.isIndexedAccessTypeNode(node)) return [];
  const [of, checker, key] = [typeOf(node.objectType), project.program.getTypeChecker(), ts.isLiteralTypeNode(node.indexType) ? worded(node.indexType.literal) : undefined];
  if (key !== undefined) return (checker.getPropertyOfType(checker.getTypeFromTypeNode(node.objectType), key)?.getDeclarations() ?? []).flatMap(next);
  if (of && ts.isArrayLiteralExpression(of)) return [{ form: "list", members: of.elements, word: worded }];
  return of && ts.isObjectLiteralExpression(of) ? [{ form: "values", members: of.properties, word: (one) => (ts.isPropertyAssignment(one) ? worded(bare(one.initializer)) : undefined) }] : [];
}

/** A value as the file writes its own: in its quote marks. */
const coded = (source: ts.SourceFile, value: string | boolean) => (quoteOf(source) === "'" && typeof value === "string" ? `'${JSON.stringify(value).slice(1, -1).replace(/\\"/g, '"').replace(/'/g, "\\'")}'` : show(value));
/** Past a comment that ends the line, so the comment stays with what it describes. */
const past = (text: string, position: number) => ts.getTrailingCommentRanges(text, position)?.at(-1)?.end ?? position;

/** One more after the last of a list, set apart as that one is: a line of its own, its mark. */
function joined(last: ts.Node, member: string, mark: "|" | "," | ";"): Splice {
  const [source, end] = [last.getSourceFile(), last.getEnd()], { text } = source;
  const head = text.slice(source.getLineStarts()[source.getLineAndCharacterOfPosition(last.getStart()).line], last.getStart()), own = /^\s*\|?\s*$/.test(head);
  const room = own ? `${text.includes("\r\n") ? "\r\n" : "\n"}${head}` : " ";
  if (mark === "|") return { at: last, start: end, end, text: `${own && head.includes("|") ? "" : " |"}${room}${member}` };
  const closed = /[,;]$/.exec(last.getText())?.[0] ?? (mark === "," ? /^\s*,/.exec(text.slice(end))?.[0] : undefined), from = end + (closed && mark === "," ? closed.length : 0);
  // Props a line each may have no mark at all. Where one is missed, it comes before the comment.
  return { at: last, start: from, end: past(text, from), text: `${closed || (own && mark === ";") ? "" : mark}${text.slice(from, past(text, from))}${room}${member}${closed?.trim() ?? ""}` };
}

/** How a name goes with the word it stands for: `Sm`, `sm` or `SM`. */
const NAMED = [(word: string) => words(word).map(capital).join(""), (word: string) => word, (word: string) => words(word).join("_").toUpperCase()];
/** A new option among the others, said as they are. A line of a table has for it what theirs have for them (`md: s.md`). Where they are not all said one way, it has what the line of `like` has. */
function withOption({ form, members, word }: Listed, option: string, like?: string): Splice {
  const lines = members.flatMap((one) => ((its) => (its === undefined ? [] : [{ its, name: nameOf(one) ?? "", text: ((one as ts.PropertyAssignment).initializer ?? one).getText() }]))(word(one)));
  const [first, last] = [lines[0]!, members.filter((one) => word(one) !== undefined).at(-1)!], said = coded(last.getSourceFile(), option), as = (name: string) => (isWord(name) ? name : coded(last.getSourceFile(), name));
  if (form === "union" || form === "list") return joined(last, said, form === "union" ? "|" : ",");
  if (form !== "keys") return joined(last, `${as((NAMED.find((how) => lines.every(({ its, name }) => how(its) === name)) ?? NAMED[form === "enum" ? 0 : 1]!)(option))}${form === "enum" ? " =" : ":"} ${said}`, ",");
  const other = lines.every(({ its, text }) => calledFor(first.text, first.its, its) === text) && calledFor(first.text, first.its, option) !== first.text ? undefined : (lines.find(({ its }) => its === like) ?? lines.at(-1)!);
  return { ...joined(last, `${as(option)}: ${other?.text ?? calledFor(first.text, first.its, option)}`, ","), ...(other && { copied: other.its }) };
}
const without = ({ members, word }: Listed, option: string): Splice => {
  const index = members.findIndex((one) => word(one) === option), at = members[index]!;
  return index > 0 ? { at, start: members[index - 1]!.getEnd(), end: at.getEnd(), text: "" } : { at, start: at.getStart(), end: members[1]?.getStart() ?? at.getEnd(), text: "" };
};

/**
 * Works out the text change for one edit, or says why the tool cannot make it. `others`: the components of the other contracts that do not want this edit
 * too. What their props are made of is not changed for this one (0543). `like`: the option a new one looks most like.
 */
function plan(project: Project, found: Located, edit: Edit, keep: string[], others: Place[], like?: string): Splice | string {
  const [checker, { made }] = [project.program.getTypeChecker(), found], rel = (node: ts.Node) => path.relative(project.root, node.getSourceFile().fileName).split(path.sep).join("/");
  const [declaration, ...more] = found.props.find((one) => one.name === edit.prop)?.getDeclarations()?.filter((one) => !outside(project.program, one)) ?? [];
  const shared = (at: ts.Node): Place | undefined => others.find((one) => {
    try { return locate(project, one.file, one.export, keep).props.some((prop) => (prop.getDeclarations() ?? []).some((its) => its.parent === at || listsOf(project, its).some(({ members }) => members[0]!.parent === at))); } catch { return false; }
  });
  const unlisted = () => (declaration ? `its options are written in a way the tool does not change: ${((declaration as ts.PropertySignature).type ?? declaration).getText().slice(0, 60)}, in ${rel(declaration)}` : "it is not declared in this project");
  const mine = (step: Splice): Splice | string => ((other) => (other ? `it is written in ${rel(step.at)}, for ${other.export} (${other.file}) as well` : step))(shared(step.at.parent));
  switch (edit.kind) {
    case "addProp": {
      // The component's own props type, as its parameter, the call around it, its name or the class it extends has it: never one that type is put together from, or another component's.
      const typed = (at: ts.Node): ts.TypeNode | undefined =>
        (ts.isFunctionLike(at) ? at.parameters[0]?.type : ts.isClassLike(at) ? at.heritageClauses?.[0]?.types[0]?.typeArguments?.[0] : ts.isCallExpression(at) ? at.typeArguments?.at(-1) : ts.isVariableDeclaration(at) && at.type && ts.isTypeReferenceNode(at.type) ? at.type.typeArguments?.at(-1) : undefined) ?? (ts.isSourceFile(at.parent) ? undefined : typed(at.parent));
      const body = (one: ts.Node): one is ts.InterfaceDeclaration | ts.TypeLiteralNode => ts.isInterfaceDeclaration(one) || ts.isTypeLiteralNode(one);
      const own = (node: ts.Node): ts.Node => {
        if (ts.isTypeAliasDeclaration(node) || ts.isParenthesizedTypeNode(node)) return own(node.type);
        const its = ts.isTypeReferenceNode(node) ? declared(project, node.typeName).find((one) => !outside(project.program, one)) : undefined;
        const inner = ts.isIntersectionTypeNode(node) ? [...node.types.filter(ts.isTypeLiteralNode), ...node.types] : ts.isTypeReferenceNode(node) ? (node.typeArguments ?? []) : [];
        return its ? own(its) : (inner.map(own).find(body) ?? node);
      };
      const type = made && typed(made), at = type && [own(type), type].find((one) => one === type || !shared(one));
      if (!at) return found.behind ? "a call around the component says which props it takes" : "the component names no type for its props";
      const said = `${isWord(edit.prop) ? edit.prop : JSON.stringify(edit.prop)}?: ${edit.slot ? NODE : edit.type === "boolean" ? "boolean" : edit.type === "enum" && edit.options.length ? edit.options.map((one) => coded(at.getSourceFile(), one)).join(" | ") : "string"}`;
      if (body(at)) return at.members.length ? joined(at.members.at(-1)!, said, ";") : { at, start: at.members.pos, end: at.members.pos, text: ` ${said} ` };
      return { at, start: at.getStart(), end: at.getEnd(), text: `${ts.isUnionTypeNode(at) ? `(${at.getText()})` : at.getText()} & { ${said} }` };
    }
    case "removeProp": {
      if (!declaration) return "it is not declared in this project";
      if (ts.isPropertyAssignment(declaration)) return mine(without(linesOf(declaration.parent)[0]!, edit.prop));
      const { text } = declaration.getSourceFile();
      // Its own comments go with it. A comment that ends the line above stays.
      return mine({ at: declaration, start: past(text, declaration.getFullStart()), end: past(text, declaration.getEnd()), text: "" });
    }
    case "addOption":
    case "removeOption": {
      // Each shape of the props that is a union declares the prop once more. The first that does not say it yet is next.
      const says = ({ members, word }: Listed) => members.some((one) => word(one) === edit.option);
      const lists = [declaration, ...more].map((one) => listsOf(project, one)), all = lists.flat();
      if (!all.length) return unlisted();
      const list = edit.kind === "addOption" ? lists.find((its) => its.length && !its.some(says))?.[0] : all.find((one) => one.members.length > 1 && says(one));
      return !list ? `it is written in ${rel(all[0]!.members[0]!)} already` : mine(edit.kind === "addOption" ? withOption(list, edit.option, like) : without(list, edit.option));
    }
    case "setDefault": {
      // In the component's parameters, or where its body takes the props: `const { tone = "calm" } = props`, `props.tone ?? "calm"`.
      const props = made && ts.isFunctionLike(made) ? made.parameters[0]?.name.getText() : "this.props";
      const said = (made ? within(made) : []).filter((one): one is ts.BindingElement | ts.BinaryExpression => (ts.isBindingElement(one) ? (one.propertyName ?? one.name).getText() === edit.prop && one.parent.parent.initializer?.getText() === props : ts.isBinaryExpression(one) && one.operatorToken.getText() === "??" && one.left.getText() === `${props}.${edit.prop}`));
      const at = found.bindings.get(edit.prop) ?? (said.length === 1 ? said[0] : undefined), here = at && (ts.isBindingElement(at) ? at.initializer : at.right);
      // A class has it in `defaultProps`, and a table of variants beside them. Where another file calls that table too, it is said for this component alone.
      const table = declaration && ts.isPropertyAssignment(declaration) ? declaration.parent.parent.parent : undefined, line = (lines: readonly ts.Node[] | undefined, name: string) => lines?.find((one) => nameOf(one) === name) as ts.PropertyAssignment | undefined;
      const called = (one: ts.Node) => ts.isCallExpression(one) && one.getSourceFile() !== table?.getSourceFile() && declared(project, one.expression).some((its) => its === table?.parent.parent);
      const beside = table && ts.isObjectLiteralExpression(table) ? (project.program.getSourceFiles().some((one) => !outside(project.program, one) && within(one).some(called)) ? undefined : line(table.properties, "defaultVariants")) : line(made && ts.isClassLike(made) ? made.members : [], "defaultProps");
      const [rests] = here || !beside ? [] : linesOf(bare(beside.initializer));
      const value = here ?? line(rests?.members, edit.prop)?.initializer, last = rests?.members.at(-1), into = value ?? last ?? at;
      if (!into) return found.behind ? "a call around the component can give it" : `the component does not say it in its parameters, or once in its body`;
      // One that names a member of an enum or of a table (`Tone.Calm`) names another member of it.
      const of = value && ts.isPropertyAccessExpression(value) ? value.expression : undefined;
      const member = of && checker.getPropertiesOfType(checker.getTypeAtLocation(of)).find((one) => ((type) => type.isStringLiteral() && type.value === edit.value)(checker.getTypeOfSymbol(one)));
      const text = member ? `${of!.getText()}.${member.name}` : coded(into.getSourceFile(), edit.value);
      if (value) return value.getText() === text ? `it is written in ${rel(value)}, and the component does not go by it` : { at: value, start: value.getStart(), end: value.getEnd(), text };
      return last ? joined(last, `${edit.prop}: ${text}`, ",") : { at: into, start: into.getEnd(), end: into.getEnd(), text: ` = ${text}` };
    }
  }
}

interface Problem {
  key: string;
  file: ts.SourceFile | undefined;
  start: number;
  message: string;
}

function errors(project: Project): Problem[] {
  return ts
    .getPreEmitDiagnostics(project.program)
    .filter((d) => d.category === ts.DiagnosticCategory.Error)
    .map((d) => {
      const message = ts.flattenDiagnosticMessageText(d.messageText, "\n").split("\n")[0]!;
      return { key: `${d.file?.fileName}|${d.code}|${message}`, file: d.file, start: d.start ?? 0, message };
    });
}

export interface EditResult {
  done: string[];
  todo: string[];
  /** The project as it is after the edits that were kept. */
  project: Project;
}

/** The option of a prop whose look in the contract is nearest to a new one's. */
function nearest(contract: Contract, prop: string, option: string): string | undefined {
  const its = contract.props.find((one) => (one.bindings?.code?.prop ?? one.name) === prop);
  const told = (of: string) => new Set(rulesOf(contract).when.flatMap((rule) => (its && rule.if[its.name] === of ? Object.entries(rule.set).flatMap(([part, bag]) => Object.entries(bag).map((said) => JSON.stringify([{ ...rule.if, [its.name]: "" }, part, said]))) : [])));
  const [mine, far] = [told(option), (of: string) => ((has) => has.size - 2 * [...has].filter((one) => mine.has(one)).length)(told(of))];
  return its && optionsOf(its).filter((one) => one !== option).sort((a, b) => far(a) - far(b))[0];
}

/** The table that the types want a line of for a new option, or one line less for an option that is gone (0543): one with a line for each of the prop's options, as `Record<Size, string>` has. */
function tableAt(project: Project, { file, start }: Problem, options: string[], option: string, has: boolean): Listed | undefined {
  const token = (node: ts.Node): ts.Node => ts.forEachChild(node, (one) => (one.getStart() <= start && start < one.getEnd() ? token(one) : undefined)) ?? node;
  for (let at = file && token(file); at && !ts.isSourceFile(at); at = at.parent) {
    const [lines] = linesOf(bare(ts.isElementAccessExpression(at) ? valueOf(project, at.expression) : ((at as ts.VariableDeclaration).initializer ?? at))), names = lines?.members.map(lines.word);
    if (names?.includes(option) === has && options.every((one) => one === option || names.includes(one))) return lines;
  }
  return undefined;
}

/**
 * `done`: where the lines for what was written go, each as soon as its edit is kept. A caller that hands in its own list has them also
 * when a later edit throws. An edit whose check throws is put back before the throw goes on: nothing stays written and unsaid.
 * `contract` says which option a new one looks most like, and `others` which components do not want an edit too.
 */
export function applyEdits(project: Project, file: string, exportName: string, keep: string[], edits: CodeEdit[], done: string[] = [], contract?: Contract, others: (edit: CodeEdit) => Place[] = () => []): EditResult {
  const todo: string[] = [];
  let current = project;
  let known: Set<string> | undefined;
  const rel = (name: string) => path.relative(project.root, name).split(path.sep).join("/");
  const line = (text: string, position: number) => text.slice(0, position).split("\n").length;
  const read = (of: Project, prop: string) => readComponent(of, file, exportName, keep).props.find((one) => one.name === prop)?.options ?? [];
  for (const edit of edits) {
    if (edit.kind === "manual") {
      todo.push(`${file}: ${edit.text}`);
      continue;
    }
    const [option, adds, theirs] = ["option" in edit ? edit.option : undefined, edit.kind === "addOption", others(edit)], had = option === undefined ? [] : read(current, edit.prop);
    // Another component's edit of this run wrote it for this one too: their options are one list.
    if (option !== undefined && had.includes(option) === adds) {
      done.push(`${file}: ${phrase(edit, true)}`);
      continue;
    }
    const like = adds && contract ? nearest(contract, edit.prop, option!) : undefined;
    // What is written for it, each with the text its file had before: the edit, and the option again in each table that has a line for every one.
    const made: { name: string; was: string; step: Splice }[] = [];
    const undo = () => { for (const { name, was } of [...made].reverse()) writeFileSync(name, was); };
    let [step, next, after]: [Splice | string, Project, Problem[]] = [plan(current, locate(current, file, exportName, keep), edit, keep, theirs, like), current, []];
    let broken: Problem | undefined;
    try {
      while (typeof step !== "string") {
        const { fileName: name, text } = step.at.getSourceFile();
        if (readFileSync(name, "utf8") !== text) { step = "the file is not what the type checker read"; break; }
        known ??= new Set(errors(current).map((e) => e.key));
        made.push({ name, was: text, step });
        writeFileSync(name, text.slice(0, step.start) + step.text + text.slice(step.end));
        next = loadProject(current.root, current.tsconfig);
        after = errors(next);
        broken = after.find((e) => !known!.has(e.key));
        const table = broken && option !== undefined ? tableAt(next, broken, had, option, !adds) : undefined;
        const more = table && !theirs.some((one) => path.resolve(project.root, one.file) === table.members[0]!.getSourceFile().fileName) ? (adds ? withOption(table, option!, like) : without(table, option!)) : broken || option === undefined ? "" : plan(next, locate(next, file, exportName, keep), edit, keep, theirs, like);
        if (typeof more === "string") break;
        step = more;
      }
      if (typeof step !== "string" && !broken && option !== undefined && read(next, edit.prop).includes(option) !== adds) step = `the component does not take its options from ${rel(made[0]!.name)} as they are written there`;
    } catch (error) {
      undo();
      throw error;
    }
    if (typeof step !== "string" && !broken) {
      done.push(...made.map(({ name, was, step: { start, text, copied } }, i) => `${rel(name)}: ${i ? `${adds ? "added" : "removed"} ${show(option!)} on line ${line(was.slice(0, start) + text, Infinity)} too` : phrase(edit, true)}${copied === undefined ? "" : `, with what "${copied}" has there`}`));
      [current, known] = [next, new Set(after.map((e) => e.key))];
      continue;
    }
    undo();
    if (typeof step === "string") {
      todo.push(`${file}: ${phrase(edit)}. Not done for you: ${step}.`);
      continue;
    }
    // Report lines as they are in the file that was put back.
    const its = made.filter((one) => one.name === broken!.file?.fileName);
    const from = [...its].reverse().reduce((at, { step: { start, end, text } }) => (at >= start + text.length ? at - (text.length - (end - start)) : Math.min(at, start)), broken!.start);
    const where = broken!.file ? `${rel(broken!.file.fileName)}:${line(its[0]?.was ?? broken!.file.text, from)}` : "the project";
    todo.push(`${rel(made[0]!.name)}:${line(made[0]!.was, made[0]!.step.at.getStart())}: ${phrase(edit)}. Not done for you: it breaks ${where}: ${broken!.message}`);
  }
  return { done, todo, project: current };
}

/** Where an edit goes, or why the tool cannot make it: what a dry run asks, as the write does (0260). It writes nothing. */
export const planned = (project: Project, code: Place, keep: string[], edit: Edit, others: Place[]): { file: string; why?: string } =>
  ((step) => (typeof step === "string" ? { file: code.file, why: step } : { file: path.relative(project.root, step.at.getSourceFile().fileName).split(path.sep).join("/") }))(plan(project, locate(project, code.file, code.export, keep), edit, keep, others));

/** What the setup file declares for a new component (`code.create`). */
export interface Creation {
  template: string;
  file: string;
  box: string;
  text: string;
  /** Where the component's stylesheet goes. With it, every element gets its part's class of that stylesheet. */
  styles?: string;
}
/** A new component as text: its name, each part's selector, the props it should read back with, and the parts that got no element. */
interface Draft {
  name: string;
  text: string;
  selectors: Map<string, string>;
  props: { name: string; type: string; options: string[]; preset: string | boolean | undefined; slot?: string; free?: boolean }[];
  left: string[];
}
/** The type of a prop that takes a component (0168): named where it stands, so the file needs no import for it. */
const NODE = 'import("react").ReactNode';
const isWord = (name: string): boolean => /^[A-Za-z_$][\w$]*$/.test(name);

/**
 * What a component part is given for one field (0167), as code: the one value, or a choice by the props its rules name. Of two rules the later one
 * wins, as in the contract. Undefined where a rule asks for a state: a component does not know that it is hovered. That it is disabled is a prop (0194).
 * With `untold` such a rule is passed over, and that is called.
 */
function givenAs(contract: Contract, part: string, field: string, local: (key: string) => string, say: (value: string) => string, disabledProp: string, untold?: () => void): string | undefined {
  const { styles, when } = rulesOf(contract);
  let out = say(canon(styles[part]?.[field] ?? RESTING[field] ?? ""));
  for (const { if: asked, set } of when) {
    const value = set[part]?.[field];
    if (value == null) continue;
    const tests = Object.entries(asked).map(([key, option]) => (contract.props.find((prop) => prop.name === key)?.type === "boolean" ? `${option === "true" ? "" : "!"}${local(key)}` : key === STATE ? (option === "disabled" ? local(disabledProp) : option === REST && contract.states.every((state) => state === "disabled") ? `!${local(disabledProp)}` : undefined) : `${local(key)} === ${JSON.stringify(option)}`));
    if (tests.includes(undefined) && untold) { untold(); continue; }
    if (tests.includes(undefined)) return undefined;
    const [test, then] = [tests.join(" && "), say(canon(value))];
    // A yes or a no is the question itself.
    out = then === "true" && out === "false" ? test : then === "true" && /^[^?"]+$/.test(out) ? `${test} || ${out}` : then === "false" && out === "true" && tests.length === 1 && /^!?\w+$/.test(test) ? (test.startsWith("!") ? test.slice(1) : `!${test}`) : `${test} ? ${then} : ${out}`;
  }
  return out;
}

/**
 * A drawing's markup as JSX has it (0082): its attributes in JSX's names, a style as an object, colors as a person writes them, and every id one
 * no other drawing on a page has (0417). `own` gives the variable that holds this copy's id, if there is one: a page has a component many times, and a browser takes
 * the first element an id names, which draws nothing where that copy of the drawing is hidden (0432). Undefined where JSX cannot take it as it is: it has a class, or a brace.
 */
function jsxOf(markup: string, name: string, own: () => string | undefined): string | undefined {
  if (/\sclass=|[{}]/.test(markup)) return undefined;
  const used = new Set([...markup.matchAll(/url\(["']?#([^"')]+)|href="#([^"]+)"|\saria-\w+by="([^"]*)"/g)].flatMap((hit) => (hit[1] ?? hit[2] ?? hit[3]!).split(/\s+/)));
  const ids = [...new Set([...markup.matchAll(/\sid="([^"]*)"/g)].map((hit) => hit[1]!))].filter((id) => used.has(id));
  const [here, camel] = [ids.length ? own() : undefined, (word: string) => word.replace(/[-:](.)/g, (_, letter: string) => letter.toUpperCase())];
  // An id of its own is held by a mark until the attribute it is in is written, which is then an expression.
  const said = (id: string) => (ids.includes(id) ? `${here === undefined ? "" : "\uE001"}${name}-${ids.indexOf(id) + 1}` : id);
  const spoken = (text: string) => (text.includes("\uE001") ? `\`${text.replaceAll("\uE001", `\${${here}}-`)}\`` : JSON.stringify(text));
  return markup
    // What a drawing program leaves on a shape for itself, and React has no word for.
    .replace(/\s(?:p-id|t)="[^"]*"/g, "")
    .replace(/\sid="([^"]*)"/g, (_, id: string) => (used.has(id) ? ` id="${said(id)}"` : ""))
    .replace(/(url\(["']?#|href="#)([^"')]+)/g, (_, open: string, id: string) => open + said(id))
    .replace(/(\saria-\w+by=")([^"]*)/g, (_, open: string, all: string) => open + all.split(/\s+/).map(said).join(" "))
    .replace(/\sstyle="([^"]*)"/g, (_, css: string) => ` style={{ ${css.split(";").filter((one) => one.includes(":")).map((one) => `${camel(one.slice(0, one.indexOf(":")).trim())}: ${spoken(one.slice(one.indexOf(":") + 1).trim())}`).join(", ")} }}`)
    .replace(/\s(?!data-|aria-)([a-z]+(?:[-:][a-z]+)+)=/g, (_, attr: string) => ` ${camel(attr)}=`)
    .replace(/="(rgb\([^"]*\))"/g, (all, said: string) => ((tint) => (tint ? `="${color(tint)}"` : all))(cssColor(said)))
    .replace(/(strokeWidth="[\d.]+)px"/g, '$1"')
    .replace(/="([^"]*\uE001[^"]*)"/g, (_, text: string) => `={${spoken(text)}}`);
}

/**
 * The text of a new component for a contract, from the system's template. The template owns everything but four places:
 * {{Name}}, {{props}} (the members of the props type), {{params}} (the props as the function takes them) and {{markup}} (the elements).
 * A string says why there is none.
 */
export function draftComponent(template: string, contract: Contract, how: Creation, disabledProp: string, others: Map<string, Contract> = new Map(), hooks = true): Draft | string {
  const name = scopeOf(contract);
  if (!/^[A-Z][A-Za-z0-9]*$/.test(name)) return `its name, "${contract.name}", gives no name a component can have in code ("${name}")`;
  // A gap with a name (0054): a rule can name what only Figma has, and a new stylesheet would have to leave those out.
  const away = contract.props.find((prop) => prop.only === "figma" || (typeof prop.only === "object" && prop.only.figma?.length));
  if (away) return `it keeps the prop "${away.name}", or options of it, in Figma alone (only), and a new component is not written from such a contract yet`;
  const codeName = (key: string) => contract.props.find((prop) => prop.name === key)?.bindings?.code?.prop ?? key;
  // Whether a text is given is no prop (0236): the text may be left out, and has no words by default.
  const free = (name: string) => contract.props.some((prop) => codeName(prop.name) === whether(name));
  const props: Draft["props"] = contract.props.filter((prop) => textOf(codeName(prop.name)) === undefined).map((prop) => ((name) => ({
    name, type: typeName(prop.type), options: optionsOf(prop), preset: free(name) ? undefined : prop.default, ...(free(name) ? { free: true } : {}), ...(slotOf(prop) ? { slot: slotOf(prop)! } : {}),
  }))(codeName(prop.name)));
  // The disabled state is in code as the prop the setup file declares for it.
  if (contract.states.includes("disabled") && !props.some((prop) => prop.name === disabledProp)) props.push({ name: disabledProp, type: "boolean", options: [], preset: false });
  /** The name a prop goes by inside the function. One that is no identifier ("aria-label") is taken under another. */
  const local = (prop: string): string => textOf(prop) !== undefined ? `Boolean(${local(textOf(prop)!)})` : (isWord(prop) ? prop : words(prop).map((word, n) => (n ? capital(word) : word)).join(""));
  const typed = props.map((prop) => `${isWord(prop.name) ? prop.name : JSON.stringify(prop.name)}${!prop.free && (prop.preset === undefined || (prop.slot && prop.preset === true)) ? "" : "?"}: ${prop.type === "enum" ? prop.options.map((option) => JSON.stringify(option)).join(" | ") : prop.slot ? NODE : prop.type === "boolean" ? "boolean" : "string"};`);
  const taken = props.map((prop) => `${isWord(prop.name) ? prop.name : `${JSON.stringify(prop.name)}: ${local(prop.name)}`}${prop.preset === undefined || prop.slot ? "" : ` = ${JSON.stringify(prop.preset)}`},`);
  const selectors = new Map<string, string>();
  const left: string[] = [];
  // With a stylesheet, each element has its part's class of it. The template imports the stylesheet as `styles`.
  const mark = (part: string) => `${how.styles === undefined ? "" : `className={${isWord(part) ? `styles.${part}` : `styles[${JSON.stringify(part)}]`}} `}data-scope="${name}" data-part=${/^[\w-]+$/.test(part) ? `"${part}"` : `{${JSON.stringify(part)}}`}`;
  // Each enum and true/false prop is on the root, so none is unused and a stylesheet can tell the combinations apart.
  const shown = [...props.filter((prop) => prop.type !== "text"), ...props.flatMap((prop) => (prop.free ? [{ name: whether(prop.name), slot: undefined }] : []))].map((prop) => ` data-${words(prop.name).join("-")}={${prop.slot ? `Boolean(${local(prop.name)})` : local(prop.name)}}`).join("");
  /** Whether the template has a name in use: what is written into it goes by another then (0432). */
  const busy = (word: string) => new RegExp(`\\b${word}\\b`).test(template);
  /** The components it uses (0167): each contract's id, with the name it goes by in this file and the line that imports it. */
  const uses = new Map<string, { as: string; line: string }>();
  const use = (other: Contract): string => {
    const [{ file, export: from }, plain] = [other.bindings.code!, words(other.name).map(capital).join("")];
    const taken = new Set([name, ...[...uses.values()].map((one) => one.as)]);
    const as = uses.get(other.id)?.as ?? [plain, `${plain}Part`, ...[...uses.keys(), ""].map((_, n) => `${plain}Part${n + 2}`)].find((one) => !taken.has(one) && !busy(one))!;
    const way = path.posix.relative(path.posix.dirname(how.file.replaceAll("{Name}", name)), file.replace(/\.[cm]?[jt]sx?$/, "")).replace(/^(?!\.\.\/)/, "./");
    uses.set(other.id, { as, line: `import ${from === "default" ? as : from === as ? `{ ${as} }` : `{ ${from} as ${as} }`} from ${JSON.stringify(way)};` });
    return as;
  };
  /** A part that is another component, as the one line that uses it. What it is given as its own default is left unsaid. */
  const nested = (part: string, { component, slot, texts = {} }: Part): string[] => {
    if (slot !== undefined) return [`{${local(codeName(slot))}}`];
    const other = others.get(component!);
    if (!other?.bindings.code) return left.push(`${part}: it is a component whose contract (${component}) names none in code, so nothing is written for it. Add it by hand.`), [];
    const codeOf = (key: string) => other.props.find((prop) => prop.name === key);
    const attribute = (key: string, value: string) => (isWord(key) || /^[a-z]+(-[a-z]+)+$/.test(key) ? ` ${key}=${/^"[^"\\&{]*"$/.test(value) ? value : `{${value}}`}` : ` {...{ ${JSON.stringify(key)}: ${value} }}`);
    let [given, inner] = ["", ""];
    for (const field of fieldsOf("instance", contract.anatomy && rulesOf(contract).styles[part])) {
      const prop = field === STATE ? undefined : codeOf(field.replace(/^prop:/, ""));
      if (field !== STATE && (!prop || textOf(prop.bindings?.code?.prop ?? "") !== undefined)) continue;
      // One that has no disabled state is not told (0194).
      if (field === STATE && !other.states.includes("disabled")) continue;
      // What a slot of it holds is written as that component's element (0201).
      const filled = (id: string): string => ((held) => (held?.bindings.code ? `<${use(held)} />` : (left.push(`${part}: its ${prop!.name} holds a component whose contract (${id}) names none in code. Add it by hand.`), "undefined")))(others.get(id));
      const value = givenAs(contract, part, field, (key) => local(codeName(key)), (one) => (prop && slotOf(prop) ? (one === "false" ? "undefined" : filled(one === "true" ? slotOf(prop)! : one)) : field === STATE ? String(one === "disabled") : prop!.type === "boolean" ? one : JSON.stringify(one)), disabledProp);
      const rest = prop && slotOf(prop) ? (swapOnly(prop) ? "" : "undefined") : field === STATE ? "false" : prop!.type === "boolean" ? String(prop!.default ?? false) : JSON.stringify(prop!.default);
      if (value === undefined) left.push(`${part}: its ${field.replace(/^prop:/, "")} changes with a state, which a component is not told. It is left out. Add it by hand.`);
      else if (value !== rest) given += attribute(field === STATE ? disabledProp : (prop!.bindings?.code?.prop ?? prop!.name), value);
    }
    for (const [key, said] of Object.entries(texts)) {
      const [to, mine] = [codeOf(key)?.bindings?.code?.prop ?? key, typeof said === "string" ? JSON.stringify(said) : local(codeName(said.prop))];
      // Where the set is told it has none (0236), it is given none.
      const asked = other.props.find((prop) => prop.bindings?.code?.prop === whether(to));
      const there = asked && givenAs(contract, part, `prop:${asked.name}`, (key) => local(codeName(key)), (one) => one, disabledProp);
      const value = there === undefined || there === "true" ? mine : there === "false" ? '""' : `${there} ? ${mine} : undefined`;
      if (value === '""') continue;
      if (to === "children") inner = /^"[^{}<>&\\]*\S"$/.test(value) && !/^" /.test(value) ? JSON.parse(value) : `{${value}}`;
      else given += attribute(to, value);
    }
    const as = use(other);
    return [inner ? `<${as}${given}>${inner}</${as}>` : `<${as}${given} />`];
  };
  /** What shows a part: its prop, or one of the options where it is always shown (0216, 0232). */
  const shownBy = ({ prop, always }: NonNullable<Part["visible"]>): string =>
    ((ways) => (ways.length > 1 ? `(${ways.join(" || ")})` : ways[0]!))([local(codeName(prop)), ...Object.entries(always ?? {}).flatMap(([key, options]) => options.map((one) => ((has) => (typeName(contract.props.find((prop) => prop.name === key)!.type) === "enum" ? `${has} === ${JSON.stringify(one)}` : one === "true" ? has : `!${has}`))(local(codeName(key)))))]);
  /**
   * What is asked before a part is written: the prop that shows it, and what hides it (`there`). Where that prop is drawn as a variant and the contract says
   * combination by combination where the part is, that alone is asked (0465): another option can show it with the prop off.
   */
  const askedFor = (visible: Part["visible"], there: string | undefined): string[] =>
    ((told) => [...(visible && !(told.length && isSwitch(contract.props.find((prop) => prop.name === visible.prop)!)) ? [shownBy(visible)] : []), ...told])(there === undefined || there === "true" ? [] : [/ \? | \|\| /.test(there) ? `(${there})` : there]);
  /** One part as lines of markup, with the parts in it. */
  const element = (part: string, one: Part): string[] => {
    const { text, svg, visible, parts } = one;
    // What a slot is given is shown as it is given: nothing, where it is given nothing (0168).
    if (one.component !== undefined) {
      const [lines, there] = [nested(part, one), givenAs(contract, part, "display", (key) => local(codeName(key)), (value) => String(value !== "none"), disabledProp)];
      if (!lines.length) return lines;
      // Nothing is asked of a slot but what hides it: it is there when it is given.
      if (one.slot !== undefined) return there === undefined || there === "true" ? lines : [`{${there.includes(" ? ") ? `(${there})` : there} ? ${local(codeName(one.slot))} : null}`];
      if (there === undefined) left.push(`${part}: whether it is there changes with a state, which a component is not told. It is always there. Change it by hand.`);
      const asked = askedFor(visible, there);
      return asked.length ? [`{${asked.join(" && ")} ? ${lines[0]} : null}`] : lines;
    }
    const alone = onlyDrawing(contract);
    if (part === "root" && alone !== undefined) return element(alone, one.parts![alone]!);
    if (part !== "root" && part !== alone) selectors.set(part, markStep(name, part));
    // A drawing is written as its markup says, with its mark on its svg element (0082). Which one, where it changes, is asked of the props (0417). One whose
    // markup JSX cannot take gets no element, but it has its mark: until a person adds one with it, nothing is taken for it.
    const which: string[] = [];
    const asked = svg === undefined ? undefined : givenAs(contract, part, "drawing", (key) => local(codeName(key)), (word) => `\uE000${(which.includes(word) || which.push(word), which.indexOf(word))}`, disabledProp,
      // One that is painted in another way alone is the stylesheet's (0463).
      () => ((line) => void ((how.styles !== undefined && repainted(contract, part, one)) || left.includes(line) || left.push(line)))(`${part}: which drawing it is changes with a state, which a component is not told. Change it by hand.`));
    const jsx = which.map((word, n) => jsxOf(word === "auto" ? svg! : word, `${top === undefined ? `${name}-` : ""}${part}${n ? `-${n + 1}` : ""}`, () => id(part))?.trim().replace(/^<svg\b/, part === alone ? `<svg ${mark("root")}${shown}` : `<svg ${mark(part)}`).split(/\n\s*/));
    if (jsx.includes(undefined)) return left.push(`${part}: its drawing has a class of its own in its markup, and is not written into a new component. Add it by hand, as an element with data-scope="${name}" data-part="${part}"`) ? [] : [];
    /** The drawings as one expression: each option that has its own, one after the other, and then the one for the rest. */
    const chosen = (said: string): string[] => {
      const next = (text: string) => /^([^\uE000]*) \? \uE000(\d+) : ([^]*)$/.exec(text)?.slice(1) as [string, string, string] | undefined;
      const hit = next(said);
      if (!hit) return jsx[Number(said.slice(1))]!;
      let [tests, , rest] = hit;
      for (let more = next(rest); more?.[1] === hit[1]; more = next(rest)) [tests, rest] = [`${tests} || ${more[0]}`, more[2]];
      const [then, other] = [jsx[Number(hit[1])]!, chosen(rest)];
      return [`${tests} ? (`, ...then.map((line) => `  ${line}`), ...(next(rest) ? [`) : ${other[0]!}`, ...other.slice(1)] : [") : (", ...other.map((line) => `  ${line}`), ")"])];
    };
    const tag = text === undefined ? how.box : how.text;
    const open = `<${tag} ${mark(part)}${part === "root" ? shown : ""}>`;
    const inner = text === undefined ? Object.entries(parts ?? {}).flatMap(([child, one]) => element(child, one)) : [];
    const said = text === undefined ? "" : typeof text === "string" ? `{${givenAs(contract, part, CONTENT, (key) => local(codeName(key)), (word) => JSON.stringify(quoted(word) ?? text), disabledProp, () => ((line) => void (left.includes(line) || left.push(line)))(`${part}: its words change with a state, which a component is not told. Change them by hand.`))}}`.replace(/^\{"([\w(][\w ,.!?():-]*)"\}$/, "$1") : `{${local(codeName(text.prop))}}`;
    const drawn = asked === undefined ? [] : chosen(asked);
    // Where it is the component's own element it is what the function returns, which takes no braces, but in an element of the template's (0556).
    const own = svg !== undefined ? (visible || (part === alone && !/[^=]>\s*\{\{markup\}\}/.test(template)) || asked!.startsWith("\uE000") ? drawn : [`{${drawn[0]}`, ...drawn.slice(1, -1), `${drawn.at(-1)}}`]) : inner.length ? [open, ...inner.map((line) => `  ${line}`), `</${tag}>`] : [`${open}${said}</${tag}>`];
    // A part that a true/false prop shows is there only when the prop is true.
    const when = visible && askedFor(visible, isSwitch(contract.props.find((prop) => prop.name === visible.prop)!) ? givenAs(contract, part, "display", (key) => local(codeName(key)), (value) => String(value !== "none"), disabledProp, () => undefined) : undefined);
    return when ? [`{${when.join(" && ")} ? (`, ...own.map((line) => `  ${line}`), ") : null}"] : own;
  };
  // The ids in its drawings start with this copy's own, asked of React first in the function that takes the props (0432): before any return, in no helper, and after a
  // line such as "use no memo". A class takes no hook in any function of it, and an arrow that is only what it returns has no place for one: a person is told so. Beside a `useId` that is not React's it goes by another name.
  const taker = (node: ts.Node): ts.Node | undefined => (ts.isIdentifier(node) && node.text === "__params__" ? ts.findAncestor(node, ts.isFunctionLike) : ts.forEachChild(node, taker));
  const body = hooks ? (taker(ts.createSourceFile("t.tsx", template.replace(/\{\{(\w+)\}\}/g, "__$1__"), ts.ScriptTarget.Latest, true)) as ts.FunctionDeclaration | undefined)?.body : undefined;
  const begins = (all: ts.NodeArray<ts.Statement>) => all.find((one) => !ts.isExpressionStatement(one) || !ts.isStringLiteral(one.expression));
  const top = body && ts.isBlock(body) && !ts.isMethodDeclaration(body.parent) && !ts.findAncestor(body, ts.isClassLike) ? (begins(body.statements) ?? body.statements).pos : undefined;
  let [mine, hooked] = ["id", false];
  while (props.some((prop) => local(prop.name) === mine) || busy(mine)) mine += "s";
  const given = /^import\s[^{"']*\{[^}]*\buseId\s*[,}][^"']*["']react["']/m.test(template), hook = given || !busy("(?<!\\.)useId(?! as)") ? "useId" : "useId as useReactId";
  const id = (part: string): string | undefined => top !== undefined ? ((hooked = true), mine) : void ((line) => left.includes(line) || left.push(line))(`${part}: every copy of the component has the same ids in this drawing, since React's useId could not be used. Where the first copy on a page is hidden, the others can draw wrong. Give each its own by hand.`);
  const markup = element("root", contract.anatomy?.root ?? {});
  // Each place is filled once, in one pass over the template: what is written into it is the contract's own text and is never scanned for a place.
  // A place that fills several lines keeps the indent of the line it stands on.
  const places: Record<string, string[]> = { Name: [name], props: typed, params: taken, markup };
  if (hooked) template = `${template.slice(0, top)}${/^\s*/.exec(template.slice(top))![0]}const ${mine} = ${hook.split(" ").at(-1)}();${template.slice(top)}`;
  const text = template.replace(/\{\{(Name|props|params|markup)\}\}/g, (_, place: string, at: number) => places[place]!.join(`\n${/^[ \t]*/.exec(template.slice(template.lastIndexOf("\n", at - 1) + 1))![0]}`));
  // What it uses is imported before the template's own imports, or in a file with none after what stands at the top ("use client", a license). The code's own comment stays with it.
  const file = ts.createSourceFile("t.tsx", text, ts.ScriptTarget.Latest, true), at = file.statements.find(ts.isImportDeclaration)?.getStart() ?? /^(?:[^]*\S[ \t]*\r?\n?)?/.exec(text.slice(0, begins(file.statements)?.getStart(file, !/@jsx/.test(text))))![0].length;
  return { name, text: text.slice(0, at) + [...(hooked && !given ? [`import { ${hook} } from "react";`] : []), ...[...uses.values()].map(({ line }) => line)].map((line) => `${line}\n`).join("") + text.slice(at), selectors, props, left };
}

/** `undo` takes away again what the call made, and nothing else. */
export type Created = { project: Project; file: string; sheet?: string; exportName: string; selectors: Map<string, string>; left: string[]; undo(): void } | { problem: string };

/**
 * Writes a new component for a contract that names none, and keeps it only if it stands: no new error in the project's type check, and
 * the reader reads back exactly the contract's props, options and defaults. Otherwise what this call made is taken away again.
 * Nothing that is there is ever written over: the file is made with the flag that fails where one exists. `pictures`: what it shows, beside it (0206).
 */
export function createComponent(project: Project, how: Creation, contract: Contract, disabledProp: string, others: Map<string, Contract>, pictures: [file: string, bytes: Buffer][] = [], hooks = hasIds(project.root)): Created {
  const draft = draftComponent(readFileSync(path.join(project.root, how.template), "utf8"), contract, how, disabledProp, others, hooks);
  if (typeof draft === "string") return { problem: draft };
  const file = how.file.replaceAll("{Name}", draft.name);
  const sheet = how.styles?.replaceAll("{Name}", draft.name);
  const before = new Set(errors(project).map((e) => e.key));
  // Only what this call made is ever taken away: each file, and the folders made for it, where they are empty again.
  const made: { file: string; folder?: string; there?: true }[] = [];
  const undo = () => {
    for (const one of made.splice(0).reverse()) {
      if (one.there) rmSync(one.file);
      for (let dir = path.dirname(one.file); one.folder && dir.startsWith(one.folder); dir = path.dirname(dir)) {
        try {
          rmdirSync(dir);
        } catch {
          break;
        }
      }
    }
  };
  // The stylesheet starts with no declarations. They are written once a render has proved them.
  for (const [name, text] of [[file, draft.text], ...(sheet === undefined ? [] : [[sheet, sheetText(draft.name, [])]]), ...pictures] as [string, string | Buffer][]) {
    const one: (typeof made)[number] = { file: path.join(project.root, name) };
    made.push(one);
    try {
      one.folder = mkdirSync(path.dirname(one.file), { recursive: true });
      writeFileSync(one.file, text, { flag: "wx" });
      one.there = true;
    } catch (error) {
      // Whatever fails here, what the call made so far goes. Only a file that is there is said as that; any other failure is said as what it is.
      undo();
      if (!existsSync(one.file)) return { problem: `${name} could not be written (${(error as Error).message})` };
      return { problem: name === file ? THERE(file, draft.name) : `${name} is there already, where the new component's ${name === sheet ? "stylesheet" : "picture"} would go. Nothing is written over it. Move it; if a run of dsc that was cut short left it, delete it.` };
    }
  }
  // From here on the files exist. Whatever fails, they are taken away again.
  let [next, why]: [Project, string | undefined] = [project, undefined];
  try {
    next = loadProject(project.root, project.tsconfig);
    const broken = errors(next).find((e) => !before.has(e.key));
    why = broken && (sheet !== undefined && /Cannot find name 'styles'/.test(broken.message)
      ? `the template does not import the stylesheet as \`styles\`, which the class names on the elements need (import styles from "./${path.basename(sheet)}";)`
      : `it does not pass the type check (${broken.message})`);
    const read = why ? undefined : readComponent(next, file, draft.name, [disabledProp], [], Object.fromEntries(draft.props.flatMap((prop) => (prop.slot ? [[prop.name, prop.slot]] : []))));
    const said = (list: { name: string; type: string; options?: string[]; preset?: unknown }[]) => JSON.stringify(list.map((prop) => [prop.name, prop.type, prop.options ?? [], prop.preset]).sort());
    if (read && said(read.props.map((prop) => ({ ...prop, preset: prop.default }))) !== said(draft.props)) why = "it does not read back with the contract's props, options and defaults";
  } catch (error) {
    why = (error as Error).message;
  }
  if (!why) return { project: next, file, ...(sheet === undefined ? {} : { sheet }), exportName: draft.name, selectors: draft.selectors, left: draft.left, undo };
  undo();
  // Where the hook does not stand (React's types have none yet), the ids are made of the names (0432).
  if (hooks && / = use(React)?Id\(\);/.test(draft.text)) return createComponent(project, how, contract, disabledProp, others, pictures, false);
  return { problem: `${file} was written from ${how.template} and taken away again: ${why}` };
}
/** Whether the project's React gives a component an id of its own (`useId`, since React 18). */
const hasIds = (root: string): boolean => {
  try { return Number.parseInt(JSON.parse(readFileSync(createRequire(path.join(root, "package.json")).resolve("react/package.json"), "utf8")).version) >= 18; } catch { return false; }
};
/** What is said where a new component's file is there already: what a person does, for each thing the file may be. */
export const THERE = (file: string, name: string) =>
  `${file} is there already, and the contract does not name it. Nothing is written over it. If that file is this component, name it in the contract, under "bindings": "code": { "file": "${file}", "export": "${name}" }. If it is something else, move it. If a run of dsc that was cut short left it, delete it.`;
/** Where a new component for this contract would go, or why it can have none. */
export function placeOf(how: Creation, contract: Contract, disabledProp: string, root: string): { file: string; name: string; there: boolean } | string {
  const draft = draftComponent("", contract, how, disabledProp);
  if (typeof draft === "string") return draft;
  const file = how.file.replaceAll("{Name}", draft.name);
  return { file, name: draft.name, there: existsSync(path.join(root, file)) };
}
