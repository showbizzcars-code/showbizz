import { useState, type FormEvent } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { submitPartnershipEnquiry } from "@/lib/showbizz/content";
import {
  COLLABORATION_TYPE_OPTIONS,
  RENTAL_ARRANGEMENT_OPTIONS,
} from "@/lib/showbizz/validate";

const control =
  "mt-2 w-full rounded-control border border-line bg-[#101214] px-3.5 text-sm text-ink placeholder:text-muted/60 outline-none transition-colors duration-200 focus:border-accent";

export function CarBusinessEnquiryForm({
  whatsAppHref = null,
}: {
  whatsAppHref?: string | null;
}) {
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    try {
      const result = await submitPartnershipEnquiry({
        data: {
          type: "car_business_partnership",
          contactName: String(form.get("contactName") ?? ""),
          phone: String(form.get("phone") ?? ""),
          email: String(form.get("email") ?? ""),
          acquisitionBudget: String(form.get("acquisitionBudget") ?? ""),
          rentalArrangement: String(form.get("rentalArrangement") ?? "revenue_sharing"),
          preferredVehicle: String(form.get("preferredVehicle") ?? ""),
          proposalDetails: String(form.get("proposalDetails") ?? ""),
          companyWebsite: String(form.get("companyWebsite") ?? ""),
        },
      });
      if (!result.ok) setError(result.error);
      else setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send your business enquiry.");
    } finally {
      setPending(false);
    }
  }

  if (done) {
    return (
      <div
        id="car-business-enquiry"
        className="motion-fade flex h-full flex-col justify-between rounded-card border border-line bg-surface p-6 sm:p-7"
      >
        <div>
          <div className="flex items-center gap-3 text-accent">
            <CheckCircle2 size={22} strokeWidth={1.75} aria-hidden="true" />
            <h3 className="font-display text-2xl text-ink">Car business enquiry saved</h3>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Your partnership enquiry has been recorded for manual review by the Showbizz Cars team.
            Submitting an enquiry does not constitute a contract or earnings commitment.
          </p>
        </div>
        {whatsAppHref ? (
          <p className="mt-6">
            <a
              className="inline-flex h-11 items-center gap-2 rounded-control border border-line bg-[#101214] px-4 text-sm font-medium text-ink transition hover:border-accent"
              href={whatsAppHref}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>Continue on WhatsApp</span>
              <ArrowRight size={15} aria-hidden="true" />
            </a>
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <form
      id="car-business-enquiry"
      onSubmit={onSubmit}
      className="rounded-card border border-line bg-surface p-6 sm:p-7"
      noValidate
    >
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">Asset & Fleet Track</p>
      <h3 className="mt-2 font-display text-2xl text-ink sm:text-3xl">Car Business Enquiry</h3>
      <p className="mt-2 text-sm text-muted">
        Explore vehicle acquisition, revenue sharing, fixed rental, or business guidance with our team.
      </p>

      <div className="hp" aria-hidden="true">
        <label>
          Company website
          <input name="companyWebsite" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium text-[#d5d9df]">
          Contact name
          <input name="contactName" autoComplete="name" required maxLength={80} className={`${control} h-11`} />
        </label>
        <label className="text-sm font-medium text-[#d5d9df]">
          Phone number
          <input name="phone" autoComplete="tel" inputMode="tel" required className={`${control} h-11`} />
        </label>
        <label className="text-sm font-medium text-[#d5d9df]">
          Email
          <input name="email" type="email" autoComplete="email" required className={`${control} h-11`} />
        </label>
        <label className="text-sm font-medium text-[#d5d9df]">
          Vehicle acquisition budget
          <input
            name="acquisitionBudget"
            required
            maxLength={120}
            placeholder="e.g. ₹35L – ₹60L"
            className={`${control} h-11`}
          />
        </label>
        <label className="text-sm font-medium text-[#d5d9df]">
          Preferred rental arrangement
          <select name="rentalArrangement" defaultValue="revenue_sharing" className={`${control} h-11`}>
            {RENTAL_ARRANGEMENT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium text-[#d5d9df]">
          Preferred vehicle
          <input
            name="preferredVehicle"
            required
            maxLength={120}
            placeholder="e.g. Mercedes-Benz, BMW, Luxury SUV"
            className={`${control} h-11`}
          />
        </label>
      </div>

      <label className="mt-4 block text-sm font-medium text-[#d5d9df]">
        Business proposal details
        <textarea
          name="proposalDetails"
          required
          minLength={10}
          maxLength={1600}
          placeholder="Share timeline, city, ownership structure, or questions for our team."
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
          <span>{pending ? "Saving…" : "Submit business enquiry"}</span>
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

export function CreativeCollaborationEnquiryForm({
  whatsAppHref = null,
}: {
  whatsAppHref?: string | null;
}) {
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    try {
      const result = await submitPartnershipEnquiry({
        data: {
          type: "creative_collaboration",
          contactName: String(form.get("contactName") ?? ""),
          phone: String(form.get("phone") ?? ""),
          email: String(form.get("email") ?? ""),
          collaborationType: String(form.get("collaborationType") ?? "creators_influencers"),
          portfolioUrl: String(form.get("portfolioUrl") ?? ""),
          projectConcept: String(form.get("projectConcept") ?? ""),
          additionalDetails: String(form.get("additionalDetails") ?? ""),
          companyWebsite: String(form.get("companyWebsite") ?? ""),
        },
      });
      if (!result.ok) setError(result.error);
      else setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send your collaboration enquiry.");
    } finally {
      setPending(false);
    }
  }

  if (done) {
    return (
      <div
        id="creative-collaboration-enquiry"
        className="motion-fade flex h-full flex-col justify-between rounded-card border border-line bg-surface p-6 sm:p-7"
      >
        <div>
          <div className="flex items-center gap-3 text-accent">
            <CheckCircle2 size={22} strokeWidth={1.75} aria-hidden="true" />
            <h3 className="font-display text-2xl text-ink">Collaboration enquiry saved</h3>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Thank you. Our team reviews creative, production, brand, and event proposals manually and
            follows up with availability and logistics.
          </p>
        </div>
        {whatsAppHref ? (
          <p className="mt-6">
            <a
              className="inline-flex h-11 items-center gap-2 rounded-control border border-line bg-[#101214] px-4 text-sm font-medium text-ink transition hover:border-accent"
              href={whatsAppHref}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>Continue on WhatsApp</span>
              <ArrowRight size={15} aria-hidden="true" />
            </a>
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <form
      id="creative-collaboration-enquiry"
      onSubmit={onSubmit}
      className="rounded-card border border-line bg-surface p-6 sm:p-7"
      noValidate
    >
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">Content & Media Track</p>
      <h3 className="mt-2 font-display text-2xl text-ink sm:text-3xl">Creative Collaboration Enquiry</h3>
      <p className="mt-2 text-sm text-muted">
        Pitch shoots, creator collaborations, film or OTT productions, brand activations, and events.
      </p>

      <div className="hp" aria-hidden="true">
        <label>
          Company website
          <input name="companyWebsite" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium text-[#d5d9df]">
          Contact name
          <input name="contactName" autoComplete="name" required maxLength={80} className={`${control} h-11`} />
        </label>
        <label className="text-sm font-medium text-[#d5d9df]">
          Phone number
          <input name="phone" autoComplete="tel" inputMode="tel" required className={`${control} h-11`} />
        </label>
        <label className="text-sm font-medium text-[#d5d9df]">
          Email
          <input name="email" type="email" autoComplete="email" required className={`${control} h-11`} />
        </label>
        <label className="text-sm font-medium text-[#d5d9df]">
          Collaboration type
          <select name="collaborationType" defaultValue="creators_influencers" className={`${control} h-11`}>
            {COLLABORATION_TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="mt-4 block text-sm font-medium text-[#d5d9df]">
        Portfolio or social profile
        <input
          name="portfolioUrl"
          required
          maxLength={300}
          placeholder="https://... or @handle"
          className={`${control} h-11`}
        />
      </label>

      <label className="mt-4 block text-sm font-medium text-[#d5d9df]">
        Project concept
        <textarea
          name="projectConcept"
          required
          minLength={10}
          maxLength={1200}
          placeholder="Describe your shoot concept, campaign scope, vehicle vibe, and target dates."
          className={`${control} min-h-28 py-3`}
        />
      </label>

      <label className="mt-4 block text-sm font-medium text-[#d5d9df]">
        Additional details <span className="font-normal text-muted">(optional)</span>
        <textarea
          name="additionalDetails"
          maxLength={800}
          placeholder="Location, crew logistics, deliverables, or special vehicle requirements."
          className={`${control} min-h-20 py-3`}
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
          <span>{pending ? "Saving…" : "Submit collaboration enquiry"}</span>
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
