"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { currentAccount } from "@/lib/auth";
import { cancel, confirmCollected, createListing, decideRequest, karachiToday, requestPickup, type Item, type Storage } from "@/lib/leftovers";

type S = { ok: boolean; message: string } | null;
const s = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").trim().slice(0, max);

async function profile() {
  return (await currentAccount())?.profile ?? null;
}

export async function createListingAction(_: S, f: FormData): Promise<S> {
  const names = f.getAll("itemName").map(String);
  const qtys = f.getAll("itemQty").map(Number);
  const units = f.getAll("itemUnit").map(String);
  const items: Item[] = [];
  const missing: string[] = [];
  names.forEach((n, i) => {
    const name = n.trim().slice(0, 80);
    const qty = qtys[i];
    if (!name && !qty) return;
    if (!name) missing.push(`row ${i + 1}: item name`);
    else if (!(qty > 0)) missing.push(`"${name}": estimated quantity (a number above 0)`);
    else items.push({ name, qty: Math.round(qty), unit: (units[i] || "servings").slice(0, 20) });
  });
  const ready = s(f, "readyFrom", 5);
  const by = s(f, "collectBy", 5);
  const area = s(f, "area", 60);
  const address = s(f, "address", 200);
  if (!items.length && !missing.length) missing.push("at least one item with quantity");
  if (!/^\d\d:\d\d$/.test(ready)) missing.push("ready-from time");
  if (!/^\d\d:\d\d$/.test(by)) missing.push("collect-by time");
  if (!area) missing.push("area");
  if (!address) missing.push("pickup address");
  if (missing.length) return { ok: false, message: `Please add: ${missing.join(", ")}.` };
  const readyFrom = karachiToday(ready);
  let collectBy = karachiToday(by);
  if (collectBy <= readyFrom) collectBy = karachiToday(by, 1); // past midnight
  const photo = s(f, "photo", 700_000);
  const r = await createListing(await profile(), {
    items,
    readyFrom,
    collectBy,
    area,
    address,
    phone: s(f, "phone", 30),
    storage: (["room", "chilled", "hot"].includes(s(f, "storage")) ? s(f, "storage") : "room") as Storage,
    allergens: s(f, "allergens", 120),
    notes: s(f, "notes", 300),
    photo: photo.startsWith("data:image/") ? photo : undefined,
    repeatDaily: f.get("repeatDaily") === "on",
  });
  if (!r.ok) return r;
  revalidatePath("/rescue");
  redirect(`/rescue/${r.id}`);
}

export async function requestPickupAction(_: S, f: FormData): Promise<S> {
  const d = { amount: s(f, "amount", 60), collector: s(f, "collector", 60), collectorPhone: s(f, "collectorPhone", 30), eta: s(f, "eta", 30) };
  const miss = [!d.amount && "how much you need", !d.collector && "collector name", !/\d{7,}/.test(d.collectorPhone.replace(/\D/g, "")) && "a valid collector phone", !d.eta && "arrival time"].filter(Boolean);
  if (miss.length) return { ok: false, message: `Please add: ${miss.join(", ")}.` };
  const r = await requestPickup(await profile(), s(f, "listingId"), d);
  if (!r.ok) return r;
  revalidatePath(`/rescue/${s(f, "listingId")}`);
  return { ok: true, message: "Request sent. The business will accept or decline; you'll see the pickup code here." };
}

export async function decideAction(_: S, f: FormData): Promise<S> {
  const accept = s(f, "decision") === "accept";
  const r = await decideRequest(await profile(), s(f, "pickupId"), accept, s(f, "reason"));
  if (!r.ok) return r;
  revalidatePath(`/rescue/${s(f, "listingId")}`);
  return { ok: true, message: accept ? "Accepted. Ask the collector for their code at pickup." : "Declined." };
}

export async function confirmAction(_: S, f: FormData): Promise<S> {
  const code = s(f, "code", 4);
  if (!/^\d{4}$/.test(code)) return { ok: false, message: "Enter the 4-digit code from the collector's screen." };
  const r = await confirmCollected(await profile(), s(f, "pickupId"), code, Number(f.get("servings")) || 0);
  if (!r.ok) return r;
  revalidatePath(`/rescue/${s(f, "listingId")}`);
  revalidatePath("/rescue");
  return { ok: true, message: "Pickup confirmed. Thank you for rescuing this food." };
}

export async function cancelAction(_: S, f: FormData): Promise<S> {
  const kind = s(f, "kind") === "listing" ? "listing" : "pickup";
  const r = await cancel(await profile(), kind, s(f, "id"), s(f, "reason"));
  if (!r.ok) return r;
  revalidatePath(`/rescue/${s(f, "listingId")}`);
  revalidatePath("/rescue");
  return { ok: true, message: "Cancelled." };
}
