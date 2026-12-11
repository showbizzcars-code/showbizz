import { createAuthClient } from "better-auth/react";

/**
 * Better Auth client for Showbizz Cars (browser-side).
 *
 * Uses same-origin HttpOnly session cookies via `/api/auth/*`.
 */
export const authClient = createAuthClient();

/**
 * True when sign-in UI should be shown. Set `VITE_AUTH_ENABLED=true` in
 * deployed environments; local development can disable auth UI when running
 * without a persistent database.
 */
export const authEnabled = import.meta.env.VITE_AUTH_ENABLED !== "false";

const SIGN_OUT_TIMEOUT_MS = 10_000;

/**
 * Sign out of the current Better Auth session and redirect once the server
 * confirms the session cookie has been cleared.
 */
export async function signOut(redirectTo = "/"): Promise<void> {
  const outcome = await new Promise<"ok" | "failed" | "timeout">((resolve) => {
    const timer = setTimeout(() => resolve("timeout"), SIGN_OUT_TIMEOUT_MS);
    authClient
      .signOut()
      .then(({ error }) => {
        clearTimeout(timer);
        resolve(error ? "failed" : "ok");
      })
      .catch(() => {
        clearTimeout(timer);
        resolve("failed");
      });
  });

  if (outcome !== "ok") {
    throw new Error(
      outcome === "timeout"
        ? "Sign-out timed out — you are still signed in. Please try again."
        : "Sign-out failed — you are still signed in. Please try again.",
    );
  }

  window.location.href = redirectTo;
}
