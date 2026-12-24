import "server-only";
import { get, list, put } from "./db";

export type Role = "user" | "business" | "ngo";
export type BusinessKind = "restaurant" | "bakery" | "home_chef" | "caterer";
export type VerifyStatus = "none" | "pending" | "verified" | "rejected";

export type Profile = {
  id: string; // Firebase uid
  email: string | null;
  name: string;
  phone: string;
  role: Role;
  // business / NGO details
  orgName?: string;
  kind?: BusinessKind;
  area?: string;
  address?: string;
  regNumber?: string; // NGO registration no. / business NTN (optional)
  proof?: string; // small data-URL image of a document, reviewed by admin
  logo?: string; // small data-URL image
  claimSlug?: string; payout?: string; // listing this business claims
  verify: VerifyStatus;
  verifyNote?: string;
  createdAt: string;
};

const COL = "profiles";

export const getProfile = (uid: string) => get<Profile>(COL, uid);
export const profiles = async () => (await list<Profile>(COL)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
export const saveProfile = (p: Profile) => put(COL, p);

/** A business or NGO may act only once FOODGRID has verified it. */
export const isVerified = (p: Profile | null) => !!p && p.role !== "user" && p.verify === "verified";
