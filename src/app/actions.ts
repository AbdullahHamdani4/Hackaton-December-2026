"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  addEvidence,
  addPayment,
  addQuote,
  createCampaign,
  createRescue,
  decideContribution,
  decidePayment,
  payments,
  pledge,
  requestRescue,
  setCampaignStatus,
  setQuoteStatus,
  setRescueStatus,
  type CampaignStatus,
  type QuoteRequest,
} from "@/lib/store";
import { checkScreenshot } from "@/lib/payment-check";
import { plans } from "@/lib/plans";
import { getBusiness } from "@/lib/businesses";
import { currentUser, requireAdmin } from "@/lib/auth";

type State = { ok: boolean; message: string } | null;
const needLogin = { ok: false, message: "Please sign in first." };
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const fail = (e: unknown) => ({ ok: false, message: (e as Error).message || "Something went wrong" });

export async function sponsorAction(_: State, f: FormData): Promise<State> {
  const user = await currentUser();
  if (!user) return needLogin;
  try {
    const meals = Number(str(f, "meals"));
    const r = await pledge(str(f, "campaignId"), str(f, "name") || user.name || "", user.email, meals, str(f, "reference"));
    revalidatePath("/campaigns");
    revalidatePath(`/campaigns/${r.campaign.id}`);
    revalidatePath("/admin");
    return { ok: true, message: `Thank you! Your ${meals} meal${meals > 1 ? "s" : ""} (Rs ${r.contribution.amount.toLocaleString()}) will count once an admin confirms your transfer.` };
  } catch (e) {
    return fail(e);
  }
}

export async function createCampaignAction(_: State, f: FormData): Promise<State> {
  const user = await currentUser();
  if (!user) return needLogin;
  const targetMeals = Number(str(f, "targetMeals"));
  const mealPrice = Number(str(f, "mealPrice"));
  const title = str(f, "title");
  if (title.length < 6) return { ok: false, message: "Give the campaign a clear title." };
  if (!Number.isInteger(targetMeals) || targetMeals < 10 || targetMeals > 5000) return { ok: false, message: "Meal target must be 10–5,000." };
  if (!Number.isFinite(mealPrice) || mealPrice < 100 || mealPrice > 3000) return { ok: false, message: "Cost per meal must be Rs 100–3,000." };
  const date = str(f, "date");
  if (!date || new Date(date).getTime() < Date.now()) return { ok: false, message: "Pick a future date." };
  let id: string;
  try {
    const c = await createCampaign({
      title,
      purpose: str(f, "purpose"),
      organizer: str(f, "organizer") || user.name || user.email || "Organiser",
      ownerEmail: user.email,
      location: str(f, "location"),
      date,
      menu: str(f, "menu"),
      mealPrice,
      targetMeals,
    });
    id = c.id;
  } catch (e) {
    return fail(e);
  }
  revalidatePath("/campaigns");
  revalidatePath("/admin");
  redirect(`/campaigns/${id}?created=1`);
}

export async function requestRescueAction(_: State, f: FormData): Promise<State> {
  if (!(await currentUser())) return needLogin;
  try {
    await requestRescue(str(f, "id"), str(f, "org"));
    revalidatePath("/rescue");
    revalidatePath("/admin");
    return { ok: true, message: "Request sent. Pickup is approved before collection." };
  } catch (e) {
    return fail(e);
  }
}

export async function createRescueAction(_: State, f: FormData): Promise<State> {
  const user = await currentUser();
  if (!user) return needLogin;
  try {
    const hours = Number(str(f, "hours"));
    if (!(hours > 0 && hours <= 12)) throw new Error("Collection window must be 1–12 hours.");
    if (f.get("safe") !== "on") throw new Error("Please confirm the food is safe and within its use-by time.");
    await createRescue({
      kitchen: str(f, "kitchen") || "Unnamed kitchen",
      food: str(f, "food"),
      quantity: str(f, "quantity"),
      preparedAt: new Date().toISOString(),
      collectBy: new Date(Date.now() + hours * 3600_000).toISOString(),
      area: str(f, "area"),
      storage: (str(f, "storage") as "room" | "chilled" | "hot-hold") || "room",
      allergens: str(f, "allergens") || "Not declared",
      contact: str(f, "contact"),
      ownerEmail: user.email,
    });
    revalidatePath("/rescue");
    revalidatePath("/admin");
    return { ok: true, message: "Listed. Nearby organisations can now request it." };
  } catch (e) {
    return fail(e);
  }
}

