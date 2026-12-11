/**
 * Self-hosted Better Auth for Showbizz Cars (server-only).
 *
 * Uses Better Auth email/password authentication. Public sign-up is disabled
 * (`disableSignUp: true`); staff accounts are provisioned via CLI
 * (`scripts/provision-staff.ts`) or single-use `/setup` and assigned roles in
 * the `staff_member` table.
 *
 * - Production: configure `VITE_AUTH_ENABLED=true`, `BETTER_AUTH_URL`,
 *   `BETTER_AUTH_SECRET`, and `DATABASE_URL`.
 * - Local preview: `VITE_AUTH_ENABLED=false` uses embedded PGlite when
 *   `DATABASE_URL` is unset.
 *
 * NEVER import this from client code — it pulls in `pg` and server-only Better
 * Auth internals.
 */
import { betterAuth } from "better-auth";
import { tanstackStartCookies } from "better-auth/tanstack-start";
import { getCookie } from "@tanstack/react-start/server";
import { randomBytes } from "node:crypto";
import { Pool } from "pg";
import { ensureDbReady, getPglite } from "../db";
import { emailAndPasswordEnabled } from "./email-password";
import { pgliteDialect } from "./pglite-dialect";

void ensureDbReady();

const globalAuthRef = globalThis as typeof globalThis & {
  __showbizzAuthPreviewSecret__?: string;
};
function previewAuthSecret(): string {
  globalAuthRef.__showbizzAuthPreviewSecret__ ??= randomBytes(32).toString("hex");
  return globalAuthRef.__showbizzAuthPreviewSecret__;
}

const env = (key: string): string | undefined => {
  const value = process.env[key]?.trim();
  return value ? value : undefined;
};

const authDisabled = env("VITE_AUTH_ENABLED") === "false";

/** True when email/password authentication is active. */
export const authConfigured = !authDisabled && emailAndPasswordEnabled;

const explicitBaseURL = env("BETTER_AUTH_URL");
const vercelHost = env("VERCEL_URL");
const vercelOrigin = vercelHost ? `https://${vercelHost}` : null;
const appOrigin = env("APP_URL");

const LOCAL_DEV_ORIGINS: string[] = [
  "http://localhost:8080",
  "http://127.0.0.1:8080",
  "http://[::1]:8080",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
];

const baseURL = explicitBaseURL ?? {
  allowedHosts: [
    "localhost",
    "127.0.0.1",
    "[::1]",
    ...(vercelHost ? [vercelHost] : []),
  ],
  protocol: "auto" as const,
  fallback: "http://localhost:8080",
};

const trustedOrigins: string[] = Array.from(
  new Set([
    ...(explicitBaseURL ? [explicitBaseURL] : []),
    ...(vercelOrigin ? [vercelOrigin] : []),
    ...(appOrigin ? [appOrigin] : []),
    ...LOCAL_DEV_ORIGINS,
  ]),
);

const databaseUrl = env("DATABASE_URL");

const database = databaseUrl
  ? new Pool({ connectionString: databaseUrl })
  : { dialect: pgliteDialect(() => getPglite()), type: "postgres" as const };

/** Session token cookie name (host-locked). */
export const SESSION_TOKEN_COOKIE = "__Host-showbizz-auth.session_token";

export const auth = betterAuth({
  baseURL,
  secret: env("BETTER_AUTH_SECRET") ?? previewAuthSecret(),
  database,
  trustedOrigins,
  session: { cookieCache: { enabled: true, maxAge: 300 } },
  ...(emailAndPasswordEnabled
    ? { emailAndPassword: { enabled: true, disableSignUp: true } }
    : {}),
  advanced: {
    useSecureCookies: false,
    defaultCookieAttributes: { secure: true, sameSite: "lax", path: "/" },
    cookies: {
      session_token: { name: SESSION_TOKEN_COOKIE },
      session_data: { name: "__Host-showbizz-auth.session_data" },
      account_data: { name: "__Host-showbizz-auth.account_data" },
      dont_remember: { name: "__Host-showbizz-auth.dont_remember" },
    },
  },
  plugins: [
    // Bridges Better Auth's Set-Cookie into TanStack Start responses.
    tanstackStartCookies(),
  ],
});

export function readSessionToken(): string | null {
  return getCookie(SESSION_TOKEN_COOKIE) ?? null;
}
