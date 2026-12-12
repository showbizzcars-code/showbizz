import { useEffect, useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { SocialIconLinks } from "@/components/site/social-icons";
import { mailtoHref, telHref, type PublicSettings } from "@/lib/showbizz/settings";

const NAV = [
  { to: "/vehicles", label: "Cars" },
  { to: "/blog", label: "Blog" },
  { to: "/host-my-car", label: "Host my car" },
  { to: "/collaborate", label: "Collaborate" },
  { to: "/contact", label: "Contact" },
] as const;

export function SiteShell({
  settings = null,
  children,
}: {
  settings?: PublicSettings | null;
  children: ReactNode;
}) {
  const phoneHref = telHref(settings?.publicPhone);
  const emailHref = mailtoHref(settings?.publicEmail);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  return (
    <div className="flex min-h-screen flex-col bg-[#101214] text-ink">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:border focus:border-accent focus:bg-surface focus:px-4 focus:py-2 focus:text-sm"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-40 border-b border-line/90 bg-[#101214]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-5 sm:h-[72px] sm:px-7">
          {/* Zone 1: Brand mark */}
          <Link
            to="/"
            aria-label="Showbizz Cars home"
            className="inline-flex shrink-0 items-center transition-opacity duration-200 hover:opacity-85"
          >
            <span className="inline-flex h-12 w-[104px] items-center justify-center overflow-hidden rounded-control border border-line/50 bg-[#0b0d0f] sm:h-[56px] sm:w-[120px]">
              <img
                src="/assets/aistudio/IMG-20261211-WA0019_1__5378777e.jpg"
                alt="Showbizz Cars"
                className="block h-full w-full object-cover object-center"
              />
            </span>
          </Link>

          {/* Zone 2: Primary single-line navigation */}
          <nav aria-label="Primary" className="hidden items-center gap-1 lg:gap-2 md:flex">
            {NAV.map((item) => {
              const active = pathname === item.to || pathname.startsWith(`${item.to}/`);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  data-active={active ? "true" : "false"}
                  className="lux-nav-link inline-flex min-h-10 shrink-0 items-center whitespace-nowrap px-2.5 text-sm font-medium text-[#c0c5cb] transition-colors duration-200 hover:text-ink lg:px-3"
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action + mobile drawer trigger */}
          <div className="flex shrink-0 items-center gap-3">
            <Link
              to="/contact"
              className="hidden h-10 shrink-0 items-center whitespace-nowrap rounded-control bg-accent px-4 text-xs font-semibold tracking-wide text-accent-fg transition-all duration-200 hover:bg-white active:scale-[0.98] md:inline-flex"
            >
              Send an enquiry
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-site-nav"
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              className="inline-flex h-11 w-11 items-center justify-center rounded-control border border-line bg-surface/80 text-ink transition-colors duration-200 hover:border-muted md:hidden"
            >
              {mobileMenuOpen ? <X size={20} strokeWidth={1.75} /> : <Menu size={20} strokeWidth={1.75} />}
            </button>
          </div>
        </div>

        {/* Fluid mobile navigation drawer */}
        <div
          id="mobile-site-nav"
          className={`grid transition-[grid-template-rows,opacity] duration-250 ease-out md:hidden ${
            mobileMenuOpen ? "grid-rows-[1fr] border-t border-line opacity-100" : "grid-rows-[0fr] opacity-0"
          }`}
          aria-hidden={!mobileMenuOpen}
        >
          <div className="overflow-hidden">
            <nav aria-label="Mobile navigation" className="mx-auto flex max-w-6xl flex-col gap-1 px-5 py-4 sm:px-7">
              {NAV.map((item) => {
                const active = pathname === item.to || pathname.startsWith(`${item.to}/`);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    tabIndex={mobileMenuOpen ? 0 : -1}
                    className={`flex min-h-12 items-center justify-between rounded-control px-4 text-base transition-colors ${
                      active ? "bg-surface font-medium text-ink" : "text-[#c0c5cb] hover:bg-surface/60 hover:text-ink"
                    }`}
                  >
                    <span>{item.label}</span>
                    <span className="text-xs text-muted" aria-hidden="true">→</span>
                  </Link>
                );
              })}
              <div className="mt-3 border-t border-line/80 pt-4">
                <SocialIconLinks settings={settings} size="sm" />
              </div>
            </nav>
          </div>
        </div>
      </header>

      <main id="content" className="flex-1">
        {children}
      </main>

      <footer className="border-t border-line bg-[#101214]">
        <div className="mx-auto max-w-6xl px-5 pt-14 pb-[1cm] sm:px-7">
          <div className="grid gap-10 md:grid-cols-[1.25fr_1fr_1fr]">
            <div>
              <Link to="/" aria-label="Showbizz Cars home" className="inline-flex transition-opacity hover:opacity-85">
                <span className="inline-flex h-[74px] w-40 items-center justify-center overflow-hidden rounded-control border border-line/50 bg-[#0b0d0f]">
                  <img
                    src="/assets/aistudio/IMG-20261211-WA0019_1__5378777e.jpg"
                    alt="Showbizz Cars"
                    className="block h-full w-full object-cover object-center"
                    loading="lazy"
                  />
                </span>
              </Link>
              <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">
                Browse cars, send an enquiry, and hear back from our team to confirm availability and price.
              </p>
            </div>

            <div className="text-sm">
              <p className="font-medium text-ink">Contact</p>
              <div className="mt-3 space-y-2.5">
                {settings?.address ? <p className="whitespace-pre-wrap text-muted">{settings.address}</p> : null}
                {phoneHref && settings?.publicPhone ? (
                  <p>
                    <a className="text-[#d2d6dc] underline decoration-line underline-offset-4 transition hover:text-ink hover:decoration-accent" href={phoneHref}>
                      {settings.publicPhone}
                    </a>
                  </p>
                ) : null}
                {emailHref && settings?.publicEmail ? (
                  <p>
                    <a className="text-[#d2d6dc] underline decoration-line underline-offset-4 transition hover:text-ink hover:decoration-accent" href={emailHref}>
                      {settings.publicEmail}
                    </a>
                  </p>
                ) : null}
                {!settings?.address && !phoneHref && !emailHref ? (
                  <p className="text-muted">Phone, email, and address will be added here.</p>
                ) : null}
              </div>
            </div>

            <div className="text-sm">
              <p className="font-medium text-ink">Follow Showbizz Cars</p>
              <div className="mt-3">
                <SocialIconLinks settings={settings} size="sm" />
              </div>
              <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 border-t border-line/70 pt-4 text-sm">
                <li>
                  <Link to="/host-my-car" className="text-muted underline decoration-line underline-offset-4 transition hover:text-ink hover:decoration-accent">
                    Host my car
                  </Link>
                </li>
                <li>
                  <Link to="/collaborate" className="text-muted underline decoration-line underline-offset-4 transition hover:text-ink hover:decoration-accent">
                    Collaborate
                  </Link>
                </li>
                <li>
                  <Link to="/faq" className="text-muted underline decoration-line underline-offset-4 transition hover:text-ink hover:decoration-accent">
                    Questions
                  </Link>
                </li>
                <li>
                  <Link to="/testimonials" className="text-muted underline decoration-line underline-offset-4 transition hover:text-ink hover:decoration-accent">
                    Customer reviews
                  </Link>
                </li>
                <li>
                  <Link to="/login" className="text-muted underline decoration-line underline-offset-4 transition hover:text-ink hover:decoration-accent">
                    Staff login
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-10 border-t border-line/60 pt-6 text-center">
            <p className="text-xs tracking-[0.04em] text-muted">
              Powered by{" "}
              <a
                href="https://xconversionlab.com"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#cbd0d6] underline decoration-line underline-offset-4 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
              >
                XConversionLab
              </a>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
