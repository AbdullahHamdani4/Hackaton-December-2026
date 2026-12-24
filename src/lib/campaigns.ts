import "server-only";
import { get, list, put } from "./db";

export type CampaignKind = "public" | "personal";
export type CampaignStatus =
  | "pending_review" // public: waiting for admin
  | "requested" // personal: waiting for the business to quote
  | "declined" // personal: business said no
  | "funding"
  | "funded"
  | "cooking"
  | "distributed"
  | "rejected";

export type Campaign = {
  id: string;
  kind: CampaignKind;
  status: CampaignStatus;
  title: string;
  menu: string;
  mealPrice: number; // Rs per meal (personal: set when business quotes)
  targetMeals: number;
  date: string; // yyyy-mm-dd
  area: string;
  forWhom: string;
  cover?: string; // data URL
  businessSlug: string; // profile.claimSlug of the business
  businessName: string;
  ownerUid: string | null; // business owner uid (null for personal until accepted)
  requesterUid?: string; // personal: user who asked
  requesterName?: string;
  budget?: number; // personal: user's budget
  note?: string; // personal: user's message / business reply
  reviewNote?: string;
  confirmedMeals: number;
  pledgedMeals: number; // pending, not yet confirmed
  proof: { video?: string; photos: string[]; note?: string; at?: string };
  timeline: { at: string; text: string }[];
  createdAt: string;
};

export type PledgeStatus = "pending" | "confirmed" | "rejected";
export type Pledge = {
  id: string;
  campaignId: string;
  uid: string;
  name: string; // "" = Anonymous
  meals: number;
  amount: number;
  txId: string;
  status: PledgeStatus;
  createdAt: string;
};

const C = "campaigns2";
const P = "pledges";
const now = () => new Date().toISOString();
const rid = (p: string) => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
const half = (n: number) => Math.round(n * 2) / 2;
const step = (c: Campaign, text: string) => c.timeline.push({ at: now(), text });

export const LIVE: CampaignStatus[] = ["funding", "funded", "cooking", "distributed"];

export async function createCampaign(input: {
  kind: CampaignKind;
  title: string;
  menu: string;
  mealPrice: number;
  targetMeals: number;
  date: string;
  area: string;
  forWhom: string;
  cover?: string;
  businessSlug: string;
  businessName: string;
  ownerUid: string | null;
  requesterUid?: string;
  requesterName?: string;
  budget?: number;
  note?: string;
}) {
  const c: Campaign = {
    ...input,
    id: rid("cmp"),
    status: input.kind === "public" ? "pending_review" : "requested",
    confirmedMeals: 0,
    pledgedMeals: 0,
    proof: { photos: [] },
    timeline: [],
    createdAt: now(),
  };
  step(c, input.kind === "public" ? "Submitted for FOODGRID review" : `Request sent to ${input.businessName}`);
  return put(C, c);
}

export const getCampaign = (id: string) => get<Campaign>(C, id);
const all = () => list<Campaign>(C);

