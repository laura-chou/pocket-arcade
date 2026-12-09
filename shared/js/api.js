// The games talk to the same Express API, so the request shape and the
// status codes they care about live here instead of in each store.js.
export const HTTP_STATUS = {
  OK: 200,
  BAD_REQUEST: 400,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  TOO_MANY_REQUESTS: 429,
  SERVER_ERROR: 500,
  UNAVAILABLE: 503
};

export const REQUEST_TIMEOUT_MS = 8000;

export const request = (settings) => {
  return new Promise((resolve) => {
    $.ajax({
      cache: false,
      dataType: "json",
      timeout: REQUEST_TIMEOUT_MS,
      ...settings,
      success: (response) => resolve({
        ok: true,
        status: HTTP_STATUS.OK,
        message: response && typeof response === "object" ? response.message ?? "" : "",
        data: response && typeof response === "object" && "data" in response
          ? response.data
          : response ?? null
      }),
      error: (xhr) => {
        console.error(`[api] ${settings.method || "GET"} ${settings.url} failed`, xhr?.status);
        resolve({
          ok: false,
          status: xhr?.status ?? 0,
          message: xhr?.responseJSON?.message ?? "Request failed.",
          data: null
        });
      }
    });
  });
};

export const requestData = async (settings) => {
  const result = await request(settings);
  return result.ok ? result.data : null;
};

export const isMaintenance = (result) => result?.status === HTTP_STATUS.UNAVAILABLE;

export const isRateLimited = (result) => result?.status === HTTP_STATUS.TOO_MANY_REQUESTS;
