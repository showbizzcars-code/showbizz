import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import type { BlobAdapter } from "./storage.server.ts";

// Isolate test database before loading db module
delete process.env.DATABASE_URL;
process.env.ALLOW_MOCK_STORAGE = "true";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");

test("validation for Car Business, Creative Collaboration, and Host My Car enquiries enforces required fields and safety rules", async () => {
  const {
    parseCarBusinessEnquiry,
    parseCreativeCollaborationEnquiry,
    parseHostCarEnquiry,
  } = await import("./validate.ts");

  const validBusiness = parseCarBusinessEnquiry({
    contactName: "Vikram Rao",
    phone: "+91 98765 43210",
    email: "vikram@example.com",
    acquisitionBudget: "₹45L – ₹60L",
    rentalArrangement: "revenue_sharing",
    preferredVehicle: "BMW 530d M Sport",
    proposalDetails: "Looking to deploy one executive sedan on a revenue-sharing structure.",
    companyWebsite: "",
  });
  assert.equal(validBusiness.ok, true);
  if (validBusiness.ok) {
    assert.equal(validBusiness.value.phone, "+919876543210");
  }

  assert.equal(
    parseCarBusinessEnquiry({
      contactName: "Vikram Rao",
      phone: "+919876543210",
      email: "vikram@example.com",
      acquisitionBudget: "₹45L",
      rentalArrangement: "revenue_sharing",
      preferredVehicle: "BMW",
      proposalDetails: "Valid proposal details here.",
      companyWebsite: "https://bot.example",
    }).ok,
    false,
  );

  const validCreative = parseCreativeCollaborationEnquiry({
    contactName: "Ananya Nair",
    phone: "+91 99887 76655",
    email: "ananya@studio.example",
    collaborationType: "film_production",
    portfolioUrl: "https://instagram.com/ananya_frames",
    projectConcept: "Feature film night drive sequence across Bengaluru CBD.",
    additionalDetails: "2-day schedule next month.",
    companyWebsite: "",
  });
  assert.equal(validCreative.ok, true);

  assert.equal(
    parseCreativeCollaborationEnquiry({
      contactName: "Ananya Nair",
      phone: "+919988776655",
      email: "ananya@studio.example",
      collaborationType: "creators_influencers",
      portfolioUrl: "javascript:alert(1)",
      projectConcept: "Feature film night drive sequence across Bengaluru CBD.",
      additionalDetails: "",
      companyWebsite: "",
    }).ok,
    false,
  );

  const validHost = parseHostCarEnquiry({
    contactName: "Karthik Menon",
    phone: "+91 91234 56789",
    email: "karthik@example.com",
    manufacturer: "Porsche",
    model: "Macan S",
    modelYear: 2023,
    transmission: "automatic",
    fuel: "Petrol",
    odometerKm: 14200,
    registrationState: "Karnataka (KA)",
    notes: "Single owner, full dealer service history.",
    photos: [
      {
        storageKey: "https://store.public.blob.vercel-storage.com/host-cars/123-abc.jpg",
        fileName: "front.jpg",
        contentType: "image/jpeg",
        byteSize: 204800,
      },
    ],
    companyWebsite: "",
  });
  assert.equal(validHost.ok, true);

  // Reject vehicle-folder keys or traversal in Host My Car photos
  assert.equal(
    parseHostCarEnquiry({
      contactName: "Karthik Menon",
      phone: "+919123456789",
      email: "karthik@example.com",
      manufacturer: "Porsche",
      model: "Macan S",
      modelYear: 2023,
      transmission: "automatic",
      fuel: "Petrol",
      odometerKm: 14200,
      registrationState: "Karnataka",
      photos: [
        {
          storageKey: "vehicles/stolen-key.jpg",
          fileName: "bad.jpg",
          contentType: "image/jpeg",
          byteSize: 1024,
        },
      ],
      companyWebsite: "",
    }).ok,
    false,
  );
});

