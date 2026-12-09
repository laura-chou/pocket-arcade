import { readFileSync } from "node:fs";

const store = new Map();

globalThis.sessionStorage = {
  getItem: key => (store.has(key) ? store.get(key) : null),
  setItem: (key, value) => store.set(key, String(value)),
  removeItem: key => store.delete(key),
  clear: () => store.clear()
};

globalThis.window = { location: { pathname: "/", href: "/" } };

globalThis.fetch = async(url) => {
  const file = new URL(`../${String(url).replace(/^\//, "")}`, import.meta.url);
  return {
    ok: true,
    json: async() => JSON.parse(readFileSync(file, "utf8"))
  };
};

export const resetStorage = () => store.clear();
