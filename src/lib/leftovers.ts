import "server-only";
import { randomInt, randomUUID } from "crypto";
import { get, list, put } from "./db";
import { isVerified, type Profile } from "./profiles";

// Food rescue: verified businesses post tonight's leftovers, verified NGOs
// request them, the business owner accepts and confirms pickup with a code.

export type Storage = "room" | "chilled" | "hot";
export type Item = { name: string; qty: number; unit: string };
export type Step = { at: string; text: string; by?: string };

export type Listing = {
  id: string;
  ownerUid: string;
  slug: string; // business slug (claimSlug) or owner uid
  businessName: string;
  items: Item[];
  readyFrom: string; // ISO
  collectBy: string; // ISO
  area: string;
  address: string;
  phone: string;
  storage: Storage;
  allergens: string;
  notes: string;
  photo?: string;
  repeatDaily: boolean;
  status: "open" | "closed" | "expired" | "cancelled";
  cancelReason?: string;
  timeline: Step[];
  createdAt: string;
};

export type PickupStatus = "pending" | "accepted" | "declined" | "collected" | "cancelled" | "expired";

export type Pickup = {
  id: string;
  listingId: string;
  businessName: string;
  slug: string;
  ownerUid: string;
  ngoUid: string;
  ngoName: string;
  amount: string; // e.g. "all" or "20 servings"
  collector: string;
  collectorPhone: string;
  eta: string;
  status: PickupStatus;
  code?: string;
  reason?: string;
  servings: number; // counted when collected
  timeline: Step[];
  createdAt: string;
};

const L = "leftovers";
const P = "pickups";
const now = () => new Date().toISOString();
const PKT = 5 * 3600_000; // Karachi is UTC+5, no DST

export const storageLabel: Record<Storage, string> = { room: "Room temperature", chilled: "Keep chilled", hot: "Hot-held" };

/** "HH:MM" today in Karachi → ISO. */
export function karachiToday(hhmm: string, dayOffset = 0) {
  const [h, m] = hhmm.split(":").map(Number);
  const k = new Date(Date.now() + PKT);
  const utc = Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate() + dayOffset, h, m) - PKT;
  return new Date(utc).toISOString();
}

export const totalQty = (l: Pick<Listing, "items">) => l.items.reduce((s, i) => s + i.qty, 0);

// ---- reads with auto-expire / daily renew ---------------------------------

async function refresh(l: Listing): Promise<Listing> {
  if (l.status !== "open" || new Date(l.collectBy).getTime() > Date.now()) return l;
  l.status = "expired";
  l.timeline.push({ at: now(), text: "Deadline passed, listing expired" });
  await put(L, l);
  for (const p of (await list<Pickup>(P)).filter((p) => p.listingId === l.id && (p.status === "pending" || p.status === "accepted"))) {
    p.status = "expired";
    p.timeline.push({ at: now(), text: "Expired with the listing" });
    await put(P, p);
  }
  if (l.repeatDaily) {
    const day = 86400_000;
    let r = new Date(l.readyFrom).getTime();
    let c = new Date(l.collectBy).getTime();
    while (c <= Date.now()) {
      r += day;
      c += day;
    }
    const next: Listing = {
      ...l,
      id: randomUUID(),
      readyFrom: new Date(r).toISOString(),
      collectBy: new Date(c).toISOString(),
      status: "open",
      cancelReason: undefined,
      timeline: [{ at: now(), text: "Renewed automatically (repeats daily)" }],
      createdAt: now(),
    };
    l.repeatDaily = false; // the renewal carries the standing offer forward
    await put(L, l);
    await put(L, next);
  }
  return l;
}

async function all() {
  const raw = await list<Listing>(L);
  for (const l of raw) await refresh(l);
  return (await list<Listing>(L)).sort((a, b) => a.collectBy.localeCompare(b.collectBy));
}

export async function listings(opts: { area?: string; open?: boolean } = {}) {
  return (await all()).filter(
    (l) => (!opts.open || l.status === "open") && (!opts.area || l.area.toLowerCase() === opts.area.toLowerCase()),
  );
}

