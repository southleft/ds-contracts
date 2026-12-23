// A fact's address: a few names joined by slashes. A slash inside a name is kept out of the way.

export const encode = (part: string) => (part.includes("%") || part.includes("/") ? part.replace(/%/g, "%25").replace(/\//g, "%2F") : part);
export const decode = (part: string) => (part.includes("%") ? part.replace(/%2F/g, "/").replace(/%25/g, "%") : part);
export const addr = (...list: string[]) => list.map(encode).join("/");
export const parts = (address: string) => address.split("/").map(decode);
