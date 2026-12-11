/** Format a stored minor-unit daily rate. Returns null rather than guessing. */
export function formatDailyRate(minor: number, currency: string): string | null {
  if (!Number.isInteger(minor) || minor < 0) return null;
  if (!/^[A-Z]{3}$/.test(currency)) return null;
  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency,
      currencyDisplay: "code",
    })
      .format(minor / 100)
      .replace(/\u00a0|\u202f/g, " ");
  } catch {
    return null;
  }
}

/** Format paise as user-friendly Indian Rupees (₹), hiding trailing .00 for whole amounts. */
export function formatInrDailyRate(minor: number | null | undefined): string | null {
  if (minor == null || !Number.isInteger(minor) || minor < 0) return null;
  const rupees = minor / 100;
  const hasPaise = minor % 100 !== 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: hasPaise ? 2 : 0,
    maximumFractionDigits: hasPaise ? 2 : 0,
  }).format(rupees);
}

/** Convert user-entered INR rupee string/number (e.g. "2,500" or "2500.50") into integer paise. */
export function rupeesToPaise(input: unknown): { ok: true; minor: number | null } | { ok: false; error: string } {
  if (input === null || input === undefined) return { ok: true, minor: null };
  const raw = String(input).replace(/[₹,\s]/g, "").trim();
  if (!raw) return { ok: true, minor: null };
  if (!/^\d+(?:\.\d{1,2})?$/.test(raw)) {
    return { ok: false, error: "Enter a valid INR daily rate (for example, 2500 or 2500.50)." };
  }
  const rupees = Number(raw);
  if (!Number.isFinite(rupees) || rupees < 0 || rupees > 10_000_000) {
    return { ok: false, error: "Daily rate must be between ₹0 and ₹1,00,00,000." };
  }
  return { ok: true, minor: Math.round(rupees * 100) };
}

/** Convert stored integer paise back into plain INR numeric string for dashboard editing (never showing paise). */
export function paiseToRupeesInput(minor: number | null | undefined): string {
  if (minor == null || !Number.isInteger(minor) || minor < 0) return "";
  if (minor % 100 === 0) return String(minor / 100);
  return (minor / 100).toFixed(2);
}