export async function getListing(id: string) {
  const l = await get<Listing>(L, id);
  return l ? refresh(l) : null;
}

export const pickupsForListing = async (id: string) =>
  (await list<Pickup>(P)).filter((p) => p.listingId === id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

export async function listingsForBusiness(slugOrUid: string) {
  return (await all()).filter((l) => l.slug === slugOrUid || l.ownerUid === slugOrUid);
}

export async function pickupsForBusiness(slugOrUid: string) {
  await all();
  return (await list<Pickup>(P))
    .filter((p) => p.slug === slugOrUid || p.ownerUid === slugOrUid)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function pickupsForNgo(uid: string) {
  await all();
  return (await list<Pickup>(P)).filter((p) => p.ngoUid === uid).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function stats() {
  const ls = await all();
  const done = (await list<Pickup>(P)).filter((p) => p.status === "collected");
  return {
    servingsRescued: done.reduce((s, p) => s + p.servings, 0),
    pickupsDone: done.length,
    activeListings: ls.filter((l) => l.status === "open").length,
    ngosHelped: new Set(done.map((p) => p.ngoUid)).size,
  };
}

// ---- writes ---------------------------------------------------------------

type Fail = { ok: false; message: string };
const fail = (message: string): Fail => ({ ok: false, message });

export const businessSlug = (p: Profile) => p.claimSlug || p.id;

export async function createListing(
  p: Profile | null,
  d: Omit<Listing, "id" | "ownerUid" | "slug" | "businessName" | "status" | "timeline" | "createdAt">,
): Promise<{ ok: true; id: string } | Fail> {
  if (!p || p.role !== "business") return fail("Only business accounts can post leftovers.");
  if (!isVerified(p)) return fail("Your business is awaiting verification. You can post once FOODGRID verifies it.");
  if (!d.items.length) return fail("Add at least one item with a quantity.");
  if (new Date(d.collectBy).getTime() <= Date.now()) return fail("The collect-by time has already passed.");
  const l: Listing = {
    ...d,
    id: randomUUID(),
    ownerUid: p.id,
    slug: businessSlug(p),
    businessName: p.orgName || p.name,
    status: "open",
    timeline: [{ at: now(), text: "Listing posted", by: p.orgName || p.name }],
    createdAt: now(),
  };
  await put(L, l);
  return { ok: true, id: l.id };
}

export async function requestPickup(
  p: Profile | null,
  listingId: string,
  d: { amount: string; collector: string; collectorPhone: string; eta: string },
): Promise<{ ok: true } | Fail> {
  if (!p || p.role !== "ngo") return fail("Only NGO accounts can request food.");
  if (!isVerified(p)) return fail("Your NGO is awaiting verification.");
  const l = await getListing(listingId);
  if (!l || l.status !== "open") return fail("This listing is no longer open.");
  const mine = (await pickupsForListing(l.id)).find((x) => x.ngoUid === p.id && (x.status === "pending" || x.status === "accepted"));
  if (mine) return fail("You already have an active request on this listing.");
  const x: Pickup = {
    id: randomUUID(),
    listingId: l.id,
    businessName: l.businessName,
    slug: l.slug,
    ownerUid: l.ownerUid,
    ngoUid: p.id,
    ngoName: p.orgName || p.name,
    ...d,
    status: "pending",
    servings: 0,
    timeline: [{ at: now(), text: `Requested ${d.amount}, collector ${d.collector}, ETA ${d.eta}`, by: p.orgName || p.name }],
    createdAt: now(),
  };
  await put(P, x);
  l.timeline.push({ at: now(), text: `${x.ngoName} requested ${d.amount}` });
  await put(L, l);
  return { ok: true };
}

export async function decideRequest(p: Profile | null, pickupId: string, accept: boolean, reason = ""): Promise<{ ok: true } | Fail> {
  const x = await get<Pickup>(P, pickupId);
  if (!x) return fail("Request not found.");
  if (!p || p.id !== x.ownerUid) return fail("Only the business owner can decide this request.");
  if (x.status !== "pending") return fail("This request was already handled.");
  const l = await getListing(x.listingId);
  if (accept && (!l || l.status !== "open")) return fail("The listing is no longer open.");
  x.status = accept ? "accepted" : "declined";
  if (accept) x.code = String(randomInt(1000, 10000));
  if (!accept && reason) x.reason = reason;
  x.timeline.push({ at: now(), text: accept ? "Accepted by the business, pickup code issued" : `Declined${reason ? `: ${reason}` : ""}`, by: x.businessName });
  await put(P, x);
  if (l) {
    l.timeline.push({ at: now(), text: `${accept ? "Accepted" : "Declined"} ${x.ngoName}'s request` });
    await put(L, l);
  }
  return { ok: true };
}

export async function confirmCollected(p: Profile | null, pickupId: string, code: string, servings: number): Promise<{ ok: true } | Fail> {
  const x = await get<Pickup>(P, pickupId);
  if (!x) return fail("Request not found.");
  if (!p || p.id !== x.ownerUid) return fail("Only the business owner can confirm pickup.");
  if (x.status !== "accepted") return fail("This request is not waiting for pickup.");
  if (code.trim() !== x.code) return fail("That code is wrong. Ask the collector for the 4-digit code on their screen.");
  const l = await get<Listing>(L, x.listingId);
  x.status = "collected";
  x.servings = servings > 0 ? servings : l ? totalQty(l) : 0;
  x.timeline.push({ at: now(), text: `Collected, ${x.servings} servings rescued`, by: x.businessName });
  await put(P, x);
  if (l) {
    l.timeline.push({ at: now(), text: `Collected by ${x.ngoName}` });
    const others = (await pickupsForListing(l.id)).filter((o) => o.id !== x.id && (o.status === "pending" || o.status === "accepted"));
    if (!others.length) l.status = "closed";
    await put(L, l);
  }
  return { ok: true };
}

/** Owner cancels a listing (id = listing) or either side cancels a pickup (id = pickup). */
export async function cancel(p: Profile | null, kind: "listing" | "pickup", id: string, reason: string): Promise<{ ok: true } | Fail> {
  if (!p) return fail("Sign in first.");
  if (!reason.trim()) return fail("Please give a reason.");
  if (kind === "listing") {
    const l = await get<Listing>(L, id);
    if (!l || l.ownerUid !== p.id) return fail("Only the owner can cancel this listing.");
    if (l.status !== "open") return fail("This listing is not open.");
    l.status = "cancelled";
    l.repeatDaily = false;
    l.cancelReason = reason;
    l.timeline.push({ at: now(), text: `Cancelled: ${reason}`, by: l.businessName });
    await put(L, l);
    for (const x of (await pickupsForListing(id)).filter((x) => x.status === "pending" || x.status === "accepted")) {
      x.status = "cancelled";
      x.reason = reason;
      x.timeline.push({ at: now(), text: `Listing cancelled: ${reason}` });
      await put(P, x);
    }
    return { ok: true };
  }
  const x = await get<Pickup>(P, id);
  if (!x || (x.ownerUid !== p.id && x.ngoUid !== p.id)) return fail("You can't cancel this request.");
  if (x.status !== "pending" && x.status !== "accepted") return fail("This request is already closed.");
  x.status = "cancelled";
  x.reason = reason;
  x.timeline.push({ at: now(), text: `Cancelled: ${reason}`, by: p.id === x.ngoUid ? x.ngoName : x.businessName });
  await put(P, x);
  return { ok: true };
}

export function timeLeft(iso: string) {
  const m = Math.round((new Date(iso).getTime() - Date.now()) / 60000);
  if (m <= 0) return "Expired";
  const h = Math.floor(m / 60);
  return h ? `${h}h ${m % 60}m left` : `${m}m left`;
}

export const pkTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-PK", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Karachi" });

export const pkDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-PK", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Karachi" });
