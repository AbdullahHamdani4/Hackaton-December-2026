// Demo data store (in-memory, server-side). Swappable for Firestore later:
// every read/write goes through these functions only.
// Campaigns, contributions, rescue listings and payments here are DEMO records.

import "server-only";

export type CampaignStatus =
  | "draft"
  | "pending_verification"
  | "published"
  | "funding"
  | "ready"
  | "preparing"
  | "distribution"
  | "completed"
  | "cancelled"
  | "rejected";

export type Campaign = {
  id: string;
  title: string;
  purpose: string;
  organizer: string;
  location: string;
  date: string;
  menu: string;
  mealPrice: number;
  targetMeals: number;
  fundedMeals: number;
  status: CampaignStatus;
  evidence: { label: string; level: "organizer" | "platform_reviewed" | "independent" }[];
};

export type Contribution = { id: string; campaignId: string; name: string; meals: number; amount: number; at: string };

export type RescueListing = {
  id: string;
  kitchen: string;
  food: string;
  quantity: string;
  preparedAt: string;
  collectBy: string;
  area: string;
  storage: "room" | "chilled" | "hot-hold";
  allergens: string;
  status: "open" | "requested" | "approved" | "collected" | "expired";
  requestedBy?: string;
};

export type PaymentSubmission = {
  id: string;
  business: string;
  plan: string;
  amount: number;
  reference: string;
  screenshotName: string;
  screenshotData?: string;
  aiCheck?: { verdict: "consistent" | "mismatch" | "unreadable"; notes: string; extracted?: Record<string, string | null> };
  status: "pending" | "approved" | "rejected";
  at: string;
};

export type AuditEntry = { id: string; actor: string; action: string; target: string; at: string; reason?: string };

type DB = {
  campaigns: Campaign[];
  contributions: Contribution[];
  rescue: RescueListing[];
  payments: PaymentSubmission[];
  audit: AuditEntry[];
};

const hoursFromNow = (h: number) => new Date(Date.now() + h * 3600_000).toISOString();

function seed(): DB {
  return {
    campaigns: [
      {
        id: "c-iftar-korangi",
        title: "100 meals for daily-wage workers, Korangi",
        purpose: "Hot lunch for daily-wage workers at the Korangi industrial area labour stand.",
        organizer: "Demo organiser",
        location: "Korangi Industrial Area",
        date: "2027-01-10",
        menu: "Chicken biryani + raita",
        mealPrice: 350,
        targetMeals: 100,
        fundedMeals: 62,
        status: "funding",
        evidence: [],
      },
      {
        id: "c-school-lyari",
        title: "School lunch week, Lyari",
        purpose: "Five days of lunch for a community school.",
        organizer: "Demo organiser",
        location: "Lyari",
        date: "2027-01-18",
        menu: "Daal chawal / chicken pulao",
        mealPrice: 250,
        targetMeals: 300,
        fundedMeals: 115,
        status: "funding",
        evidence: [],
      },
      {
        id: "c-winter-saddar",
        title: "Winter night meals, Saddar",
        purpose: "Night meals for people sleeping rough near Empress Market.",
        organizer: "Demo organiser",
        location: "Saddar",
        date: "2026-12-20",
        menu: "Nihari + naan",
        mealPrice: 300,
        targetMeals: 80,
        fundedMeals: 80,
        status: "completed",
        evidence: [
          { label: "Preparation photos (no faces)", level: "organizer" },
          { label: "Meal count sheet — 80 packed", level: "platform_reviewed" },
        ],
      },
    ],
    contributions: [],
    rescue: [
      {
        id: "r-1",
        kitchen: "Demo bakery",
        food: "Bread loaves & buns (baked this morning)",
        quantity: "40 pieces",
        preparedAt: hoursFromNow(-6),
        collectBy: hoursFromNow(5),
        area: "Bahadurabad",
        storage: "room",
        allergens: "Gluten, egg",
        status: "open",
      },
      {
        id: "r-2",
        kitchen: "Demo caterer",
        food: "Chicken pulao (event surplus, hot-held)",
        quantity: "≈ 35 servings",
        preparedAt: hoursFromNow(-2),
        collectBy: hoursFromNow(2),
        area: "Gulshan-e-Iqbal",
        storage: "hot-hold",
        allergens: "Dairy (raita separate)",
        status: "open",
      },
      {
        id: "r-3",
        kitchen: "Demo restaurant",
        food: "Daal & rice trays",
        quantity: "20 servings",
        preparedAt: hoursFromNow(-3),
        collectBy: hoursFromNow(3),
        area: "PECHS",
        storage: "chilled",
        allergens: "None declared",
        status: "requested",
        requestedBy: "Demo NGO",
      },
    ],
    payments: [],
    audit: [],
  };
}

