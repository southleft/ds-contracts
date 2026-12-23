// The few other things of Node's that the tool's files name.
import { sha1 } from "@noble/hashes/legacy.js";
import { bytesToHex } from "@noble/hashes/utils.js";

export const createHash = (_kind: "sha1") => ({ update: (bytes: Uint8Array) => ({ digest: (_as: "hex") => bytesToHex(sha1(Uint8Array.from(bytes))) }) });
/** A package is looked for beside the file that asks, and nowhere else: the page's disk holds what was put on it. */
export const createRequire = (from: string) => ({ resolve: (name: string) => `${from.slice(0, from.lastIndexOf("/"))}/node_modules/${name}` });
export const pathToFileURL = (file: string) => new URL(`file://${file}`);
const tmpdir = () => "/tmp";
export default { tmpdir };
