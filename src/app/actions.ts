"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  addPayment,
  createCampaign,
  createRescue,
  decidePayment,
  payments,
  requestRescue,
  setCampaignStatus,
  setRescueStatus,
  sponsor,
  type CampaignStatus,
} from "@/lib/store";
import { checkScreenshot } from "@/lib/payment-check";
import { plans } from "@/lib/plans";
import { currentUser, requireAdmin } from "@/lib/auth";

const needLogin = { ok: false, message: "Please sign in first." };

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function sponsorAction(_: unknown, f: FormData) {
  try {
    const meals = Number(str(f, "meals"));
    const r = sponsor(str(f, "campaignId"), str(f, "name"), meals);
    revalidatePath("/campaigns");
    revalidatePath(`/campaigns/${r.campaign.id}`);
    return { ok: true, message: `Thank you — ${meals} meal${meals > 1 ? "s" : ""} sponsored (Rs ${r.contribution.amount.toLocaleString()}, simulated).` };
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
}

export async function createCampaignAction(_: unknown, f: FormData) {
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
  const c = createCampaign({
    title,
    purpose: str(f, "purpose"),
    organizer: str(f, "organizer") || user.name || user.email || "Organiser",
    location: str(f, "location"),
    date,
    menu: str(f, "menu"),
    mealPrice,
    targetMeals,
  });
  revalidatePath("/campaigns");
  redirect(`/campaigns/${c.id}?created=1`);
}

export async function requestRescueAction(_: unknown, f: FormData) {
  if (!(await currentUser())) return needLogin;
  try {
    requestRescue(str(f, "id"), str(f, "org"));
    revalidatePath("/rescue");
    return { ok: true, message: "Request sent. The kitchen approves before pickup." };
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
}

export async function createRescueAction(_: unknown, f: FormData) {
  if (!(await currentUser())) return needLogin;
  try {
    const hours = Number(str(f, "hours"));
    if (!(hours > 0 && hours <= 12)) throw new Error("Collection window must be 1–12 hours.");
    if (f.get("safe") !== "on") throw new Error("Please confirm the food is safe and within its use-by time.");
    createRescue({
      kitchen: str(f, "kitchen") || "Unnamed kitchen",
      food: str(f, "food"),
      quantity: str(f, "quantity"),
      preparedAt: new Date().toISOString(),
      collectBy: new Date(Date.now() + hours * 3600_000).toISOString(),
      area: str(f, "area"),
      storage: (str(f, "storage") as "room" | "chilled" | "hot-hold") || "room",
      allergens: str(f, "allergens") || "Not declared",
    });
    revalidatePath("/rescue");
    return { ok: true, message: "Listed. Nearby organisations can now request it." };
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
}

const MAX_BYTES = 3 * 1024 * 1024;

export async function submitPaymentAction(_: unknown, f: FormData) {
  if (!(await currentUser())) return needLogin;
  const plan = plans.find((p) => p.id === str(f, "plan"));
  if (!plan || plan.price === 0) return { ok: false, message: "Choose a paid plan." };
  const business = str(f, "business");
  const reference = str(f, "reference");
  if (business.length < 2) return { ok: false, message: "Enter your business name." };
  if (reference.length < 4) return { ok: false, message: "Enter the transaction / reference ID from your bank." };
  if (payments().some((p) => p.reference.toLowerCase() === reference.toLowerCase() && p.status !== "rejected"))
    return { ok: false, message: "This transaction ID has already been submitted." };
  const file = f.get("screenshot");
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: "Upload your payment screenshot." };
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) return { ok: false, message: "Screenshot must be PNG, JPG or WebP." };
  if (file.size > MAX_BYTES) return { ok: false, message: "Screenshot must be under 3 MB." };

  const bytes = Buffer.from(await file.arrayBuffer());
  const aiCheck = await checkScreenshot(bytes, file.type, plan.price, reference);
  addPayment({
    business,
    plan: plan.name,
    amount: plan.price,
    reference,
    screenshotName: file.name,
    screenshotData: `data:${file.type};base64,${bytes.toString("base64")}`,
    aiCheck,
  });
  revalidatePath("/admin");
  return { ok: true, message: "Submitted. An admin will verify your payment shortly — your plan activates only after approval." };
}

// ---- Admin: every action re-checks the admin role on the server ----

export async function decidePaymentAction(f: FormData) {
  const admin = await requireAdmin();
  decidePayment(str(f, "id"), str(f, "decision") === "approve" ? "approved" : "rejected", admin.email ?? admin.uid, str(f, "reason") || undefined);
  revalidatePath("/admin");
}

export async function campaignStatusAction(f: FormData) {
  const admin = await requireAdmin();
  setCampaignStatus(str(f, "id"), str(f, "status") as CampaignStatus, admin.email ?? admin.uid);
  revalidatePath("/admin");
  revalidatePath("/campaigns");
}

export async function rescueStatusAction(f: FormData) {
  await requireAdmin();
  setRescueStatus(str(f, "id"), str(f, "status") as "approved" | "collected");
  revalidatePath("/rescue");
  revalidatePath("/admin");
}