const g = globalThis as unknown as { __foodgrid?: DB };
const db = (): DB => (g.__foodgrid ??= seed());

const id = (p: string) => `${p}-${Math.random().toString(36).slice(2, 8)}`;

export const campaigns = () => db().campaigns;
export const getCampaign = (cid: string) => db().campaigns.find((c) => c.id === cid) ?? null;
export const contributionsFor = (cid: string) => db().contributions.filter((c) => c.campaignId === cid);
export const allContributions = () => db().contributions;

export function sponsor(cid: string, name: string, meals: number) {
  const c = getCampaign(cid);
  if (!c) throw new Error("Campaign not found");
  if (c.status !== "funding" && c.status !== "published") throw new Error("This campaign is not accepting contributions");
  if (!Number.isInteger(meals) || meals < 1 || meals > 500) throw new Error("Choose between 1 and 500 meals");
  const remaining = c.targetMeals - c.fundedMeals;
  if (meals > remaining) throw new Error(`Only ${remaining} meals remain`);
  c.fundedMeals += meals;
  if (c.fundedMeals >= c.targetMeals) c.status = "ready";
  const entry = { id: id("ct"), campaignId: cid, name: name.trim().slice(0, 60) || "Anonymous", meals, amount: meals * c.mealPrice, at: new Date().toISOString() };
  db().contributions.unshift(entry);
  return { campaign: c, contribution: entry };
}

export function createCampaign(input: Omit<Campaign, "id" | "fundedMeals" | "status" | "evidence" | "organizer"> & { organizer: string }) {
  const c: Campaign = { ...input, id: id("c"), fundedMeals: 0, status: "pending_verification", evidence: [] };
  db().campaigns.unshift(c);
  return c;
}

export const rescueListings = () => {
  const now = Date.now();
  for (const r of db().rescue) if (r.status === "open" && new Date(r.collectBy).getTime() < now) r.status = "expired";
  return db().rescue;
};

export function requestRescue(rid: string, org: string) {
  const r = rescueListings().find((x) => x.id === rid);
  if (!r) throw new Error("Listing not found");
  if (r.status !== "open") throw new Error("This listing is no longer open");
  r.status = "requested";
  r.requestedBy = org.trim().slice(0, 80) || "Unnamed organisation";
  return r;
}

export function createRescue(input: Omit<RescueListing, "id" | "status">) {
  if (new Date(input.collectBy).getTime() <= Date.now()) throw new Error("Collection deadline must be in the future");
  const r: RescueListing = { ...input, id: id("r"), status: "open" };
  db().rescue.unshift(r);
  return r;
}

export function setRescueStatus(rid: string, status: RescueListing["status"]) {
  const r = db().rescue.find((x) => x.id === rid);
  if (!r) throw new Error("Listing not found");
  r.status = status;
  return r;
}

export const payments = () => db().payments;
export function addPayment(p: Omit<PaymentSubmission, "id" | "status" | "at">) {
  const entry: PaymentSubmission = { ...p, id: id("pay"), status: "pending", at: new Date().toISOString() };
  db().payments.unshift(entry);
  return entry;
}
export function decidePayment(pid: string, status: "approved" | "rejected", actor: string, reason?: string) {
  const p = db().payments.find((x) => x.id === pid);
  if (!p) throw new Error("Payment not found");
  if (p.status !== "pending") throw new Error("Already decided");
  p.status = status;
  log(actor, `payment.${status}`, `${p.id} · ${p.business} · Rs ${p.amount}`, reason);
  return p;
}

export function setCampaignStatus(cid: string, status: CampaignStatus, actor: string) {
  const c = getCampaign(cid);
  if (!c) throw new Error("Campaign not found");
  const prev = c.status;
  c.status = status;
  log(actor, "campaign.status", `${c.id}: ${prev} → ${status}`);
  return c;
}

export const auditLog = () => db().audit;
export function log(actor: string, action: string, target: string, reason?: string) {
  db().audit.unshift({ id: id("a"), actor, action, target, reason, at: new Date().toISOString() });
}
