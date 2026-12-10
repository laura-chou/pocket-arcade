// Every game talks to the same API, so the default host lives here once. A page
// can still point one game elsewhere with its own window.*_API override.
export const DEFAULT_API_DOMAIN = "https://pocket-arcade.up.railway.app";

export const resolveApiDomain = (overrideKey) =>
  (typeof window !== "undefined" && window[overrideKey]) || DEFAULT_API_DOMAIN;