test("Host My Car upload/discard uses Vercel Blob host-cars prefix and never deletes vehicle photos", async () => {
  const { uploadImageToStorage, isHostCarStorageKey } = await import("./storage.server.ts");
  const { discardHostCarPhotosInStorage } = await import("./admin.server.ts");

  const origToken = process.env.BLOB_READ_WRITE_TOKEN;
  process.env.BLOB_READ_WRITE_TOKEN = "vercel_blob_rw_host_test";

  const putCalls: string[] = [];
  const delCalls: string[] = [];
  const adapter: BlobAdapter = {
    put: async (pathname) => {
      putCalls.push(pathname);
      return { url: `https://store.public.blob.vercel-storage.com/${pathname}` };
    },
    del: async (urlOrPathname) => {
      delCalls.push(urlOrPathname);
    },
  };

  try {
    const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
    const stored = await uploadImageToStorage(
      {
        fileName: "owner-car.png",
        contentType: "image/png",
        byteSize: validPng.length,
        buffer: validPng,
      },
      { adapter, folderPrefix: "host-cars" },
    );
    assert.equal(putCalls.length, 1);
    assert.ok(putCalls[0].startsWith("host-cars/"));
    assert.equal(isHostCarStorageKey(stored.storageKey), true);
    assert.equal(isHostCarStorageKey("https://store.public.blob.vercel-storage.com/vehicles/999.png"), false);

    // Discard ignores non-host-cars keys and deletes host-cars key
    const discardRes = await discardHostCarPhotosInStorage(
      [stored.storageKey, "https://store.public.blob.vercel-storage.com/vehicles/protected.png", "../bad.png"],
      { adapter },
    );
    assert.equal(discardRes.discarded, 1);
    assert.equal(discardRes.failed, 0);
    assert.deepEqual(delCalls, [stored.storageKey]);
  } finally {
    if (origToken !== undefined) process.env.BLOB_READ_WRITE_TOKEN = origToken;
    else delete process.env.BLOB_READ_WRITE_TOKEN;
  }
});

test("partnership and Host My Car enquiries persist with categories, metadata, and photos without publishing vehicles", async () => {
  const { getSql } = await import("../db.ts");
  const {
    createHostCarEnquiryInDb,
    createPartnershipEnquiryInDb,
    listEnquiriesInDb,
  } = await import("./admin.server.ts");
  const { publicImageUrl } = await import("./server-env.server.ts");

  const sql = await getSql();
  const stamp = String(Date.now()).slice(-5);

  const beforeVehicles = await sql<{ n: number }>`select count(*) as n from vehicle`;
  const vehicleCountBefore = Number(beforeVehicles[0]?.n ?? 0);

  const businessRes = await createPartnershipEnquiryInDb(sql, {
    type: "car_business_partnership",
    contactName: "Business Partner",
    phone: `+9198111${stamp}`,
    email: "partner@example.com",
    acquisitionBudget: "₹55L",
    rentalArrangement: "fixed_rental",
    preferredVehicle: "Mercedes-Benz E-Class",
    proposalDetails: "Interested in acquiring a sedan for fixed corporate deployment.",
    companyWebsite: "",
  });
  assert.equal(businessRes.ok, true);

  const creativeRes = await createPartnershipEnquiryInDb(sql, {
    type: "creative_collaboration",
    contactName: "Director Studio",
    phone: `+9198222${stamp}`,
    email: "director@example.com",
    collaborationType: "brand_agency",
    portfolioUrl: "https://vimeo.com/director-studio",
    projectConcept: "Luxury watch launch campaign featuring a black flagship sedan.",
    additionalDetails: "Studio lighting in Koramangala.",
    companyWebsite: "",
  });
  assert.equal(creativeRes.ok, true);

  const hostRes = await createHostCarEnquiryInDb(sql, {
    contactName: "Owner Test",
    phone: `+9198333${stamp}`,
    email: "owner@example.com",
    manufacturer: "Audi",
    model: "Q7",
    modelYear: 2024,
    transmission: "automatic",
    fuel: "Petrol",
    odometerKm: 9500,
    registrationState: "Karnataka",
    notes: "Comprehensive insurance active.",
    photos: [
      {
        storageKey: "https://store.public.blob.vercel-storage.com/host-cars/q7-1.jpg",
        fileName: "q7-1.jpg",
        contentType: "image/jpeg",
        byteSize: 150000,
      },
      {
        storageKey: "https://store.public.blob.vercel-storage.com/host-cars/q7-2.webp",
        fileName: "q7-2.webp",
        contentType: "image/webp",
        byteSize: 180000,
      },
    ],
    companyWebsite: "",
  });
  assert.equal(hostRes.ok, true);
  if (hostRes.ok) {
    assert.equal(hostRes.photoCount, 2);
  }

  // Host My Car submission must NEVER auto-insert into vehicle table
  const afterVehicles = await sql<{ n: number }>`select count(*) as n from vehicle`;
  assert.equal(Number(afterVehicles[0]?.n ?? 0), vehicleCountBefore);

  // Admin category filtering works across all categories and returns attached photos
  const businessList = await listEnquiriesInDb(sql, publicImageUrl, "car_business_partnership");
  assert.ok(businessList.some((e) => businessRes.ok && e.id === businessRes.id && e.metadata.preferredVehicle === "Mercedes-Benz E-Class"));

  const creativeList = await listEnquiriesInDb(sql, publicImageUrl, "creative_collaboration");
  assert.ok(creativeList.some((e) => creativeRes.ok && e.id === creativeRes.id && e.metadata.collaborationType === "brand_agency"));

  const hostList = await listEnquiriesInDb(sql, publicImageUrl, "host_car");
  const savedHost = hostRes.ok ? hostList.find((e) => e.id === hostRes.id) : undefined;
  assert.ok(savedHost);
  assert.equal(savedHost.metadata.manufacturer, "Audi");
  assert.equal(savedHost.photos.length, 2);
  assert.equal(savedHost.photos[0].public_url, "https://store.public.blob.vercel-storage.com/host-cars/q7-1.jpg");

  // Clean up test rows
  const createdIds = [
    businessRes.ok ? businessRes.id : null,
    creativeRes.ok ? creativeRes.id : null,
    hostRes.ok ? hostRes.id : null,
  ].filter((id): id is string => Boolean(id));
  if (createdIds.length > 0) {
    await sql`delete from enquiry where id = any(${createdIds})`;
  }
});

