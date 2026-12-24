"use server";

import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { getProfile, saveProfile, type BusinessKind, type Profile, type Role } from "@/lib/profiles";
import { getBusiness } from "@/lib/businesses";
import { log } from "@/lib/store";

type State = { ok: boolean; message: string } | null;
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const safeNext = (n: string) => (n.startsWith("/") && !n.startsWith("//") ? n : "/dashboard");
const img = (v: string) => (v.startsWith("data:image/") && v.length < 700_000 ? v : undefined);

export async function onboardAction(_: State, f: FormData): Promise<State> {
  const u = await currentUser();
  if (!u) return { ok: false, message: "Please sign in first." };
  const role = str(f, "role") as Role;
  if (!["user", "business", "ngo"].includes(role)) return { ok: false, message: "Choose an account type." };
  const name = str(f, "name");
  const phone = str(f, "phone");
  if (name.length < 2) return { ok: false, message: "Enter your name." };
  if (!/^(\+92|0)3\d{2}[\s-]?\d{7}$/.test(phone.replace(/\s/g, ""))) return { ok: false, message: "Enter a valid Pakistani mobile number, e.g. 03001234567." };

  const existing = await getProfile(u.uid);
  const p: Profile = {
    id: u.uid,
    email: u.email,
    name,
    phone,
    role,
    verify: role === "user" ? "none" : "pending",
    createdAt: existing?.createdAt ?? new Date().toISOString(),
  };

  if (role !== "user") {
    p.orgName = str(f, "orgName");
    p.area = str(f, "area");
    p.address = str(f, "address");
    p.regNumber = str(f, "regNumber") || undefined;
    p.payout = str(f, "payout").slice(0, 120) || undefined;
    p.proof = img(str(f, "proof"));
    p.logo = img(str(f, "logo"));
    if (!p.orgName || p.orgName.length < 2) return { ok: false, message: role === "ngo" ? "Enter your NGO's name." : "Enter your business name." };
    if (!p.area) return { ok: false, message: "Enter your area." };
    if (!p.proof) return { ok: false, message: role === "ngo" ? "Upload a photo of your NGO registration certificate." : "Upload a photo of proof you run this business (shop board, menu card, food licence, or NTN)." };
    if (role === "ngo" && !p.regNumber) return { ok: false, message: "Enter your NGO registration number." };
    if (role === "business") {
      p.kind = (str(f, "kind") as BusinessKind) || "restaurant";
      const claim = str(f, "claimSlug");
      if (claim && getBusiness(claim)) p.claimSlug = claim;
    }
  }
  await saveProfile(p);
  if (role !== "user") await log(u.email ?? u.uid, `${role}.signup`, `${p.orgName} · ${p.area} — awaiting verification`);
  redirect(safeNext(str(f, "next")));
}
