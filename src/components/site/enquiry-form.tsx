import { useState, type FormEvent } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { submitEnquiry } from "@/lib/showbizz/content";

const control =
  "mt-2 w-full rounded-control border border-line bg-[#101214] px-3.5 text-sm text-ink placeholder:text-muted/60 outline-none transition-colors duration-200 focus:border-accent";

export function EnquiryForm({
  vehicleSlug = "",
  whatsAppHref = null,
  topic,
}: {
  vehicleSlug?: string;
  whatsAppHref?: string | null;
  topic?: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);
  const isSubscription = topic === "subscription";

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const phone = String(form.get("phone") ?? "").trim();
    if (!/^\d{10}$/.test(phone)) {
      setError("Enter exactly 10 digits for the phone number (numbers only).");
      return;
    }
    setPending(true);
    setError(null);
    try {
      const result = await submitEnquiry({
        data: {
          contactName: String(form.get("contactName") ?? ""),
          phone: String(form.get("phone") ?? ""),
          email: String(form.get("email") ?? ""),
          message: String(form.get("message") ?? ""),
          startOn: String(form.get("startOn") ?? ""),
          endOn: String(form.get("endOn") ?? ""),
          vehicleSlug,
          companyWebsite: String(form.get("companyWebsite") ?? ""),
        },
      });
      if (!result.ok) setError(result.error);
      else setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the enquiry.");
    } finally {
      setPending(false);
    }
  }

  if (done) {
    return (
      <div className="motion-fade rounded-card border border-line bg-surface p-6 sm:p-7">
        <div className="flex items-center gap-3 text-accent">
          <CheckCircle2 size={22} strokeWidth={1.75} aria-hidden="true" />
          <h2 className="font-display text-2xl text-ink">Enquiry saved</h2>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          This is not a confirmed reservation, and no payment has been taken. The team reviews enquiries manually.
        </p>
        {whatsAppHref ? (
          <p className="mt-5">
            <a
              className="inline-flex h-11 items-center gap-2 rounded-control border border-line bg-[#101214] px-4 text-sm font-medium text-ink transition hover:border-accent"
              href={whatsAppHref}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>Continue the same enquiry on WhatsApp</span>
              <ArrowRight size={15} aria-hidden="true" />
            </a>
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-card border border-line bg-surface p-6 sm:p-7"
      noValidate
    >
      <h2 className="font-display text-2xl text-ink sm:text-3xl">
        {isSubscription ? "Send a subscription enquiry" : "Send an enquiry"}
      </h2>
      <p className="mt-2 text-sm text-muted">
        {isSubscription
          ? "Share your name, phone, preferred monthly duration, vehicle class, and expected monthly kilometers."
          : "Required fields are name, phone, and a short message. Dates are optional."}
      </p>
      <div className="hp" aria-hidden="true">
        <label>
          Company website
          <input name="companyWebsite" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <label className="text-sm font-medium text-[#d5d9df]">
          Name
          <input name="contactName" autoComplete="name" required maxLength={80} className={`${control} h-11`} />
        </label>
        <label className="text-sm font-medium text-[#d5d9df]">
          Phone
          <input name="phone" type="tel" autoComplete="tel-national" inputMode="numeric" pattern="[0-9]{10}" minLength={10} maxLength={10} placeholder="10-digit mobile number" title="Enter exactly 10 digits, numbers only" required className={`${control} h-11`} />
        </label>
        <label className="text-sm font-medium text-[#d5d9df]">
          Email <span className="font-normal text-muted">(optional)</span>
          <input name="email" type="email" autoComplete="email" className={`${control} h-11`} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm font-medium text-[#d5d9df]">
            Start <span className="font-normal text-muted">(optional)</span>
            <input name="startOn" type="date" className={`${control} h-11`} />
          </label>
          <label className="text-sm font-medium text-[#d5d9df]">
            End <span className="font-normal text-muted">(optional)</span>
            <input name="endOn" type="date" className={`${control} h-11`} />
          </label>
        </div>
      </div>
      <label className="mt-4 block text-sm font-medium text-[#d5d9df]">
        Message
        <textarea
          name="message"
          required
          minLength={10}
          maxLength={2000}
          defaultValue={
            isSubscription
              ? "Interested in a monthly luxury car subscription. Preferred duration and vehicle type: "
              : undefined
          }
          className={`${control} min-h-32 py-3`}
        />
      </label>
      {error ? (
        <p role="alert" className="mt-4 rounded-control border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">
          {error}
        </p>
      ) : null}
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-11 items-center gap-2 rounded-control bg-accent px-6 text-sm font-semibold text-accent-fg transition-all duration-200 hover:bg-white active:scale-[0.98] disabled:cursor-wait disabled:opacity-70"
        >
          <span>{pending ? "Sending…" : "Save enquiry"}</span>
          <ArrowRight size={15} strokeWidth={1.8} aria-hidden="true" />
        </button>
        {whatsAppHref ? (
          <a
            href={whatsAppHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center rounded-control border border-line px-4 text-sm font-medium text-[#d2d6dc] transition hover:border-accent hover:text-ink"
          >
            WhatsApp
          </a>
        ) : null}
      </div>
    </form>
  );
}
