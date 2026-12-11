import { useEffect, useRef, useState, type ReactNode } from "react";

export function PromoMotionFrame({
  src,
  label,
  caption,
  secondaryAction,
  aspectClass = "aspect-video",
  priority = false,
  className = "",
}: {
  src: string;
  label: string;
  caption?: string;
  secondaryAction?: ReactNode;
  aspectClass?: string;
  priority?: boolean;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [shouldLoad, setShouldLoad] = useState(priority);
  const [isVisible, setIsVisible] = useState(priority);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Sync reduced-motion media preference
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Lazy-load below-the-fold clips when approaching viewport to preserve mobile bandwidth
  useEffect(() => {
    if (shouldLoad) return;
    const el = containerRef.current;
    if (!el || typeof window === "undefined") return;
    if (typeof IntersectionObserver === "undefined") {
      setShouldLoad(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setShouldLoad(true);
            observer.disconnect();
            break;
          }
        }
      },
      { rootMargin: "320px 0px" },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldLoad]);

  // Play silently only when visible in viewport and motion is allowed
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof window === "undefined") return;
    if (typeof IntersectionObserver === "undefined") {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setIsVisible(entry.isIntersecting);
        }
      },
      { threshold: 0.12 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !shouldLoad) return;

    video.defaultMuted = true;
    video.muted = true;

    if (reducedMotion || !isVisible) {
      video.pause();
      return;
    }

    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {
        // Ignore browser autoplay gating errors on muted inline media
      });
    }
  }, [shouldLoad, isVisible, reducedMotion]);

  return (
    <figure
      ref={containerRef}
      className={`group relative overflow-hidden rounded-card border border-line bg-[#15181b] transition-all duration-300 ease-out hover:-translate-y-0.5 hover:border-accent/45 ${className}`}
    >
      {/* Subtle silver specular hairline along top rim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-px bg-gradient-to-r from-transparent via-accent/30 to-transparent"
      />

      <div className={`${aspectClass} relative w-full overflow-hidden bg-[#0c0e10]`}>
        {/* Subtle studio radial ambient backing while first frame buffers */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 75% 65% at 50% 42%, rgba(217, 221, 226, 0.08), transparent 72%)",
          }}
        />

        {shouldLoad ? (
          <video
            ref={videoRef}
            src={src}
            aria-label={label}
            muted
            loop
            playsInline
            autoPlay={!reducedMotion}
            preload={reducedMotion ? "metadata" : priority ? "auto" : "metadata"}
            controls={false}
            disablePictureInPicture
            tabIndex={-1}
            className={`pointer-events-none relative h-full w-full select-none object-cover transition-transform duration-500 ease-out ${
              reducedMotion ? "" : "group-hover:scale-[1.025]"
            }`}
          />
        ) : null}

        {/* Measured luxury contrast scrim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101214]/55 via-transparent to-[#101214]/15"
        />
      </div>

      {caption || secondaryAction ? (
        <figcaption className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-[#15181b] px-4 py-3 text-xs text-muted">
          {caption ? <span>{caption}</span> : <span />}
          {secondaryAction}
        </figcaption>
      ) : null}
    </figure>
  );
}