export async function quoteAction(_: State, f: FormData): Promise<State> {
  const user = await currentUser();
  if (!user) return needLogin;
  const b = getBusiness(str(f, "slug"));
  if (!b) return { ok: false, message: "Kitchen not found." };
  const phone = str(f, "phone");
  if (!/^[0-9+\-\s]{10,16}$/.test(phone)) return { ok: false, message: "Enter a valid phone number." };
  const num = (k: string) => (str(f, k) ? Number(str(f, k)) : null);
  try {
    await addQuote({
      businessSlug: b.slug,
      businessName: b.name,
      name: str(f, "name") || user.name || "Customer",
      email: user.email,
      phone,
      brief: str(f, "brief").slice(0, 1000),
      meals: num("meals"),
      date: str(f, "date") || null,
      area: str(f, "area") || null,
      estimate: num("estimate"),
    });
    revalidatePath("/admin");
    return { ok: true, message: `Sent. FOODGRID will contact ${b.name} and get back to you on ${phone}.` };
  } catch (e) {
    return fail(e);
  }
}

const MAX_BYTES = 3 * 1024 * 1024;

export async function submitPaymentAction(_: State, f: FormData): Promise<State> {
  const user = await currentUser();
  if (!user) return needLogin;
  const plan = plans.find((p) => p.id === str(f, "plan"));
  if (!plan || plan.price === 0) return { ok: false, message: "Choose a paid plan." };
  const business = str(f, "business");
  const reference = str(f, "reference");
  if (business.length < 2) return { ok: false, message: "Enter your business name." };
  if (reference.length < 4) return { ok: false, message: "Enter the transaction / reference ID from your bank." };
  try {
    if ((await payments()).some((p) => p.reference.toLowerCase() === reference.toLowerCase() && p.status !== "rejected"))
      return { ok: false, message: "This transaction ID has already been submitted." };
    const file = f.get("screenshot");
    if (!(file instanceof File) || file.size === 0) return { ok: false, message: "Upload your payment screenshot." };
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) return { ok: false, message: "Screenshot must be PNG, JPG or WebP." };
    if (file.size > MAX_BYTES) return { ok: false, message: "Screenshot must be under 3 MB." };
    const bytes = Buffer.from(await file.arrayBuffer());
    const aiCheck = await checkScreenshot(bytes, file.type, plan.price, reference);
    // The browser shrinks the image before upload; keep it only if it fits one Firestore document.
    const b64 = bytes.toString("base64");
    await addPayment({
      business,
      email: user.email,
      plan: plan.name,
      amount: plan.price,
      reference,
      screenshotName: file.name,
      screenshotData: b64.length < 900_000 ? `data:${file.type};base64,${b64}` : undefined,
      aiCheck,
    });
    revalidatePath("/admin");
    return { ok: true, message: "Submitted. An admin will verify your payment shortly — your plan activates only after approval." };
  } catch (e) {
    return fail(e);
  }
}

// ---- Admin: every action re-checks the admin role on the server ----
const actorOf = (a: { email: string | null; uid: string }) => a.email ?? a.uid;

export async function decidePaymentAction(f: FormData) {
  const admin = await requireAdmin();
  await decidePayment(str(f, "id"), str(f, "decision") === "approve" ? "approved" : "rejected", actorOf(admin), str(f, "reason") || undefined);
  revalidatePath("/admin");
}

export async function decideContributionAction(f: FormData) {
  const admin = await requireAdmin();
  await decideContribution(str(f, "id"), str(f, "decision") === "confirm" ? "confirmed" : "rejected", actorOf(admin));
  revalidatePath("/admin");
  revalidatePath("/campaigns");
}

export async function campaignStatusAction(f: FormData) {
  const admin = await requireAdmin();
  await setCampaignStatus(str(f, "id"), str(f, "status") as CampaignStatus, actorOf(admin));
  revalidatePath("/admin");
  revalidatePath("/campaigns");
}

export async function evidenceAction(f: FormData) {
  const admin = await requireAdmin();
  const label = str(f, "label");
  if (label.length < 3) return;
  await addEvidence(str(f, "id"), label.slice(0, 120), actorOf(admin));
  revalidatePath("/admin");
  revalidatePath("/campaigns");
}

export async function rescueStatusAction(f: FormData) {
  const admin = await requireAdmin();
  await setRescueStatus(str(f, "id"), str(f, "status") as "approved" | "collected", actorOf(admin));
  revalidatePath("/rescue");
  revalidatePath("/admin");
}

export async function quoteStatusAction(f: FormData) {
  const admin = await requireAdmin();
  await setQuoteStatus(str(f, "id"), str(f, "status") as QuoteRequest["status"], actorOf(admin));
  revalidatePath("/admin");
}
