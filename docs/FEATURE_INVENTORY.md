# Showbizz Cars — Feature Inventory

## Public Routes & Navigation

### Primary Header Navigation (`SiteShell`)
- **Cars** (`/vehicles`, `/vehicles/$slug`): Luxury vehicle catalog, filtering, multi-photo gallery, INR (`₹`) daily rate presentation, and per-vehicle booking enquiry form.
- **Blog** (`/blog`, `/blog/$slug`): Published editorial articles with SEO metadata and JSON-LD structured data.
- **Host my car** (`/host-my-car`): Private luxury car owner onboarding, four-step vetting explanation, specifications form, and multi-photo Vercel Blob uploader.
- **Collaborate** (`/collaborate`): Asset & Fleet partnerships and Creative & Production collaborations.
- **Contact** (`/contact`, optional `?topic=subscription`): Direct general, booking, and subscription enquiry form paired with live business contact settings and WhatsApp continuation.

### Footer & Secondary Routes
- **Questions** (`/faq`): Published frequently asked questions with `FAQPage` JSON-LD.
- **Customer reviews** (`/testimonials`): Published customer testimonials.
- **Staff login** (`/login`, `/admin`, `/setup`): Existing Better Auth email/password authentication and role-gated staff CMS.
- **SEO Endpoints** (`/sitemap.xml`, `/robots.txt`): Automatically includes `/`, `/vehicles`, `/host-my-car`, `/collaborate`, `/blog`, `/faq`, `/testimonials`, `/contact`, and published dynamic slugs.

---

## Homepage Capabilities (`/`)
- **Cinematic Hero Showcase**: Editorial headline, interactive vehicle frame preview, and primary browsing/enquiry CTAs.
- **Luxury Fleet Grid**: Published vehicles with INR (`₹`) pricing and availability states.
- **3-Step Editorial Rental Flow**: Browse cars, send an enquiry, and confirm availability/pricing manually with the team.
- **Luxury Car Subscription & Monthly Rentals**:
  - Subscription positioning for corporate executives, founders, and discerning drivers.
  - Monthly rental advantages and value propositions.
  - Step-by-step rental subscription workflow (`01`–`03`).
  - Contractual inclusions & terms (scheduled maintenance, insurance framework, roadside coverage, monthly mileage limits, security deposit, and signed contract prerequisite).
  - Subscription enquiry CTA (`/contact?topic=subscription`).
- **Host Your Car & Partnerships CTA**: Direct entry points to `/host-my-car` and `/collaborate`.
- **Customer Reviews & FAQ Preview**: Interactive FAQ accordion and verified client quotes.

---

## Collaborate (`/collaborate`)
- **Promotional Media**: Features `/vehicle-sales-client-promo.mp4`, `/collaboration-promo-02.mp4`, and `/collaboration-promo-03.mp4` via `PromoMotionFrame` as silent, seamlessly looped, viewport-aware inline motion showcases beside their promotional copy (zero video-player chrome and `prefers-reduced-motion` compliant).
- **Asset & Fleet Topics (`01`–`04`)**:
  1. Car Business Partnership
  2. Revenue Sharing
  3. Fixed Rental
  4. Business Guidance
- **Content & Creativity Topics (`05`–`09`)**:
  5. Content Collaboration
  6. Creators and Influencers
  7. Film and Production Partnerships
  8. Brand and Agency Collaborations
  9. Events and Experiences
- **Promotional Statements & Disclaimers**: Eight transparent partnership highlights paired with formal earnings/contract disclaimers.
- **Distinct Persistent Forms**:
  - **Car Business Enquiry** (`category = 'car_business_partnership'`): Contact name, phone, email, vehicle acquisition budget, preferred rental arrangement, preferred vehicle, and business proposal details.
  - **Creative Collaboration Enquiry** (`category = 'creative_collaboration'`): Contact name, phone, email, collaboration type, portfolio or social profile, project concept, and additional details.
  - Both persist in PostgreSQL with rate limiting, duplicate checks, and WhatsApp continuation links.

---

## Host My Car (`/host-my-car`)
- **Onboarding Safeguard**: Submissions persist strictly as `category = 'host_car'` enquiries with attached `enquiry_photo` records; vehicles are **never** automatically published to the public `vehicle` catalog without staff review and a signed formal agreement.
- **Owner & Vehicle Fields**: Contact name, phone, email, manufacturer, model, model year, transmission, fuel type, odometer reading (km), registration state, and optional notes.
- **Vercel Blob Photo Workflow**:
  - `uploadHostCarPhoto`: Validates JPEG/PNG/WebP MIME + magic bytes + 5 MB cap and stores blobs exclusively in Vercel Blob (`host-cars/`).
  - `discardHostCarPhotos`: Safely removes staged owner-uploaded photos (`host-cars/` scoped) without allowing access to published `vehicles/` blobs.
  - `submitHostCarEnquiry`: Atomically saves enquiry metadata and ordered `enquiry_photo` attachments in PostgreSQL, followed by confirmation and WhatsApp continuation.

---

## Admin Staff Desk (`/admin`)
- **Role-Gated Access**: Protected by Better Auth email/password login and server-side `staff_member` role checks.
- **Fleet & CMS**: Vehicle CRUD (`manufacturer`, `model`, INR `₹` pricing stored internally as paise, multi-image Vercel Blob gallery), Blog posts, FAQs, Testimonials, and Site Settings (including WhatsApp E.164 and Instagram/Facebook URL overrides).
- **Categorized Enquiries**: Filter tabs (`All`, `Booking`, `Host My Car`, `Car Business Partnership`, `Creative Collaboration`) with category counts, structured partner/host metadata, and Host My Car photo thumbnail previews.
