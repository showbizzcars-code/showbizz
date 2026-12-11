import { createMiddleware } from "@tanstack/react-start";

/**
 * Auth middleware for server functions — resolves the caller's verified user id
 * from same-origin Better Auth session cookies and rejects cross-site scripted
 * requests.
 */
export const authMiddleware = createMiddleware({ type: "function" }).server(
  async ({ next }) => {
    // ONLY import `*.server` modules here so Vite does not ship server-only
    // `@tanstack/react-start/server` code to the browser bundle.
    const { assertSameSiteRequest } = await import("./isolation.server");
    const { requireUserId } = await import("./verify.server");
    assertSameSiteRequest();
    const userId = await requireUserId();
    return next({ context: { userId } });
  },
);
