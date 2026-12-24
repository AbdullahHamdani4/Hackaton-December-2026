// FOODGRID data store. Real records only — no seeded demo data.
// Every read/write goes through these functions; storage is src/lib/db.ts.

import "server-only";
import { get, list, put } from "./db";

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
  ownerEmail: string | null;
  location: string;
  date: string;
  menu: string;
  mealPrice: number;
  targetMeals: number;
  fundedMeals: number; // confirmed (payment verified by admin)
  pledgedMeals: number; // pledged, awaiting payment confirmation
  status: CampaignStatus;
  evidence: { label: string; level: "organizer" | "platform_reviewed" | "independent" }[];
  createdAt: string;
};

export type Contribution = {
  id: string;
  campaignId: string;
  campaignTitle: string;
  name: string;
  email: string | null;
  meals: number;
  amount: number;
  reference: string;
  status: "pledged" | "confirmed" | "rejected";
  at: string;
};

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
  contact: string;
  ownerEmail: string | null;
  status: "open" | "requested" | "approved" | "collected" | "expired";
  requestedBy?: string;
  createdAt: string;
};

export type PaymentSubmission = {
  id: string;
  business: string;
  email: string | null;
  plan: string;
  amount: number;
  reference: string;
  screenshotName: string;
  screenshotData?: string;
  aiCheck?: { verdict: "consistent" | "mismatch" | "unreadable"; notes: string; extracted?: Record<string, string | null> };
  status: "pending" | "approved" | "rejected";
  at: string;
};

export type QuoteRequest = {
  id: string;
  businessSlug: string;
  businessName: string;
  name: string;
  email: string | null;
  phone: string;
  brief: string;
  meals: number | null;
  date: string | null;
  area: string | null;
  estimate: number | null;
  status: "new" | "contacted" | "closed";
  at: string;
};

export type AuditEntry = { id: string; actor: string; action: string; target: string; at: string; reason?: string };

const C = { campaigns: "campaigns", contributions: "contributions", rescue: "rescue", payments: "payments", quotes: "quotes", audit: "audit" };

const newId = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const now = () => new Date().toISOString();
const byNewest = <T extends { at?: string; createdAt?: string }>(a: T, b: T) =>
  (b.at ?? b.createdAt ?? "").localeCompare(a.at ?? a.createdAt ?? "");

// ---------- Campaigns ----------
export const campaigns = async () => (await list<Campaign>(C.campaigns)).sort(byNewest);
export const getCampaign = (id: string) => get<Campaign>(C.campaigns, id);

export async function createCampaign(input: Omit<Campaign, "id" | "fundedMeals" | "pledgedMeals" | "status" | "evidence" | "createdAt">) {
  return put(C.campaigns, { ...input, id: newId("c"), fundedMeals: 0, pledgedMeals: 0, status: "pending_verification", evidence: [], createdAt: now() } as Campaign);
}

export async function setCampaignStatus(id: string, status: CampaignStatus, actor: string) {
  const c = await getCampaign(id);
  if (!c) throw new Error("Campaign not found");
  const prev = c.status;
  c.status = status;
  await put(C.campaigns, c);
  await log(actor, "campaign.status", `${c.title}: ${prev} → ${status}`);
  return c;
}

export async function addEvidence(id: string, label: string, actor: string) {
  const c = await getCampaign(id);
  if (!c) throw new Error("Campaign not found");
  c.evidence.push({ label, level: "platform_reviewed" });
  await put(C.campaigns, c);
  await log(actor, "campaign.evidence", `${c.title}: ${label}`);
}

// ---------- Contributions (pledges → confirmed by admin after bank transfer) ----------
export const contributions = async () => (await list<Contribution>(C.contributions)).sort(byNewest);
export const contributionsFor = async (cid: string) => (await contributions()).filter((c) => c.campaignId === cid && c.status !== "rejected");

export async function pledge(cid: string, name: string, email: string | null, meals: number, reference: string) {
  const c = await getCampaign(cid);
  if (!c) throw new Error("Campaign not found");
  if (c.status !== "funding" && c.status !== "published") throw new Error("This campaign is not accepting contributions");
  if (!Number.isInteger(meals) || meals < 1 || meals > 500) throw new Error("Choose between 1 and 500 meals");
  const remaining = c.targetMeals - c.fundedMeals - c.pledgedMeals;
  if (meals > remaining) throw new Error(remaining > 0 ? `Only ${remaining} meals remain` : "This campaign is fully pledged");
  if (reference.length < 4) throw new Error("Enter the transaction / reference ID from your bank transfer");
  const all = await contributions();
  if (all.some((x) => x.reference.toLowerCase() === reference.toLowerCase() && x.status !== "rejected"))
    throw new Error("This transaction ID has already been used");
  c.pledgedMeals += meals;
  await put(C.campaigns, c);
  const entry: Contribution = {
    id: newId("ct"),
    campaignId: cid,
    campaignTitle: c.title,
    name: name.trim().slice(0, 60) || "Anonymous",
    email,
    meals,
    amount: meals * c.mealPrice,
    reference,
    status: "pledged",
    at: now(),
  };
  await put(C.contributions, entry);
  return { campaign: c, contribution: entry };
}

