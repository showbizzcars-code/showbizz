import { BRAND_NAME } from "./brand.ts";
import { whatsAppHref, type PublicSettings } from "./settings.ts";

export const SOCIAL_LINKS = [
  {
    label: "Instagram",
    href: "https://www.instagram.com/showbizz_cars?igsh=ODJ5bGo2YTlwbm1x",
  },
  {
    label: "Facebook",
    href: "https://www.facebook.com/showbizzcars.official?mibextid=ZbWKwL",
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/roan-n-6305a3212?utm_source=share_via&utm_content=profile&utm_medium=member_android",
  },
] as const;

export function socialLinksForSettings(settings?: PublicSettings | null): { label: string; href: string }[] {
  const instagram = settings?.instagramUrl ?? SOCIAL_LINKS[0].href;
  const facebook = settings?.facebookUrl ?? SOCIAL_LINKS[1].href;
  const linkedin = SOCIAL_LINKS[2].href;

  const list: { label: string; href: string }[] = [
    { label: "Instagram", href: instagram },
    { label: "Facebook", href: facebook },
    { label: "LinkedIn", href: linkedin },
  ];

  if (settings?.xUrl) list.push({ label: "X", href: settings.xUrl });
  if (settings?.youtubeUrl) list.push({ label: "YouTube", href: settings.youtubeUrl });

  return list;
}

export function sameAs(settings: PublicSettings): string[] {
  return socialLinksForSettings(settings).map((profile) => profile.href);
}

export function availabilityLabel(value: "available" | "unavailable" | "on_request"): string {
  if (value === "available") return "Available";
  if (value === "on_request") return "On request";
  return "Not available";
}

export function enquiryWhatsAppHref(settings: PublicSettings, vehicleTitle?: string): string | null {
  const text = vehicleTitle
    ? `Hello, I sent an enquiry on the ${BRAND_NAME} website about ${vehicleTitle}.`
    : `Hello, I sent an enquiry on the ${BRAND_NAME} website.`;
  return whatsAppHref(settings.whatsappE164, text);
}

export function collaborateWhatsAppHref(
  settings: PublicSettings,
  track: "car_business_partnership" | "creative_collaboration" | "general" = "general",
): string | null {
  const text =
    track === "car_business_partnership"
      ? `Hello, I submitted a Car Business Partnership enquiry on the ${BRAND_NAME} website.`
      : track === "creative_collaboration"
        ? `Hello, I submitted a Creative Collaboration enquiry on the ${BRAND_NAME} website.`
        : `Hello, I would like to discuss a partnership or collaboration with ${BRAND_NAME}.`;
  return whatsAppHref(settings.whatsappE164, text);
}

export function hostCarWhatsAppHref(settings: PublicSettings, carLabel?: string): string | null {
  const text = carLabel
    ? `Hello, I submitted my car (${carLabel}) through Host My Car on the ${BRAND_NAME} website.`
    : `Hello, I submitted my car through Host My Car on the ${BRAND_NAME} website.`;
  return whatsAppHref(settings.whatsappE164, text);
}

export function subscriptionWhatsAppHref(settings: PublicSettings): string | null {
  return whatsAppHref(
    settings.whatsappE164,
    `Hello, I would like to enquire about luxury car monthly subscriptions at ${BRAND_NAME}.`,
  );
}
