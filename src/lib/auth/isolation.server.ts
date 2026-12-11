import { getRequest } from "@tanstack/react-start/server";

/**
 * Fetch-Metadata CSRF isolation — **server-only** (`.server.ts` suffix).
 *
 * MUST keep the `.server` suffix so Vite does not bundle `@tanstack/react-start/server`
 * into the browser. Rejects cross-site and same-site scripted requests before
 * authenticated server functions run, working alongside `__Host-` cookies and
 * Better Auth's `trustedOrigins`.
 */
export class CrossSiteRequestError extends Error {
  readonly status = 403;
  constructor() {
    super("Forbidden: cross-site request blocked");
    this.name = "CrossSiteRequestError";
  }
}

/** Throw `CrossSiteRequestError` for a scripted cross-site/same-site request. */
export function assertSameSiteRequest(): void {
  const request = getRequest();
  if (!request) return;
  const h = request.headers;
  const site = h.get("sec-fetch-site");
  if (!site || site === "same-origin" || site === "none") return;
  const dest = h.get("sec-fetch-dest");
  const isTopLevelGet =
    h.get("sec-fetch-mode") === "navigate" &&
    request.method === "GET" &&
    dest !== "object" &&
    dest !== "embed";
  if (isTopLevelGet) return;
  throw new CrossSiteRequestError();
}