export async function decideContribution(id: string, decision: "confirmed" | "rejected", actor: string) {
  const ct = await get<Contribution>(C.contributions, id);
  if (!ct) throw new Error("Contribution not found");
  if (ct.status !== "pledged") throw new Error("Already decided");
  const c = await getCampaign(ct.campaignId);
  ct.status = decision;
  await put(C.contributions, ct);
  if (c) {
    c.pledgedMeals = Math.max(0, c.pledgedMeals - ct.meals);
    if (decision === "confirmed") c.fundedMeals += ct.meals;
    if (c.fundedMeals >= c.targetMeals && (c.status === "funding" || c.status === "published")) c.status = "ready";
    await put(C.campaigns, c);
  }
  await log(actor, `contribution.${decision}`, `${ct.name} · ${ct.meals} meals · Rs ${ct.amount} · ${ct.campaignTitle}`);
}

// ---------- Food rescue ----------
export async function rescueListings() {
  const all = (await list<RescueListing>(C.rescue)).sort(byNewest);
  const t = Date.now();
  for (const r of all) {
    if (r.status === "open" && new Date(r.collectBy).getTime() < t) {
      r.status = "expired";
      await put(C.rescue, r);
    }
  }
  return all;
}

export async function requestRescue(id: string, org: string) {
  const r = await get<RescueListing>(C.rescue, id);
  if (!r) throw new Error("Listing not found");
  if (r.status !== "open" || new Date(r.collectBy).getTime() < Date.now()) throw new Error("This listing is no longer open");
  r.status = "requested";
  r.requestedBy = org.trim().slice(0, 80) || "Unnamed organisation";
  return put(C.rescue, r);
}

export async function createRescue(input: Omit<RescueListing, "id" | "status" | "createdAt">) {
  if (new Date(input.collectBy).getTime() <= Date.now()) throw new Error("Collection deadline must be in the future");
  return put(C.rescue, { ...input, id: newId("r"), status: "open", createdAt: now() } as RescueListing);
}

export async function setRescueStatus(id: string, status: RescueListing["status"], actor: string) {
  const r = await get<RescueListing>(C.rescue, id);
  if (!r) throw new Error("Listing not found");
  r.status = status;
  await put(C.rescue, r);
  await log(actor, "rescue.status", `${r.food} (${r.kitchen}) → ${status}`);
  return r;
}

// ---------- Subscription payments ----------
export const payments = async () => (await list<PaymentSubmission>(C.payments)).sort(byNewest);
export async function addPayment(p: Omit<PaymentSubmission, "id" | "status" | "at">) {
  return put(C.payments, { ...p, id: newId("pay"), status: "pending", at: now() } as PaymentSubmission);
}
export async function decidePayment(id: string, status: "approved" | "rejected", actor: string, reason?: string) {
  const p = await get<PaymentSubmission>(C.payments, id);
  if (!p) throw new Error("Payment not found");
  if (p.status !== "pending") throw new Error("Already decided");
  p.status = status;
  await put(C.payments, p);
  await log(actor, `payment.${status}`, `${p.business} · ${p.plan} · Rs ${p.amount}`, reason);
  return p;
}

// ---------- Catering quote requests ----------
export const quotes = async () => (await list<QuoteRequest>(C.quotes)).sort(byNewest);
export async function addQuote(q: Omit<QuoteRequest, "id" | "status" | "at">) {
  return put(C.quotes, { ...q, id: newId("q"), status: "new", at: now() } as QuoteRequest);
}
export async function setQuoteStatus(id: string, status: QuoteRequest["status"], actor: string) {
  const q = await get<QuoteRequest>(C.quotes, id);
  if (!q) throw new Error("Quote not found");
  q.status = status;
  await put(C.quotes, q);
  await log(actor, "quote.status", `${q.name} → ${q.businessName}: ${status}`);
}

// ---------- Audit ----------
export const auditLog = async () => (await list<AuditEntry>(C.audit)).sort(byNewest).slice(0, 200);
export async function log(actor: string, action: string, target: string, reason?: string) {
  await put(C.audit, { id: newId("a"), actor, action, target, reason, at: now() });
}
