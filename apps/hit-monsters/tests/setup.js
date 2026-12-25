import { readFileSync } from "node:fs";

const store = new Map();

const makeStorage = () => {
  const data = new Map();
  return {
    getItem: key => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: key => data.delete(key),
    clear: () => data.clear()
  };
};

globalThis.sessionStorage = {
  getItem: key => (store.has(key) ? store.get(key) : null),
  setItem: (key, value) => store.set(key, String(value)),
  removeItem: key => store.delete(key),
  clear: () => store.clear()
};

globalThis.localStorage = makeStorage();

globalThis.window = { location: { pathname: "/", href: "/" } };

globalThis.fetch = async(url) => {
  const file = new URL(`../${String(url).replace(/^\//, "")}`, import.meta.url);
  return {
    ok: true,
    json: async() => JSON.parse(readFileSync(file, "utf8"))
  };
};

export const resetStorage = () => store.clear();
