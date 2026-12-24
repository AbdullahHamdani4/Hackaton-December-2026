"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { getProfile, profiles, saveProfile } from "@/lib/profiles";
import { log } from "@/lib/store";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function verifyAccountAction(f: FormData) {
  const admin = await requireAdmin();
  const p = await getProfile(str(f, "id"));
  if (!p || p.role === "user") return;
  const decision = str(f, "decision") === "approve" ? "verified" : "rejected";
  if (decision === "verified" && p.claimSlug) {
    // one owner per listing
    const taken = (await profiles()).find((x) => x.id !== p.id && x.claimSlug === p.claimSlug && x.verify === "verified");
    if (taken) {
      p.verifyNote = `Listing already owned by ${taken.orgName}`;
      p.verify = "rejected";
      await saveProfile(p);
      revalidatePath("/admin");
      return;
    }
  }
  p.verify = decision;
  p.verifyNote = str(f, "note") || undefined;
  await saveProfile(p);
  await log(admin.email ?? admin.uid, `${p.role}.${decision}`, `${p.orgName} (${p.email})`, p.verifyNote);
  revalidatePath("/admin");
}
