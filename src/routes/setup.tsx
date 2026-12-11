import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { authClient } from "@/lib/auth/client";
import { SiteShell } from "@/components/site/shell";
import { documentHead } from "@/lib/showbizz/seo";

export const Route = createFileRoute("/setup")({
  head: () => documentHead({
    title: "First-time admin registration",
    description: "Initial Showbizz Cars owner setup.",
    path: "/setup",
    noindex: true,
  }),
  component: FirstAdminSetup,
});

function FirstAdminSetup() {
  const [status, setStatus] = useState<"checking" | "open" | "closed">("checking");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [setupToken, setSetupToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState(false);

  useEffect(() => {
    fetch("/api/initial-setup", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Setup availability could not be verified.");
        return response.json() as Promise<{ available: boolean }>;
      })
      .then(({ available }) => setStatus(available ? "open" : "closed"))
      .catch(() => {
        setStatus("closed");
        setError("Setup is unavailable. Contact your website administrator.");
      });
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/initial-setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ name, email, password, setupToken }),
      });
      const result = await response.json() as { ok?: boolean; error?: string };
      if (!response.ok || !result.ok) throw new Error(result.error || "Registration failed.");
      setCreated(true);
      setSetupToken("");
      const signedIn = await authClient.signIn.email({ email: email.trim().toLowerCase(), password });
      if (signedIn.error) {
        setError("Account created. Please sign in with your new email and password.");
        return;
      }
      window.location.assign("/admin");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Registration failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <SiteShell>
      <section className="mx-auto max-w-md px-5 py-16">
        <h1 className="font-display text-4xl">Set up Showbizz Cars</h1>
        <p className="mt-4 text-sm text-muted">
          Register the first business owner. Registration closes automatically after the first admin account is created.
        </p>
        <div className="mt-8 rounded-card border border-line bg-surface p-6">
          {status === "checking" ? <p className="text-sm text-muted">Checking setup availability…</p> : null}
          {error ? <p role="alert" className="mb-4 text-sm text-danger">{error}</p> : null}
          {created ? (
            <p className="text-sm">Your admin account is created. <Link to="/login" className="underline">Sign in</Link> if you are not redirected.</p>
          ) : status === "closed" ? (
            <p className="text-sm text-muted">First-time setup is closed or unavailable. <Link to="/login" className="underline">Go to staff sign-in</Link>.</p>
          ) : status === "open" ? (
            <form onSubmit={submit} className="space-y-4">
              <label className="block text-sm">Full name
                <input className="mt-1 w-full rounded-control border border-line bg-bg p-3" autoComplete="name" required minLength={2} maxLength={100} value={name} onChange={e => setName(e.target.value)} />
              </label>
              <label className="block text-sm">Email address
                <input className="mt-1 w-full rounded-control border border-line bg-bg p-3" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} />
              </label>
              <label className="block text-sm">Create password (12 characters minimum)
                <input className="mt-1 w-full rounded-control border border-line bg-bg p-3" type="password" autoComplete="new-password" minLength={12} maxLength={128} required value={password} onChange={e => setPassword(e.target.value)} />
              </label>
              <label className="block text-sm">One-time setup key
                <input className="mt-1 w-full rounded-control border border-line bg-bg p-3" type="password" autoComplete="off" required value={setupToken} onChange={e => setSetupToken(e.target.value)} />
              </label>
              <button type="submit" disabled={busy} className="h-11 w-full rounded-control bg-accent px-4 text-sm font-medium text-accent-fg disabled:opacity-50">
                {busy ? "Creating owner account…" : "Create admin account"}
              </button>
            </form>
          ) : null}
        </div>
      </section>
    </SiteShell>
  );
}
