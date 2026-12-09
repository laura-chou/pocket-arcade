const DEFAULT_API_DOMAIN = "https://game-api.up.railway.app";

export const API_DOMAIN =
  (typeof window !== "undefined" && window.HIT_MONSTERS_API) || DEFAULT_API_DOMAIN;
