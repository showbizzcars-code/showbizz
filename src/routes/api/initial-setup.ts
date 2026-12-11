import { createFileRoute } from "@tanstack/react-router";
import { randomUUID, timingSafeEqual } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { getSql } from "@/lib/db";

/**
 * Single-use initial owner enrollment. Protected by the existing server-side
 * FIRST_ADMIN_SETUP_KEY and an atomic database lock. Never enable public Better Auth
 * sign-up: otherwise anyone could register before the legitimate business owner.
 */
async function setupAvailable(): Promise<boolean> {
  if (!process.env.DATABASE_URL?.trim() || !process.env.FIRST_ADMIN_SETUP_KEY?.trim()) return false;
  const sql = await getSql();
  const rows = await sql.query<{ n: string }>("select count(*)::text as n from staff_member");
  return rows[0]?.n === "0";
}

function matchesToken(supplied: string): boolean {
  const expected = process.env.FIRST_ADMIN_SETUP_KEY?.trim();
  if (!expected || supplied.length > 512) return false;
  const a = Buffer.from(supplied);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function register(request: Request): Promise<Response> {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) {
    return Response.json({ error: "Request origin not allowed." }, { status: 403 });
  }
  if (!process.env.DATABASE_URL?.trim()) {
    return Response.json({ error: "Production database is not configured." }, { status: 503 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!body || typeof body !== "object") return Response.json({ error: "Invalid request." }, { status: 400 });
  const fields = body as Record<string, unknown>;
  const name = typeof fields.name === "string" ? fields.name.trim() : "";
  const email = typeof fields.email === "string" ? fields.email.trim().toLowerCase() : "";
  const password = typeof fields.password === "string" ? fields.password : "";
  const setupToken = typeof fields.setupToken === "string" ? fields.setupToken : "";
  if (name.length < 2 || name.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
      password.length < 12 || password.length > 128) {
    return Response.json({ error: "Enter a name, valid email, and password of 12–128 characters." }, { status: 400 });
  }
  if (!matchesToken(setupToken)) {
    return Response.json({ error: "Invalid setup key." }, { status: 403 });
  }
  try {
    const sql = await getSql();
    const passwordHash = await hashPassword(password);
    await sql.transaction(async (tx) => {
      // A transaction-scoped advisory lock makes concurrent first-user claims
      // serialize across multiple Vercel functions, not just this process.
      await tx.query("select pg_advisory_xact_lock(744281, 2026)");
      const staff = await tx.query<{ n: string }>("select count(*)::text as n from staff_member");
      if (staff[0]?.n !== "0") throw new Error("SETUP_CLOSED");
      const existing = await tx.query<{ n: string }>('select count(*)::text as n from "user" where lower(email) = $1', [email]);
      if (existing[0]?.n !== "0") throw new Error("EMAIL_UNAVAILABLE");
      const userId = randomUUID();
      await tx.query('insert into "user" (id, name, email, "emailVerified", "createdAt", "updatedAt") values ($1, $2, $3, false, now(), now())', [userId, name, email]);
      await tx.query('insert into "account" (id, "accountId", "providerId", "userId", "password", "createdAt", "updatedAt") values ($1, $2, $3, $4, $5, now(), now())', [randomUUID(), userId, "credential", userId, passwordHash]);
      await tx.query("insert into staff_member (user_id, role, granted_by, created_at) values ($1, 'admin', 'initial-setup', now())", [userId]);
    });
    return Response.json({ ok: true });
  } catch (error) {
    if (error instanceof Error && error.message === "SETUP_CLOSED") {
      return Response.json({ error: "Setup is already complete. Sign in instead." }, { status: 409 });
    }
    if (error instanceof Error && (error.message === "EMAIL_UNAVAILABLE" || (error as { code?: string }).code === "23505")) {
      return Response.json({ error: "That email cannot be registered here." }, { status: 409 });
    }
    console.error("[initial-setup] Registration failed", error instanceof Error ? error.name : "unknown");
    return Response.json({ error: "Unable to complete setup. Please retry or contact support." }, { status: 500 });
  }
}

export const Route = createFileRoute("/api/initial-setup")({
  server: {
    handlers: {
      GET: async () => {
        try {
          return Response.json({ available: await setupAvailable() }, { headers: { "Cache-Control": "no-store" } });
        } catch {
          return Response.json({ available: false }, { status: 503, headers: { "Cache-Control": "no-store" } });
        }
      },
      POST: ({ request }) => register(request),
    },
  },
});
