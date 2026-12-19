// Sends the backend login token with every request to the Gem Kids backends.
//
// The backends return an `access_token` from every login. This file:
//   1. saves that token when a login response arrives, and
//   2. adds `Authorization: Bearer <token>` to every later request to a
//      Gem Kids backend (fetch).
// No other code needs to change. Call installAuthToken() once at startup.

const TOKEN_KEY = "gemkids_access_token";

const BACKEND_HOST_PATTERNS = [
  /\.up\.railway\.app$/,
  /^127\.0\.0\.1$/,
  /^localhost$/,
];

export function getAccessToken() {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function clearAccessToken() {
  try {
    window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage unavailable */
  }
}

function saveAccessToken(token) {
  if (typeof token !== "string" || !token) return;
  try {
    window.localStorage.setItem(TOKEN_KEY, token);
  } catch {
    /* storage unavailable */
  }
}

export function isBackendUrl(rawUrl) {
  try {
    const url = new URL(rawUrl, window.location.href);
    if (url.origin === window.location.origin) return false;
    return BACKEND_HOST_PATTERNS.some((p) => p.test(url.hostname));
  } catch {
    return false;
  }
}

// A header the app already sets is kept only if it holds a real token
// (some pages send "Bearer undefined").
function hasUsableAuthHeader(value) {
  if (!value) return false;
  const token = String(value).replace(/^Bearer\s+/i, "").trim();
  return token.split(".").length === 3;
}

// For <img src> and links opened in a new tab, which cannot carry headers.
export function withAccessToken(rawUrl) {
  const token = getAccessToken();
  if (!token || !isBackendUrl(rawUrl)) return rawUrl;
  const url = new URL(rawUrl, window.location.href);
  url.searchParams.set("access_token", token);
  return url.toString();
}

function installFetch() {
  if (typeof window.fetch !== "function" || window.fetch.__gemkidsAuth) return;
  const originalFetch = window.fetch.bind(window);

  const wrapped = async (input, init) => {
    const rawUrl = typeof input === "string" || input instanceof URL ? String(input) : input && input.url;
    if (!rawUrl || !isBackendUrl(rawUrl)) return originalFetch(input, init);

    let nextInit = init;
    const token = getAccessToken();
    if (token) {
      const headers = new Headers(
        (init && init.headers) || (input instanceof Request ? input.headers : undefined)
      );
      if (!hasUsableAuthHeader(headers.get("Authorization"))) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      nextInit = { ...(init || {}), headers };
    }

    const response = await originalFetch(input, nextInit);
    const type = response.headers.get("content-type") || "";
    if (response.ok && type.includes("application/json")) {
      // Wait for the token to be saved before handing back the response,
      // so a request made straight after login already carries it.
      try {
        const data = await response.clone().json();
        if (data && typeof data === "object") saveAccessToken(data.access_token);
      } catch {
        /* not JSON after all */
      }
    }
    return response;
  };
  wrapped.__gemkidsAuth = true;
  window.fetch = wrapped;
}

export function installAuthToken() {
  installFetch();
}
