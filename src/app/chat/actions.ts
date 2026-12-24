"use server";

import { revalidatePath } from "next/cache";
import { currentAccount } from "@/lib/auth";
import { getBusiness } from "@/lib/businesses";
import { advanceOrder, canAccess, getOrCreateThread, getThread, makeOffer, postMessage, respondOffer, type OfferStatus } from "@/lib/chat";

export type ChatState = { ok: boolean; message: string; threadId?: string } | null;

const s = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

function checkText(text: string) {
  if (!text) return "Write a message first.";
  if (text.length > 2000) return "Message is too long (max 2000 characters).";
  return null;
}

async function ctx(threadId: string) {
  const a = await currentAccount();
  if (!a) return { err: "Please sign in first." } as const;
  const t = await getThread(threadId);
  if (!t) return { err: "Conversation not found." } as const;
  const side = await canAccess(a, t);
  if (!side) return { err: "You don't have access to this conversation." } as const;
  const name = side === "business" ? a.profile?.orgName || t.businessName : side === "admin" ? "FOODGRID admin" : a.profile?.name || a.name || "User";
  return { a, t, side, name } as const;
}

export async function startChatAction(_: ChatState, fd: FormData): Promise<ChatState> {
  const a = await currentAccount();
  if (!a) return { ok: false, message: "Please sign in first." };
  if (!a.profile) return { ok: false, message: "Finish your profile first (Onboarding)." };
  const slug = s(fd, "slug");
  if (!getBusiness(slug)) return { ok: false, message: "This business wasn't found." };
  if (a.profile.claimSlug === slug) return { ok: false, message: "You can't message your own business." };
  const text = s(fd, "text");
  const bad = checkText(text);
  if (bad) return { ok: false, message: bad };
  const t = await getOrCreateThread({ uid: a.uid, name: a.profile.name || a.name || "User" }, slug);
  await postMessage(t, "user", a.profile.name || a.name || "User", text);
  revalidatePath("/chat");
  return { ok: true, message: "Sent", threadId: t.id };
}

export async function sendMessageAction(_: ChatState, fd: FormData): Promise<ChatState> {
  const c = await ctx(s(fd, "threadId"));
  if ("err" in c) return { ok: false, message: c.err! };
  if (c.side === "admin") return { ok: false, message: "Admins can read but not reply." };
  const text = s(fd, "text");
  const bad = checkText(text);
  if (bad) return { ok: false, message: bad };
  await postMessage(c.t, c.side, c.name, text);
  revalidatePath(`/chat/${c.t.id}`);
  return { ok: true, message: "Sent" };
}

export async function offerAction(_: ChatState, fd: FormData): Promise<ChatState> {
  const c = await ctx(s(fd, "threadId"));
  if ("err" in c) return { ok: false, message: c.err! };
  if (c.side !== "business") return { ok: false, message: "Only the business owner can send an offer." };
  const items = s(fd, "items");
  const people = Number(s(fd, "people"));
  const price = Number(s(fd, "price").replace(/[, ]/g, ""));
  const date = s(fd, "date");
  const missing = [!items && "what food (items)", !(people > 0) && "number of people", !(price > 0) && "total price in Rs", !date && "date"].filter(Boolean);
  if (missing.length) return { ok: false, message: `Missing: ${missing.join(", ")}.` };
  if (items.length > 500) return { ok: false, message: "Items text is too long." };
  await makeOffer(c.t, c.name, { items, people: Math.round(people), price: Math.round(price), date });
  revalidatePath(`/chat/${c.t.id}`);
  return { ok: true, message: "Offer sent" };
}

export async function offerStatusAction(_: ChatState, fd: FormData): Promise<ChatState> {
  const c = await ctx(s(fd, "threadId"));
  if ("err" in c) return { ok: false, message: c.err! };
  if (c.side === "admin") return { ok: false, message: "Admins can't change orders." };
  const offerId = s(fd, "offerId");
  const next = s(fd, "status") as OfferStatus;
  try {
    if (c.side === "user" && (next === "accepted" || next === "declined")) await respondOffer(c.t, c.name, offerId, next === "accepted");
    else await advanceOrder(c.t, c.side, c.name, offerId, next);
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
  revalidatePath(`/chat/${c.t.id}`);
  return { ok: true, message: "Updated" };
}
