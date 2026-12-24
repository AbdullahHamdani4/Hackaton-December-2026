import "server-only";
import { randomUUID } from "crypto";
import { get, list, put } from "./db";
import { profiles, isVerified, type Profile } from "./profiles";
import { getBusiness } from "./businesses";
import type { Account } from "./auth";

export type OfferStatus = "offered" | "accepted" | "declined" | "preparing" | "completed" | "cancelled";
export type Offer = { id: string; items: string; people: number; price: number; date: string; status: OfferStatus; history?: { status: OfferStatus; at: string }[] };
export type Thread = {
  id: string;
  businessSlug: string;
  businessName: string;
  userId: string;
  userName: string;
  lastMessage: string;
  lastAt: string;
  unreadForUser: boolean;
  unreadForBusiness: boolean;
};
export type Message = { id: string; threadId: string; from: "user" | "business" | "system"; senderName: string; text: string; at: string; offer?: Offer };

const T = "threads";
const M = "messages";
const now = () => new Date().toISOString();

/** Verified owner profile for a listing, if anyone has claimed it. */
export async function ownerOf(slug: string): Promise<Profile | null> {
  return (await profiles()).find((p) => p.role === "business" && p.claimSlug === slug && isVerified(p)) ?? null;
}

export const getThread = (id: string) => get<Thread>(T, id);

export async function getOrCreateThread(user: { uid: string; name: string }, slug: string): Promise<Thread> {
  const id = `${user.uid}__${slug}`;
  const existing = await get<Thread>(T, id);
  if (existing) return existing;
  const b = getBusiness(slug);
  if (!b) throw new Error("Unknown business");
  return put<Thread>(T, { id, businessSlug: slug, businessName: b.name, userId: user.uid, userName: user.name, lastMessage: "", lastAt: now(), unreadForUser: false, unreadForBusiness: false });
}
export const startThread = getOrCreateThread;

/** Which side this account is on in the thread, or null if no access. Admin reads as "admin". */
export async function canAccess(a: Account | null, t: Thread): Promise<"user" | "business" | "admin" | null> {
  if (!a) return null;
  if (a.uid === t.userId) return "user";
  if (a.profile && a.profile.role === "business" && a.profile.claimSlug === t.businessSlug && isVerified(a.profile)) return "business";
  if (a.isAdmin) return "admin";
  return null;
}

export async function postMessage(t: Thread, from: Message["from"], senderName: string, text: string, offer?: Offer) {
  const m = await put<Message>(M, { id: randomUUID(), threadId: t.id, from, senderName, text, at: now(), offer });
  await put<Thread>(T, {
    ...t,
    lastMessage: text.slice(0, 140),
    lastAt: m.at,
    unreadForUser: from !== "user" ? true : t.unreadForUser,
    unreadForBusiness: from !== "business" ? true : t.unreadForBusiness,
  });
  return m;
}

export async function markRead(t: Thread, side: "user" | "business") {
  if (side === "user" && t.unreadForUser) await put(T, { ...t, unreadForUser: false });
  if (side === "business" && t.unreadForBusiness) await put(T, { ...t, unreadForBusiness: false });
}

const byTime = (a: { lastAt: string }, b: { lastAt: string }) => b.lastAt.localeCompare(a.lastAt);
export const threadsForUser = async (uid: string) => (await list<Thread>(T)).filter((t) => t.userId === uid).sort(byTime);
export const threadsForBusiness = async (slug: string) => (await list<Thread>(T)).filter((t) => t.businessSlug === slug && t.lastMessage).sort(byTime);
export const allThreads = async () => (await list<Thread>(T)).sort(byTime);
export const messages = async (threadId: string) => (await list<Message>(M)).filter((m) => m.threadId === threadId).sort((a, b) => a.at.localeCompare(b.at));

export async function makeOffer(t: Thread, senderName: string, o: { items: string; people: number; price: number; date: string }) {
  const offer: Offer = { id: randomUUID(), ...o, status: "offered", history: [{ status: "offered", at: now() }] };
  return postMessage(t, "business", senderName, `Offer: ${o.items} for ${o.people} people, Rs ${o.price.toLocaleString("en-PK")}, on ${o.date}`, offer);
}

async function findOffer(threadId: string, offerId: string) {
  const m = (await messages(threadId)).find((x) => x.offer?.id === offerId);
  return m && m.offer ? { m, offer: m.offer } : null;
}

const allowed: Record<"user" | "business", Partial<Record<OfferStatus, OfferStatus[]>>> = {
  user: { offered: ["accepted", "declined"], accepted: ["cancelled"] },
  business: { offered: ["cancelled"], accepted: ["preparing", "cancelled"], preparing: ["completed", "cancelled"] },
};

async function setStatus(t: Thread, side: "user" | "business", senderName: string, offerId: string, next: OfferStatus) {
  const f = await findOffer(t.id, offerId);
  if (!f) throw new Error("Offer not found");
  if (!allowed[side][f.offer.status]?.includes(next)) throw new Error(`Can't change an offer from ${f.offer.status} to ${next}`);
  const offer: Offer = { ...f.offer, status: next, history: [...(f.offer.history ?? []), { status: next, at: now() }] };
  await put<Message>(M, { ...f.m, offer });
  const fresh = (await getThread(t.id)) ?? t;
  await postMessage(fresh, "system", "FOODGRID", `${senderName} marked the order ${next}.`);
  return offer;
}

export const respondOffer = (t: Thread, senderName: string, offerId: string, accept: boolean) => setStatus(t, "user", senderName, offerId, accept ? "accepted" : "declined");
export const advanceOrder = (t: Thread, side: "user" | "business", senderName: string, offerId: string, next: OfferStatus) => setStatus(t, side, senderName, offerId, next);

/** Accepted / in-progress / completed orders for a user's dashboard. */
export async function ordersForUser(uid: string) {
  const mine = await threadsForUser(uid);
  const ids = new Set(mine.map((t) => t.id));
  const names = new Map(mine.map((t) => [t.id, t]));
  return (await list<Message>(M))
    .filter((m) => ids.has(m.threadId) && m.offer && ["accepted", "preparing", "completed"].includes(m.offer.status))
    .map((m) => ({ threadId: m.threadId, businessSlug: names.get(m.threadId)!.businessSlug, businessName: names.get(m.threadId)!.businessName, offer: m.offer!, at: m.at }))
    .sort((a, b) => b.at.localeCompare(a.at));
}
