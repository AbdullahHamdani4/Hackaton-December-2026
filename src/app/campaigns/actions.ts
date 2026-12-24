"use server";

import { revalidatePath } from "next/cache";
import { currentAccount, requireAdmin } from "@/lib/auth";
import { isVerified } from "@/lib/profiles";
import { getBusiness } from "@/lib/businesses";
import * as cm from "@/lib/campaigns";

type State = { ok: boolean; message: string; id?: string } | null;

const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const n = (f: FormData, k: string) => Number(f.get(k));
const err = (e: unknown): State => ({ ok: false, message: e instanceof Error ? e.message : "Something went wrong" });
const VIDEO = /^https:\/\/([a-z0-9-]+\.)*(youtube\.com|youtu\.be|drive\.google\.com|instagram\.com|facebook\.com|fb\.watch|vimeo\.com)\//i;

function photosFrom(f: FormData) {
  return f
    .getAll("photos")
    .map(String)
    .filter((p) => p.startsWith("data:image/") && p.length < 950_000);
}

/** The signed-in verified business that owns this campaign. */
async function owner(c: cm.Campaign) {
  const a = await currentAccount();
  if (!a?.profile || a.profile.role !== "business" || !isVerified(a.profile)) throw new Error("Only a verified business can do this");
  if (a.profile.claimSlug !== c.businessSlug) throw new Error("This campaign belongs to another business");
  return a;
}

const touch = (id?: string) => {
  revalidatePath("/campaigns");
  if (id) revalidatePath(`/campaigns/${id}`);
  revalidatePath("/dashboard");
  revalidatePath("/admin");
};

export async function createCampaignAction(_: State, f: FormData): Promise<State> {
  try {
    const a = await currentAccount();
    if (!a) return { ok: false, message: "Please sign in first." };
    const p = a.profile;
    if (!p || p.role !== "business") return { ok: false, message: "Only business accounts can launch campaigns." };
    if (!isVerified(p)) return { ok: false, message: "Your business must be verified by FOODGRID before launching campaigns." };
    if (!p.claimSlug) return { ok: false, message: "Link your business listing first (claim it from your dashboard)." };
    const missing = ["title", "menu", "date", "area", "forWhom"].filter((k) => !s(f, k));
    const price = n(f, "mealPrice");
    const target = n(f, "targetMeals");
    if (!(price >= 50)) missing.push("cost per meal (at least Rs 50)");
    if (!(target >= 1)) missing.push("meal target (at least 1)");
    if (missing.length) return { ok: false, message: `Missing: ${missing.join(", ")}` };
    if (s(f, "date") < new Date().toISOString().slice(0, 10)) return { ok: false, message: "Pick a date today or later." };
    const cover = photosFrom(f)[0] ?? (s(f, "cover").startsWith("data:image/") ? s(f, "cover") : undefined);
    const c = await cm.createCampaign({
      kind: "public",
      title: s(f, "title").slice(0, 120),
      menu: s(f, "menu").slice(0, 160),
      mealPrice: Math.round(price),
      targetMeals: Math.round(target),
      date: s(f, "date"),
      area: s(f, "area").slice(0, 120),
      forWhom: s(f, "forWhom").slice(0, 200),
      cover: cover && cover.length < 950_000 ? cover : undefined,
      businessSlug: p.claimSlug,
      businessName: p.orgName || getBusiness(p.claimSlug)?.name || p.name,
      ownerUid: a.uid,
    });
    touch(c.id);
    return { ok: true, message: "Submitted. FOODGRID will review it before it goes public.", id: c.id };
  } catch (e) {
    return err(e);
  }
}

export async function requestFeedAction(_: State, f: FormData): Promise<State> {
  try {
    const a = await currentAccount();
    if (!a) return { ok: false, message: "Please sign in first." };
    const b = getBusiness(s(f, "business"));
    if (!b) return { ok: false, message: "Choose a restaurant or home chef to ask." };
    const missing = ["area", "date"].filter((k) => !s(f, k));
    const people = n(f, "people");
    if (!(people >= 1)) missing.push("number of people");
    if (missing.length) return { ok: false, message: `Missing: ${missing.join(", ")}` };
    const budget = n(f, "budget") || undefined;
    const c = await cm.createCampaign({
      kind: "personal",
      title: `Feed ${Math.round(people)} people near ${s(f, "area")}`,
      menu: s(f, "menu") || "Business's choice",
      mealPrice: budget ? Math.round(budget / people) : 0,
      targetMeals: Math.round(people),
      date: s(f, "date"),
      area: s(f, "area").slice(0, 120),
      forWhom: s(f, "forWhom") || "People in need",
      businessSlug: b.slug,
      businessName: b.name,
      ownerUid: null,
      requesterUid: a.uid,
      requesterName: a.profile?.name || a.name || "",
      budget,
      note: s(f, "note").slice(0, 600) || undefined,
    });
    touch(c.id);
    return { ok: true, message: `Request sent to ${b.name}. You'll see their price on your dashboard.`, id: c.id };
  } catch (e) {
    return err(e);
  }
}