/** Public, approved campaigns. */
export async function campaigns(filter: { status?: CampaignStatus; area?: string; q?: string } = {}) {
  const q = filter.q?.toLowerCase();
  return (await all())
    .filter((c) => c.kind === "public" && LIVE.includes(c.status))
    .filter((c) => !filter.status || c.status === filter.status)
    .filter((c) => !filter.area || c.area.toLowerCase().includes(filter.area.toLowerCase()))
    .filter((c) => !q || `${c.title} ${c.menu} ${c.area} ${c.businessName}`.toLowerCase().includes(q))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function campaignsForBusiness(slug: string) {
  return (await all()).filter((c) => c.businessSlug === slug).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function campaignsForRequester(uid: string) {
  return (await all()).filter((c) => c.requesterUid === uid).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function pledgesFor(campaignId: string) {
  return (await list<Pledge>(P)).filter((p) => p.campaignId === campaignId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function pledgesForUser(uid: string) {
  const ps = (await list<Pledge>(P)).filter((p) => p.uid === uid).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const cs = await all();
  return ps.map((p) => ({ pledge: p, campaign: cs.find((c) => c.id === p.campaignId) ?? null }));
}

export async function pendingForAdmin() {
  const [cs, ps] = await Promise.all([all(), list<Pledge>(P)]);
  const pending = ps.filter((p) => p.status === "pending");
  return {
    campaigns: cs.filter((c) => c.status === "pending_review"),
    pledges: pending.map((p) => ({ pledge: p, campaign: cs.find((c) => c.id === p.campaignId) ?? null })),
  };
}

export async function pledge(input: { campaignId: string; uid: string; name: string; meals: number; txId: string }) {
  const c = await getCampaign(input.campaignId);
  if (!c) throw new Error("Campaign not found");
  if (c.status !== "funding") throw new Error("This campaign is not taking funds right now");
  const meals = half(input.meals);
  if (!(meals >= 0.5)) throw new Error("Choose at least half a meal");
  const left = c.targetMeals - c.confirmedMeals - c.pledgedMeals;
  if (meals > left) throw new Error(`Only ${left} meals are left to fund`);
  const txId = input.txId.trim();
  if (txId.length < 4) throw new Error("Enter the transaction ID from your transfer");
  const ps = await list<Pledge>(P);
  if (ps.some((p) => p.txId.toLowerCase() === txId.toLowerCase() && p.status !== "rejected"))
    throw new Error("This transaction ID was already used");
  const p: Pledge = {
    id: rid("plg"),
    campaignId: c.id,
    uid: input.uid,
    name: input.name.trim().slice(0, 60),
    meals,
    amount: Math.round(meals * c.mealPrice),
    txId,
    status: "pending",
    createdAt: now(),
  };
  await put(P, p);
  c.pledgedMeals = half(c.pledgedMeals + meals);
  step(c, `${p.name || "Someone"} pledged ${meals} meal${meals === 1 ? "" : "s"} (awaiting confirmation)`);
  await put(C, c);
  return p;
}

export async function decidePledge(id: string, ok: boolean) {
  const p = await get<Pledge>(P, id);
  if (!p || p.status !== "pending") throw new Error("Pledge not pending");
  const c = await getCampaign(p.campaignId);
  p.status = ok ? "confirmed" : "rejected";
  await put(P, p);
  if (c) {
    c.pledgedMeals = Math.max(0, half(c.pledgedMeals - p.meals));
    if (ok) {
      c.confirmedMeals = half(c.confirmedMeals + p.meals);
      step(c, `${p.meals} meal${p.meals === 1 ? "" : "s"} confirmed`);
      if (c.confirmedMeals >= c.targetMeals && c.status === "funding") {
        c.status = "funded";
        step(c, "Fully funded");
      }
    }
    await put(C, c);
  }
  return p;
}

export async function reviewCampaign(id: string, ok: boolean, note = "") {
  const c = await getCampaign(id);
  if (!c || c.status !== "pending_review") throw new Error("Campaign not pending review");
  c.status = ok ? "funding" : "rejected";
  c.reviewNote = note || undefined;
  step(c, ok ? "Approved by FOODGRID — open for funding" : `Rejected by FOODGRID${note ? `: ${note}` : ""}`);
  return put(C, c);
}

/** Business answers a personal request: accept with a price per meal, or decline. */
export async function respondRequest(id: string, ownerUid: string, accept: boolean, mealPrice: number, note = "") {
  const c = await getCampaign(id);
  if (!c || c.kind !== "personal" || c.status !== "requested") throw new Error("Request is not open");
  c.ownerUid = ownerUid;
  c.note = note ? `${c.note ?? ""}\n\nReply: ${note}`.trim() : c.note;
  if (accept) {
    if (!(mealPrice > 0)) throw new Error("Enter a price per meal");
    c.mealPrice = Math.round(mealPrice);
    c.status = "funding";
    step(c, `${c.businessName} accepted — Rs ${(c.mealPrice * c.targetMeals).toLocaleString()} total`);
  } else {
    c.status = "declined";
    step(c, `${c.businessName} declined`);
  }
  return put(C, c);
}

export async function advance(id: string, to: "cooking" | "distributed") {
  const c = await getCampaign(id);
  if (!c) throw new Error("Campaign not found");
  if (to === "cooking" && c.status !== "funded") throw new Error("Only funded campaigns can start cooking");
  if (to === "distributed" && c.status !== "cooking") throw new Error("Mark it as cooking first");
  c.status = to;
  step(c, to === "cooking" ? "Cooking started" : "Meals distributed");
  return put(C, c);
}

export async function addProof(id: string, proof: { video?: string; photos?: string[]; note?: string }) {
  const c = await getCampaign(id);
  if (!c) throw new Error("Campaign not found");
  if (!["cooking", "distributed"].includes(c.status)) throw new Error("Proof can be added once cooking starts");
  c.proof = {
    video: proof.video || c.proof.video,
    photos: [...c.proof.photos, ...(proof.photos ?? [])].slice(0, 6),
    note: proof.note || c.proof.note,
    at: now(),
  };
  step(c, "Proof uploaded");
  return put(C, c);
}

export const statusLabel: Record<CampaignStatus, string> = {
  pending_review: "Awaiting review",
  requested: "Waiting for business",
  declined: "Declined",
  funding: "Funding",
  funded: "Fully funded",
  cooking: "Cooking",
  distributed: "Served",
  rejected: "Rejected",
};
