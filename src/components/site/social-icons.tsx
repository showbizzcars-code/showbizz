import { socialLinksForSettings } from "@/lib/showbizz/present";
import { whatsAppHref, type PublicSettings } from "@/lib/showbizz/settings";

type SocialProfile = {
  label: string;
  href: string;
};

function BrandIcon({ label }: { label: string }) {
  switch (label.toLowerCase()) {
    case "instagram":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]" aria-hidden="true">
          <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
          <circle cx="12" cy="12" r="4.25" />
          <circle cx="17.25" cy="6.75" r="0.9" fill="currentColor" stroke="none" />
        </svg>
      );
    case "facebook":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className="h-[18px] w-[18px]" aria-hidden="true">
          <path d="M13.5 21.5v-8.3h2.8l.42-3.25H13.5V7.88c0-.94.26-1.58 1.61-1.58h1.72V3.39c-.3-.04-1.32-.13-2.51-.13-2.48 0-4.18 1.52-4.18 4.3v2.39H7.33v3.25h2.81v8.3h3.36Z" />
        </svg>
      );
    case "whatsapp":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]" aria-hidden="true">
          <path d="M20 11.7a8 8 0 0 1-11.8 7.05L4 20l1.3-4A8 8 0 1 1 20 11.7Z" />
          <path d="M9.4 8.8c.2-.4.45-.4.65-.4h.55c.18 0 .42.06.56.38l.72 1.72c.1.24.06.46-.1.64l-.45.52c-.12.14-.14.32-.04.48.55.9 1.32 1.66 2.22 2.2.16.1.35.08.48-.04l.52-.45c.18-.16.4-.2.64-.1l1.72.72c.32.14.38.38.38.56v.55c0 .2 0 .45-.4.65-.65.32-1.8.42-3.35-.25-1.65-.72-3.4-2.46-4.12-4.1-.67-1.55-.57-2.7-.25-3.35Z" fill="currentColor" stroke="none" />
        </svg>
      );
    case "linkedin":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className="h-[18px] w-[18px]" aria-hidden="true">
          <path d="M6.6 8.3a1.85 1.85 0 1 1 0-3.7 1.85 1.85 0 0 1 0 3.7ZM5 19.5V9.9h3.2v9.6H5Zm5.3 0V9.9h3.07v1.31h.04c.43-.81 1.47-1.67 3.03-1.67 3.24 0 3.84 2.13 3.84 4.9v5.06h-3.2v-4.49c0-1.07-.02-2.45-1.49-2.45-1.5 0-1.73 1.17-1.73 2.37v4.57H10.3Z" />
        </svg>
      );
    case "x":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className="h-[17px] w-[17px]" aria-hidden="true">
          <path d="M18.24 3H21l-6.02 6.88L22 21h-5.52l-4.32-5.65L7.2 21H4.43l6.43-7.35L2 3h5.66l3.9 5.16L18.24 3Zm-.97 16.2h1.53L6.82 4.7H5.18l12.09 14.5Z" />
        </svg>
      );
    case "youtube":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]" aria-hidden="true">
          <rect x="2.5" y="5.5" width="19" height="13" rx="4" />
          <path d="m10 9.5 5 2.5-5 2.5v-5Z" fill="currentColor" stroke="none" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M3.6 9h16.8M3.6 15h16.8M12 3a14.5 14.5 0 0 1 0 18M12 3a14.5 14.5 0 0 0 0 18" />
        </svg>
      );
  }
}

export function SocialIconLinks({
  settings,
  size = "md",
  className = "",
}: {
  settings?: PublicSettings | null;
  size?: "sm" | "md";
  className?: string;
}) {
  const items: SocialProfile[] = [...socialLinksForSettings(settings)];
  const waHref = whatsAppHref(
    settings?.whatsappE164 ?? null,
    "Hello, I would like to enquire about a car from Showbizz Cars.",
  );
  if (waHref) {
    items.push({ label: "WhatsApp", href: waHref });
  }

  if (items.length === 0) return null;

  const buttonSize = size === "sm" ? "h-10 w-10" : "h-11 w-11";

  return (
    <ul className={`flex flex-wrap items-center gap-2.5 ${className}`}>
      {items.map((item) => (
        <li key={item.label} className="group relative">
          <a
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${item.label} (opens in a new tab)`}
            title={item.label}
            className={`inline-flex ${buttonSize} items-center justify-center rounded-control border border-line bg-surface/70 text-[#c8cdd3] transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-accent/60 hover:bg-surface hover:text-ink focus-visible:-translate-y-0.5 focus-visible:border-accent focus-visible:text-ink`}
          >
            <BrandIcon label={item.label} />
            <span className="sr-only">{item.label}</span>
          </a>
          <span
            role="tooltip"
            className="pointer-events-none absolute -top-9 left-1/2 z-20 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-control border border-line bg-[#101214] px-2.5 py-1 text-[11px] font-medium text-ink opacity-0 shadow-lg transition-all duration-150 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100"
          >
            {item.label}
          </span>
        </li>
      ))}
    </ul>
  );
}
