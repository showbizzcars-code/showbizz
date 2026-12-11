import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, CarFront } from "lucide-react";
import type { PublicVehicleCard } from "@/lib/showbizz/content";
import { availabilityLabel } from "@/lib/showbizz/present";

export function VehicleImageFrame({
  src,
  alt,
  title,
  aspectClass = "aspect-[16/10]",
  priority = false,
}: {
  src: string | null;
  alt: string;
  title: string;
  aspectClass?: string;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${aspectClass} relative flex w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#191d21] via-[#131619] to-[#101214] p-6 text-center`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              "radial-gradient(circle at 50% 35%, rgba(217, 221, 226, 0.16), transparent 65%)",
          }}
        />
        <CarFront size={32} strokeWidth={1.35} className="relative text-muted/70" aria-hidden="true" />
        <p className="relative mt-2 line-clamp-1 text-xs font-medium tracking-wide text-muted">{title}</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      decoding={priority ? "sync" : "async"}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${aspectClass} h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]`}
    />
  );
}

export function VehicleCard({
  vehicle,
  featured = false,
}: {
  vehicle: PublicVehicleCard;
  featured?: boolean;
}) {
  const makeModel = [vehicle.manufacturer, vehicle.model].filter(Boolean).join(" ");
  const facts = [
    makeModel || null,
    vehicle.category,
    vehicle.seats ? `${vehicle.seats} seats` : null,
    vehicle.transmission === "automatic" ? "Automatic" : vehicle.transmission === "manual" ? "Manual" : null,
    vehicle.fuel,
    vehicle.modelYear ? String(vehicle.modelYear) : null,
  ].filter((fact): fact is string => Boolean(fact));

  const availabilityTone =
    vehicle.availability === "available"
      ? "text-[#d9dde2]"
      : vehicle.availability === "on_request"
        ? "text-[#c8cdd3]"
        : "text-muted";

  return (
    <article
      className={`group flex h-full flex-col overflow-hidden rounded-card border border-line bg-surface/90 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:border-muted/60 ${
        featured ? "lg:grid lg:grid-cols-[1.15fr_0.85fr]" : ""
      }`}
    >
      <Link
        to="/vehicles/$slug"
        params={{ slug: vehicle.slug }}
        className={`relative block overflow-hidden border-b border-line bg-bg ${
          featured ? "lg:border-b-0 lg:border-r" : ""
        }`}
      >
        <VehicleImageFrame
          src={vehicle.coverImageUrl}
          alt={vehicle.coverImageAlt || vehicle.title}
          title={vehicle.title}
          aspectClass={featured ? "aspect-[16/10] lg:h-full lg:aspect-auto lg:min-h-[260px]" : "aspect-[16/10]"}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#101214]/70 to-transparent"
        />
      </Link>

      <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
        <div>
          <div className="flex items-baseline justify-between gap-3">
            <p className={`text-xs font-medium tracking-wide ${availabilityTone}`}>
              {availabilityLabel(vehicle.availability)}
            </p>
            {vehicle.modelYear ? (
              <span className="text-xs tabular-nums text-muted">{vehicle.modelYear}</span>
            ) : null}
          </div>

          <h2 className="mt-2 font-display text-2xl leading-snug text-ink">
            <Link
              to="/vehicles/$slug"
              params={{ slug: vehicle.slug }}
              className="transition-colors duration-200 hover:text-accent"
            >
              {vehicle.title}
            </Link>
          </h2>

          {facts.length > 0 ? (
            <p className="mt-2.5 text-xs leading-relaxed text-muted">{facts.join(" · ")}</p>
          ) : null}

          {vehicle.summary ? (
            <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-[#c3c8ce]">{vehicle.summary}</p>
          ) : null}
        </div>

        <div className="mt-6 flex items-end justify-between gap-4 border-t border-line/80 pt-4">
          <div className="tabular-nums">
            {vehicle.dailyRateLabel ? (
              <p className="text-base font-semibold text-ink">
                {vehicle.dailyRateLabel}
                <span className="ml-1 text-xs font-normal text-muted">per day</span>
              </p>
            ) : (
              <p className="text-sm text-muted">Daily rate not published</p>
            )}
          </div>

          <Link
            to="/vehicles/$slug"
            params={{ slug: vehicle.slug }}
            className="inline-flex min-h-10 shrink-0 items-center gap-1.5 text-xs font-semibold tracking-wide text-accent transition-colors hover:text-white"
          >
            <span>View car</span>
            <ArrowRight
              size={14}
              strokeWidth={1.75}
              className="transition-transform duration-200 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>
    </article>
  );
}