test("WhatsApp helpers and restored routes, nav links, homepage sections, and promo media are present", async () => {
  const { collaborateWhatsAppHref, hostCarWhatsAppHref, subscriptionWhatsAppHref } = await import("./present.ts");
  const settings = {
    whatsappE164: "+919876543210",
    publicEmail: null,
    publicPhone: null,
    address: null,
    instagramUrl: null,
    facebookUrl: null,
    xUrl: null,
    youtubeUrl: null,
  };

  assert.match(collaborateWhatsAppHref(settings, "car_business_partnership") ?? "", /Car\+Business\+Partnership/);
  assert.match(hostCarWhatsAppHref(settings, "BMW 530d") ?? "", /BMW\+530d/);
  assert.match(subscriptionWhatsAppHref(settings) ?? "", /monthly\+subscriptions/);

  // Restored route files & components exist
  for (const relPath of [
    "src/routes/collaborate.tsx",
    "src/components/site/partnership-enquiry-forms.tsx",
    "src/routes/host-my-car.tsx",
    "src/components/site/host-car-enquiry-form.tsx",
    "public/vehicle-sales-client-promo.mp4",
    "public/collaboration-promo-02.mp4",
    "public/collaboration-promo-03.mp4",
    "docs/FEATURE_INVENTORY.md",
  ]) {
    assert.equal(existsSync(join(root, relPath)), true, `Expected ${relPath} to exist`);
  }

  // Primary nav contains Host my car and Collaborate
  const shellSource = readFileSync(join(root, "src/components/site/shell.tsx"), "utf8");
  assert.match(shellSource, /to:\s*"\/host-my-car"/);
  assert.match(shellSource, /to:\s*"\/collaborate"/);

  // Collaborate page includes all 9 client topics & looped motion showcases without player controls
  const collabSource = readFileSync(join(root, "src/routes/collaborate.tsx"), "utf8");
  for (const topic of [
    "Car Business Partnership",
    "Revenue Sharing",
    "Fixed Rental",
    "Business Guidance",
    "Content Collaboration",
    "Creators and Influencers",
    "Film and Production Partnerships",
    "Brand and Agency Collaborations",
    "Events and Experiences",
    "/vehicle-sales-client-promo.mp4",
    "/collaboration-promo-02.mp4",
    "/collaboration-promo-03.mp4",
    "PromoMotionFrame",
  ]) {
    assert.ok(collabSource.includes(topic), `Collaborate page missing "${topic}"`);
  }
  assert.doesNotMatch(collabSource, /<video\b/);

  const motionFrameSource = readFileSync(join(root, "src/components/site/promo-motion-frame.tsx"), "utf8");
  assert.match(motionFrameSource, /muted/);
  assert.match(motionFrameSource, /loop/);
  assert.match(motionFrameSource, /playsInline/);
  assert.match(motionFrameSource, /controls=\{false\}/);
  assert.match(motionFrameSource, /prefers-reduced-motion:\s*reduce/);
  assert.match(motionFrameSource, /IntersectionObserver/);

  // Homepage restores Luxury Car Subscription & Host Your Car CTA
  const homeSource = readFileSync(join(root, "src/routes/index.tsx"), "utf8");
  assert.match(homeSource, /Luxury Car Subscription/);
  assert.match(homeSource, /How Rental Subscription Works/);
  assert.match(homeSource, /Inclusions & Contractual Terms/);
  assert.match(homeSource, /to="\/host-my-car"/);
  assert.match(homeSource, /to="\/collaborate"/);
});
