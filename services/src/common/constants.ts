export const HTTP_STATUS = {
  OK: 200,
  BAD_REQUEST: 400,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  TOO_MANY_REQUESTS: 429,
  SERVER_ERROR: 500,
  SERVER_UNAVAILABLE: 503
} as const;

export const CONTENT_TYPE = {
  JSON: "application/json",
  JSON_WITH_CHARSET: /^application\/json(?:\s*;|$)/i,
  TEXT: "text/plain",
  TEXT_WITH_CHARSET: /text\/plain/,
  FORM_URLENCODED: "application/x-www-form-urlencoded"
} as const;

export const RESPONSE_MESSAGE = {
  SUCCESS: "",
  SERVER_ERROR: "Internal server error.",
  INVALID_CONTENT_TYPE: "Invalid content type.",
  INVALID_JSON_KEY: "Invalid JSON key.",
  INVALID_JSON_FORMAT: "Invalid JSON format.",
  INVALID_NUMBER: "Invalid lottery number.",
  INVALID_CHARACTER: "Invalid character.",
  INVALID_TIME: "Invalid spent time.",
  INVALID_MESSAGE: "Invalid message.",
  INVALID_TICKET: "Invalid or already used lottery ticket.",
  INVALID_PLAYER: "Invalid player name.",
  INVALID_SCORE: "Invalid score.",
  INVALID_QUERY: "Invalid query parameters.",
  INVALID_SUBMISSION_ID: "Invalid submission id.",
  IDEMPOTENCY_CONFLICT: "Idempotency key was already used with different data.",
  TOO_MANY_REQUESTS: "Too many requests.",
  ENV_ERROR: "Environment variable is not setting.",
  FORBIDDEN_CORS: "Forbidden: CORS policy does not allow access from this origin.",
  NOT_FOUND: "Not found.",
  SERVER_UNAVAILABLE: "Service unavailable"
} as const;

export const JACKPOT = {
  BASE: 888888,
  GROWTH_BPS: 1500,
  SOFT_LIMIT: 1_000_000_000_000,
  ODDS: 6,
  TICKET_TTL_MS: 2 * 60 * 1000,
  RATE_LIMIT: {
    MAX: 10,
    WINDOW_MS: 60 * 1000
  }
} as const;

export const TURN_CHESS = {
  SCORE_MIN: 0,
  SCORE_MAX: 16,
  CHARACTER_MIN: 1,
  CHARACTER_MAX: 4,
  MESSAGE_MAX_LENGTH: 60,
  TIME_PATTERN: /^\d{2,3}:[0-5]\d$/
} as const;

export const SCORE = {
  MIN: 1,
  PLAYER_MIN_LENGTH: 1,
  PLAYER_MAX_LENGTH: 20,
  DEFAULT_PAGE_SIZE: 10,
  MAX_PAGE_SIZE: 100,
  RATE_LIMIT: {
    MAX: 30,
    WINDOW_MS: 60 * 1000
  }
} as const;