export async function respondRequestAction(_: State, f: FormData): Promise<State> {
  try {
    const c = await cm.getCampaign(s(f, "id"));
    if (!c) return { ok: false, message: "Request not found" };
    const a = await owner(c);
    await cm.respondRequest(c.id, a.uid, s(f, "decision") === "accept", n(f, "mealPrice"), s(f, "note"));
    touch(c.id);
    return { ok: true, message: "Sent." };
  } catch (e) {
    return err(e);
  }
}

export async function pledgeAction(_: State, f: FormData): Promise<State> {
  try {
    const a = await currentAccount();
    if (!a) return { ok: false, message: "Please sign in first." };
    const c = await cm.getCampaign(s(f, "campaignId"));
    if (!c) return { ok: false, message: "Campaign not found" };
    if (c.kind === "personal" && c.requesterUid !== a.uid) return { ok: false, message: "This is a private request." };
    if (!s(f, "txId")) return { ok: false, message: "Missing: transaction ID from your NayaPay / bank transfer" };
    await cm.pledge({ campaignId: c.id, uid: a.uid, name: s(f, "name"), meals: n(f, "meals"), txId: s(f, "txId") });
    touch(c.id);
    return { ok: true, message: "Thank you! Your meals count once FOODGRID confirms the transfer." };
  } catch (e) {
    return err(e);
  }
}

export async function advanceAction(_: State, f: FormData): Promise<State> {
  try {
    const c = await cm.getCampaign(s(f, "id"));
    if (!c) return { ok: false, message: "Campaign not found" };
    await owner(c);
    await cm.advance(c.id, s(f, "to") === "distributed" ? "distributed" : "cooking");
    touch(c.id);
    return { ok: true, message: "Updated." };
  } catch (e) {
    return err(e);
  }
}

export async function proofAction(_: State, f: FormData): Promise<State> {
  try {
    const c = await cm.getCampaign(s(f, "id"));
    if (!c) return { ok: false, message: "Campaign not found" };
    await owner(c);
    const video = s(f, "video");
    if (video && !VIDEO.test(video)) return { ok: false, message: "Video link must be a YouTube, Google Drive, Instagram, Facebook or Vimeo URL." };
    const photos = photosFrom(f);
    if (!video && !photos.length) return { ok: false, message: "Missing: a video link or at least one photo." };
    await cm.addProof(c.id, { video, photos, note: s(f, "note") });
    touch(c.id);
    return { ok: true, message: "Proof shared with every funder." };
  } catch (e) {
    return err(e);
  }
}

export async function reviewCampaignAction(_: State, f: FormData): Promise<State> {
  try {
    await requireAdmin();
    await cm.reviewCampaign(s(f, "id"), s(f, "decision") === "approve", s(f, "note"));
    touch(s(f, "id"));
    return { ok: true, message: "Done." };
  } catch (e) {
    return err(e);
  }
}

export async function decidePledgeAction(_: State, f: FormData): Promise<State> {
  try {
    await requirePledgeDecider(s(f, "id"));
    const p = await cm.decidePledge(s(f, "id"), s(f, "decision") === "confirm");
    touch(p.campaignId);
    return { ok: true, message: p.status === "confirmed" ? "Confirmed." : "Rejected." };
  } catch (e) {
    return err(e);
  }
}

async function requirePledgeDecider(pledgeId: string) {
  const me = await currentAccount();
  if (!me) throw new Error("Please sign in.");
  if (me.isAdmin) return;
  const pl = (await import("@/lib/db")).get;
  const p = await pl<{ campaignId: string }>("pledges", pledgeId);
  const c = p ? await cm.getCampaign(p.campaignId) : null;
  if (!c || me.profile?.role !== "business" || me.profile.verify !== "verified" || me.profile.claimSlug !== c.businessSlug) throw new Error("Only the restaurant can confirm this payment.");
}