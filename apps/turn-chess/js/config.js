const DEFAULT_API_DOMAIN = "https://pocket-arcade.up.railway.app";

export const API_DOMAIN =
  (typeof window !== "undefined" && window.TURN_CHESS_API) || DEFAULT_API_DOMAIN;
